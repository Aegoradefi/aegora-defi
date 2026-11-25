// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

library DecemberOffering {
    address internal constant TREASURY = 0x5dC9cd28dBe17DC11e3DcEB0623C22b551b102b4;
    uint256 internal constant USDT_PER_AGR = 12e6;
    uint256 internal constant GSAGR_PER_LOT = 2e9;
    // KST: 2026-12-01 00:00 inclusive to 2027-02-01 00:00 exclusive.
    uint64 internal constant START = 1796050800;
    uint64 internal constant END = 1801407600;
}
