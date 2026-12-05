// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {USDRVault, IERC20Metadata, IERC20, SafeERC20, Math, IUSDREpochTerms} from "./USDRVault.sol";
import {FedRateBook} from "./FedRateBook.sol";

/// @dev The existing eight-hour vault cannot spend the term product's AGR inventory.
contract TermRewardInventory {
    using SafeERC20 for IERC20;
    address public immutable vault;
    IERC20 public immutable token;
    constructor(IERC20 asset) { vault = msg.sender; token = asset; }
    function pay(address account, uint256 amount) external {
        require(msg.sender == vault);
        token.safeTransfer(account, amount);
    }
}

contract AegoraYieldUSDR is USDRVault {
    uint256 private constant ANNUAL_DENOM = 365 days * 10_000;
    FedRateBook public immutable fed;
    TermRewardInventory public immutable inventory;
    uint256 public baseReserve;
    struct BalancePoint { uint64 time; uint192 balance; }
    struct Accrual { uint256 index; uint256 through; uint256 scaled; }
    mapping(address => BalancePoint[]) private balances;
    mapping(address => Accrual) private interest;
    mapping(address => uint256) public productPrincipal;
    struct Product {
        uint128 principal;
        uint64 last;
        uint64 maturity;
        uint128 openingPrincipal;
        uint16 durationDays;
        uint256 closedFixedAccrual;
        uint256 claimedValue;
    }
    mapping(address => Product[]) private products;
    event BaseFunded(address indexed from, uint256 amount);
    event BasePaid(address indexed account, uint256 amount);
    event ProductOpened(address indexed account, uint256 indexed id, uint16 durationDays, uint256 amount);
    event ProductReleased(address indexed account, uint256 indexed id, uint256 amount);
    event AGRPaid(address indexed account, uint256 indexed id, uint256 valueUSDR, uint256 amountAGR);

    constructor(IERC20Metadata rewardToken, IUSDREpochTerms policy, address feeTo, FedRateBook book)
        USDRVault(rewardToken, policy, feeTo) {
        if (address(book).code.length == 0) revert InvalidAsset();
        fed = book;
        inventory = new TermRewardInventory(IERC20(address(rewardToken)));
    }

    function _remember(address who) private {
        if (who == address(0) || who == address(this)) return;
        uint256 eligible = balanceOf(who) + productPrincipal[who];
        if (eligible > type(uint192).max) revert InvalidAmount();
        BalancePoint[] storage h = balances[who];
        if (h.length != 0) {
            BalancePoint storage prev = h[h.length-1];
            if (prev.balance == eligible) return;
            if (prev.time == block.timestamp) { prev.balance = uint192(eligible); return; }
        }
        h.push(BalancePoint(uint64(block.timestamp), uint192(eligible)));
    }

    function _afterTokenTransfer(address from, address to, uint256 amount) internal override {
        super._afterTokenTransfer(from, to, amount);
        if (amount != 0 && from != to) { _remember(from); _remember(to); }
    }

    /// @notice Catch up at most 64 wallet balance intervals per call. No feed read on token transfers.
    function basePreview(address who) public view returns (Accrual memory a, bool more) {
        a = interest[who];
        BalancePoint[] storage h = balances[who];
        uint256 limit = Math.min(block.timestamp, fed.nextDay() * 1 days);
        for (uint256 n; n < 64 && a.index < h.length; ++n) {
            BalancePoint storage p = h[a.index];
            uint256 start = Math.max(p.time, a.through);
            if (start >= limit) break;
            bool next = a.index + 1 < h.length && h[a.index+1].time <= limit;
            uint256 end = next ? h[a.index+1].time : limit;
            a.scaled += uint256(p.balance) * (fed.integral(end) - fed.integral(start));
            a.through = end;
            if (!next) break;
            ++a.index;
        }
        more = a.index < h.length && Math.max(h[a.index].time, a.through) < limit;
    }

    function fundBase(uint256 amount) external {
        if (amount == 0) revert InvalidAmount();
        baseReserve += amount;
        _transfer(msg.sender, address(this), amount);
        emit BaseFunded(msg.sender, amount);
    }

    function checkpointBase(address who) public {
        (Accrual memory a,) = basePreview(who);
        interest[who] = a;
    }

    function baseDue(address who) external view returns (uint256 due, bool more) {
        (Accrual memory a, bool pending) = basePreview(who);
        return (a.scaled / ANNUAL_DENOM, pending);
    }

    function claimBase() external nonReentrant {
        checkpointBase(msg.sender);
        Accrual storage a = interest[msg.sender];
        uint256 amount = Math.min(a.scaled / ANNUAL_DENOM, baseReserve);
        if (amount == 0) revert InsufficientRewardInventory();
        a.scaled -= amount * ANNUAL_DENOM;
        baseReserve -= amount;
        _transfer(address(this), msg.sender, amount);
        emit BasePaid(msg.sender, amount);
    }

    // Exact total annual multiplier for the 360-day term. At the 2026-12-04
    // anchor (400 Fed upper bps), (19637 / 144) * 0.04 * 360 / 365 = 5.38.
    uint256 public constant TOTAL_MULTIPLIER_NUM = 19_637;
    uint256 public constant TOTAL_MULTIPLIER_DEN = 144;

    /// @return fixedDailyBps AGR-only daily bps for fixed-rate plans.
    /// @return numerator Total annual multiplier numerator for the linked plan.
    /// @return denominator Total annual multiplier denominator for the linked plan.
    function productPolicy(uint16 durationDays) public pure returns (
        uint16 fixedDailyBps, uint256 numerator, uint256 denominator
    ) {
        if (durationDays == 360) return (0, TOTAL_MULTIPLIER_NUM, TOTAL_MULTIPLIER_DEN);
        if (durationDays == 0) return (15, 0, 1);
        if (durationDays == 540) return (48, 0, 1);
        if (durationDays == 720) return (54, 0, 1);
        revert InvalidAmount();
    }

    function productCount(address who) external view returns (uint256) { return products[who].length; }
    function productAt(address who, uint256 id) external view returns (Product memory) { return products[who][id]; }

    function openProduct(uint16 durationDays, uint128 amount) external {
        if (amount == 0) revert InvalidAmount();
        productPolicy(durationDays);
        uint64 maturity = durationDays == 0 ? 0 : uint64(block.timestamp + uint256(durationDays) * 1 days);
        uint256 id = products[msg.sender].length;
        products[msg.sender].push(Product(amount,uint64(block.timestamp),maturity,amount,durationDays,0,0));
        productPrincipal[msg.sender] += amount;
        _transfer(msg.sender,address(this),amount);
        emit ProductOpened(msg.sender,id,durationDays,amount);
    }

    function _cutoff(Product storage p) private view returns (uint256) {
        return p.maturity == 0 ? block.timestamp : Math.min(block.timestamp,p.maturity);
    }

    function _fixedAccrual(Product storage p) private view returns (uint256) {
        (uint16 dailyBps,,) = productPolicy(p.durationDays);
        return p.closedFixedAccrual + uint256(p.principal) * dailyBps * (_cutoff(p) - p.last);
    }

    function _earnedAGRValue(Product storage p) private view returns (uint256) {
        if (p.durationDays != 360) return _fixedAccrual(p) / (1 days * 10_000);
        // The original principal stays locked through maturity. Preserve it and the
        // opening time even after exit so a late observation can still be settled.
        uint256 end = _cutoff(p);
        uint256 upper = fed.upperIntegral(end) - fed.upperIntegral(p.last);
        uint256 base = fed.integral(end) - fed.integral(p.last);
        uint256 bonus = upper * TOTAL_MULTIPLIER_NUM - base * TOTAL_MULTIPLIER_DEN;
        uint256 divisor = ANNUAL_DENOM * TOTAL_MULTIPLIER_DEN;
        // Round cumulative AGR value once to the nearest USDR micro-unit.
        return (uint256(p.openingPrincipal) * bonus + divisor / 2) / divisor;
    }

    function releaseProduct(uint256 id, uint128 amount) external {
        Product storage p = products[msg.sender][id];
        if (amount == 0 || amount > p.principal || block.timestamp < p.maturity) revert InvalidAmount();
        if (p.durationDays != 360) {
            p.closedFixedAccrual = _fixedAccrual(p);
            p.last = uint64(_cutoff(p));
        }
        p.principal -= amount;
        productPrincipal[msg.sender] -= amount;
        _transfer(address(this), msg.sender, amount);
        emit ProductReleased(msg.sender,id,amount);
    }

    function productQuote(address who,uint256 id) public view returns (uint256 valueUSDR,uint256 agrOut) {
        Product storage p = products[who][id];
        valueUSDR = _earnedAGRValue(p) - p.claimedValue;
        (,uint256 price) = terms.termsAt(block.timestamp);
        if (price == 0) revert InvalidAsset();
        agrOut = Math.mulDiv(valueUSDR,1e9,price);
    }

    function claimProduct(uint256 id, uint256 minAGR) external nonReentrant {
        Product storage p = products[msg.sender][id];
        (uint256 value,uint256 out) = productQuote(msg.sender,id);
        if (minAGR == 0 || out < minAGR) revert InvalidAmount();
        p.claimedValue += value;
        inventory.pay(msg.sender,out);
        emit AGRPaid(msg.sender,id,value,out);
    }
}
