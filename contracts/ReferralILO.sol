// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {StablecoinGsAGRILO, IBotSettlement, IILOV2Factory, IILOGsAGR, ISenatorNFTMintable, IMembershipReferrer} from "./BotGsAGRILO.sol";
import {DecemberOffering} from "./DecemberOffering.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ILOMembership} from "./ILOMembership.sol";

/// @notice Referral credits are denominated in the payment asset and vest only on success.
contract ReferralILO is StablecoinGsAGRILO {
    using SafeERC20 for IERC20;
    uint256 public constant regularPrice = DecemberOffering.USDT_PER_AGR;
    uint256 public constant directReferralBps = 1_000;
    mapping(address => uint256) public regularOrders;
    event RegularPurchase(address indexed buyer, uint256 indexed order, uint256 paid, uint256 agrOut);
    ILOMembership public immutable referralRegistry;
    mapping(address => uint256) public referralCredit;
    uint256 public referralReserve;
    event ReferralAccrued(address indexed buyer, address indexed referrer, uint8 tier, uint256 amount);
    event ReferralClaimed(address indexed referrer, uint256 amount);
    error MembershipRequired();

    constructor(IBotSettlement settlement_, IILOV2Factory factory_, IILOGsAGR receipt_,
        ISenatorNFTMintable nft_, ILOMembership registry_, uint16 poolBps_, uint64 settleBy_,
        uint256 softCap_, uint256 hardCap_)
        StablecoinGsAGRILO(settlement_, factory_, receipt_, nft_, IMembershipReferrer(address(registry_)),
            poolBps_, settleBy_, softCap_, hardCap_, true)
    {
        if (address(registry_) == address(0)) revert InvalidConfiguration();
        referralRegistry = registry_;
    }

    function rewardBudget() public view override returns (uint256) {
        return quoteReward(HARD_CAP);
    }

    function _allocateReferral(uint256 paid, uint256) internal override returns (address, uint256) {
        (uint256 depth, address parent) = referralRegistry.members(msg.sender);
        if (depth == 0) revert MembershipRequired();
        if (parent != address(0)) {
            uint256 amount = paid * directReferralBps / 10_000;
            referralCredit[parent] += amount;
            referralReserve += amount;
            emit ReferralAccrued(msg.sender, parent, 1, amount);
        }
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
