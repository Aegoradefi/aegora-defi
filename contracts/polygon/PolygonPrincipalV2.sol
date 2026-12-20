// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {SafeERC20, IERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import {DecemberOffering} from "../DecemberOffering.sol";
import {ILOMembership} from "../ILOMembership.sol";
import {PrincipalExitFee} from "../usdr/PrincipalExitFee.sol";
import {ReceiptAllocation} from "../ReceiptAllocation.sol";

/// @notice Polygon-only assets. No proxy, transferable mint role or bridge.
contract PrincipalAssetV2 is ERC20 {
    address public immutable issuer;
    uint8 private immutable precision;
    bool public immutable restricted;
    mapping(address => uint256) public staked;
    event StakeChanged(address indexed holder, uint256 locked);

    // AGR never leaves the holder. Staking only locks units, it cannot mint rewards.
    function setStake(uint256 amount) external {
        if (!restricted || amount > balanceOf(msg.sender)) revert Unauthorized();
        staked[msg.sender] = amount;
        emit StakeChanged(msg.sender, amount);
    }

    function _beforeTokenTransfer(address from,address to,uint256 amount) internal view override {
        if (restricted && from != address(0) &&
            (to != address(0) || amount > balanceOf(from) - staked[from])) revert Unauthorized();
    }

    function settleBurn(address holder,uint256 amount) external {
        if (msg.sender != issuer) revert Unauthorized();
        _burn(holder,amount);
    }

    error Unauthorized();

    constructor(string memory name_, string memory symbol_, uint8 decimals_, bool restricted_) ERC20(name_,symbol_) {
        if (block.chainid != 137) revert Unauthorized();
        issuer = msg.sender;
        precision = decimals_;
        restricted = restricted_;
    }

    function decimals() public view override returns (uint8) { return precision; }
    function mint(address recipient, uint256 amount) external {
        if (msg.sender != issuer) revert Unauthorized();
        _mint(recipient, amount);
    }
}

/// @notice Native USDC stays on Polygon. One escrow is the spender, sale and settlement.
/// Deployment alone does not open subscriptions. No asset transfer to or from BOT.
/// @dev Draft only. UTC daily limit per order (1%) and flat fee (5%) pending confirmation.
contract PolygonPrincipalV2 is ReentrancyGuard {
    using SafeERC20 for IERC20;
    uint256 public constant receiptVersion = 2;
    address public constant operator = 0x4697F6d7f01E04D2Ae066C3f8183415cAFe10D0C;
    address public constant treasury = DecemberOffering.TREASURY;
    address public constant operatingWallet = 0x1fb7376BE2fCf9c02D4F59f6A8f46D023ba66489;
    address public constant exitReserveWallet = 0x04BB135F464671d5F61Dc10b3348C13aFa4d80bb;
    address public constant revenueVault = 0x524b999661CA6b83d39c03c79Cb279aB634f9598;
    IERC20 public constant paymentToken = IERC20(0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359);
    ILOMembership public constant referralRegistry = ILOMembership(0xa102E3fdD64c88765A77F3a6B5DF20eef4a1512d);
    uint256 public constant MIN_PER_CALL = 100e6;
    uint256 public constant MAX_PER_ADDRESS = 50_000e6;
    uint256 public immutable HARD_CAP;
    uint256 public constant endsAt = DecemberOffering.END;


    PrincipalAssetV2 public immutable usdr;
    PrincipalAssetV2 public immutable agr;
    struct Position {
        uint256 principal;
        uint256 issued;
        uint256 redeemed;
        uint256 day;
        uint256 today;
        uint256 feeCredit;
        uint256 opened;
    }
    mapping(address => mapping(bytes32 => Position)) public positions;
    event PrincipalIssued(address indexed holder,bytes32 indexed id,uint256 paid,uint256 usdrOut,uint256 agrOut);
    event PrincipalExited(address indexed holder,bytes32 indexed id,uint256 gross,uint256 burned,uint256 fee,uint256 net);
    error InvalidExit();
    // No fallback to referral balances, the operating wallet or another chain.
    // The reserve must hold native USDC and approve the exact payout budget.

    uint256 public startsAt;
    bool public finalized;
    uint256 public totalRaised;
    uint256 public referralReserve;
    uint256 public allocatedBudget;
    uint256 public allocatedOperating;
    mapping(address => uint256) public referralCredit;
    mapping(address => uint256) public contributed;
    mapping(address => mapping(bytes32 => bool)) public usedOrder;

    error InvalidConfiguration();
    error SaleClosed();
    error InvalidOrder();
    error MembershipRequired();
    error InexactReceipt();
    error NothingToClaim();
    event Opened(uint256 start, uint256 end, uint256 cap);
    event Subscribed(address indexed buyer, bytes32 indexed orderId, address indexed referrer,
        uint256 paid, uint256 base, uint256 bonus);
    event ReferralAccrued(address indexed buyer, address indexed referrer, uint8 tier, uint256 amount);
    event UnallocatedTransferred(address indexed recipient, uint256 amount);
    event ReferralClaimed(address indexed referrer, uint256 amount);
    event ReceiptsAllocated(uint256 budget, uint256 accrued, uint256 operating, uint256 reserve);

    constructor(uint256 cap) {
        if (block.chainid != 137 || msg.sender != operator || cap < MIN_PER_CALL || cap > 200_000e6 ||
            block.timestamp >= endsAt || IERC20Metadata(address(paymentToken)).decimals() != 6 ||
            referralRegistry.rootReferrer() != 0xfba46849FF30982b7cF1747780f4B13669f122Cb)
            revert InvalidConfiguration();
        (uint256 level,address parent) = referralRegistry.members(referralRegistry.rootReferrer());
        if (level != 1 || parent != address(0)) revert InvalidConfiguration();
        HARD_CAP = cap;
        usdr = new PrincipalAssetV2("Aegora USDR","USDR",6,false);
        agr = new PrincipalAssetV2("Aegora","AGR",9,true);

    }

    function activate() external {
        if (msg.sender != operator || startsAt != 0 || block.timestamp >= endsAt) revert SaleClosed();
        startsAt = block.timestamp;
        emit Opened(startsAt,endsAt,HARD_CAP);
    }

    function subscriptionReady() public view returns (bool) {
        return startsAt != 0 && !finalized && block.timestamp < endsAt && totalRaised + MIN_PER_CALL <= HARD_CAP;
    }

    function quote(uint256 paid) public pure returns (uint256 usdrOut,uint256 agrOut) {
        (uint256 budget,,) = ReceiptAllocation.split(paid);
        return (paid - budget, paid * 1000); // USDC 6 decimals, AGR 9
    }

    function subscribe(bytes32 id, uint256 paid) external nonReentrant {
        if (!subscriptionReady()) revert SaleClosed();
        if (id == bytes32(0) || usedOrder[msg.sender][id] || paid < MIN_PER_CALL ||
            paid > MAX_PER_ADDRESS - contributed[msg.sender] || paid > HARD_CAP - totalRaised) revert InvalidOrder();
        (uint256 level,address parent) = referralRegistry.members(msg.sender);
        if (level == 0) revert MembershipRequired();
        usedOrder[msg.sender][id] = true;
        contributed[msg.sender] += paid;
        totalRaised += paid;
        uint256 prior = paymentToken.balanceOf(address(this));
        paymentToken.safeTransferFrom(msg.sender,address(this),paid);
        if (paymentToken.balanceOf(address(this)) != prior + paid) revert InexactReceipt();
        _credit(parent,paid);
        // Settle exactly the sum of individual quotes, including micro-USDC rounding.
        (uint256 budget,uint256 operating,) = ReceiptAllocation.split(paid);
        allocatedBudget += budget;
        allocatedOperating += operating;
        (uint256 stable,uint256 units) = quote(paid);
        positions[msg.sender][id] = Position(stable,units,0,0,0,0,block.timestamp);
        usdr.mint(msg.sender,stable);
        agr.mint(msg.sender,units);
        emit Subscribed(msg.sender,id,parent,paid,units,0);
        emit PrincipalIssued(msg.sender,id,paid,stable,units);
    }

    function burnQuote(address holder,bytes32 id,uint256 gross) public view returns (uint256) {
        Position storage p = positions[holder][id];
        if (gross == 0 || gross > p.principal - p.redeemed) revert InvalidExit();
        // Cumulative division prevents dust being left on the final withdrawal.
        return Math.mulDiv(p.issued,p.redeemed+gross,p.principal)
             - Math.mulDiv(p.issued,p.redeemed,p.principal);
    }

    /// @dev A one-unit residual can be fully consumed by the next rounded fee.
    function _stranded(uint256 remaining, uint256 credit) private pure returns (bool) {
        if (remaining != 1) return false;
        (uint256 fee,) = PrincipalExitFee.quote(remaining,0,credit);
        return fee == remaining;
    }

    /// @notice Maximum gross by order rules only. Check token balances, locks and
    /// reserve balance/allowance separately. This is not a payout guarantee.
    function orderGrossLimit(address holder,bytes32 id) external view returns (uint256) {
        if (!finalized) return 0;
        Position storage p = positions[holder][id];
        uint256 remaining = p.principal - p.redeemed;
        uint256 used = p.day == block.timestamp / 1 days ? p.today : 0;
        uint256 gross = Math.min(remaining,p.principal / 100 - used);
        if (gross == 0) return 0;
        (uint256 fee,uint256 credit) = PrincipalExitFee.quote(gross,0,p.feeCredit);
        if (gross <= fee) return 0;
        // Leave two units for the final payment instead of an unpayable one.
        if (_stranded(remaining - gross,credit)) {
            --gross;
            (fee,) = PrincipalExitFee.quote(gross,0,p.feeCredit);
            if (gross <= fee) return 0;
        }
        return gross;
    }

    function withdraw(bytes32 id,uint256 gross,uint256 minNet) external nonReentrant {
        if (!finalized) revert SaleClosed();
        Position storage p = positions[msg.sender][id];
        uint256 burn = burnQuote(msg.sender,id,gross);
        uint256 day = block.timestamp / 1 days;
        if (day != p.day) { p.day = day; p.today = 0; }
        p.today += gross;
        if (p.today > p.principal / 100) revert InvalidExit();
        (uint256 fee,uint256 credit) = PrincipalExitFee.quote(gross,0,p.feeCredit);
        uint256 net = gross - fee;
        if (net < minNet || net == 0) revert InvalidExit();
        // Reject the exact request. Never change the signed amount.
        if (_stranded(p.principal - p.redeemed - gross,credit)) revert InvalidExit();
        p.feeCredit = credit;
        p.redeemed += gross;
        usdr.settleBurn(msg.sender,gross);
        agr.settleBurn(msg.sender,burn);
        paymentToken.safeTransferFrom(exitReserveWallet,msg.sender,net);
        if (fee > 0) paymentToken.safeTransferFrom(exitReserveWallet,revenueVault,fee);
        emit PrincipalExited(msg.sender,id,gross,burn,fee,net);
    }

    function referralRatesBps() public pure returns (uint16[10] memory) {
        return [uint16(500),200,100,50,40,35,30,20,15,10];
    }

    function _credit(address recipient,uint256 paid) private {
        uint16[10] memory rates = referralRatesBps();
        for (uint8 i; i < rates.length && recipient != address(0); ++i) {
            uint256 amount = Math.mulDiv(paid,rates[i],10_000);
            referralCredit[recipient] += amount;
            referralReserve += amount;
            emit ReferralAccrued(msg.sender,recipient,i+1,amount);
            recipient = referralRegistry.referrerOf(recipient);
        }
    }

    function finalize() external nonReentrant {
        if (startsAt == 0 || finalized || (block.timestamp < endsAt && totalRaised + MIN_PER_CALL <= HARD_CAP))
            revert SaleClosed();
        finalized = true;
        uint256 budget = allocatedBudget;
        uint256 operating = allocatedOperating;
        uint256 reserve = totalRaised - budget - operating;
        assert(referralReserve <= budget);
        if (operating != 0) paymentToken.safeTransfer(operatingWallet,operating);
        if (reserve != 0) paymentToken.safeTransfer(exitReserveWallet,reserve);
        // Only the unassigned part of this offering's budget is revenue. Unclaimed
        // referral credits and unrelated token transfers cannot be swept.
        uint256 unallocated = budget - referralReserve;
        if (unallocated != 0) {
            paymentToken.safeTransfer(revenueVault,unallocated);
            emit UnallocatedTransferred(revenueVault,unallocated);
        }
        if (paymentToken.balanceOf(address(this)) < referralReserve) revert InexactReceipt();
        emit ReceiptsAllocated(budget,referralReserve,operating,reserve);
    }

    function claimReferral() external nonReentrant {
        uint256 amount = referralCredit[msg.sender];
        if (!finalized || amount == 0) revert NothingToClaim();
        delete referralCredit[msg.sender];
        referralReserve -= amount;
        paymentToken.safeTransfer(msg.sender,amount);
        emit ReferralClaimed(msg.sender,amount);
    }
}
