// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Clones} from "@openzeppelin/contracts/proxy/Clones.sol";
import {BotSettlement} from "../settlement/BotSettlement.sol";
import {AgsProject} from "./AgsProject.sol";

/// @notice Immutable referral forest. Each root owns one isolated project; all projects use canonical AGR.
contract AgsHub is BotSettlement {
    address public immutable implementation;
    mapping(address=>address) public projectOf;
    mapping(address=>address) public referrerOf;
    mapping(address=>address) public founderOf;
    mapping(address=>mapping(address=>bool)) public links;
    event Joined(address indexed member,address indexed referrer,address indexed project,address founder);
    event LinkSet(address indexed project,address indexed peer,bool allowed);
    error AlreadyJoined();
    error InvalidReferral();
    error InvalidProject();

    constructor(address projectImplementation) {
        if(projectImplementation.code.length==0) revert InvalidProject();
        implementation=projectImplementation;
    }
    function join(address referrer) external nonReentrant returns(address project) {
        if(projectOf[msg.sender]!=address(0)) revert AlreadyJoined();
        if(referrer==address(0)) {
            project=Clones.clone(implementation);
            founderOf[project]=msg.sender;
            projectOf[msg.sender]=project;
            AgsProject(project).initialize(address(this),msg.sender);
        } else {
            project=projectOf[referrer];
            if(project==address(0)) revert InvalidReferral();
            projectOf[msg.sender]=project;
            referrerOf[msg.sender]=referrer;
        }
        emit Joined(msg.sender,referrer,project,founderOf[project]);
    }
    function issueAGR(address recipient,uint256 units) external {
        if(founderOf[msg.sender]==address(0)) revert InvalidProject();
        agr.mint(recipient,units);
    }
    function setLink(address peer,bool allowed) external {
        address project=projectOf[msg.sender];
        if(founderOf[project]!=msg.sender || project==peer || founderOf[peer]==address(0)) revert InvalidProject();
        links[project][peer]=allowed;
        emit LinkSet(project,peer,allowed);
    }
    /// @notice Fraction (1e18 = 100%) a linked integration may use for its benefits.
    function linkedShare(address source,address target,address holder) external view returns(uint256) {
        if(!links[source][target] || !links[target][source]) return 0;
        return AgsProject(source).ags().shareWad(holder);
    }
}
