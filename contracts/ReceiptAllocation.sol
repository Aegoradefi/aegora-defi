// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";

import {DecemberOffering} from "./DecemberOffering.sol";

library ReceiptAllocation {
    uint256 internal constant BOT_ILO_AGR_PER_LOT =
        2 * DecemberOffering.ILO_PRICE * 1e9 / DecemberOffering.USDT_PER_AGR;

    function split(uint256 gross) internal pure returns (
        uint256 referralBudget, uint256 operating, uint256 exitReserve
    ) {
        referralBudget = gross / 10;
        uint256 principal = gross - referralBudget;
        operating = Math.mulDiv(principal, 70, 100);
        exitReserve = principal - operating;
    }
}
