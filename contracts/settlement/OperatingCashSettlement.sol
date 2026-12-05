// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {BotNetwork} from "../BotNetwork.sol";
import {DecemberOffering} from "../DecemberOffering.sol";
import {PrincipalExitFee} from "../usdr/PrincipalExitFee.sol";

/// @notice Clears confirmed BOT USDT interest against the operator's attested monthly liabilities.
contract OperatingCashSettlement is ReentrancyGuard {
    using SafeERC20 for IERC20;
    IERC20 public constant asset = IERC20(BotNetwork.USDT);
    address public constant operator = 0x4697F6d7f01E04D2Ae066C3f8183415cAFe10D0C;
    address public constant operating = 0x1fb7376BE2fCf9c02D4F59f6A8f46D023ba66489;
    address public constant revenue = PrincipalExitFee.REVENUE_WALLET;
    address public constant treasury = DecemberOffering.TREASURY;
    uint256 public constant PERIOD = 30 days;
    uint64 public immutable firstStart;
    address public immutable payout;
    uint256 public nextClose;

    struct Month {
        uint256 interest;
        uint256 due;
        uint256 revenueUsed;
        uint256 treasuryUsed;
        uint256 surplusSent;
        uint256 outstanding;
        bytes32 statement;
    }
    mapping(uint256 => Month) public months;
    struct Shortfall { uint256 period; uint256 amount; uint256 blockNumber; }
    Shortfall[] public alerts;
    uint256 private lastCashGap;
    function alertCount() external view returns (uint256) { return alerts.length; }
    event TreasuryShortfall(uint256 indexed index, uint256 indexed period, uint256 amount);
    error InvalidSettlement();
    event InterestReceived(uint256 indexed period, uint256 amount);
    event Closed(uint256 indexed period, bytes32 indexed statement, uint256 accruedStatic, uint256 matchingSubsidy, uint256 otherDue);
    event Reconciled(uint256 indexed period, uint256 surplusSent, uint256 revenueUsed, uint256 treasuryUsed, uint256 outstanding);

    constructor(address payout_, uint64 firstStart_) {
        BotNetwork.requireBot();
        if (msg.sender != operator || firstStart_ == 0 || IERC20Metadata(address(asset)).decimals() != 6 ||
            payout_ == address(0) || payout_ == address(this) || payout_ == operating ||
            payout_ == revenue || payout_ == treasury || payout_ == address(asset)) revert InvalidSettlement();
        firstStart = firstStart_;
        payout = payout_;
    }

    /// @dev The operating wallet explicitly earmarks each interest receipt. Unsolicited transfers are excluded.
    function fundInterest(uint256 period, uint256 amount) external nonReentrant {
        if (msg.sender != operating || amount == 0 || block.timestamp < firstStart ||
            period < nextClose || period > (block.timestamp-firstStart)/PERIOD) revert InvalidSettlement();
        _move(operating, address(this), amount);
        months[period].interest += amount;
        emit InterestReceived(period, amount);
    }

    /// @dev Matching deposits and user principal are outside this account. Amounts are six-decimal USDT.
    function close(uint256 period, uint256 accruedStatic, uint256 matchingSubsidy, uint256 otherDue, bytes32 statement) external nonReentrant {
        if (msg.sender != operator || period != nextClose || statement == bytes32(0) ||
            block.timestamp < uint256(firstStart) + (period+1)*PERIOD || matchingSubsidy > accruedStatic ||
            (period > 0 && months[period-1].outstanding != 0)) revert InvalidSettlement();
        Month storage m = months[period];
        m.statement = statement;
        m.due = accruedStatic + matchingSubsidy + otherDue;
        nextClose++;
        uint256 applied = Math.min(m.interest, m.due);
        _move(address(this), payout, applied);
        m.surplusSent = m.interest - applied;
        _move(address(this), revenue, m.surplusSent);
        m.outstanding = m.due - applied;
        emit Closed(period, statement, accruedStatic, matchingSubsidy, otherDue);
        _cover(period, m);
    }

    /// @notice Retry the remaining liability after a top-up or approval. Settled portions are never drawn again.
    function retry(uint256 period) external nonReentrant {
        Month storage m = months[period];
        if (period >= nextClose || m.outstanding == 0) revert InvalidSettlement();
        _cover(period, m);
    }

    function _cover(uint256 period, Month storage m) private {
        uint256 fromRevenue = _draw(revenue, m.outstanding);
        uint256 fromTreasury = _draw(treasury, m.outstanding - fromRevenue);
        m.revenueUsed += fromRevenue;
        m.treasuryUsed += fromTreasury;
        m.outstanding -= fromRevenue + fromTreasury;
        // A missing token allowance is an operational issue; only a true balance shortage is archived.
        uint256 gap = m.outstanding;
        if (gap != 0) {
            gap -= Math.min(gap, asset.balanceOf(revenue));
            gap -= Math.min(gap, asset.balanceOf(treasury));
        }
        if (gap != 0 && gap != lastCashGap) {
            emit TreasuryShortfall(alerts.length, period, gap);
            alerts.push(Shortfall(period, gap, block.number));
        }
        lastCashGap = gap;
        emit Reconciled(period, m.surplusSent, m.revenueUsed, m.treasuryUsed, m.outstanding);
    }

    function _draw(address wallet, uint256 needed) private returns (uint256 amount) {
        if (needed == 0) return 0;
        amount = Math.min(needed, Math.min(asset.balanceOf(wallet), asset.allowance(wallet, address(this))));
        _move(wallet, payout, amount);
    }

    function _move(address from, address to, uint256 amount) private {
        if (amount == 0) return;
        uint256 beforeBalance = asset.balanceOf(to);
        if (from == address(this)) asset.safeTransfer(to, amount);
        else asset.safeTransferFrom(from, to, amount);
        if (asset.balanceOf(to) != beforeBalance + amount) revert InvalidSettlement();
    }
}
