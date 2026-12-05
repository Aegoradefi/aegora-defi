// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";

import {PrincipalExitFee} from "./PrincipalExitFee.sol";
import {ReceiptAllocation} from "../ReceiptAllocation.sol";

/// @notice Quotes in the smallest unit of the requested asset. Day one starts at receipt.
contract OperatingTerms {
    uint256 public constant BPS = 10_000;
    uint256 public constant MONTH = 30 days;
    uint256 public constant STATIC_START = 21 days;
    uint256 public constant STATIC_EPOCH = 8 hours;
    uint256 public constant STATIC_EPOCH_BPS = 3;
    address public constant BNB_USDT = 0x55d398326f99059fF775485246999027B3197955;
    address public constant POLYGON_USDC = 0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359;
    error InvalidPayment();
    error InvalidWait();
    error InvalidPeriod();

    function splitReceipt(uint256 received) public pure returns (
        uint256 referralFee, uint256 operating, uint256 exitReserve
    ) {
        return ReceiptAllocation.split(received);
    }

    function exitFeeBps(uint256 age) public pure returns (uint256) {
        return PrincipalExitFee.rate(age);
    }

    function principalExit(uint256 amount, uint256 age) public pure returns (uint256 fee, uint256 net) {
        (fee,) = PrincipalExitFee.quote(amount, age, 0);
        net = amount - fee;
    }

    /// @notice Participant target over a fully eligible 30-day period, in the input asset.
    function monthlyOperatingTarget(uint256 operatingCapital) public pure returns (uint256) {
        return Math.mulDiv(operatingCapital, (MONTH / STATIC_EPOCH) * STATIC_EPOCH_BPS, BPS);
    }

    function _completedEpochs(uint64 age) private pure returns (uint256) {
        return age <= STATIC_START ? 0 : (age - STATIC_START) / STATIC_EPOCH;
    }

    /// @dev Counts epoch closes in (fromAge, toAge] on unchanged capital, without reinvestment.
    function eligibleTarget(uint256 capital, uint64 fromAge, uint64 toAge) public pure returns (uint256) {
        if (toAge < fromAge) revert InvalidPeriod();
        uint256 startEpoch = _completedEpochs(fromAge);
        uint256 periodBps = (_completedEpochs(toAge) - startEpoch) * STATIC_EPOCH_BPS;
        uint256 target = Math.mulDiv(capital, periodBps, BPS);
        // Carry sub-unit fractions across quote boundaries without computing an unbounded lifetime payout.
        uint256 priorRemainder = mulmod(capital, startEpoch * STATIC_EPOCH_BPS, BPS);
        uint256 intervalRemainder = mulmod(capital, periodBps, BPS);
        return target + (priorRemainder + intervalRemainder) / BPS;
    }

    function dynamicRatesPercent() public pure returns (uint8[15] memory) {
        return [uint8(16),10,8,7,6,6,6,6,5,5,5,5,5,5,5];
    }

    function generationQuotes(uint256 staticInterest) public pure returns (uint256[15] memory shares) {
        uint8[15] memory rates = dynamicRatesPercent();
        for (uint256 i; i < rates.length; ++i) shares[i] = Math.mulDiv(staticInterest, rates[i], 100);
    }

    /// @notice Both unusedCredit and price use six USD decimals. AGR uses nine decimals.
    /// @dev This quote is not proof of a source-chain payment.
    function turbineQuote(
        uint256 chainId, address asset, uint256 rawPayment, uint256 unusedCredit, uint256 price
    ) external pure returns (uint256 creditUsed, uint256 usdrOut, uint256 agrOut) {
        if (chainId == 56 && asset == BNB_USDT) {
            if (rawPayment % 1e12 != 0) revert InvalidPayment();
            creditUsed = rawPayment / 1e12;
        } else if (chainId == 137 && asset == POLYGON_USDC) {
            creditUsed = rawPayment;
        } else revert InvalidPayment();
        if (creditUsed == 0 || creditUsed > unusedCredit || price == 0) revert InvalidPayment();
        usdrOut = creditUsed;
        agrOut = Math.mulDiv(creditUsed, 1e9, price);
        if (agrOut == 0) revert InvalidPayment();
    }

    /// @notice Six-decimal USD values at the settlement quote, before a static release deduction.
    function fundingQuote(uint256 realizedProfit, uint256 staticGross, uint256 eligibleDynamic, uint256 matched)
        external pure returns (uint256 valueDueNow, uint256 valueAvailable, uint256 extraInventory, uint256 unmatched)
    {
        if (matched > eligibleDynamic || eligibleDynamic > staticGross) revert InvalidPayment();
        valueDueNow = staticGross + 2 * matched;
        valueAvailable = realizedProfit + matched;
        extraInventory = valueDueNow > valueAvailable ? valueDueNow - valueAvailable : 0;
        unmatched = eligibleDynamic - matched;
    }

    function staticRelease(uint256 gross, uint256 waitDays) public pure returns (uint256 deduction, uint256 net) {
        uint256 pct;
        if (waitDays == 0) pct = 20;
        else if (waitDays == 10) pct = 15;
        else if (waitDays == 20) pct = 10;
        else if (waitDays == 30) pct = 5;
        else if (waitDays != 60) revert InvalidWait();
        deduction = Math.mulDiv(gross, pct, 100);
        net = gross - deduction;
    }
}
