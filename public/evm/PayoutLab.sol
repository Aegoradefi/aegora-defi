// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
contract TestUSDC is ERC20 {
    constructor(uint256 supply) ERC20("Aegora Test USDC", "testUSDC") {
        _mint(msg.sender, supply);
    }

    function decimals() public pure override returns (uint8) { return 6; }
}
