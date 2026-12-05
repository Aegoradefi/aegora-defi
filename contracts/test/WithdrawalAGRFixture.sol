// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC20, ERC20Burnable} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";

contract WithdrawalAGRFixture is ERC20Burnable {
    constructor() ERC20("Withdrawal AGR", "AGR") {}
    function decimals() public pure override returns (uint8) { return 9; }
    function mint(address to, uint256 amount) external { _mint(to, amount); }
}
