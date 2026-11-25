// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {GsAGR} from "../public/evm/GsAGR.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/// @notice Issue the existing non-transferable, AGR-backed receipt to successful ILO participants.
contract ILOGsAGR is GsAGR {
    using SafeERC20 for IERC20;
    address public immutable issuer;
    error InvalidIssuer();

    constructor(address receipt, address stakingContract, address asset, address[] memory voters, address sale)
        GsAGR(receipt, stakingContract, asset, voters)
    {
        if (sale == address(0) || receipt.code.length == 0 || stakingContract.code.length == 0 ||
            asset.code.length == 0) revert InvalidIssuer();
        issuer = sale;
    }

    function issueBacked(address investor, uint256 amount) external {
        if (msg.sender != issuer) revert InvalidIssuer();
        if (amount == 0) revert ZeroAmount();
        uint256 beforeBalance = agr.balanceOf(address(this));
        IERC20(address(agr)).safeTransferFrom(msg.sender, address(this), amount);
        if (agr.balanceOf(address(this)) - beforeBalance != amount) revert UnderfundedConversion();
        _mint(investor, amount);
    }
}
