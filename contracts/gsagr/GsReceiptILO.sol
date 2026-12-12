// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReferralILO} from "../ReferralILO.sol";
import {IBotSettlement, IILOV2Factory, IILOGsAGR, ISenatorNFTMintable} from "../BotGsAGRILO.sol";
import {BotNetwork} from "../BotNetwork.sol";

/// @notice BOT receipt release. The previous membership tree is the sole registry.
/// Existing sales remain immutable and are never given this receipt's mint rights.
contract GsReceiptILO is ReferralILO {
    using SafeERC20 for IERC20;
    ReferralILO public immutable previousSale;
    uint256 public constant receiptVersion = 1;

    constructor(IBotSettlement gate, IILOGsAGR receipt, ISenatorNFTMintable senator, ReferralILO previous)
        ReferralILO(gate,IILOV2Factory(address(0)),receipt,senator,previous.referralRegistry(),
            0,0,0,previous.HARD_CAP())
    {
        BotNetwork.requireBot();
        if (address(previous.paymentToken()) != BotNetwork.USDT ||
            address(previous.settlement()) == address(gate) || previous.endsAt() != endsAt ||
            previous.MAX_PER_ADDRESS() != MAX_PER_ADDRESS || previous.MIN_PER_CALL() != MIN_PER_CALL ||
            previous.operatingWallet() != operatingWallet || previous.exitReserveWallet() != exitReserveWallet ||
            address(referralRegistry).code.length == 0 || block.timestamp >= endsAt) revert InvalidConfiguration();
        previousSale = previous;
    }

    /// @notice Called only by the bound settlement in the middle of subscribe.
    /// Parent subscribe has marked the order used but has not yet increased totals.
    function deliverReceipt(address buyer, bytes32 orderId, uint256 paid, uint256 backing) external {
        if (msg.sender != address(settlement) || !usedOrder[buyer][orderId] || finalized ||
            block.timestamp >= endsAt || backing == 0 || backing != quoteReward(paid)) revert InvalidConfiguration();
        // Count earlier contributions again at execution time, including direct calls
        // to the old contract since this wallet last opened the quote.
        if (previousSale.totalRaised() + totalRaised + paid > HARD_CAP ||
            previousSale.contributed(buyer) + contributed[buyer] + paid > MAX_PER_ADDRESS) revert ContributionLimit();
        uint256 beforeBalance = gsAGR.balanceOf(buyer);
        uint256 beforeBacking = agr.balanceOf(address(gsAGR));
        agr.forceApprove(address(gsAGR), backing);
        gsAGR.issueBacked(buyer, backing);
        if (gsAGR.balanceOf(buyer) != beforeBalance + backing ||
            agr.balanceOf(address(gsAGR)) != beforeBacking + backing ||
            agr.allowance(address(this),address(gsAGR)) != 0) revert InexactReceipt();
    }
}
