// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";

/// @notice Pure allocation arithmetic. Payment lots are expressed in the payment token's smallest unit.
library OfferingAllocation {
    function quote(uint256 paid, uint256 paymentLot, uint256 rewardLot) internal pure returns (uint256) {
        return Math.mulDiv(paid, rewardLot, paymentLot);
    }

    /// @param purchasedAt Timestamp of this installment, not the wallet's first purchase.
    /// @param cliffAt UTC second anniversary of this installment.
    function unlocked(uint256 total, uint64 purchasedAt, uint64 cliffAt, uint64 asOf) internal pure returns (uint256) {
        require(uint256(cliffAt) >= uint256(purchasedAt) + 360 days, "invalid cliff");
        if (asOf < purchasedAt) return 0;
        if (asOf >= cliffAt) return total;
        uint256 day = Math.min((asOf - purchasedAt) / 1 days, 360);
        return total / 2 + Math.mulDiv(total / 4, day * (day + 1), 360 * 361);
    }
}
