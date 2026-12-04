// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Burnable} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {BotRwaLockup, IMintableUSDR} from "./BotRwaLockup.sol";
import {BotNetwork} from "./BotNetwork.sol";

contract USDR is ERC20Burnable, AccessControl {
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");

    constructor() ERC20("Aegora USDR", "USDR") {
        BotNetwork.requireBot();
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
    }

    function decimals() public pure override returns (uint8) { return 6; }

    function mint(address to, uint256 amount) external onlyRole(MINTER_ROLE) {
        _mint(to, amount);
    }
}

/// @notice Creates a zero-supply USDR and its RWA lockup atomically on BOT.
contract BotRwaLaunch {
    address public constant OPERATOR = 0x4697F6d7f01E04D2Ae066C3f8183415cAFe10D0C;
    USDR public immutable usdr;
    BotRwaLockup public immutable lockup;

    error NotOperator();
    event Launched(address indexed usdr, address indexed lockup, address indexed admin);

    constructor() {
        BotNetwork.requireBot();
        if (msg.sender != OPERATOR) revert NotOperator();
        usdr = new USDR();
        lockup = new BotRwaLockup(IMintableUSDR(address(usdr)));
        usdr.grantRole(usdr.MINTER_ROLE(), address(lockup));
        usdr.grantRole(usdr.DEFAULT_ADMIN_ROLE(), OPERATOR);
        usdr.renounceRole(usdr.DEFAULT_ADMIN_ROLE(), address(this));
        emit Launched(address(usdr), address(lockup), OPERATOR);
    }
}
