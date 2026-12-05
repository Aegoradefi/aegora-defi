// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {IERC20, SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import {BotNetwork} from "../BotNetwork.sol";
import {IUSDREpochTerms} from "./USDREpochTerms.sol";

interface IWithdrawalBurnable {
    function burnFrom(address account, uint256 amount) external;
}

/// @notice A local, fully collateralized USDR token and optional USDR deposit positions.
contract USDRVault is ERC20, ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant EPOCH = 8 hours;
    uint256 public constant FIXED_BPS = 10;
    uint256 public constant EXIT_FEE_BPS = 1000;
    uint256 public constant BPS = 10000;
    uint256 public constant BATCH = 32;
    uint256 private constant AGR_UNIT = 1e9;
    address private constant POLYGON_USDC = 0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359;

    IERC20 public immutable collateral;
    IERC20 public immutable agr;
    IUSDREpochTerms public immutable terms;
    address public immutable feeRecipient;

    struct Change { uint256 period; uint256 principal; }
    struct Position {
        address owner;
        uint64 opened;
        uint256 deposited;
        uint256 principal;
        uint256 closedPeriod;
        uint256 nextPeriod;
        uint256 changeIndex;
        uint256 earned;
    }
    uint256 public positionCount;
    mapping(uint256 => Position) public positions;
    mapping(uint256 => Change[]) private history;
    mapping(address => uint256[]) private owned;

    error InvalidAsset();
    error InvalidAmount();
    error NotHolder();
    error CheckpointRequired();
    error InsufficientRewardInventory();
    event Issued(address indexed holder, uint256 amount);
    event Redeemed(address indexed holder, uint256 amount);
    event RedemptionBurn(address indexed holder, uint256 usdr, uint256 agrBurned, uint256 price);
    event Staked(address indexed holder, uint256 indexed position, uint256 amount);
    event Withdrawn(uint256 indexed position, uint256 gross, uint256 fee, uint256 net);
    event Accrued(uint256 indexed position, uint256 throughPeriod, uint256 unclaimedAGR);
    event Claimed(uint256 indexed position, address indexed holder, uint256 amount);

    constructor(IERC20Metadata rewardToken, IUSDREpochTerms policy, address feeTo) ERC20("Aegora USDR", "USDR") {
        address stable;
        if (block.chainid == BotNetwork.CHAIN_ID) stable = BotNetwork.USDT;
        else if (block.chainid == 137) stable = POLYGON_USDC;
        else revert InvalidAsset();
        if (feeTo == address(0) || feeTo == address(this) || address(policy).code.length == 0 ||
            address(rewardToken) == stable || rewardToken.decimals() != 9 || IERC20Metadata(stable).decimals() != 6)
            revert InvalidAsset();
        collateral = IERC20(stable);
        agr = IERC20(address(rewardToken));
        feeRecipient = feeTo;
        terms = policy;
    }

    function decimals() public pure override returns (uint8) { return 6; }

    function issue(uint256 amount) external nonReentrant {
        if (amount == 0) revert InvalidAmount();
        uint256 previous = collateral.balanceOf(address(this));
        collateral.safeTransferFrom(msg.sender, address(this), amount);
        if (collateral.balanceOf(address(this)) - previous != amount) revert InvalidAmount();
        _mint(msg.sender, amount);
        emit Issued(msg.sender, amount);
    }

    /// @notice Price is micro-USDR per whole AGR. Round up to one AGR base unit.
    function redemptionQuote(uint256 amount) public view returns (uint256 burnAGR, uint256 price) {
        if (amount == 0) revert InvalidAmount();
        (, price) = terms.termsAt(block.timestamp);
        if (price == 0) revert InvalidAsset();
        burnAGR = Math.mulDiv(amount, AGR_UNIT, price, Math.Rounding.Up);
    }

    /// @notice Every external collateral exit burns both the USDR and its full AGR value.
    function redeem(uint256 amount, uint256 maxAGR) external nonReentrant {
        (uint256 burnAGR, uint256 price) = redemptionQuote(amount);
        if (burnAGR > maxAGR) revert InvalidAmount();
        _burn(msg.sender, amount);
        uint256 supplyBefore = agr.totalSupply();
        uint256 balanceBefore = agr.balanceOf(msg.sender);
        IWithdrawalBurnable(address(agr)).burnFrom(msg.sender, burnAGR);
        if (supplyBefore - agr.totalSupply() != burnAGR || balanceBefore - agr.balanceOf(msg.sender) != burnAGR)
            revert InvalidAsset();

        uint256 previous = collateral.balanceOf(msg.sender);
        collateral.safeTransfer(msg.sender, amount);
        if (collateral.balanceOf(msg.sender) - previous != amount) revert InvalidAmount();
        emit Redeemed(msg.sender, amount);
        emit RedemptionBurn(msg.sender, amount, burnAGR, price);
    }

    function positionCountOf(address holder) external view returns (uint256) { return owned[holder].length; }
    function positionAt(address holder, uint256 index) external view returns (uint256) { return owned[holder][index]; }

    function stake(uint256 amount) external returns (uint256 id) {
        if (amount == 0) revert InvalidAmount();
        _transfer(msg.sender, address(this), amount);
        id = ++positionCount;
        positions[id] = Position(msg.sender, uint64(block.timestamp), amount, amount, 0, 0, 0, 0);
        history[id].push(Change(0, amount));
        owned[msg.sender].push(id);
        emit Staked(msg.sender, id, amount);
    }

    function _completed(Position storage p) private view returns (uint256) {
        return p.principal == 0 ? p.closedPeriod : (block.timestamp - p.opened) / EPOCH;
    }

    function withdrawalQuote(uint256 id, uint256 amount) public view returns (uint256 fee, uint256 net) {
        Position storage p = positions[id];
        if (amount == 0 || amount > p.principal) revert InvalidAmount();
        uint256 previouslyWithdrawn = p.deposited - p.principal;
        // Cumulative upward rounding prevents avoiding the fee by splitting a withdrawal.
        fee = Math.mulDiv(previouslyWithdrawn + amount, EXIT_FEE_BPS, BPS, Math.Rounding.Up)
            - Math.mulDiv(previouslyWithdrawn, EXIT_FEE_BPS, BPS, Math.Rounding.Up);
        net = amount - fee;
    }

    /// @notice Exits require no oracle, AGR inventory or keeper. Finished epochs retain their basis.
    function withdraw(uint256 id, uint256 amount) external {
        Position storage p = positions[id];
        if (p.owner != msg.sender) revert NotHolder();
        (uint256 fee, uint256 net) = withdrawalQuote(id, amount);
        uint256 period = _completed(p);
        p.principal -= amount;
        if (p.principal == 0) p.closedPeriod = period;
        Change[] storage changes = history[id];
        if (changes[changes.length - 1].period == period) changes[changes.length - 1].principal = p.principal;
        else changes.push(Change(period, p.principal));
        _transfer(address(this), msg.sender, net);
        if (fee > 0) _transfer(address(this), feeRecipient, fee);
        emit Withdrawn(id, amount, fee, net);
    }

    function preview(uint256 id) public view returns (uint256 next, uint256 index, uint256 earned, uint256 completed) {
        Position storage p = positions[id];
        if (p.owner == address(0)) revert NotHolder();
        completed = _completed(p);
        next = p.nextPeriod;
        index = p.changeIndex;
        earned = p.earned;
        Change[] storage changes = history[id];
        uint256 end = Math.min(completed, next + BATCH);
        while (next < end) {
            if (index + 1 < changes.length && changes[index + 1].period <= next) ++index;
            (uint256 variableBps, uint256 price) = terms.termsAt(uint256(p.opened) + next * EPOCH);
            uint256 principalInAGR = Math.mulDiv(changes[index].principal, AGR_UNIT, price);
            earned += Math.mulDiv(principalInAGR + earned, FIXED_BPS + variableBps, BPS);
            ++next;
        }
    }

    function checkpoint(uint256 id) public {
        Position storage p = positions[id];
        (p.nextPeriod, p.changeIndex, p.earned,) = preview(id);
        emit Accrued(id, p.nextPeriod, p.earned);
    }

    function claim(uint256 id, uint256 amount) external nonReentrant {
        Position storage p = positions[id];
        if (p.owner != msg.sender) revert NotHolder();
        if (_completed(p) - p.nextPeriod > BATCH) revert CheckpointRequired();
        checkpoint(id);
        if (amount == 0 || amount > p.earned) revert InvalidAmount();
        if (agr.balanceOf(address(this)) < amount) revert InsufficientRewardInventory();
        p.earned -= amount;
        uint256 previous = agr.balanceOf(msg.sender);
        agr.safeTransfer(msg.sender, amount);
        if (agr.balanceOf(msg.sender) - previous != amount) revert InvalidAmount();
        emit Claimed(id, msg.sender, amount);
    }
}
