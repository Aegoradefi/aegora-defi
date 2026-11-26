// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {Votes} from "@openzeppelin/contracts/governance/utils/Votes.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";

abstract contract ProgramIssued {
    address public immutable program = msg.sender;
    error OnlyProgram();
    error NonTransferable();

    modifier onlyProgram() {
        if (msg.sender != program) revert OnlyProgram();
        _;
    }
}

contract TermGsAGR is ERC20, ProgramIssued {
    constructor() ERC20("Aegora Term Receipt", "gsAGR") {}
    function decimals() public pure override returns (uint8) { return 9; }
    function issue(address who, uint256 amount) external onlyProgram { _mint(who, amount); }
    function settle(address who, uint256 amount) external onlyProgram { _burn(who, amount); }
    function _transfer(address, address, uint256) internal pure override { revert NonTransferable(); }
}

/// @notice Votes accrue per paid micro-USDT. Only final-stage purchases receive the NFT and double weight.
contract ParticipationVotes is ERC721, Votes, ProgramIssued {
    mapping(address => uint256) private units;

    constructor() ERC721("Aegora Final Stage", "AGRV") EIP712("Aegora Participation Votes", "1") {}

    function record(address who, uint256 paid, bool finalStage) external onlyProgram {
        if (finalStage && balanceOf(who) == 0) _mint(who, uint160(who));
        if (units[who] == 0 && delegates(who) == address(0)) _delegate(who, who);
        uint256 added = finalStage ? paid * 2 : paid;
        units[who] += added;
        _transferVotingUnits(address(0), who, added);
    }

    function _getVotingUnits(address who) internal view override returns (uint256) { return units[who]; }
    function _transfer(address, address, uint256) internal pure override { revert NonTransferable(); }
}
