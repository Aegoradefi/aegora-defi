// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC1967Proxy} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";

/// @dev Test-only dependencies. Minting intentionally unrestricted.
contract MockUSDC is ERC20 {
    constructor() ERC20("Test USDC", "USDC") {}
    function decimals() public pure override returns (uint8) {
        return 6;
    }
    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}

contract MockGATH is ERC20 {
    bool public fail;
    error MintFailed();
    constructor() ERC20("Test gATH", "gATH") {}
    function setFail(bool value) external {
        fail = value;
    }
    function mint(address to, uint256 amount) external {
        if (fail) revert MintFailed();
        _mint(to, amount);
    }
}

contract MockNFT {
    mapping(address => uint256) public count;
    function mintBatch(address to, uint256 amount) external {
        count[to] += amount;
    }
}

contract MockMembership {
    mapping(address => address) private _referrers;
    bool public fail;
    error LookupFailed();
    function setReferrer(address user, address referrer) external {
        _referrers[user] = referrer;
    }
    function setFail(bool value) external {
        fail = value;
    }
    function referrerOf(address user) external view returns (address) {
        if (fail) revert LookupFailed();
        return _referrers[user];
    }
}

contract TestILOProxy is ERC1967Proxy {
    constructor(
        address implementation,
        bytes memory data
    ) ERC1967Proxy(implementation, data) {}
}
