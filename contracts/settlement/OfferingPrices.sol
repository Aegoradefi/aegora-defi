// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {DecemberOffering} from "../DecemberOffering.sol";

interface ISettlementSale {
    function settlement() external view returns (address);
    function agr() external view returns (address);
    function paymentToken() external view returns (address);
    function regularOpen() external view returns (bool);
    function isMember(address buyer) external view returns (bool);
}

abstract contract OfferingPrices {
    ISettlementSale public sale;
    event SaleBound(address indexed offering);
    error InvalidOffering();

    function usdtPerAgr() public view returns (uint256) {
        if (block.chainid == 677 || (address(sale) != address(0) && sale.regularOpen())) return DecemberOffering.USDT_PER_AGR;
        return DecemberOffering.ILO_PRICE;
    }

    function _bindSale(ISettlementSale offering, address token, address asset) internal {
        if (address(sale) != address(0) || offering.settlement() != address(this) ||
            offering.paymentToken() != token || offering.agr() != asset) revert InvalidOffering();
        sale = offering;
        emit SaleBound(address(offering));
    }
}
