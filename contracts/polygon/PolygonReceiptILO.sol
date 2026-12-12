// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC20Burnable, ERC20} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {SafeERC20, IERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import {DecemberOffering} from "../DecemberOffering.sol";
import {ILOMembership} from "../ILOMembership.sol";
import {ILOGsAGR} from "../ILOGsAGR.sol";
import {ReceiptAllocation} from "../ReceiptAllocation.sol";

/// @notice Polygon-only assets. No proxy, transferable mint role or bridge.
contract PolygonIssuedAsset is ERC20Burnable {
    address public immutable issuer;
    uint8 private immutable precision;
    error Unauthorized();

    constructor(string memory name_, string memory symbol_, uint8 decimals_) ERC20(name_,symbol_) {
        if (block.chainid != 137) revert Unauthorized();
        issuer = msg.sender;
        precision = decimals_;
    }

    function decimals() public view override returns (uint8) { return precision; }
    function mint(address recipient, uint256 amount) external {
        if (msg.sender != issuer) revert Unauthorized();
        _mint(recipient, amount);
    }
}

/// @notice Native USDC stays on Polygon. One escrow is the spender, sale and settlement.
/// Deployment alone does not open subscriptions. No asset transfer to or from BOT.
contract PolygonReceiptILO is ReentrancyGuard {
    using SafeERC20 for IERC20;
    uint256 public constant receiptVersion = 1;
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
    uint256 public constant usdcPerLot = DecemberOffering.ILO_PRICE;
    uint256 public constant gsAgrPerLot = ReceiptAllocation.BOT_ILO_AGR_PER_LOT;

    PolygonIssuedAsset public immutable usdr;
    PolygonIssuedAsset public immutable agr;
    ILOGsAGR public immutable gsAGR;
    uint256 public startsAt;
    bool public finalized;
    uint256 public totalRaised;
    uint256 public referralReserve;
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
    event ReceiptSubscriptionIssued(address indexed buyer, bytes32 indexed orderId,
        uint256 paid, uint256 usdrOut, uint256 gsAgrOut);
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
        usdr = new PolygonIssuedAsset("Aegora USDR","USDR",6);
        agr = new PolygonIssuedAsset("Aegora","AGR",9);
        gsAGR = new ILOGsAGR(address(agr),address(this),treasury);
    }

    function activate() external {
        if (msg.sender != operator || startsAt != 0 || block.timestamp >= endsAt) revert SaleClosed();
        startsAt = block.timestamp;
        emit Opened(startsAt,endsAt,HARD_CAP);
    }

    function subscriptionReady() public view returns (bool) {
        return startsAt != 0 && !finalized && block.timestamp < endsAt && totalRaised + MIN_PER_CALL <= HARD_CAP;
    }

    function quote(uint256 paid) public pure returns (uint256 usdrOut, uint256 gsAgrOut) {
        (uint256 budget,,) = ReceiptAllocation.split(paid);
        return (paid - budget, Math.mulDiv(paid,gsAgrPerLot,usdcPerLot));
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
        (uint256 stable,uint256 backing) = quote(paid);
        uint256 priorBacking = agr.balanceOf(address(gsAGR));
        uint256 priorReceipt = gsAGR.balanceOf(msg.sender);
        usdr.mint(msg.sender,stable);
        agr.mint(address(this),backing);
        IERC20(address(agr)).forceApprove(address(gsAGR),backing);
        gsAGR.issueBacked(msg.sender,backing);
        if (gsAGR.balanceOf(msg.sender) != priorReceipt + backing ||
            agr.balanceOf(address(gsAGR)) != priorBacking + backing ||
            agr.allowance(address(this),address(gsAGR)) != 0) revert InexactReceipt();
        emit Subscribed(msg.sender,id,parent,paid,backing,0);
        emit ReceiptSubscriptionIssued(msg.sender,id,paid,stable,backing);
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
        (uint256 budget,uint256 operating,uint256 reserve) = ReceiptAllocation.split(totalRaised);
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
