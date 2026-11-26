// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ProjectAGS} from "./ProjectAGS.sol";
import {ParticipationVotes} from "../program/ParticipationTokens.sol";

/// @notice Deploy both assets for a single project. The vote token binds its issuer at creation.
contract ProjectAssets {
    address public immutable project;
    ProjectAGS public immutable ags;
    ParticipationVotes public immutable voting;
    constructor(address owner) {
        project=owner;
        ags=new ProjectAGS(owner);
        voting=new ParticipationVotes();
    }
    function record(address who,uint256 paid,bool last) external {
        require(msg.sender==project);
        voting.record(who,paid,last);
    }
}

contract ProjectAssetsFactory {
    function create() external returns(ProjectAssets) { return new ProjectAssets(msg.sender); }
}
