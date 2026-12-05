// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {StablecoinGsAGRILO, IBotSettlement, IILOV2Factory, IILOGsAGR, ISenatorNFTMintable, IMembershipReferrer} from "./BotGsAGRILO.sol";
import {OfferingAllocation} from "./OfferingAllocation.sol";
import {BotNetwork} from "./BotNetwork.sol";
import {DecemberOffering} from "./DecemberOffering.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ILOMembership} from "./ILOMembership.sol";

import {ReceiptAllocation} from "./ReceiptAllocation.sol";

interface IBotILORouting {
    function operatingWallet() external view returns (address);
    function exitReserveWallet() external view returns (address);
}

/// @notice Referral credits are denominated in the payment asset and vest only on success.
contract ReferralILO is StablecoinGsAGRILO {
    using SafeERC20 for IERC20;
    uint256 public constant regularPrice = DecemberOffering.USDT_PER_AGR;
    function referralRatesBps() public pure returns (uint16[10] memory) {
        return [uint16(500), 200, 100, 50, 40, 35, 30, 20, 15, 10];
    }

    function directReferralBps() external pure returns (uint256) {
        return referralRatesBps()[0];
    }
    mapping(address => uint256) public regularOrders;
    event RegularPurchase(address indexed buyer, uint256 indexed order, uint256 paid, uint256 agrOut);
    ILOMembership public immutable referralRegistry;
    address public immutable operatingWallet;
    address public immutable exitReserveWallet;
    event ReceiptsAllocated(
        address indexed operatingWallet, address indexed exitReserveWallet,
        uint256 referralBudget, uint256 referralAccrued, uint256 operating, uint256 exitReserve
    );
    mapping(address => uint256) public referralCredit;
    uint256 public referralReserve;
    event ReferralAccrued(address indexed buyer, address indexed referrer, uint8 tier, uint256 amount);
    event ReferralClaimed(address indexed referrer, uint256 amount);
    error MembershipRequired();
    struct Installment {
        uint64 purchasedAt;
        uint128 allocation;
    }
    mapping(address => Installment[]) private installments;
    mapping(address => uint256) private lifetimeAllocation;

    function claimableReward(address holder) public view override returns (uint256) {
        if (block.chainid != BotNetwork.CHAIN_ID) return super.claimableReward(holder);
        if (!finalized) return 0;
        uint256 unlocked;
        Installment[] storage orders = installments[holder];
        // At most 500 purchases per wallet (50,000 USDT cap / 100 USDT minimum).
        for (uint256 i; i < orders.length; ++i) {
            Installment memory item = orders[i];
            // Every purchase in the Dec 2026–Feb 2027 offering spans Feb 29, 2028.
            uint64 cliff = item.purchasedAt + uint64(731 days);
            unlocked += OfferingAllocation.unlocked(item.allocation, item.purchasedAt, cliff, uint64(block.timestamp));
        }
        uint256 claimed = lifetimeAllocation[holder] - rewardCredit[holder];
        return unlocked - claimed;
    }

    constructor(IBotSettlement settlement_, IILOV2Factory factory_, IILOGsAGR receipt_,
        ISenatorNFTMintable nft_, ILOMembership registry_, uint16 poolBps_, uint64 settleBy_,
        uint256 softCap_, uint256 hardCap_)
        StablecoinGsAGRILO(settlement_, factory_, receipt_, nft_, IMembershipReferrer(address(registry_)),
            poolBps_, settleBy_, softCap_, hardCap_, true)
    {
        if (address(registry_) == address(0)) revert InvalidConfiguration();
        referralRegistry = registry_;
        bool bot = block.chainid == BotNetwork.CHAIN_ID;
        IBotILORouting routing = IBotILORouting(address(settlement_));
        operatingWallet = bot ? routing.operatingWallet() : address(0);
        exitReserveWallet = bot ? routing.exitReserveWallet() : address(0);
        if (bot && (operatingWallet == address(0) || exitReserveWallet == address(0) ||
            operatingWallet == address(this) || exitReserveWallet == address(this))) revert InvalidConfiguration();
    }

    function rewardBudget() public view override returns (uint256) {
        return quoteReward(HARD_CAP);
    }

    function _allocateReferral(uint256 paid, uint256 allocation) internal override returns (address, uint256) {
        (uint256 depth, address parent) = referralRegistry.members(msg.sender);
        if (depth == 0) revert MembershipRequired();
        if (block.chainid == BotNetwork.CHAIN_ID) {
            // Maximum purchase reward is less than 50,000 AGR, with nine decimal places.
            installments[msg.sender].push(Installment(uint64(block.timestamp), uint128(allocation)));
            lifetimeAllocation[msg.sender] += allocation;
        }
        uint16[10] memory rates = referralRatesBps();
        address recipient = parent;
        uint256 reserved;
        for (uint8 i; i < rates.length && recipient != address(0); ++i) {
            uint256 amount = Math.mulDiv(paid, rates[i], 10_000);
            referralCredit[recipient] += amount;
            reserved += amount;
            emit ReferralAccrued(msg.sender, recipient, i + 1, amount);
            recipient = referralRegistry.referrerOf(recipient);
        }
        referralReserve += reserved;
        // The legacy Subscribed event's last field is denominated in gsAGR.
        return (parent, 0);
    }

    function _deliverReward(uint256 amount) internal override {
        _pay(agr, msg.sender, amount);
    }

    function isMember(address buyer) public view returns (bool) {
        (uint256 level,) = referralRegistry.members(buyer);
        return level != 0;
    }

    function regularOpen() public view returns (bool) {
        return finalized && block.timestamp >= endsAt;
    }

    function buyRegular(uint256 order, uint256 paid) external nonReentrant {
        if (!regularOpen()) revert SaleClosed();
        if (!isMember(msg.sender)) revert MembershipRequired();
        if (order != regularOrders[msg.sender]) revert DuplicateOrder();
        uint256 output = Math.mulDiv(paid, 1e9, regularPrice);
        if (output == 0 || settlement.quote(paid) != output) revert InvalidConfiguration();
        regularOrders[msg.sender] = order + 1;
        _collect(paymentToken, paid);
        uint256 beforeAgr = agr.balanceOf(address(this));
        paymentToken.forceApprove(address(settlement), paid);
        settlement.depositDirect(keccak256(abi.encode("REGULAR_AGR", msg.sender, order)), paid);
        if (agr.balanceOf(address(this)) - beforeAgr != output) revert InexactReceipt();
        _pay(agr, msg.sender, output);
        emit RegularPurchase(msg.sender, order, paid, output);
    }

    function _distributeReceipts() internal override {
        if (block.chainid != BotNetwork.CHAIN_ID) {
            super._distributeReceipts();
            return;
        }
        (uint256 budget, uint256 operating, uint256 exitReserve) = ReceiptAllocation.split(totalRaised);
        assert(referralReserve <= budget);
        _pay(paymentToken, operatingWallet, operating);
        _pay(paymentToken, exitReserveWallet, exitReserve);
        emit ReceiptsAllocated(operatingWallet, exitReserveWallet, budget, referralReserve, operating, exitReserve);
        emit Finalized(address(0), address(0), 0, 0, 0, 0);
    }

    function _settlementProceeds() internal view override returns (uint256) {
        return totalRaised - referralReserve;
    }

    function claimReferral() external nonReentrant {
        if (!finalized) revert NotSuccessful();
        uint256 amount = referralCredit[msg.sender];
        if (amount == 0) revert NothingToClaim();
        delete referralCredit[msg.sender];
        referralReserve -= amount;
        _pay(paymentToken, msg.sender, amount);
        emit ReferralClaimed(msg.sender, amount);
    }
}
