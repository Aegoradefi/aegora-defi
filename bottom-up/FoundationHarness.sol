// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FullMath} from "../src/libraries/FullMath.sol";
import {SafeCast} from "../src/libraries/SafeCast.sol";
import {AddressStorageArray} from "../src/libraries/AddressStorageArray.sol";
import {uint2str} from "../src/libraries/Uint2Str.sol";
import {Timestamp} from "../src/libraries/Timestamp.sol";
import {DecimalString} from "../src/libraries/DecimalString.sol";
import {String} from "../src/libraries/String.sol";

/// @notice Test-only adapter: invokes the original libraries without rewriting them.
contract FoundationHarness {
    address[] private _addresses;

    function mulDiv(
        uint256 a,
        uint256 b,
        uint256 d
    ) external pure returns (uint256) {
        return FullMath.mulDiv(a, b, d);
    }

    function mulDivUp(
        uint256 a,
        uint256 b,
        uint256 d
    ) external pure returns (uint256) {
        return FullMath.mulDivUp(a, b, d);
    }

    function cast(uint256 amount, uint8 bits) external pure returns (uint256) {
        if (bits == 8) return SafeCast.encodeUInt8(amount);
        if (bits == 16) return SafeCast.encodeUInt16(amount);
        if (bits == 32) return SafeCast.encodeUInt32(amount);
        if (bits == 48) return SafeCast.encodeUInt48(amount);
        if (bits == 96) return SafeCast.encodeUInt96(amount);
        if (bits == 112) return SafeCast.encodeUInt112(amount);
        return SafeCast.encodeUInt128(amount);
    }

    function uintString(uint256 value) external pure returns (string memory) {
        return uint2str(value);
    }

    function date(
        uint48 value
    ) external pure returns (string memory, string memory, string memory) {
        return Timestamp.toPaddedString(value);
    }

    function decimalString(
        uint256 value,
        uint8 decimals,
        uint8 places
    ) external pure returns (string memory) {
        return DecimalString.toDecimalString(value, decimals, places);
    }

    function substring(
        string calldata value,
        uint256 start,
        uint256 end
    ) external pure returns (string memory) {
        return String.substring(value, start, end);
    }

    function insert(address value, uint256 index) external {
        AddressStorageArray.insert(_addresses, value, index);
    }

    function remove(uint256 index) external returns (address) {
        return AddressStorageArray.remove(_addresses, index);
    }

    function addresses() external view returns (address[] memory) {
        return _addresses;
    }
}
