// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC1271} from "@openzeppelin/contracts/interfaces/IERC1271.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";

interface IReferralClaim { function claimReferral() external; }

/// @dev Local EVM fixture. The configured root can validate a test wallet's signatures.
contract InviteWalletFixture is IERC1271 {
    address private immutable owner;
    constructor(address signer) { owner = signer; }

    function claim(IReferralClaim sale) external {
        require(msg.sender == owner);
        sale.claimReferral();
    }

    function isValidSignature(bytes32 digest, bytes calldata signature) external view returns (bytes4) {
        (address recovered, ECDSA.RecoverError err) = ECDSA.tryRecover(digest, signature);
        if (err == ECDSA.RecoverError.NoError && recovered == owner) return IERC1271.isValidSignature.selector;
        return 0xffffffff;
    }
}
