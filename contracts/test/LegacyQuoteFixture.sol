// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @dev Fixed-price settlement interface retained for older gsAGR campaigns.
contract LegacyQuoteFixture {
    address public immutable agr;
    address public immutable treasury;
    address public immutable USDT;

    constructor(address asset, address vault, address token) {
        agr = asset;
        treasury = vault;
        USDT = token;
    }

    function quote(uint256 amount) external pure returns (uint256) {
        return amount * 1e9 / 12e6;
    }
}
