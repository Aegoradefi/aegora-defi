// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {IERC20, SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {DecemberOffering} from "../DecemberOffering.sol";

interface IPolygonOffering {
    function settlement() external view returns(address);
    function agr() external view returns(address);
    function paymentToken() external view returns(address);
}

/// @notice Settle Polygon USDC against existing, treasury-approved AGR inventory.
contract PolygonInventorySettlement is ReentrancyGuard {
    using SafeERC20 for IERC20;
    // Legacy selector required by the settlement interface. The address is native Polygon USDC.
    address public constant USDT = 0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359;
    IERC20 public immutable agr;
    address public immutable treasury;
    address public sale;
    event SaleBound(address indexed offering);
    mapping(address => mapping(bytes32 => bool)) public used;
    error InvalidSettlement();

    constructor(IERC20Metadata canonicalAgr, address inventoryTreasury) {
        if (block.chainid != 137 || inventoryTreasury == address(0) || address(canonicalAgr) == USDT ||
            canonicalAgr.decimals() != 9 || IERC20Metadata(USDT).decimals() != 6) revert InvalidSettlement();
        agr = IERC20(address(canonicalAgr));
        treasury = inventoryTreasury;
    }

    function bindSale(IPolygonOffering offering) external {
        if (msg.sender != treasury || sale != address(0) || offering.settlement() != address(this) ||
            offering.agr() != address(agr) || offering.paymentToken() != USDT) revert InvalidSettlement();
        sale = address(offering);
        emit SaleBound(sale);
    }

    function quote(uint256 amount) public pure returns (uint256) {
        return Math.mulDiv(amount, 1e9, DecemberOffering.USDT_PER_AGR);
    }

    function depositDirect(bytes32 order, uint256 amount) external nonReentrant {
        uint256 output = quote(amount);
        if (msg.sender != sale || used[msg.sender][order] || msg.sender == treasury || output == 0) revert InvalidSettlement();
        used[msg.sender][order] = true;
        IERC20 usdc = IERC20(USDT);
        uint256 previousUSDC = usdc.balanceOf(treasury);
        uint256 previousAGR = agr.balanceOf(msg.sender);
        usdc.safeTransferFrom(msg.sender, treasury, amount);
        agr.safeTransferFrom(treasury, msg.sender, output);
        if (usdc.balanceOf(treasury) - previousUSDC != amount || agr.balanceOf(msg.sender) - previousAGR != output)
            revert InvalidSettlement();
    }
}
