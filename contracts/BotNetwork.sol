// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

library BotNetwork {
    uint256 internal constant CHAIN_ID = 677;
    address internal constant USDT = 0xaBabc7Ddc03e501d190C676BF3d92ef0e6e87a3C;

    error WrongChain(uint256 actual);

    function requireBot() internal view {
        if (block.chainid != CHAIN_ID) revert WrongChain(block.chainid);
    }
}
