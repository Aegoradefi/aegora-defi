// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

interface IUSDREpochTerms {
    // Price is in six-decimal USDR per whole AGR. Historical quotes must be immutable.
    function termsAt(uint256 timestamp) external view returns (uint256 variableBps, uint256 price);
}

/// @notice Optional governance-set schedule. The staking contract can also use a historical oracle.
contract USDREpochTerms is IUSDREpochTerms {
    struct Quote { uint64 effective; uint16 variableBps; uint128 price; }
    Quote[] private quotes;
    address public immutable controller;
    error InvalidQuote();
    event Scheduled(uint64 indexed effective, uint16 variableBps, uint128 price);

    constructor(address governance, uint128 initialPrice) {
        if (governance == address(0) || initialPrice == 0) revert InvalidQuote();
        controller = governance;
        quotes.push(Quote(0, 15, initialPrice));
        emit Scheduled(0, 15, initialPrice);
    }

    function schedule(uint64 effective, uint16 variableBps, uint128 price) external {
        if (msg.sender != controller || price == 0 || effective <= block.timestamp ||
            effective % 8 hours != 0 || effective <= quotes[quotes.length - 1].effective) revert InvalidQuote();
        quotes.push(Quote(effective, variableBps, price));
        emit Scheduled(effective, variableBps, price);
    }

    function termsAt(uint256 time) external view returns (uint256, uint256) {
        uint256 low;
        uint256 high = quotes.length;
        while (low + 1 < high) {
            uint256 mid = (low + high) / 2;
            if (quotes[mid].effective <= time) low = mid;
            else high = mid;
        }
        Quote storage q = quotes[low];
        return (q.variableBps, q.price);
    }
}
