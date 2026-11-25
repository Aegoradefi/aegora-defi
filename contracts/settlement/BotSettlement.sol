// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ERC1967Proxy} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {AGR} from "../AGR.sol";
import {DecemberOffering} from "../DecemberOffering.sol";
import {BotNetwork} from "../BotNetwork.sol";

import {IBotSettlement} from "../interfaces/IBotSettlement.sol";
import {BotDepositOrder} from "./BotDepositOrder.sol";

/// @notice Canonical AGR issuance funded by BOT USDT. A source-chain event carries no mint rights.
contract BotSettlement is IBotSettlement, ReentrancyGuard {
    using SafeERC20 for IERC20;

    IERC20 public constant USDT = IERC20(BotNetwork.USDT);
    address public immutable treasury;
    AGR public immutable agr;
    uint256 public constant USDT_UNIT = 1e6;
    uint256 public constant usdtPerAgr = DecemberOffering.USDT_PER_AGR;

    mapping(address => mapping(bytes32 => bool)) public directDeposits;
    mapping(address => mapping(bytes32 => BotDepositOrder)) public bnbOrders;

    constructor() {
        BotNetwork.requireBot();
        if (IERC20Metadata(BotNetwork.USDT).decimals() != 6) revert InvalidConfiguration();
        treasury = DecemberOffering.TREASURY;

        // Initialize and seal canonical mint authority atomically. No external account receives
        // ADMIN_ROLE or a proxy upgrade interface; the treasury can pause and unpause only.
        AGR token = AGR(
            address(
                new ERC1967Proxy(
                    address(new AGR()),
                    abi.encodeCall(AGR.initialize, (address(this)))
                )
            )
        );
        token.grantRole(token.MINTER_ROLE(), address(this));
        token.grantRole(token.PAUSER_ROLE(), treasury);
        token.renounceRole(token.PAUSER_ROLE(), address(this));
        token.renounceRole(token.ADMIN_ROLE(), address(this));
        token.renounceRole(token.DEFAULT_ADMIN_ROLE(), address(this));
        agr = token;
    }

    /// @inheritdoc IBotSettlement
    function quote(uint256 amount_) public view override returns (uint256) {
        return Math.mulDiv(amount_, 1e9, usdtPerAgr);
    }

    /// @inheritdoc IBotSettlement
    function depositDirect(bytes32 orderId_, uint256 amount_) external override nonReentrant {
        if (directDeposits[msg.sender][orderId_]) revert DuplicateOrder();
        directDeposits[msg.sender][orderId_] = true;
        uint256 previousBalance = USDT.balanceOf(treasury);
        USDT.safeTransferFrom(msg.sender, treasury, amount_);
        _issue(msg.sender, orderId_, address(0), amount_, previousBalance);
    }

    /// @inheritdoc IBotSettlement
    function openBnbOrder(
        bytes32 orderId_,
        uint256 netUsdt_
    ) external override returns (address receiver) {
        if (address(bnbOrders[msg.sender][orderId_]) != address(0)) revert DuplicateOrder();
        if (quote(netUsdt_) == 0) revert InvalidAmount();
        BotDepositOrder order = new BotDepositOrder(msg.sender, netUsdt_);
        bnbOrders[msg.sender][orderId_] = order;
        receiver = address(order);
        emit BnbOrderOpened(msg.sender, orderId_, receiver, netUsdt_);
    }

    /// @inheritdoc IBotSettlement
    function settleBnbOrder(address beneficiary_, bytes32 orderId_) external override nonReentrant {
        BotDepositOrder order = bnbOrders[beneficiary_][orderId_];
        if (address(order) == address(0)) revert UnknownOrder();
        uint256 previousBalance = USDT.balanceOf(treasury);
        order.release(treasury);
        _issue(beneficiary_, orderId_, address(order), order.netUsdt(), previousBalance);
    }

    function _issue(
        address beneficiary_,
        bytes32 orderId_,
        address receiver_,
        uint256 amount_,
        uint256 previousBalance_
    ) private {
        if (USDT.balanceOf(treasury) != previousBalance_ + amount_) revert InexactReceipt();
        uint256 agrOut = quote(amount_);
        if (agrOut == 0) revert InvalidAmount();
        agr.mint(beneficiary_, agrOut);
        emit DepositSettled(beneficiary_, orderId_, receiver_, amount_, agrOut);
    }
}
