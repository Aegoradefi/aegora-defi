// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

interface IBotILO {
    error InvalidConfiguration();
    error SaleClosed();
    error ContributionLimit();
    error DuplicateOrder();
    error InexactReceipt();
    error NotFinalizable();
    error InvalidPool();
    error UnexpectedPrice();
    error NotRefundable();
    error NotSuccessful();
    error NothingToClaim();

    event RewardsFunded(address indexed sponsor, uint256 amount);
    event Subscribed(
        address indexed user,
        bytes32 indexed orderId,
        address indexed referrer,
        uint256 usdt,
        uint256 participantReward,
        uint256 referralReward
    );
    event Finalized(
        address indexed pair,
        address indexed lpRecipient,
        uint256 treasuryUsdt,
        uint256 poolUsdt,
        uint256 poolAgr,
        uint256 lpMinted
    );
    event Refunded(address indexed user, uint256 usdt);
    event RewardsClaimed(address indexed user, uint256 amount);
    event NFTsClaimed(address indexed user, uint256 count);
    event UnusedRewardsReturned(address indexed sponsor, uint256 amount);

    /// @notice Supply the full participant and referral budget before accepting contributions.
    function fundRewards() external;
    /// @notice Collect BOT USDT once per contributor and client order ID.
    function subscribe(bytes32 orderId_, uint256 amount_) external;
    /// @notice After the subscription deadline or at the hard cap, settle AGR and mint liquidity.
    function finalize() external;
    /// @notice Retrieve the caller's USDT upon failure or expiry of the settlement window.
    function refund() external;
    /// @notice Collect the caller's participant and referral credits after success.
    function claimRewards() external;
    /// @notice Collect cumulative Senator NFT awards after success.
    function claimNFT() external;
    /// @notice Return uncommitted inventory, or the whole failed campaign budget, to its sponsor.
    function releaseUnusedRewards() external;
}
