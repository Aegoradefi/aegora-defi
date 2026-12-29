// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {SafeERC20, IERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import {DecemberOffering} from "../DecemberOffering.sol";
import {ILOMembership} from "../ILOMembership.sol";
import {PrincipalExitFee} from "../usdr/PrincipalExitFee.sol";
import {PrincipalAssetV2} from "./PolygonPrincipalV2.sol";

/// @notice Separate Polygon ILO. V1 receipts and ordinary V2 assets are never accepted.
/// 120 native USDC -> 108 USDR and 20 AGR to the holder. The other 12 USDC
/// remains in this contract with no individual claim or external spending path.
contract PolygonCustodyILO is ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant receiptVersion = 3;
    bool public constant custodyOnly = true;
    uint256 public constant EXTERNAL_BPS = 0;
    uint256 public constant MIN_PER_CALL = 100e6;
    uint256 public constant MAX_PER_ADDRESS = 50_000e6;
    uint256 public constant endsAt = DecemberOffering.END;
    address public constant operator = 0x4697F6d7f01E04D2Ae066C3f8183415cAFe10D0C;
    address public constant revenueVault = PrincipalExitFee.REVENUE_WALLET;
    IERC20 public constant paymentToken = IERC20(0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359);
    ILOMembership public constant membershipRegistry = ILOMembership(0xa102E3fdD64c88765A77F3a6B5DF20eef4a1512d);
    uint256 public immutable HARD_CAP;
    PrincipalAssetV2 public immutable usdr;
    PrincipalAssetV2 public immutable agr;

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

    constructor(uint256 cap) {
        if (block.chainid != 137 || msg.sender != operator || block.timestamp >= endsAt ||
            cap < MIN_PER_CALL || cap > 200_000e6 || cap % 1e6 != 0 ||
            IERC20Metadata(address(paymentToken)).decimals() != 6 ||
            membershipRegistry.rootReferrer() != 0xfba46849FF30982b7cF1747780f4B13669f122Cb)
            revert InvalidConfiguration();
        (uint256 level, address parent) = membershipRegistry.members(membershipRegistry.rootReferrer());
        if (level != 1 || parent != address(0)) revert InvalidConfiguration();
        HARD_CAP = cap;
        usdr = new PrincipalAssetV2("Aegora Polygon ILO USDR", "USDR", 6, false);
        agr = new PrincipalAssetV2("Aegora Polygon ILO AGR", "AGR", 9, true);
    }

    function activate() external {
        if (msg.sender != operator || startsAt != 0 || block.timestamp >= endsAt) revert SaleClosed();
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

    /// @dev All deposits use whole USDC. Round AGR once at its smallest unit.
    function quote(uint256 paid) public pure returns (uint256 usdrOut, uint256 agrOut) {
        if (paid < MIN_PER_CALL || paid > MAX_PER_ADDRESS || paid % 1e6 != 0) revert InvalidOrder();
        return (paid - paid / 10, Math.mulDiv(paid, 20e9, 120e6));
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
        return positions[holder][id].principal / 9;
    }

    function subscribe(bytes32 id, uint256 paid) external nonReentrant {
        if (!subscriptionReady()) revert SaleClosed();
        if (id != nextOrderId(msg.sender) || usedOrder(msg.sender, id) ||
            paid > MAX_PER_ADDRESS - contributed[msg.sender] || paid > HARD_CAP - totalRaised) revert InvalidOrder();
        (uint256 stable, uint256 units) = quote(paid);
        (uint256 level,) = membershipRegistry.members(msg.sender);
        if (level == 0) revert MembershipRequired();

        uint256 beforeBalance = paymentToken.balanceOf(address(this));
        uint256 reserve = paid - stable;
        positions[msg.sender][id] = Position(stable, units, 0, 0, 0, 0);
        contributed[msg.sender] += paid;
        totalRaised += paid;
        outstandingPrincipal += stable;
        commonReserve += reserve;
        paymentToken.safeTransferFrom(msg.sender, address(this), paid);
        if (paymentToken.balanceOf(address(this)) != beforeBalance + paid || beforeBalance + paid < totalRaised)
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
        uint256 net = gross - fee;
        if (net == 0 || net < minNet) revert InvalidExit();
        uint256 day = block.timestamp / 1 days;
        p.today = (p.day == day ? p.today : 0) + gross;
        p.day = day;
        p.feeCredit = credit;
        p.redeemed += gross;
        outstandingPrincipal -= gross;
        usdr.settleBurn(msg.sender, gross);
        agr.settleBurn(msg.sender, burn);
        paymentToken.safeTransfer(msg.sender, net);
        if (fee > 0) paymentToken.safeTransfer(revenueVault, fee);
        if (paymentToken.balanceOf(address(this)) < outstandingPrincipal + commonReserve) revert InexactReceipt();
        emit ILOExited(msg.sender, id, gross, burn, fee, net);
    }
}
