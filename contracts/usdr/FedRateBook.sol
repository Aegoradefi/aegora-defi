// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @notice Sequential FRED DFEDTARU daily observations. The reporter is trusted to attest the official series.
contract FedRateBook {
    uint256 public immutable firstDay;
    uint256 public nextDay;
    address public immutable reporter;
    mapping(uint256 => int16) public upperBps;
    mapping(uint256 => uint256) private prefix;
    mapping(uint256 => uint256) private upperPrefix;
    error InvalidObservation();
    event Reported(uint256 indexed day, int16 upperBps, uint16 annualBps);

    constructor(address reporter_) {
        if (reporter_ == address(0)) revert InvalidObservation();
        reporter = reporter_;
        firstDay = block.timestamp / 1 days;
        nextDay = firstDay;
    }

    function report(uint256 startDay, int16[] calldata observations) external {
        if (msg.sender != reporter || startDay != nextDay || observations.length == 0 ||
            observations.length > 32 || startDay + observations.length - 1 > block.timestamp / 1 days)
            revert InvalidObservation();
        for (uint256 i; i < observations.length; ++i) {
            uint256 day = startDay + i;
            int16 upper = observations[i];
            if (upper < -10_000 || upper > 10_000) revert InvalidObservation();
            uint16 rate = upper > 200 ? uint16(upper - 200) : 0;
            upperBps[day] = upper;
            prefix[day + 1] = prefix[day] + uint256(rate) * 1 days;
            upperPrefix[day + 1] = upperPrefix[day] + uint256(upper > 0 ? uint16(upper) : 0) * 1 days;
            emit Reported(day, upper, rate);
        }
        nextDay += observations.length;
    }

    /// @notice Integral of annual basis points over seconds, stopping at the last published date.
    function integral(uint256 time) external view returns (uint256) {
        uint256 day = time / 1 days;
        if (day < firstDay) return 0;
        if (day >= nextDay) return prefix[nextDay];
        int16 upper = upperBps[day];
        return prefix[day] + uint256(upper > 200 ? uint16(upper - 200) : 0) * (time % 1 days);
    }

    /// @notice Non-negative target upper bound in bps-seconds over the same finalized dates.
    function upperIntegral(uint256 time) external view returns (uint256) {
        uint256 day = time / 1 days;
        if (day < firstDay) return 0;
        if (day >= nextDay) return upperPrefix[nextDay];
        int16 upper = upperBps[day];
        return upperPrefix[day] + uint256(upper > 0 ? uint16(upper) : 0) * (time % 1 days);
    }
}
