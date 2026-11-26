// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {BotSettlement} from "../settlement/BotSettlement.sol";
import {DecemberOffering} from "../DecemberOffering.sol";
import {OfferingCalendar} from "./OfferingCalendar.sol";
import {TermGsAGR, ParticipationVotes} from "./ParticipationTokens.sol";

/// @notice BOT settlement edition with paid ILO receipts and reserve-funded 30-day staking.
contract RevenueProgram is BotSettlement {
    using SafeERC20 for IERC20;

    uint256 public constant OPEN_USDT = 60_000e6;
    uint256 public constant MARKET_TARGET = 120_000e6;
    uint256 public constant STAKE_TARGET = 10_000e9;
    uint256 public constant MIN_ILO = 100e6;
    uint256 public constant TERM = 30 days;
    uint256 public constant EXIT_FEE_BPS = 500;
    uint256 private constant BPS = 10_000;

    TermGsAGR public immutable gsAGR = new TermGsAGR();
    ParticipationVotes public immutable voting = new ParticipationVotes();

    struct Lot { uint256 amount; uint256 unlockAt; }
    struct Stake { uint256 principal; uint256 reward; uint256 unlockAt; }
    mapping(address => Lot[]) private lots;
    mapping(address => Stake[]) private stakes;
    mapping(uint256 => uint256) public paidByUtcDay;
    uint256 public totalILO;
    uint256 public activePrincipal;
    uint256 public freeRewards;
    uint256 public reservedRewards;

    error Closed();
    error StaleQuote();
    error RewardShortfall();
    error LockedOrClaimed();

    event Subscribed(address indexed account, uint256 indexed id, uint8 stage, uint256 paid, uint256 units, uint256 unlockAt);
    event Converted(address indexed account, uint256 indexed id, uint256 agrOut);
    event RewardsFunded(address indexed account, uint256 amount);
    event Staked(address indexed account, uint256 indexed id, uint256 principal, uint256 reward, uint256 rateBps, uint256 unlockAt);
    event Withdrawn(address indexed account, uint256 indexed id, uint256 principal, uint256 fee, uint256 reward);

    function stage() public view returns (uint8) { return OfferingCalendar.stage(block.timestamp); }
    function stageBoundary(uint256 index) external pure returns (uint256) { return OfferingCalendar.boundary(index); }
    function stakingOpen() public view returns (bool) {
        return totalILO >= OPEN_USDT || block.timestamp >= OfferingCalendar.boundary(2);
    }
    function lotCount(address who) external view returns (uint256) { return lots[who].length; }
    function stakeCount(address who) external view returns (uint256) { return stakes[who].length; }
    function lotAt(address who, uint256 id) external view returns (Lot memory) { return lots[who][id]; }
    function stakeAt(address who, uint256 id) external view returns (Stake memory) { return stakes[who][id]; }

    function _receiveUSDT(uint256 amount) private {
        if (amount == 0) revert InvalidAmount();
        uint256 beforeBalance = USDT.balanceOf(treasury);
        USDT.safeTransferFrom(msg.sender, treasury, amount);
        if (USDT.balanceOf(treasury) != beforeBalance + amount) revert InexactReceipt();
        paidByUtcDay[block.timestamp / 1 days] += amount;
    }

    function subscribe(uint256 paid, uint8 expectedStage, uint256 expectedId) external nonReentrant {
        uint8 current = stage();
        if (current == 0) revert Closed();
        if (expectedStage != current || expectedId != lots[msg.sender].length) revert StaleQuote();
        if (paid < MIN_ILO) revert InvalidAmount();
        _receiveUSDT(paid);
        totalILO += paid;
        uint256 units = Math.mulDiv(paid, (11 - uint256(current)) * 1e9, DecemberOffering.USDT_PER_AGR);
        uint256 unlockAt = OfferingCalendar.maturity(block.timestamp);
        uint256 id = lots[msg.sender].length;
        lots[msg.sender].push(Lot(units, unlockAt));
        gsAGR.issue(msg.sender, units);
        voting.record(msg.sender, paid, current == 10);
        emit Subscribed(msg.sender, id, current, paid, units, unlockAt);
    }

    function claimILO(uint256 id) external nonReentrant {
        Lot storage lot = lots[msg.sender][id];
        uint256 amount = lot.amount;
        if (amount == 0 || block.timestamp < lot.unlockAt) revert LockedOrClaimed();
        lot.amount = 0;
        gsAGR.settle(msg.sender, amount);
        agr.mint(msg.sender, amount);
        emit Converted(msg.sender, id, amount);
    }

    /// @notice Prior 30 complete UTC days of USDT purchases through subscribe/buyAndStake.
    function marketVolume() public view returns (uint256 volume) {
        uint256 today = block.timestamp / 1 days;
        for (uint256 i = 1; i <= 30; ++i) volume += paidByUtcDay[today - i];
    }

    /// @notice Current stake exposure and observed paid volume both have to grow to reach 32%.
    function stakeQuote(uint256 amount) public view returns (uint256 rateBps, uint256 reward) {
        uint256 useBps = Math.min(activePrincipal + amount, STAKE_TARGET) * BPS / STAKE_TARGET;
        uint256 salesBps = Math.min(marketVolume(), MARKET_TARGET) * BPS / MARKET_TARGET;
        rateBps = 400 + 2800 * Math.min(useBps, salesBps) / BPS;
        reward = Math.mulDiv(amount, rateBps, BPS);
    }

    function fundRewards(uint256 amount) external nonReentrant {
        if (amount == 0) revert InvalidAmount();
        IERC20(address(agr)).safeTransferFrom(msg.sender, address(this), amount);
        freeRewards += amount;
        emit RewardsFunded(msg.sender, amount);
    }

    function stakeAGR(uint256 amount, uint256 minRateBps, uint256 expectedId) external nonReentrant {
        if (!stakingOpen()) revert Closed();
        IERC20(address(agr)).safeTransferFrom(msg.sender, address(this), amount);
        _bookStake(amount, minRateBps, expectedId);
    }

    function buyAndStake(uint256 paid, uint256 minRateBps, uint256 expectedId) external nonReentrant {
        if (!stakingOpen()) revert Closed();
        _receiveUSDT(paid);
        uint256 amount = quote(paid);
        agr.mint(address(this), amount);
        _bookStake(amount, minRateBps, expectedId);
    }

    function _bookStake(uint256 amount, uint256 minRateBps, uint256 expectedId) private {
        if (expectedId != stakes[msg.sender].length) revert StaleQuote();
        (uint256 rateBps, uint256 reward) = stakeQuote(amount);
        if (reward == 0) revert InvalidAmount();
        if (rateBps < minRateBps) revert StaleQuote();
        if (reward > freeRewards) revert RewardShortfall();
        freeRewards -= reward;
        reservedRewards += reward;
        activePrincipal += amount;
        uint256 id = stakes[msg.sender].length;
        uint256 unlockAt = block.timestamp + TERM;
        stakes[msg.sender].push(Stake(amount, reward, unlockAt));
        emit Staked(msg.sender, id, amount, reward, rateBps, unlockAt);
    }

    function withdraw(uint256 id) external nonReentrant {
        Stake storage position = stakes[msg.sender][id];
        uint256 principal = position.principal;
        if (principal == 0 || block.timestamp < position.unlockAt) revert LockedOrClaimed();
        uint256 reward = position.reward;
        position.principal = 0;
        position.reward = 0;
        activePrincipal -= principal;
        reservedRewards -= reward;
        uint256 fee = principal * EXIT_FEE_BPS / BPS;
        IERC20 asset = IERC20(address(agr));
        asset.safeTransfer(treasury, fee);
        asset.safeTransfer(msg.sender, principal - fee + reward);
        emit Withdrawn(msg.sender, id, principal, fee, reward);
    }
}
