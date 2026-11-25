// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

interface IReceiptStaking {
    function unstake(address to, uint256 amount, bool trigger) external returns (uint256);
}

interface IBurnableAGR is IERC20 {
    function burn(uint256 amount) external;
}

/// @notice Local single-ballot integration contract. Each eligible wallet starts
/// with newly staked principal. This version has no rate governor or rebase engine.
abstract contract BackedGsAGR is ERC20 {
    using SafeERC20 for IERC20;
    error IneligiblePrincipal();
    error NonTransferable();
    error ConversionClosed();
    error ZeroAmount();
    error UnderfundedConversion();

    event Converted(address indexed voter, uint256 amount);
    event Redeemed(address indexed holder, uint256 gross, uint256 paid, uint256 burned);

    IERC20 public sagr;
    IReceiptStaking public staking;
    IBurnableAGR public immutable agr;
    uint256 public voteEndsAt;
    mapping(address => uint256) public remainingPrincipal;

    constructor(address asset)
        ERC20("Aegora Governance Staking Receipt", "gsAGR")
    {
        agr = IBurnableAGR(asset);
    }

    function _openBallot(address receipt, address stakingContract, address[] memory voters) internal {
        sagr = IERC20(receipt);
        staking = IReceiptStaking(stakingContract);
        voteEndsAt = block.timestamp + 8 hours;
        for (uint256 i; i < voters.length; ++i) {
            remainingPrincipal[voters[i]] = sagr.balanceOf(voters[i]);
        }
    }

    function decimals() public pure override returns (uint8) { return 9; }

    function voteAndConvert(uint256 amount) external {
        if (block.timestamp >= voteEndsAt) revert ConversionClosed();
        if (amount == 0 || amount > remainingPrincipal[msg.sender]) revert IneligiblePrincipal();
        remainingPrincipal[msg.sender] -= amount;
        uint256 backing = agr.balanceOf(address(this));
        sagr.safeTransferFrom(msg.sender, address(this), amount);
        sagr.forceApprove(address(staking), amount);
        staking.unstake(address(this), amount, false);
        if (agr.balanceOf(address(this)) - backing != amount) revert UnderfundedConversion();
        _mint(msg.sender, amount);
        emit Converted(msg.sender, amount);
    }

    function redeem(uint256 amount) external {
        if (amount == 0) revert ZeroAmount();
        _burn(msg.sender, amount);
        uint256 burned = amount / 20;
        if (burned != 0) agr.burn(burned);
        IERC20(address(agr)).safeTransfer(msg.sender, amount - burned);
        emit Redeemed(msg.sender, amount, amount - burned, burned);
    }

    function _beforeTokenTransfer(address from, address to, uint256 amount) internal override {
        if (from != address(0) && to != address(0)) revert NonTransferable();
        super._beforeTokenTransfer(from, to, amount);
    }
}

contract GsAGR is BackedGsAGR {
    constructor(address receipt, address stakingContract, address asset, address[] memory voters)
        BackedGsAGR(asset)
    {
        _openBallot(receipt, stakingContract, voters);
    }
}
