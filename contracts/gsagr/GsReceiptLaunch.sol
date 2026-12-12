// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC1967Proxy} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";
import {GsReceiptILO} from "./GsReceiptILO.sol";
import {ReferralILO} from "../ReferralILO.sol";
import {IBotSettlement, IILOGsAGR, ISenatorNFTMintable} from "../BotGsAGRILO.sol";
import {SenatorNFT} from "../SenatorNFT.sol";
import {ILOGsAGR} from "../ILOGsAGR.sol";
import {BotNetwork} from "../BotNetwork.sol";

/// @notice Separate release artifact. Does not create another membership contract.
contract GsReceiptLaunch {
    GsReceiptILO public immutable sale;
    ILOGsAGR public immutable gsAGR;
    SenatorNFT public immutable nft;
    event Launched(address indexed settlement, address indexed sale, address indexed gsAGR, address nft);

    constructor(IBotSettlement gate, ReferralILO previous) {
        BotNetwork.requireBot();
        address treasury = gate.treasury();
        // CREATE 1 NFT implementation, 2 proxy, 3 receipt, 4 sale.
        address issuer = address(uint160(uint256(keccak256(abi.encodePacked(hex"d694",address(this),hex"04")))));
        SenatorNFT impl = new SenatorNFT();
        nft = SenatorNFT(address(new ERC1967Proxy(address(impl),
            abi.encodeCall(SenatorNFT.initialize,(address(this),"")))));
        gsAGR = new ILOGsAGR(gate.agr(),issuer,treasury);
        sale = new GsReceiptILO(gate,IILOGsAGR(address(gsAGR)),ISenatorNFTMintable(address(nft)),previous);
        assert(address(sale)==issuer);
        nft.grantRole(nft.MINTER_ROLE(),address(sale));
        nft.grantRole(nft.ADMIN_ROLE(),treasury);
        nft.grantRole(nft.DEFAULT_ADMIN_ROLE(),treasury);
        nft.renounceRole(nft.ADMIN_ROLE(),address(this));
        nft.renounceRole(nft.DEFAULT_ADMIN_ROLE(),address(this));
        emit Launched(address(gate),address(sale),address(gsAGR),address(nft));
    }
}
