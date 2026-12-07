// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Burnable} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";

contract RedemptionTestToken is ERC20Burnable {
    uint8 private immutable digits;
    bool public failTransfer;
    constructor(uint8 decimals_) ERC20("Fixture","T") { digits = decimals_; }
    function decimals() public view override returns (uint8) { return digits; }
    function mint(address to, uint256 amount) external { _mint(to, amount); }
    function setFailure(bool fail) external { failTransfer = fail; }
    function transfer(address to, uint256 amount) public override returns (bool) {
        if (failTransfer) return false;
        return super.transfer(to, amount);
    }
}

contract RedemptionRouteFixture {
    address public immutable settlement;
    address public immutable usdr;
    address public immutable agr;
    address public immutable sale;
    address public immutable USDT;
    uint256 public usdtPerAgr;
    constructor(address offering, address stable, address reward, address backing) {
        settlement=address(this); sale=offering; usdr=stable; agr=reward; USDT=backing;
    }
    function subscriptionUSDR() external view returns(address){ return usdr; }
    function paymentToken() external view returns(address){ return USDT; }
    function setPrice(uint256 price) external { usdtPerAgr=price; }
}
