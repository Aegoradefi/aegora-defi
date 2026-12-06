// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ERC1967Proxy} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {USDR} from "../BotRwaLaunch.sol";
import {ReceiptAllocation} from "../ReceiptAllocation.sol";
import {AGR} from "../AGR.sol";
import {DecemberOffering} from "../DecemberOffering.sol";
import {BotNetwork} from "../BotNetwork.sol";

import {IBotSettlement} from "../interfaces/IBotSettlement.sol";
import {OfferingPrices, ISettlementSale} from "./OfferingPrices.sol";
import {BotDepositOrder} from "./BotDepositOrder.sol";

interface IRegularReceiptAllocation {
    function recordFundedILO(address buyer, bytes32 orderId, uint256 paid) external;
    function allocateRegularPayment(address buyer, uint256 paid) external;
}

interface IFundingGateway {
    function sourceChainId() external view returns (uint256);
    function settlement() external view returns (address);
}

/// @notice Canonical AGR issuance funded by BOT USDT. A source-chain event carries no mint rights.
contract BotSettlement is IBotSettlement, OfferingPrices, ReentrancyGuard {
    using SafeERC20 for IERC20;

    IERC20 public constant USDT = IERC20(BotNetwork.USDT);
    address public immutable treasury;
    AGR public immutable agr;
    USDR public immutable usdr;

    event SubscriptionIssued(address indexed buyer, bytes32 indexed orderId, uint256 paid, uint256 usdrOut, uint256 agrOut);
    uint256 public constant USDT_UNIT = 1e6;
    address public immutable inventorySponsor;
    address public immutable operatingWallet;
    address public immutable exitReserveWallet;

    address public polygonGateway;
    address public bnbGateway;
    event BnbGatewayBound(address indexed gateway);
    event PolygonGatewayBound(address indexed gateway);
    mapping(address => mapping(bytes32 => bool)) public directDeposits;
    mapping(address => mapping(bytes32 => BotDepositOrder)) public bnbOrders;

    constructor(address operating, address exitReserve) {
        if (operating == address(0) || exitReserve == address(0) ||
            operating == address(this) || exitReserve == address(this) ||
            operating == address(USDT) || exitReserve == address(USDT)) revert InvalidConfiguration();
        operatingWallet = operating;
        exitReserveWallet = exitReserve;
        inventorySponsor = msg.sender;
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
        USDR stable = new USDR();
        stable.grantRole(stable.MINTER_ROLE(), address(this));
        stable.renounceRole(stable.DEFAULT_ADMIN_ROLE(), address(this));
        usdr = stable;
    }

    function bindSale(ISettlementSale offering) external {
        if (msg.sender != inventorySponsor) revert InvalidOffering();
        _bindSale(offering, address(USDT), address(agr));
    }

    function bindPolygonGateway(IFundingGateway gateway) external {
        if (msg.sender != inventorySponsor || polygonGateway != address(0) || gateway.sourceChainId() != 137 || gateway.settlement() != address(this))
            revert InvalidConfiguration();
        polygonGateway = address(gateway);
        emit PolygonGatewayBound(address(gateway));
    }

    function bindBnbGateway(IFundingGateway gateway) external {
        if (msg.sender != inventorySponsor || bnbGateway != address(0) || gateway.sourceChainId() != 56 || gateway.settlement() != address(this))
            revert InvalidConfiguration();
        bnbGateway = address(gateway);
        emit BnbGatewayBound(address(gateway));
    }

    function settleSourceOrder(address buyer, bytes32 orderId, uint256 gross, bool ilo) external nonReentrant {
        if ((msg.sender != polygonGateway && msg.sender != bnbGateway) || address(sale) == address(0)) revert InvalidOffering();
        uint256 previous = USDT.balanceOf(address(sale));
        USDT.safeTransferFrom(msg.sender,address(sale),gross);
        _issueReceived(buyer,orderId,gross,previous,ilo);
        IRegularReceiptAllocation registry = IRegularReceiptAllocation(address(sale));
        if (ilo) registry.recordFundedILO(buyer,orderId,gross);
        else registry.allocateRegularPayment(buyer,gross);
    }

    /// @notice The bound sale submits an order after validating the buyer, window and limits.
    /// Collect directly from the buyer into sale escrow and mint both outputs atomically.
    function issueSubscription(address buyer, bytes32 orderId, uint256 paid) external nonReentrant {
        if (msg.sender != address(sale)) revert InvalidOffering();
        uint256 previous = USDT.balanceOf(msg.sender);
        USDT.safeTransferFrom(buyer, msg.sender, paid);
        _issueReceived(buyer, orderId, paid, previous, !sale.regularOpen());
    }

    function _checkBuyer(address buyer) private view {
        if (address(sale) == address(0) || !sale.regularOpen() || !sale.isMember(buyer)) revert InvalidOffering();
    }

    /// @inheritdoc IBotSettlement
    function quote(uint256 amount_) public view override returns (uint256) {
        return Math.mulDiv(amount_, 1e9, usdtPerAgr());
    }

    /// @inheritdoc IBotSettlement
    function depositDirect(bytes32 orderId_, uint256 amount_) external override nonReentrant {
        _checkBuyer(msg.sender);
        if (directDeposits[msg.sender][orderId_]) revert DuplicateOrder();
        directDeposits[msg.sender][orderId_] = true;
        uint256 previousBalance = USDT.balanceOf(address(sale));
        USDT.safeTransferFrom(msg.sender, address(sale), amount_);
        _completeRegular(msg.sender, orderId_, address(0), amount_, previousBalance);
    }

    /// @inheritdoc IBotSettlement
    function openBnbOrder(
        bytes32 orderId_,
        uint256 netUsdt_
    ) external override returns (address receiver) {
        _checkBuyer(msg.sender);
        if (address(bnbOrders[msg.sender][orderId_]) != address(0)) revert DuplicateOrder();
        if (quote(netUsdt_) == 0) revert InvalidAmount();
        BotDepositOrder order = new BotDepositOrder(msg.sender, netUsdt_);
        bnbOrders[msg.sender][orderId_] = order;
        receiver = address(order);
        emit BnbOrderOpened(msg.sender, orderId_, receiver, netUsdt_);
    }

    /// @inheritdoc IBotSettlement
    function settleBnbOrder(address beneficiary_, bytes32 orderId_) external override nonReentrant {
        _checkBuyer(beneficiary_);
        BotDepositOrder order = bnbOrders[beneficiary_][orderId_];
        if (address(order) == address(0)) revert UnknownOrder();
        uint256 previousBalance = USDT.balanceOf(address(sale));
        order.release(address(sale));
        _completeRegular(beneficiary_, orderId_, address(order), order.netUsdt(), previousBalance);
    }

    function _completeRegular(address buyer, bytes32 orderId, address receiver, uint256 paid, uint256 previous) private {
        uint256 agrOut = _issueReceived(buyer, orderId, paid, previous, false);
        IRegularReceiptAllocation(address(sale)).allocateRegularPayment(buyer, paid);
        emit DepositSettled(buyer, orderId, receiver, paid, agrOut);
    }

    function _issueReceived(address buyer, bytes32 orderId, uint256 paid, uint256 previous, bool ilo)
        private returns (uint256 agrOut)
    {
        if (USDT.balanceOf(address(sale)) != previous + paid) revert InexactReceipt();
        agrOut = ilo ? Math.mulDiv(paid, ReceiptAllocation.BOT_ILO_AGR_PER_LOT, DecemberOffering.ILO_PRICE) : quote(paid);
        if (agrOut == 0) revert InvalidAmount();
        (uint256 referralBudget,,) = ReceiptAllocation.split(paid);
        uint256 usdrOut = paid - referralBudget;
        usdr.mint(buyer, usdrOut);
        agr.mint(buyer, agrOut);
        emit SubscriptionIssued(buyer, orderId, paid, usdrOut, agrOut);
    }
}
