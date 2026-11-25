// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {BackedGsAGR} from "../public/evm/GsAGR.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/// @notice Issue the existing non-transferable, AGR-backed receipt to successful ILO participants.
interface IStakingAssets { function ATH() external view returns(address); function sATH() external view returns(address); }
interface IStakingReceipt { function stakingContract() external view returns(address); }

contract ILOGsAGR is BackedGsAGR {
    using SafeERC20 for IERC20;
    address public immutable issuer;
    error InvalidIssuer();

    address public immutable ballotAuthority;
    event StakingBallotOpened(address indexed receipt, address indexed staking, uint256 endsAt);

    constructor(address asset, address sale, address authority) BackedGsAGR(asset) {
        if (sale == address(0) || authority == address(0) || asset.code.length == 0) revert InvalidIssuer();
        issuer = sale;
        ballotAuthority = authority;
    }

    /// @notice Open the original single conversion ballot once the staking release exists.
    function openStakingBallot(address receipt, address stakingContract, address[] calldata voters) external {
        if (msg.sender != ballotAuthority || voteEndsAt != 0 || voters.length == 0 ||
            IStakingAssets(stakingContract).ATH() != address(agr) ||
            IStakingAssets(stakingContract).sATH() != receipt ||
            IStakingReceipt(receipt).stakingContract() != stakingContract) revert InvalidIssuer();
        _openBallot(receipt, stakingContract, voters);
        emit StakingBallotOpened(receipt, stakingContract, voteEndsAt);
    }

    function issueBacked(address investor, uint256 amount) external {
        if (msg.sender != issuer) revert InvalidIssuer();
        if (amount == 0) revert ZeroAmount();
        uint256 beforeBalance = agr.balanceOf(address(this));
        IERC20(address(agr)).safeTransferFrom(msg.sender, address(this), amount);
        if (agr.balanceOf(address(this)) - beforeBalance != amount) revert UnderfundedConversion();
        _mint(investor, amount);
    }
}
