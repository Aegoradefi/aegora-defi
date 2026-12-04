// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC1967Proxy} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";
import {StablecoinGsAGRILO, IBotSettlement, IILOGsAGR, IILOV2Factory, ISenatorNFTMintable} from "./BotGsAGRILO.sol";
import {ReferralILO} from "./ReferralILO.sol";
import {ILOMembership} from "./ILOMembership.sol";
import {SenatorNFT} from "./SenatorNFT.sol";
import {ILOGsAGR} from "./ILOGsAGR.sol";
import {DecemberOffering} from "./DecemberOffering.sol";
import {BotNetwork} from "./BotNetwork.sol";

/// @notice Deploy and bind the campaign, receipt, and NFT in one transaction.
abstract contract StablecoinLaunch {
    address public immutable FACTORY;
    StablecoinGsAGRILO public immutable sale;
    ILOGsAGR public immutable gsAGR;
    SenatorNFT public immutable nft;
    event Launched(address indexed settlement, address indexed sale, address indexed gsAGR, address nft);

    constructor(IBotSettlement settlement, uint16 poolBps, uint64 deadline, address factory, uint256 softCap, uint256 hardCap) {
        FACTORY = factory;
        address treasury = settlement.treasury();
        // CREATE nonces of this newly created account: 1 registry, 2 NFT implementation, 3 proxy, 4 receipt, 5 sale.
        address predictedSale = address(uint160(uint256(keccak256(abi.encodePacked(hex"d694",address(this),hex"05")))));
        ILOMembership registry = new ILOMembership();
        SenatorNFT impl = new SenatorNFT();
        nft = SenatorNFT(address(new ERC1967Proxy(address(impl),
            abi.encodeCall(SenatorNFT.initialize,(address(this),"")))));
        gsAGR = new ILOGsAGR(settlement.agr(),predictedSale,treasury);
        sale = new ReferralILO(settlement,IILOV2Factory(FACTORY),IILOGsAGR(address(gsAGR)),
            ISenatorNFTMintable(address(nft)),registry,poolBps,deadline,softCap,hardCap);
        assert(address(sale)==predictedSale);
        nft.grantRole(nft.MINTER_ROLE(),address(sale));
        nft.grantRole(nft.ADMIN_ROLE(),treasury);
        nft.grantRole(nft.DEFAULT_ADMIN_ROLE(),treasury);
        nft.renounceRole(nft.ADMIN_ROLE(),address(this));
        nft.renounceRole(nft.DEFAULT_ADMIN_ROLE(),address(this));
        emit Launched(address(settlement),address(sale),address(gsAGR),address(nft));
    }
}

contract ClosedBetaLaunch is StablecoinLaunch {
    error InvalidBotTerms();
    constructor(IBotSettlement settlement, uint16 poolBps, uint64 deadline)
        StablecoinLaunch(settlement,poolBps,deadline,0x117115f3B72C8d1989178089A67D0C26f8EE0AA3,0,200_000e6) {
        BotNetwork.requireBot();
        if (poolBps != 2_000 || deadline != 0) revert InvalidBotTerms();
    }
}

contract PolygonILOLaunch is StablecoinLaunch {
    constructor(IBotSettlement settlement, uint16 poolBps, uint64 deadline, uint256 softCap, uint256 hardCap)
        StablecoinLaunch(settlement,poolBps,deadline,0x5757371414417b8C6CAad45bAeF941aBc7d3Ab32,softCap,hardCap) {
        if (block.chainid != 137) revert BotNetwork.WrongChain(block.chainid);
    }
}
