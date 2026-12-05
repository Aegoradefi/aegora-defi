// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";

library PrincipalExitFee {
    uint256 internal constant BPS = 10_000;
    uint256 internal constant INITIAL_BPS = 500;
    address internal constant REVENUE_WALLET = 0x524b999661CA6b83d39c03c79Cb279aB634f9598;

    function rate(uint256 age) internal pure returns (uint256) {
        uint256 elapsedDays = age / 1 days;
        return elapsedDays >= 20 ? 0 : INITIAL_BPS - 25 * elapsedDays;
    }

    /// Round the cumulative fee up once per position, even when partial exits span different rates.
    /// credit is the fraction of one base unit already collected, measured in ten-thousandths.
    function quote(uint256 amount, uint256 age, uint256 credit) internal pure returns (uint256 fee, uint256 nextCredit) {
        uint256 bps = rate(age);
        fee = Math.mulDiv(amount, bps, BPS);
        uint256 fraction = mulmod(amount, bps, BPS);
        if (fraction > credit) {
            ++fee;
            credit += BPS;
        }
        nextCredit = credit - fraction;
    }
}
