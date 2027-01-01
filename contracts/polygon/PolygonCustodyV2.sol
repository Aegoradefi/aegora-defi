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

/// @notice Irreversible custody-only V2. No DAO, external deployment, migration,
/// proxy, arbitrary call, rescue, stake, delegated withdrawal or approval path.
/// Only the order owner can redeem USDC after settlement, with fixed exit fee.
/// A future DAO product requires a separate contract and a separate user decision.
contract PolygonCustodyV2 is ReentrancyGuard {
    using SafeERC20 for IERC20;
    uint256 public constant receiptVersion = 2;
    address public constant operator = 0x4697F6d7f01E04D2Ae066C3f8183415cAFe10D0C;
    bool public constant custodyOnly = true;
    uint256 public constant EXTERNAL_BPS = 0;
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
    event Opened(uint256 start, uint256 end, uint256 cap);
    event DepositsPaused(address indexed operator);
    event DepositsResumed(address indexed operator);
    event Finalized(uint256 held);
    constructor(uint256 cap) {
        if (block.chainid != 137 || msg.sender != operator || cap < MIN_PER_CALL || cap > 200_000e6 || cap % 1e6 != 0 ||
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

    /// @notice Suspend new deposits without blocking settlement or existing exits.
    function pauseDeposits() external {
        if (msg.sender != operator || startsAt == 0 || depositsPaused) revert SaleClosed();
        depositsPaused = true;
        emit DepositsPaused(msg.sender);
    }

    /// @notice Resuming never extends the sale or resets limits.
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

    function _subscribe(bytes32 id,uint256 paid) private {
        if (!subscriptionReady()) revert SaleClosed();
        if (id == bytes32(0) || usedOrder[msg.sender][id] || paid < MIN_PER_CALL || paid % 1e6 != 0 ||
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

    /// @notice All outstanding principal stays in this contract until redemption.
    function vaultBalance(address holder,bytes32 id) public view returns (uint256) {
        Position storage p = positions[holder][id];
        return p.principal - p.redeemed;
    }

    /// @notice Gross limit before checking the member's transferable USDR balance.

    function orderGrossLimit(address holder,bytes32 id) external view returns (uint256) {
        if (!finalized) return 0;
        Position storage p = positions[holder][id];
        uint256 remaining = p.principal - p.redeemed;
        uint256 used = p.day == block.timestamp / 1 days ? p.today : 0;
        uint256 gross = Math.min(vaultBalance(holder,id),p.principal / 100 - used);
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
        if (gross > vaultBalance(msg.sender,id)) revert InvalidExit();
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

}
