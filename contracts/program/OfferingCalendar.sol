// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

library OfferingCalendar {
    // Only called for years 2026..2036. All dates in this campaign are before 2100.
    function yearStart(uint256 year) private pure returns (uint256) {
        return 1767225600 + (365 * (year - 2026) + (year - 1) / 4 - uint256(2025) / 4) * 1 days;
    }

    /// @dev Boundary zero is 2026-12-05 UTC; boundary ten is the exclusive end.
    function boundary(uint256 index) internal pure returns (uint256) {
        require(index <= 10);
        uint256 year = 2026 + (index + 1) / 2;
        uint256 day = index % 2 == 0 ? 338 : 155; // Dec 5 or Jun 5, zero-based
        return yearStart(year) + (day + (year % 4 == 0 ? 1 : 0)) * 1 days;
    }

    function stage(uint256 now_) internal pure returns (uint8) {
        if (now_ < boundary(0) || now_ >= boundary(10)) return 0;
        for (uint8 i = 1; i < 10; ++i) {
            if (now_ < boundary(i)) return i;
        }
        return 10;
    }

    /// @dev Each paid lot matures on its fifth UTC anniversary. Feb 29 maps to Feb 28.
    function maturity(uint256 paidAt) internal pure returns (uint256) {
        uint256 year = 2026;
        while (paidAt >= yearStart(year + 1)) ++year;
        uint256 offset = paidAt - yearStart(year);
        if (offset >= 59 days) {
            if (year % 4 == 0) offset -= 1 days;
            if ((year + 5) % 4 == 0) offset += 1 days;
        }
        return yearStart(year + 5) + offset;
    }
}
