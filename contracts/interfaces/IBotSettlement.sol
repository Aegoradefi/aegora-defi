// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

interface IBotSettlement {
    error InvalidConfiguration();
    error InvalidAmount();
    error DuplicateOrder();
    error UnknownOrder();
    error InexactReceipt();

    event BnbOrderOpened(
        address indexed beneficiary,
        bytes32 indexed orderId,
        address receiver,
        uint256 netUsdt
    );
    /// @param receiver Zero for a direct deposit, otherwise the funded BOT-side order contract.
    event DepositSettled(
        address indexed beneficiary,
        bytes32 indexed orderId,
        address indexed receiver,
        uint256 usdtIn,
        uint256 agrOut
    );

    /// @notice AGR base units issued for a net amount in BOT USDT base units, rounded down.
    function quote(uint256 amount_) external view returns (uint256);

    /// @notice Settle the caller's approved payment and deliver its allocation once per direct order ID.
    function depositDirect(bytes32 orderId_, uint256 amount_) external;

    /// @notice Create an order for the caller's expected net BOT USDT after any bridge fees.
    function openBnbOrder(bytes32 orderId_, uint256 netUsdt_) external returns (address receiver);

    /// @notice Complete a funded order. Reverts on missing funds, short receipt, or a second claim.
    function settleBnbOrder(address beneficiary_, bytes32 orderId_) external;
}
