// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {BotNetwork} from "../BotNetwork.sol";

/// @notice A single BNB order's BOT-side receive address. Funds always belong to its beneficiary
/// until forwarded to the settlement destination in the same transaction as issuance.
contract BotDepositOrder {
    using SafeERC20 for IERC20;

    address public immutable settlement;
    address public immutable beneficiary;
    uint256 public immutable netUsdt;
    bool public settled;

    error OnlySettlement();
    error OnlyBeneficiary();
    error AlreadySettled();

    constructor(address beneficiary_, uint256 netUsdt_) {
        settlement = msg.sender;
        beneficiary = beneficiary_;
        netUsdt = netUsdt_;
    }

    function release(address destination) external {
        if (msg.sender != settlement) revert OnlySettlement();
        if (settled) revert AlreadySettled();
        settled = true;
        IERC20(BotNetwork.USDT).safeTransfer(destination, netUsdt);
    }

    /// @notice Return a partial payment, overpayment, late payment or unintended ERC20 to its owner.
    function recover(IERC20 token_) external {
        if (msg.sender != beneficiary) revert OnlyBeneficiary();
        token_.safeTransfer(beneficiary, token_.balanceOf(address(this)));
    }
}
