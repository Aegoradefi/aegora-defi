// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import {ReceiptAllocation} from "./ReceiptAllocation.sol";
import {DecemberOffering} from "./DecemberOffering.sol";
import {BotNetwork} from "./BotNetwork.sol";
import {IBotILO} from "./IBotILO.sol";

interface IBotSettlement {
    function USDT() external view returns (address);
    function agr() external view returns (address);
    function treasury() external view returns (address);
    function quote(uint256 amount) external view returns (uint256);
    function depositDirect(bytes32 order, uint256 amount) external;
}

interface IILOGsAGR is IERC20Metadata {
    function issuer() external view returns (address);
    function agr() external view returns (address);
    function issueBacked(address investor, uint256 amount) external;
}

interface ISenatorNFTMintable { function mintBatch(address to, uint256 count) external; }
interface IMembershipReferrer { function referrerOf(address user) external view returns (address); }

interface IILOV2Factory {
    function getPair(address tokenA, address tokenB) external view returns (address);
    function createPair(address tokenA, address tokenB) external returns (address);
}

interface IILOV2Pair is IERC20 {
    function token0() external view returns (address);
    function token1() external view returns (address);
    function getReserves() external view returns (uint112, uint112, uint32);
    function mint(address to) external returns (uint256);
}

/// @notice Single-chain, pre-funded stablecoin ILO. Each subscription is escrowed until a single
/// transaction funds the canonical treasury, obtains its AGR, and deposits both assets in a V2 pair.
contract StablecoinGsAGRILO is IBotILO, ReentrancyGuard {
    using SafeERC20 for IERC20;

    IERC20 public immutable paymentToken;
    uint256 public constant MIN_PER_CALL = 100e6;
    uint256 public constant MAX_PER_ADDRESS = 50_000e6;
    uint256 public immutable SOFT_CAP;
    uint256 public immutable HARD_CAP;
    uint256 public constant NFT_UNIT = 1_000e6;
    uint256 public constant PRICE_TOLERANCE_BPS = 50;
    uint256 private constant _BPS = 10_000;

    IBotSettlement public immutable settlement;
    IERC20 public immutable agr;
    IILOGsAGR public immutable gsAGR;
    IILOV2Factory public immutable factory;
    ISenatorNFTMintable public immutable nft;
    IMembershipReferrer public immutable membership;
    address public immutable treasury;
    uint256 public immutable usdtPerLot;
    uint256 public immutable gsAgrPerLot;
    uint256 public immutable poolBps;
    uint64 public immutable startsAt;
    uint64 public immutable endsAt;
    uint64 public immutable settleBy;

    mapping(address => mapping(bytes32 => bool)) public usedOrder;
    mapping(address => uint256) public contributed;
    mapping(address => uint256) public rewardCredit;
    mapping(address => bool) public refunded;
    mapping(address => bool) public nftClaimed;
    uint256 public totalRaised;
    uint256 public participantCount;
    uint256 public totalRewardsAllocated;
    address public sponsor;
    bool public finalized;
    bool public unusedRewardsReturned;

    constructor(
        IBotSettlement settlement_,
        IILOV2Factory factory_,
        IILOGsAGR receipt_,
        ISenatorNFTMintable nft_,
        IMembershipReferrer membership_,
        uint16 poolBps_,
        uint64 settleBy_,
        uint256 softCap_,
        uint256 hardCap_,
        bool directAgr_
    ) {
        usdtPerLot = directAgr_ ? DecemberOffering.ILO_PRICE : DecemberOffering.USDT_PER_AGR;
        bool botOffering = directAgr_ && block.chainid == BotNetwork.CHAIN_ID;
        gsAgrPerLot = directAgr_ ? (botOffering ? ReceiptAllocation.BOT_ILO_AGR_PER_LOT : 1e9) : DecemberOffering.GSAGR_PER_LOT;
        address stable;
        if (block.chainid == BotNetwork.CHAIN_ID) {
            stable = BotNetwork.USDT;
        } else if (block.chainid == 137) {
            stable = 0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359;
        } else revert InvalidConfiguration();
        if ((directAgr_ ? softCap_ != 0 : softCap_ < MIN_PER_CALL) ||
            hardCap_ < MIN_PER_CALL || hardCap_ < softCap_ || hardCap_ > 200_000e6) revert InvalidConfiguration();
        SOFT_CAP = softCap_;
        HARD_CAP = hardCap_;
        paymentToken = IERC20(stable);
        if (
            address(settlement_).code.length == 0 ||
            (directAgr_ && block.chainid == BotNetwork.CHAIN_ID
                ? (address(factory_) != address(0) || poolBps_ != 0)
                : (address(factory_).code.length == 0 || poolBps_ == 0 || poolBps_ >= _BPS)) ||
            address(receipt_).code.length == 0 ||
            address(nft_).code.length == 0 ||
            (address(membership_) != address(0) && address(membership_).code.length == 0) ||
            (block.chainid == BotNetwork.CHAIN_ID && settlement_.treasury() != DecemberOffering.TREASURY) ||
            settlement_.treasury() == address(0) ||
            settlement_.quote(usdtPerLot) != (botOffering ? ReceiptAllocation.BOT_ILO_AGR_PER_LOT / 2 : 1e9) ||
            (directAgr_ ? settleBy_ != 0 : DecemberOffering.END >= settleBy_) ||
            block.timestamp >= DecemberOffering.END
        ) revert InvalidConfiguration();
        if (
            settlement_.USDT() != address(paymentToken) || receipt_.issuer() != address(this) ||
            receipt_.agr() != settlement_.agr() || receipt_.decimals() != 9 ||
            IERC20Metadata(settlement_.agr()).decimals() != 9 ||
            IERC20Metadata(address(paymentToken)).decimals() != 6
        ) revert InvalidConfiguration();
        settlement = settlement_;
        treasury = settlement_.treasury();
        agr = IERC20(settlement_.agr());
        factory = factory_;
        gsAGR = receipt_;
        nft = nft_;
        membership = membership_;
        poolBps = poolBps_;
        startsAt = botOffering ? 1796515200 : DecemberOffering.START; // BOT ILO: 2026-12-06 00:00 UTC.
        endsAt = DecemberOffering.END;
        settleBy = settleBy_;
    }

    function USDT() external view returns (address) {
        BotNetwork.requireBot();
        return address(paymentToken);
    }

    /// @notice gsAGR base units owed for a USDT contribution (rounded down).
    function quoteReward(uint256 usdt_) public view returns (uint256) {
        return Math.mulDiv(usdt_, gsAgrPerLot, usdtPerLot);
    }

    function rewardBudget() public view virtual returns (uint256) {
        uint256 base = quoteReward(HARD_CAP);
        return address(membership) == address(0) ? base : base + base / 10;
    }

    /// @inheritdoc IBotILO
    function fundRewards() external nonReentrant {
        if (sponsor != address(0) || block.timestamp >= endsAt) revert SaleClosed();
        uint256 amount = rewardBudget();
        if (amount == 0) revert SaleClosed();
        sponsor = msg.sender;
        _collect(agr, amount);
        emit RewardsFunded(msg.sender, amount);
    }

    /// @inheritdoc IBotILO
    function subscribe(bytes32 orderId_, uint256 amount_) external nonReentrant {
        _subscribe(msg.sender, orderId_, amount_, false);
    }

    function _subscribe(address buyer, bytes32 orderId_, uint256 amount_, bool funded) internal {
        if (
            !subscriptionReady() ||
            finalized ||
            block.timestamp < startsAt ||
            block.timestamp >= endsAt
        ) revert SaleClosed();
        if (usedOrder[buyer][orderId_]) revert DuplicateOrder();
        uint256 prior = contributed[buyer];
        if (
            amount_ < MIN_PER_CALL ||
            amount_ > MAX_PER_ADDRESS - prior ||
            amount_ > HARD_CAP - totalRaised
        ) revert ContributionLimit();
        usedOrder[buyer][orderId_] = true;
        bool issued = funded || _takeSubscription(orderId_, amount_);
        if (prior == 0) ++participantCount;
        contributed[buyer] = prior + amount_;
        totalRaised += amount_;
        uint256 base = quoteReward(amount_);
        (address ref, uint256 bonus) = _allocateReferral(buyer, amount_, base);
        if (!issued) rewardCredit[buyer] += base;
        if (bonus != 0) rewardCredit[ref] += bonus;
        totalRewardsAllocated += base + bonus;
        emit Subscribed(buyer, orderId_, ref, amount_, base, bonus);
    }

    function subscriptionReady() public view virtual returns (bool) {
        return sponsor != address(0);
    }

    function _takeSubscription(bytes32, uint256 amount) internal virtual returns (bool issued) {
        _collect(paymentToken, amount);
        return false;
    }

    function _allocateReferral(address buyer, uint256, uint256 base) internal virtual returns (address ref, uint256 bonus) {
        ref = _referrer(buyer);
        bonus = ref == address(0) ? 0 : base / 10;
    }

    function _settlementProceeds() internal view virtual returns (uint256) {
        return totalRaised;
    }

    /// @inheritdoc IBotILO
    function finalize() external nonReentrant {
        if (
            finalized ||
            totalRaised < SOFT_CAP ||
            (settleBy != 0 && block.timestamp >= settleBy) ||
            (block.timestamp < endsAt && totalRaised != HARD_CAP)
        ) revert NotFinalizable();
        finalized = true;
        if (totalRaised == 0) {
            emit Finalized(address(0), treasury, 0, 0, 0, 0);
            return;
        }
        _distributeReceipts();
    }

    function _distributeReceipts() internal virtual {
        uint256 proceeds = _settlementProceeds();
        uint256 poolUsdt = (proceeds * poolBps) / _BPS;
        uint256 treasuryUsdt = proceeds - poolUsdt;
        uint256 beforeAgr = agr.balanceOf(address(this));
        paymentToken.forceApprove(address(settlement), treasuryUsdt);
        settlement.depositDirect(keccak256("BOT_ILO_FINALIZE"), treasuryUsdt);
        uint256 poolAgr = agr.balanceOf(address(this)) - beforeAgr;
        if (poolAgr == 0 || poolAgr != settlement.quote(treasuryUsdt)) revert InexactReceipt();
        (address pair, uint256 lp) = _addLiquidity(poolAgr, poolUsdt);
        emit Finalized(pair, treasury, treasuryUsdt, poolUsdt, poolAgr, lp);
    }

    function _addLiquidity(uint256 poolAgr_, uint256 poolUsdt_) private returns (address, uint256) {
        address pairAddress = factory.getPair(address(agr), address(paymentToken));
        if (pairAddress == address(0))
            pairAddress = factory.createPair(address(agr), address(paymentToken));
        IILOV2Pair pair = IILOV2Pair(pairAddress);
        bool agrFirst = pair.token0() == address(agr);
        if (
            pair.token0() != (agrFirst ? address(agr) : address(paymentToken)) ||
            pair.token1() != (agrFirst ? address(paymentToken) : address(agr))
        ) revert InvalidPool();
        (uint112 r0, uint112 r1, ) = pair.getReserves();
        if (pair.totalSupply() > 0) {
            _checkRatio(agrFirst ? r0 : r1, agrFirst ? r1 : r0, poolAgr_, poolUsdt_);
        }
        _pay(paymentToken, pairAddress, poolUsdt_);
        _pay(agr, pairAddress, poolAgr_);
        _checkRatio(agr.balanceOf(pairAddress), paymentToken.balanceOf(pairAddress), poolAgr_, poolUsdt_);
        uint256 lpBefore = pair.balanceOf(treasury);
        uint256 lp = pair.mint(treasury);
        // A V2 pair can mint protocol fees to the same treasury during this call.
        if (lp == 0 || pair.balanceOf(treasury) - lpBefore < lp) revert InexactReceipt();
        return (pairAddress, lp);
    }

    function _checkRatio(
        uint256 agr_,
        uint256 usdt_,
        uint256 poolAgr_,
        uint256 poolUsdt_
    ) private pure {
        uint256 expected = Math.mulDiv(usdt_, poolAgr_, poolUsdt_);
        uint256 difference = agr_ >= expected ? agr_ - expected : expected - agr_;
        if (expected == 0 || difference > Math.mulDiv(expected, PRICE_TOLERANCE_BPS, _BPS))
            revert UnexpectedPrice();
    }

    function _collect(IERC20 token_, uint256 amount_) internal {
        uint256 previous = token_.balanceOf(address(this));
        token_.safeTransferFrom(msg.sender, address(this), amount_);
        if (token_.balanceOf(address(this)) - previous != amount_) revert InexactReceipt();
    }

    function _referrer(address user_) private view returns (address) {
        if (address(membership) == address(0)) return address(0);
        try membership.referrerOf(user_) returns (address r) {
            if (r != address(1) && r != user_) return r;
        } catch {}
        return address(0);
    }

    function refundable() public view returns (bool) {
        return
            !finalized &&
            ((settleBy != 0 && block.timestamp >= settleBy) || (block.timestamp >= endsAt && totalRaised < SOFT_CAP));
    }

    /// @inheritdoc IBotILO
    function refund() external nonReentrant {
        if (!refundable()) revert NotRefundable();
        uint256 amount = contributed[msg.sender];
        if (amount == 0 || refunded[msg.sender]) revert NothingToClaim();
        refunded[msg.sender] = true;
        _pay(paymentToken, msg.sender, amount);
        emit Refunded(msg.sender, amount);
    }

    /// @inheritdoc IBotILO
    function claimRewards() external nonReentrant {
        if (!finalized) revert NotSuccessful();
        uint256 amount = claimableReward(msg.sender);
        if (amount == 0) revert NothingToClaim();
        rewardCredit[msg.sender] -= amount;
        _deliverReward(amount);
        emit RewardsClaimed(msg.sender, amount);
    }

    function claimableReward(address holder) public view virtual returns (uint256) {
        return finalized ? rewardCredit[holder] : 0;
    }

    function _deliverReward(uint256 amount) internal virtual {
        uint256 previous = gsAGR.balanceOf(msg.sender);
        agr.forceApprove(address(gsAGR), amount);
        gsAGR.issueBacked(msg.sender, amount);
        if (gsAGR.balanceOf(msg.sender) - previous != amount) revert InexactReceipt();
    }

    /// @inheritdoc IBotILO
    function claimNFT() external nonReentrant {
        if (!finalized) revert NotSuccessful();
        uint256 count = contributed[msg.sender] / NFT_UNIT;
        if (count == 0 || nftClaimed[msg.sender]) revert NothingToClaim();
        nftClaimed[msg.sender] = true;
        nft.mintBatch(msg.sender, count);
        emit NFTsClaimed(msg.sender, count);
    }

    /// @inheritdoc IBotILO
    function releaseUnusedRewards() external nonReentrant {
        if (!finalized && !refundable()) revert NotRefundable();
        if (sponsor == address(0) || unusedRewardsReturned) revert NothingToClaim();
        unusedRewardsReturned = true;
        uint256 amount = rewardBudget() - (finalized ? totalRewardsAllocated : 0);
        if (amount != 0) _pay(agr, sponsor, amount);
        emit UnusedRewardsReturned(sponsor, amount);
    }

    function _pay(IERC20 token_, address recipient_, uint256 amount_) internal {
        uint256 held = token_.balanceOf(address(this));
        uint256 previous = token_.balanceOf(recipient_);
        token_.safeTransfer(recipient_, amount_);
        if (
            held - token_.balanceOf(address(this)) != amount_ ||
            token_.balanceOf(recipient_) - previous != amount_
        ) revert InexactReceipt();
    }
}

// Retain the original BOT deployment constructor for integrations.
contract BotGsAGRILO is StablecoinGsAGRILO {
    constructor(IBotSettlement settlement_, IILOV2Factory factory_, IILOGsAGR receipt_,
        ISenatorNFTMintable nft_, IMembershipReferrer membership_, uint16 poolBps_, uint64 settleBy_)
        StablecoinGsAGRILO(settlement_,factory_,receipt_,nft_,membership_,poolBps_,settleBy_,50_000e6,200_000e6,false) {
        BotNetwork.requireBot();
    }
}
