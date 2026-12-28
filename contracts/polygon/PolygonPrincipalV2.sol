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

/// External governance must attest the complete mandate. The authority is fixed at deployment.
interface IAllocationVotes {
    function approved(bytes32 proposal) external view returns (bool);
}

/// @notice Polygon-only assets. No proxy, transferable mint role or bridge.
contract PrincipalAssetV2 is ERC20 {
    address public immutable issuer;
    uint8 private immutable precision;
    bool public immutable restricted;
    mapping(address => uint256) public staked;
    event StakeChanged(address indexed holder, uint256 locked);

    // Only the order ledger changes AGR locks. There is no minting of rewards.
    function adjustStake(address holder,uint256 amount,bool increase) external {
        if (!restricted || msg.sender != issuer) revert Unauthorized();
        uint256 locked = increase ? staked[holder] + amount : staked[holder] - amount;
        if (locked > balanceOf(holder)) revert Unauthorized();
        staked[holder] = locked;
        emit StakeChanged(holder,locked);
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
/// @dev The daily gross limit is 1% of each original order, reset at UTC midnight.
/// The exit fee stays at 5% with cumulative rounding per order.
contract PolygonPrincipalV2 is ReentrancyGuard {
    using SafeERC20 for IERC20;
    uint256 public constant receiptVersion = 2;
    address public constant operator = 0x4697F6d7f01E04D2Ae066C3f8183415cAFe10D0C;
    IAllocationVotes public immutable dao;
    uint256 public constant EXTERNAL_BPS = 7000;
    address public constant revenueVault = 0x524b999661CA6b83d39c03c79Cb279aB634f9598;
    IERC20 public constant paymentToken = IERC20(0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359);
    ILOMembership public constant membershipRegistry = ILOMembership(0xa102E3fdD64c88765A77F3a6B5DF20eef4a1512d);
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

    struct Allocation {
        bytes32 proposal;
        uint256 locked; // staked principal in USDC base units
        uint256 outstanding;
    }
    mapping(address => mapping(bytes32 => Allocation)) public allocations;
    mapping(bytes32 => uint256) public executed; // lifetime outflow per mandate
    uint256 public totalOutstanding;
    uint256 public startsAt;
    bool public finalized;
    bool public depositsPaused;
    uint256 public totalRaised;
    mapping(address => uint256) public contributed;
    mapping(address => mapping(bytes32 => bool)) public usedOrder;

    error InvalidConfiguration();
    error SaleClosed();
    error InvalidOrder();
    error MembershipRequired();
    error InexactReceipt();
    error InvalidAllocation();
    event Opened(uint256 start, uint256 end, uint256 cap);
    event DepositsPaused(address indexed operator);
    event DepositsResumed(address indexed operator);
    event Finalized(uint256 held);
    event OptedIn(address indexed holder,bytes32 indexed id,bytes32 indexed proposal,uint256 principal);
    event Cancelled(address indexed holder,bytes32 indexed id,bytes32 indexed proposal);
    event Deployed(address indexed holder,bytes32 indexed id,bytes32 indexed proposal,address target,uint256 amount);
    event Repaid(address indexed holder,bytes32 indexed id,address indexed payer,uint256 amount);

    constructor(uint256 cap, address votes) {
        if (votes.code.length == 0) revert InvalidConfiguration();
        dao = IAllocationVotes(votes);
        if (block.chainid != 137 || msg.sender != operator || cap < MIN_PER_CALL || cap > 200_000e6 ||
            block.timestamp >= endsAt || IERC20Metadata(address(paymentToken)).decimals() != 6 ||
            membershipRegistry.rootReferrer() != 0xfba46849FF30982b7cF1747780f4B13669f122Cb)
            revert InvalidConfiguration();
        (uint256 level,address parent) = membershipRegistry.members(membershipRegistry.rootReferrer());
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

    /// @notice Suspend new deposits, new stake locks and external deployments.
    /// Settlement, cancellation, withdrawals and repayments remain available.
    /// After settlement this switch still controls new stakes and deployments.
    function pauseDeposits() external {
        if (msg.sender != operator || startsAt == 0 || depositsPaused) revert SaleClosed();
        depositsPaused = true;
        emit DepositsPaused(msg.sender);
    }

    /// @notice Resuming never extends the sale, resets limits or bypasses a vote.
    function resumeDeposits() external {
        if (msg.sender != operator || !depositsPaused) revert SaleClosed();
        depositsPaused = false;
        emit DepositsResumed(msg.sender);
    }

    function subscriptionReady() public view returns (bool) {
        return startsAt != 0 && !depositsPaused && !finalized &&
            block.timestamp < endsAt && totalRaised + MIN_PER_CALL <= HARD_CAP;
    }

    function quote(uint256 paid) public pure returns (uint256 usdrOut,uint256 agrOut) {
        return (paid,paid * 1000); // 6 decimals USDC/USDR, 9 decimals AGR
    }

    function subscribe(bytes32 id,uint256 paid) external nonReentrant {
        _subscribe(id,paid);
    }

    /// One wallet transaction binds amount, order and chosen mandate.
    /// An unchecked or missing opt-in cannot fall back to an ordinary deposit.
    function subscribeAndStake(bytes32 id,uint256 paid,bytes32 proposal,bool consent) external nonReentrant {
        if (!consent || proposal == bytes32(0)) revert InvalidAllocation();
        _subscribe(id,paid);
        _stake(id,paid,proposal);
    }

    function _subscribe(bytes32 id,uint256 paid) private {
        if (!subscriptionReady()) revert SaleClosed();
        if (id == bytes32(0) || usedOrder[msg.sender][id] || paid < MIN_PER_CALL ||
            paid > MAX_PER_ADDRESS - contributed[msg.sender] || paid > HARD_CAP - totalRaised) revert InvalidOrder();
        (uint256 level,) = membershipRegistry.members(msg.sender);
        if (level == 0) revert MembershipRequired();
        usedOrder[msg.sender][id] = true;
        contributed[msg.sender] += paid;
        totalRaised += paid;
        uint256 prior = paymentToken.balanceOf(address(this));
        paymentToken.safeTransferFrom(msg.sender,address(this),paid);
        if (paymentToken.balanceOf(address(this)) != prior + paid) revert InexactReceipt();
        (uint256 stable,uint256 units) = quote(paid);
        positions[msg.sender][id] = Position(stable,units,0,0,0,0,block.timestamp);
        usdr.mint(msg.sender,stable);
        agr.mint(msg.sender,units);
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

    /// @notice Includes funds awaiting execution. Excludes other orders and external capital.
    function vaultBalance(address holder,bytes32 id) public view returns (uint256) {
        Position storage p = positions[holder][id];
        return p.principal - p.redeemed - allocations[holder][id].outstanding;
    }

    function _available(address holder,bytes32 id) private view returns (uint256) {
        Allocation storage a = allocations[holder][id];
        uint256 balance = vaultBalance(holder,id);
        // Cancel a pending stake before withdrawing its principal.
        return a.outstanding == 0 ? balance - a.locked : balance;
    }

    /// @notice Gross limit before checking the member's transferable USDR balance.

    function orderGrossLimit(address holder,bytes32 id) external view returns (uint256) {
        if (!finalized) return 0;
        Position storage p = positions[holder][id];
        uint256 remaining = p.principal - p.redeemed;
        uint256 used = p.day == block.timestamp / 1 days ? p.today : 0;
        uint256 gross = Math.min(_available(holder,id),p.principal / 100 - used);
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
        if (gross > _available(msg.sender,id)) revert InvalidExit();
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
        Allocation storage a = allocations[msg.sender][id];
        uint256 remaining = p.principal - p.redeemed;
        // Spend uncommitted principal first, then the retained portion. Only
        // unlock the AGR consumed by this order's withdrawal.
        if (a.locked > remaining) {
            agr.adjustStake(msg.sender,(a.locked - remaining) * 1000,false);
            a.locked = remaining;
        }
        usdr.settleBurn(msg.sender,gross);
        agr.settleBurn(msg.sender,burn);
        paymentToken.safeTransfer(msg.sender,net);
        if (fee > 0) paymentToken.safeTransfer(revenueVault,fee);
        emit PrincipalExited(msg.sender,id,gross,burn,fee,net);
    }

    function finalize() external nonReentrant {
        if (startsAt == 0 || finalized || (block.timestamp < endsAt && totalRaised + MIN_PER_CALL <= HARD_CAP))
            revert SaleClosed();
        if (paymentToken.balanceOf(address(this)) < totalRaised) revert InexactReceipt();
        finalized = true;
        emit Finalized(totalRaised); // no referral or operating transfers
    }

    /// terms must identify the disclosed purpose, recovery schedule and loss rules.
    /// cap is the cumulative external USDC limit across all orders in this vote.
    function proposalHash(address target,bytes32 terms,uint256 cap,uint256 deadline) public view returns (bytes32) {
        return keccak256(abi.encode(block.chainid,address(this),address(paymentToken),
            EXTERNAL_BPS,target,terms,cap,deadline));
    }

    function stake(bytes32 id,uint256 amount,bytes32 proposal,bool consent) external nonReentrant {
        if (!consent) revert InvalidAllocation();
        _stake(id,amount,proposal);
    }

    function _stake(bytes32 id,uint256 amount,bytes32 proposal) private {
        if (depositsPaused) revert SaleClosed();
        Allocation storage a = allocations[msg.sender][id];
        if (proposal == bytes32(0) || a.proposal != bytes32(0) ||
            amount > vaultBalance(msg.sender,id) || _externalAmount(amount) == 0) revert InvalidAllocation();
        a.proposal = proposal;
        a.locked = amount;
        agr.adjustStake(msg.sender,amount * 1000,true);
        emit OptedIn(msg.sender,id,proposal,amount);
    }

    function cancelStake(bytes32 id) external nonReentrant {
        Allocation memory a = allocations[msg.sender][id];
        if (a.proposal == bytes32(0) || a.outstanding != 0) revert InvalidAllocation();
        delete allocations[msg.sender][id];
        agr.adjustStake(msg.sender,a.locked * 1000,false);
        emit Cancelled(msg.sender,id,a.proposal);
    }

    function _externalAmount(uint256 amount) private pure returns (uint256) {
        return Math.mulDiv(amount,EXTERNAL_BPS,10000); // rounding remains in vault
    }

    function deployStake(address holder,bytes32 id,address target,bytes32 terms,uint256 cap,uint256 deadline)
        external nonReentrant
    {
        if (depositsPaused) revert SaleClosed();
        if (!finalized || target == address(0) || target == address(this) || terms == bytes32(0)
            || block.timestamp >= deadline) revert InvalidAllocation();
        Allocation storage a = allocations[holder][id];
        bytes32 proposal = proposalHash(target,terms,cap,deadline);
        uint256 amount = _externalAmount(a.locked);
        if (a.proposal != proposal || a.outstanding != 0 || amount == 0 ||
            executed[proposal] + amount > cap || !dao.approved(proposal)) revert InvalidAllocation();
        a.outstanding = amount;
        executed[proposal] += amount;
        totalOutstanding += amount;
        paymentToken.safeTransfer(target,amount);
        emit Deployed(holder,id,proposal,target,amount);
    }

    /// Credit only new USDC actually returned to this order. No automatic recovery.
    function repay(address holder,bytes32 id,uint256 amount) external nonReentrant {
        Allocation storage a = allocations[holder][id];
        if (amount == 0 || amount > a.outstanding) revert InvalidAllocation();
        uint256 prior = paymentToken.balanceOf(address(this));
        paymentToken.safeTransferFrom(msg.sender,address(this),amount);
        if (paymentToken.balanceOf(address(this)) != prior + amount) revert InexactReceipt();
        a.outstanding -= amount;
        totalOutstanding -= amount;
        if (a.outstanding == 0) {
            agr.adjustStake(holder,a.locked * 1000,false);
            delete allocations[holder][id];
        }
        emit Repaid(holder,id,msg.sender,amount);
    }
}
