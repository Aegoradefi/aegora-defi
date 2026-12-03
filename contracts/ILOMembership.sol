// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {SignatureChecker} from "@openzeppelin/contracts/utils/cryptography/SignatureChecker.sol";

/// @notice A reusable invitation authorizes membership under its signer in this registry.
contract ILOMembership is EIP712 {
    address public constant rootReferrer = 0xfba46849FF30982b7cF1747780f4B13669f122Cb;
    bytes32 private constant INVITE_TYPEHASH = keccak256("ReferralInvite(address referrer)");

    struct Member {
        uint256 level;
        address referrer;
        address[] children;
    }
    mapping(address => Member) private tree;
    event MemberJoined(uint256 level, address indexed member, address indexed referrer);
    error AlreadyJoined();
    error InvalidReferrer();

    constructor() EIP712("Aegora ILO", "1") {
        tree[rootReferrer].level = 1;
        emit MemberJoined(1, rootReferrer, address(0));
    }

    function validInvite(address referrer, bytes calldata signature) public view returns (bool) {
        if (tree[referrer].level == 0 || signature.length == 0) return false;
        bytes32 digest = _hashTypedDataV4(keccak256(abi.encode(INVITE_TYPEHASH, referrer)));
        return SignatureChecker.isValidSignatureNow(referrer, digest, signature);
    }

    function join(address referrer, bytes calldata signature) external {
        Member storage member = tree[msg.sender];
        if (member.level != 0) revert AlreadyJoined();
        if (referrer == msg.sender || !validInvite(referrer, signature)) revert InvalidReferrer();
        Member storage parent = tree[referrer];
        uint256 level = parent.level + 1;
        parent.children.push(msg.sender);
        member.referrer = referrer;
        member.level = level;
        emit MemberJoined(level, msg.sender, referrer);
    }

    function members(address account) external view returns (uint256 level, address referrer) {
        Member storage member = tree[account];
        return (member.level, member.referrer);
    }

    function referrerOf(address account) external view returns (address) {
        return tree[account].referrer;
    }

    function childrenCountOf(address account) external view returns (uint256) {
        return tree[account].children.length;
    }

    function childrenOf(address account, uint256 offset, uint256 limit)
        external view returns (uint256 total, uint256 off, address[] memory page)
    {
        address[] storage children = tree[account].children;
        total = children.length;
        uint256 size = offset < total ? total - offset : 0;
        if (size > limit) size = limit;
        if (size > 100) size = 100;
        page = new address[](size);
        for (uint256 i; i < size; ++i) page[i] = children[offset + i];
        return (total, offset, page);
    }
}
