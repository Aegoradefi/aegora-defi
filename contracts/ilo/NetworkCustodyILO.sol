// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {SafeERC20, IERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import {DecemberOffering} from "../DecemberOffering.sol";
import {ILOMembership} from "../ILOMembership.sol";
import {PrincipalExitFee} from "../usdr/PrincipalExitFee.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {BotNetwork} from "../BotNetwork.sol";

/// @notice Only this sale can mint or retire its own receipts. AGR stays with the order holder.
contract CustodyILOAsset is ERC20 {
    address public immutable issuer;
    bool public immutable restricted;
    error Unauthorized();

    constructor(bool isAgr) ERC20(isAgr ? "Aegora ILO AGR" : "Aegora ILO USDR", isAgr ? "AGR" : "USDR") {
        issuer = msg.sender;
        restricted = isAgr;
    }

    function decimals() public view override returns (uint8) { return restricted ? 9 : 6; }

    function mint(address holder, uint256 amount) external {
        if (msg.sender != issuer) revert Unauthorized();
        _mint(holder, amount);
    }

    function settleBurn(address holder, uint256 amount) external {
        if (msg.sender != issuer) revert Unauthorized();
        _burn(holder, amount);
    }

    function _beforeTokenTransfer(address from, address to, uint256) internal view override {
        if (restricted && from != address(0) && to != address(0)) revert Unauthorized();
    }
}

/// @notice One independent custody-only ILO per network. No bridge or cross-chain settlement.
/// @dev Paid, caps, raised, reserve, fee and net use the raw payment token precision.
/// Principal, gross and daily limits always use USDR (6 decimals). AGR uses 9.
contract NetworkCustodyILO is ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant receiptVersion = 4;
    bool public constant custodyOnly = true;
    uint256 public constant EXTERNAL_BPS = 0;
    uint256 public immutable MIN_PER_CALL;
    uint256 public immutable MAX_PER_ADDRESS;
    uint256 public immutable HARD_CAP;
    uint256 public immutable paymentScale;
    bytes32 public immutable allocationHash;
    uint256 public constant endsAt = DecemberOffering.END;
    address public constant operator = 0x4697F6d7f01E04D2Ae066C3f8183415cAFe10D0C;
    address public constant revenueVault = PrincipalExitFee.REVENUE_WALLET;
    IERC20 public immutable paymentToken;
    ILOMembership public immutable membershipRegistry;
    CustodyILOAsset public immutable usdr;
    CustodyILOAsset public immutable agr;

    struct Position {
        uint256 principal; // issued USDR only
        uint256 issued;    // direct AGR, 9 decimals
        uint256 redeemed;
        uint256 day;
        uint256 today;
        uint256 feeCredit;
    }

    uint256 public startsAt;
    bool public finalized;
    bool public depositsPaused;
    uint256 public totalRaised;
    uint256 public commonReserve;
    uint256 public outstandingPrincipal;
    mapping(address => uint256) public contributed;
    mapping(address => mapping(bytes32 => Position)) public positions;

    error InvalidConfiguration();
    error SaleClosed();
    error InvalidOrder();
    error MembershipRequired();
    error InexactReceipt();
    error InvalidExit();
    event Opened(uint256 start, uint256 end, uint256 cap);
    event DepositsPaused(address indexed by);
    event DepositsResumed(address indexed by);
    event ILOIssued(address indexed holder, bytes32 indexed id, uint256 paid, uint256 usdrOut, uint256 agrOut, uint256 reserve);
    event Finalized(uint256 principal, uint256 reserve);
    event ILOExited(address indexed holder, bytes32 indexed id, uint256 gross, uint256 burned, uint256 fee, uint256 net);

    /// @param network Expected chain, checked even though the asset pair is pinned.
    /// @param caps Whole payment tokens in fixed order [BOT, BNB, POL]. No reallocation.
    /// @param walletCaps Same order. Check allocationHash across all three deployments before opening.
    constructor(uint256 network, uint256[3] memory caps, uint256[3] memory walletCaps) {
        if (msg.sender != operator || network != block.chainid || block.timestamp >= endsAt)
            revert InvalidConfiguration();
        uint256 index;
        if (network == BotNetwork.CHAIN_ID) {
            paymentToken = IERC20(BotNetwork.USDT);
            membershipRegistry = ILOMembership(0x34b7b11AD27DDb2d0d0913838B6CBC974Ef65DF2);
        } else if (network == 56) {
            index = 1;
            paymentToken = IERC20(0x55d398326f99059fF775485246999027B3197955);
            // No shared state or implicit membership imported from BOT or Polygon.
            membershipRegistry = new ILOMembership();
        } else if (network == 137) {
            index = 2;
            paymentToken = IERC20(0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359);
            membershipRegistry = ILOMembership(0xa102E3fdD64c88765A77F3a6B5DF20eef4a1512d);
        } else revert InvalidConfiguration();

        uint8 precision = network == 56 ? 18 : 6;
        if (IERC20Metadata(address(paymentToken)).decimals() != precision ||
            membershipRegistry.rootReferrer() != 0xfba46849FF30982b7cF1747780f4B13669f122Cb)
            revert InvalidConfiguration();
        (uint256 level, address parent) = membershipRegistry.members(membershipRegistry.rootReferrer());
        if (level != 1 || parent != address(0)) revert InvalidConfiguration();

        uint256 total;
        uint256 walletTotal;
        for (uint256 i; i < 3; ++i) {
            if (walletCaps[i] < 100 || walletCaps[i] > caps[i]) revert InvalidConfiguration();
            total += caps[i];
            walletTotal += walletCaps[i];
        }
        if (total > 200_000 || walletTotal > 50_000) revert InvalidConfiguration();
        allocationHash = keccak256(abi.encode(caps, walletCaps));
        uint256 unit = 10 ** uint256(precision);
        paymentScale = unit / 1e6;
        MIN_PER_CALL = 100 * unit;
        MAX_PER_ADDRESS = walletCaps[index] * unit;
        HARD_CAP = caps[index] * unit;
        usdr = new CustodyILOAsset(false);
        agr = new CustodyILOAsset(true);
    }

    // Each activation must name the allocation reviewed for all three chains.
    // No contract on one chain can attest to the operational status of the others.
    function activate(bytes32 expectedAllocationHash) external {
        if (msg.sender != operator || startsAt != 0 || block.timestamp < DecemberOffering.START ||
            block.timestamp >= endsAt || expectedAllocationHash != allocationHash) revert SaleClosed();
        startsAt = block.timestamp;
        emit Opened(startsAt, endsAt, HARD_CAP);
    }

    function pauseDeposits() external {
        if (msg.sender != operator || startsAt == 0 || depositsPaused || finalized) revert SaleClosed();
        depositsPaused = true;
        emit DepositsPaused(msg.sender);
    }

    function resumeDeposits() external {
        if (msg.sender != operator || !depositsPaused || finalized || block.timestamp >= endsAt) revert SaleClosed();
        depositsPaused = false;
        emit DepositsResumed(msg.sender);
    }

    function subscriptionReady() public view returns (bool) {
        return startsAt != 0 && !depositsPaused && !finalized &&
            block.timestamp < endsAt && totalRaised + MIN_PER_CALL <= HARD_CAP;
    }

    /// @dev All deposits use whole payment tokens. Round AGR once at its smallest unit.
    function quote(uint256 paid) public view returns (uint256 usdrOut, uint256 agrOut) {
        if (paid < MIN_PER_CALL || paid > MAX_PER_ADDRESS || paid % (paymentScale * 1e6) != 0) revert InvalidOrder();
        uint256 face = paid / paymentScale;
        return (face - face / 10, Math.mulDiv(face, 20e9, 120e6));
    }

    /// @notice Two tabs seeing the same balance must use the same order, even for different amounts.
    function nextOrderId(address holder) public view returns (bytes32) {
        return keccak256(abi.encode(block.chainid, address(this), holder, contributed[holder]));
    }

    function usedOrder(address holder, bytes32 id) public view returns (bool) {
        return positions[holder][id].principal != 0;
    }

    /// @notice Attribution only. No personal right to withdraw this amount.
    function reserveOf(address holder, bytes32 id) external view returns (uint256) {
        return positions[holder][id].principal / 9 * paymentScale;
    }

    function subscribe(bytes32 id, uint256 paid) external nonReentrant {
        if (!subscriptionReady()) revert SaleClosed();
        if (id != nextOrderId(msg.sender) || usedOrder(msg.sender, id) ||
            paid > MAX_PER_ADDRESS - contributed[msg.sender] || paid > HARD_CAP - totalRaised) revert InvalidOrder();
        (uint256 stable, uint256 units) = quote(paid);
        (uint256 level,) = membershipRegistry.members(msg.sender);
        if (level == 0) revert MembershipRequired();

        uint256 beforeBalance = paymentToken.balanceOf(address(this));
        uint256 reserve = paid - stable * paymentScale;
        positions[msg.sender][id] = Position(stable, units, 0, 0, 0, 0);
        contributed[msg.sender] += paid;
        totalRaised += paid;
        outstandingPrincipal += stable;
        commonReserve += reserve;
        uint256 payerBefore = paymentToken.balanceOf(msg.sender);
        paymentToken.safeTransferFrom(msg.sender, address(this), paid);
        if (paymentToken.balanceOf(address(this)) != beforeBalance + paid || beforeBalance + paid < totalRaised ||
            paymentToken.balanceOf(msg.sender) + paid != payerBefore)
            revert InexactReceipt();
        usdr.mint(msg.sender, stable);
        agr.mint(msg.sender, units);
        emit ILOIssued(msg.sender, id, paid, stable, units, reserve);
    }

    function finalize() external nonReentrant {
        if (startsAt == 0 || finalized || (block.timestamp < endsAt && totalRaised + MIN_PER_CALL <= HARD_CAP))
            revert SaleClosed();
        if (paymentToken.balanceOf(address(this)) < totalRaised) revert InexactReceipt();
        finalized = true;
        emit Finalized(outstandingPrincipal, commonReserve);
    }

    function vaultBalance(address holder, bytes32 id) public view returns (uint256) {
        Position storage p = positions[holder][id];
        return p.principal - p.redeemed;
    }

    function burnQuote(address holder, bytes32 id, uint256 gross) public view returns (uint256) {
        Position storage p = positions[holder][id];
        if (gross == 0 || gross > p.principal - p.redeemed) revert InvalidExit();
        return Math.mulDiv(p.issued, p.redeemed + gross, p.principal)
             - Math.mulDiv(p.issued, p.redeemed, p.principal);
    }

    // Same 1% UTC daily gross limit and cumulative 5% fee as custody-only V2.
    function orderGrossLimit(address holder, bytes32 id) public view returns (uint256) {
        if (!finalized) return 0;
        Position storage p = positions[holder][id];
        uint256 used = p.day == block.timestamp / 1 days ? p.today : 0;
        return Math.min(p.principal - p.redeemed, p.principal / 100 - used);
    }

    function withdraw(bytes32 id, uint256 gross, uint256 minNet) external nonReentrant {
        if (!finalized) revert SaleClosed();
        if (gross > orderGrossLimit(msg.sender, id)) revert InvalidExit();
        Position storage p = positions[msg.sender][id];
        uint256 burn = burnQuote(msg.sender, id, gross);
        (uint256 fee, uint256 credit) = PrincipalExitFee.quote(gross, 0, p.feeCredit);
        uint256 net = (gross - fee) * paymentScale;
        fee *= paymentScale;
        if (net == 0 || net < minNet) revert InvalidExit();
        uint256 day = block.timestamp / 1 days;
        p.today = (p.day == day ? p.today : 0) + gross;
        p.day = day;
        p.feeCredit = credit;
        p.redeemed += gross;
        outstandingPrincipal -= gross;
        usdr.settleBurn(msg.sender, gross);
        agr.settleBurn(msg.sender, burn);
        uint256 beforeBalance = paymentToken.balanceOf(address(this));
        _pay(msg.sender, net);
        if (fee > 0) _pay(revenueVault, fee);
        uint256 afterBalance = paymentToken.balanceOf(address(this));
        if (afterBalance + net + fee != beforeBalance || afterBalance < outstandingPrincipal * paymentScale + commonReserve)
            revert InexactReceipt();
        emit ILOExited(msg.sender, id, gross, burn, fee, net);
    }

    function _pay(address recipient, uint256 amount) private {
        uint256 beforeBalance = paymentToken.balanceOf(recipient);
        paymentToken.safeTransfer(recipient, amount);
        if (paymentToken.balanceOf(recipient) != beforeBalance + amount) revert InexactReceipt();
    }
}
