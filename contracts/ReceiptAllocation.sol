// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";

library ReceiptAllocation {
    function split(uint256 gross) internal pure returns (
        uint256 referralBudget, uint256 operating, uint256 exitReserve
    ) {
        referralBudget = gross / 10;
        uint256 principal = gross - referralBudget;
        operating = Math.mulDiv(principal, 70, 100);
        exitReserve = principal - operating;
    }
}
