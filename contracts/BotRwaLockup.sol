// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {BotNetwork} from "./BotNetwork.sol";

interface IMintableUSDR is IERC20 {
    function mint(address recipient, uint256 amount) external;
}

/// @notice Escrows USDR principal on BOT. Only the fixed term increase is minted, at redemption.
contract BotRwaLockup is ReentrancyGuard {
    using SafeERC20 for IERC20;

    enum Category { Aviation, Maritime, RealEstate }
    struct Position {
        uint256 principalDue;
        uint256 rewardDue;
        uint64 unlockAt;
        Category category;
    }

    IMintableUSDR public immutable usdr;
    mapping(address => Position[]) public positions;

    error InvalidToken();
    error InvalidTerm();
    error InvalidAmount();
    error StillLocked();
    error AlreadyPaid();
    error InexactPayment();

    event Deposited(address indexed owner, uint256 indexed id, Category indexed category, uint16 termDays, uint256 principal, uint256 reward, uint64 unlockAt);
    event Redeemed(address indexed owner, uint256 indexed id, uint256 principal, uint256 mintedReward);

    constructor(IMintableUSDR token) {
        BotNetwork.requireBot();
        if (address(token).code.length == 0) revert InvalidToken();
        usdr = token;
    }

    function positionCount(address owner) external view returns (uint256) {
        return positions[owner].length;
    }

    function quoteReward(uint256 principal, uint16 termDays) public pure returns (uint256) {
        uint256 percent;
        if (termDays == 180) percent = 20;
        else if (termDays == 360) percent = 50;
        else if (termDays == 720) percent = 120;
        else revert InvalidTerm();
        return Math.mulDiv(principal, percent, 100);
    }

    function deposit(Category category, uint16 termDays, uint256 amount) external nonReentrant returns (uint256 id) {
        if (amount == 0) revert InvalidAmount();
        uint256 reward = quoteReward(amount, termDays);
        uint256 balanceBefore = usdr.balanceOf(address(this));
        IERC20(address(usdr)).safeTransferFrom(msg.sender, address(this), amount);
        if (usdr.balanceOf(address(this)) - balanceBefore != amount) revert InexactPayment();
        uint64 unlockAt = uint64(block.timestamp + uint256(termDays) * 1 days);
        id = positions[msg.sender].length;
        positions[msg.sender].push(Position(amount, reward, unlockAt, category));
        emit Deposited(msg.sender, id, category, termDays, amount, reward, unlockAt);
    }

    /// @notice Returns outstanding principal and mints the outstanding increase once.
    function redeem(uint256 id) external nonReentrant {
        _redeem(id, true);
    }

    /// @notice Releases matured principal even if minting is unavailable. The reward stays claimable.
    function withdrawPrincipal(uint256 id) external nonReentrant {
        _redeem(id, false);
    }

    function _redeem(uint256 id, bool withReward) private {
        Position storage p = positions[msg.sender][id];
        if (block.timestamp < p.unlockAt) revert StillLocked();
        uint256 principal = p.principalDue;
        uint256 reward = withReward ? p.rewardDue : 0;
        if (principal == 0 && reward == 0) revert AlreadyPaid();
        p.principalDue = 0;
        if (withReward) p.rewardDue = 0;
        if (principal != 0) {
            uint256 balanceBefore = usdr.balanceOf(msg.sender);
            IERC20(address(usdr)).safeTransfer(msg.sender, principal);
            if (usdr.balanceOf(msg.sender) - balanceBefore != principal) revert InexactPayment();
        }
        if (reward != 0) {
            uint256 supplyBefore = usdr.totalSupply();
            uint256 balanceBefore = usdr.balanceOf(msg.sender);
            usdr.mint(msg.sender, reward);
            if (usdr.totalSupply() - supplyBefore != reward || usdr.balanceOf(msg.sender) - balanceBefore != reward)
                revert InexactPayment();
        }
        emit Redeemed(msg.sender, id, principal, reward);
    }
}
