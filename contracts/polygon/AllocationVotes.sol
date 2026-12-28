// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IGovernor} from "@openzeppelin/contracts/governance/IGovernor.sol";

/// @notice Optional adapter for a verified OpenZeppelin-compatible DAO.
/// Only an executed single-action proposal for the exact mandate counts.
/// This adapter never has custody or authority to transfer any asset.
contract AllocationVotes {
    IGovernor public immutable governor;
    mapping(bytes32 => bool) public approved;
    mapping(bytes32 => uint256) public voteId;
    event Linked(bytes32 indexed mandate,uint256 indexed proposalId);
    error InvalidVote();

    constructor(IGovernor source) {
        if (address(source).code.length == 0) revert InvalidVote();
        governor = source;
    }

    /// The DAO proposal calls this marker only. Calling it directly has no effect.
    function acknowledge(bytes32 mandate) external pure {
        if (mandate == bytes32(0)) revert InvalidVote();
    }

    function idFor(bytes32 mandate,bytes32 descriptionHash) public view returns (uint256) {
        address[] memory targets = new address[](1);
        uint256[] memory values = new uint256[](1);
        bytes[] memory calls = new bytes[](1);
        targets[0] = address(this);
        calls[0] = abi.encodeCall(this.acknowledge,(mandate));
        return governor.hashProposal(targets,values,calls,descriptionHash);
    }

    /// Permissionless after execution. The Governor decides voter eligibility,
    /// quorum and delay. The sale independently checks the mandate's expiry.
    function linkVote(bytes32 mandate,bytes32 descriptionHash) external {
        if (mandate == bytes32(0) || approved[mandate]) revert InvalidVote();
        uint256 id = idFor(mandate,descriptionHash);
        if (governor.state(id) != IGovernor.ProposalState.Executed) revert InvalidVote();
        voteId[mandate] = id;
        approved[mandate] = true;
        emit Linked(mandate,id);
    }
}
