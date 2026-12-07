// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {SafeERC20, IERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {BotNetwork} from "../BotNetwork.sol";

interface IIloRedemptionSale {
    function settlement() external view returns (address);
    function agr() external view returns (address);
    function subscriptionUSDR() external view returns (address);
    function paymentToken() external view returns (address);
}

interface IIloRedemptionSettlement {
    function sale() external view returns (address);
    function agr() external view returns (address);
    function usdr() external view returns (address);
    function USDT() external view returns (address);
    function usdtPerAgr() external view returns (uint256);
}

interface IBurnableIloToken is IERC20Metadata {
    function burnFrom(address holder, uint256 amount) external;
}

/// @notice Redeems the existing BOT sale token against USDT already transferred into this contract.
contract BotIloRedemption is ReentrancyGuard {
    using SafeERC20 for IERC20;

    address public constant sale = 0x4E35c3aa6F0890CCF971eb99EF92a7D024C1c94F;
    IERC20 public constant collateral = IERC20(BotNetwork.USDT);
    IIloRedemptionSettlement public immutable settlement;
    IBurnableIloToken public immutable usdr;
    IBurnableIloToken public immutable agr;

    error InvalidRoute();
    error InvalidAmount();
    error PriceLimit();
    error InsufficientReserve();
    error InexactTransfer();
    event Redeemed(address indexed holder, uint256 usdrBurned, uint256 agrBurned, uint256 usdtPaid);

    constructor() {
        BotNetwork.requireBot();
        IIloRedemptionSale offering = IIloRedemptionSale(sale);
        settlement = IIloRedemptionSettlement(offering.settlement());
        usdr = IBurnableIloToken(offering.subscriptionUSDR());
        agr = IBurnableIloToken(offering.agr());
        if (settlement.sale() != sale || settlement.USDT() != address(collateral) ||
            offering.paymentToken() != address(collateral) || settlement.usdr() != address(usdr) ||
            settlement.agr() != address(agr) || address(usdr) == address(collateral) ||
            usdr.decimals() != 6 || agr.decimals() != 9 || IERC20Metadata(address(collateral)).decimals() != 6)
            revert InvalidRoute();
    }

    function quote(uint256 amount) public view returns (uint256 agrPrice, uint256 agrRequired) {
        if (amount == 0) revert InvalidAmount();
        agrPrice = settlement.usdtPerAgr();
        if (agrPrice == 0) revert InvalidRoute();
        agrRequired = Math.mulDiv(amount, 1e9, agrPrice, Math.Rounding.Up);
    }

    function redeem(uint256 amount, uint256 maxAgr) external nonReentrant {
        (, uint256 required) = quote(amount);
        if (required > maxAgr) revert PriceLimit();
        if (collateral.balanceOf(address(this)) < amount) revert InsufficientReserve();
        usdr.burnFrom(msg.sender, amount);
        agr.burnFrom(msg.sender, required);
        uint256 beforeBalance = collateral.balanceOf(msg.sender);
        collateral.safeTransfer(msg.sender, amount);
        if (collateral.balanceOf(msg.sender) - beforeBalance != amount) revert InexactTransfer();
        emit Redeemed(msg.sender, amount, required, amount);
    }
}
