// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {StablecoinGsAGRILO, IBotSettlement, IILOV2Factory, IILOGsAGR, ISenatorNFTMintable, IMembershipReferrer} from "./BotGsAGRILO.sol";
import {BotNetwork} from "./BotNetwork.sol";
import {DecemberOffering} from "./DecemberOffering.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ILOMembership} from "./ILOMembership.sol";

import {ReceiptAllocation} from "./ReceiptAllocation.sol";

interface IBotILORouting {
    function operatingWallet() external view returns (address);
    function sale() external view returns (address);
    function usdr() external view returns (address);
    function issueSubscription(address buyer, bytes32 orderId, uint256 paid) external;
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
    address public immutable subscriptionUSDR;

    function subscriptionReady() public view override returns (bool) {
        if (subscriptionUSDR == address(0)) return super.subscriptionReady();
        return IBotILORouting(address(settlement)).sale() == address(this);
    }

    function _takeSubscription(bytes32 orderId, uint256 paid) internal override returns (bool) {
        if (subscriptionUSDR == address(0)) return super._takeSubscription(orderId, paid);
        IBotILORouting(address(settlement)).issueSubscription(msg.sender, orderId, paid);
        return true;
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
        subscriptionUSDR = bot ? routing.usdr() : address(0);
        if (bot && subscriptionUSDR.code.length == 0) revert InvalidConfiguration();
        operatingWallet = bot ? routing.operatingWallet() : address(0);
        exitReserveWallet = bot ? routing.exitReserveWallet() : address(0);
        if (bot && (operatingWallet == address(0) || exitReserveWallet == address(0) ||
            operatingWallet == address(this) || exitReserveWallet == address(this))) revert InvalidConfiguration();
    }

    function rewardBudget() public view override returns (uint256) {
        return subscriptionUSDR == address(0) ? quoteReward(HARD_CAP) : 0;
    }

    function _allocateReferral(address buyer, uint256 paid, uint256) internal override returns (address, uint256) {
        (address parent,) = _creditReferrals(buyer, paid);
        // Subscription bonuses are kept in USDT, separate from the issued tokens.
        return (parent, 0);
    }

    function _creditReferrals(address buyer, uint256 paid) private returns (address parent, uint256 reserved) {
        (uint256 depth, address referrer) = referralRegistry.members(buyer);
        parent = referrer;
        if (depth == 0) revert MembershipRequired();
        uint16[10] memory rates = referralRatesBps();
        address recipient = parent;
        for (uint8 i; i < rates.length && recipient != address(0); ++i) {
            uint256 amount = Math.mulDiv(paid, rates[i], 10_000);
            referralCredit[recipient] += amount;
            reserved += amount;
            emit ReferralAccrued(buyer, recipient, i + 1, amount);
            recipient = referralRegistry.referrerOf(recipient);
        }
        referralReserve += reserved;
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
        bytes32 orderId = keccak256(abi.encode("REGULAR_AGR", msg.sender, order));
        if (subscriptionUSDR != address(0)) {
            IBotILORouting(address(settlement)).issueSubscription(msg.sender, orderId, paid);
            _allocateRegular(msg.sender, paid);
        } else {
            _purchaseInventory(orderId, paid, output);
        }
        emit RegularPurchase(msg.sender, order, paid, output);
    }

    function _purchaseInventory(bytes32 orderId, uint256 paid, uint256 output) private {
        _collect(paymentToken, paid);
        uint256 beforeAgr = agr.balanceOf(address(this));
        paymentToken.forceApprove(address(settlement), paid);
        settlement.depositDirect(orderId, paid);
        if (agr.balanceOf(address(this)) - beforeAgr != output) revert InexactReceipt();
        _pay(agr, msg.sender, output);
    }

    function recordFundedILO(address buyer, bytes32 orderId, uint256 paid) external nonReentrant {
        if (msg.sender != address(settlement) || subscriptionUSDR == address(0)) revert InvalidConfiguration();
        _subscribe(buyer,orderId,paid,true);
    }

    /// @notice Account for regular orders funded through the settlement contract's direct and order-address routes.
    function allocateRegularPayment(address buyer, uint256 paid) external nonReentrant {
        if (msg.sender != address(settlement) || subscriptionUSDR == address(0) || !regularOpen()) revert InvalidConfiguration();
        _allocateRegular(buyer, paid);
    }

    function _allocateRegular(address buyer, uint256 paid) private {
        (,uint256 accrued) = _creditReferrals(buyer, paid);
        _splitPayment(paid, accrued);
    }

    function _distributeReceipts() internal override {
        if (block.chainid != BotNetwork.CHAIN_ID) {
            super._distributeReceipts();
            return;
        }
        _splitPayment(totalRaised, referralReserve);
        emit Finalized(address(0), address(0), 0, 0, 0, 0);
    }

    function _splitPayment(uint256 paid, uint256 accrued) private {
        (uint256 budget, uint256 operating, uint256 exitReserve) = ReceiptAllocation.split(paid);
        assert(accrued <= budget);
        _pay(paymentToken, operatingWallet, operating);
        _pay(paymentToken, exitReserveWallet, exitReserve);
        emit ReceiptsAllocated(operatingWallet, exitReserveWallet, budget, accrued, operating, exitReserve);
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
