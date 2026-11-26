// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC1155} from "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import {EnumerableSet} from "@openzeppelin/contracts/utils/structs/EnumerableSet.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {BotNetwork} from "../BotNetwork.sol";

interface ICollateralQuote { function minimumPrice(uint256 id, uint256 units) external view returns (uint256); }

/// @notice One contract per project. Each divisible series carries its own maturity and USDT collateral.
contract ProjectAGS is ERC1155, ReentrancyGuard {
    using EnumerableSet for EnumerableSet.UintSet;
    using SafeERC20 for IERC20;
    string public constant name = "Aegora Project Share";
    string public constant symbol = "AGS";
    uint8 public constant decimals = 9;
    address public immutable program;
    uint256 public totalUnits;
    mapping(address => uint256) public unitsOf;
    mapping(address => EnumerableSet.UintSet) private owned;
    struct Lock { uint256 units; uint256 until; }
    mapping(address => Lock) public locks;
    struct Offer { uint256 units; uint256 price; uint256 expiry; uint256 nonce; }
    mapping(address => mapping(uint256 => Offer)) public offers;
    uint256 private sequence;

    error OnlyProject();
    error Locked();
    error InvalidOffer();
    event Listed(address indexed seller,uint256 indexed id,uint256 units,uint256 price,uint256 expiry,uint256 nonce);
    event Purchased(address indexed seller,address indexed buyer,uint256 indexed id,uint256 units,uint256 price);
    event Cancelled(address indexed seller,uint256 indexed id);
    event Pledged(address indexed holder,uint256 units,uint256 until);

    constructor(address project) ERC1155("") { program = project; }
    modifier onlyProject() { if (msg.sender != program) revert OnlyProject(); _; }
    function issue(address who,uint256 id,uint256 units) external onlyProject { _mint(who,id,units,""); }
    function settle(address who,uint256 id,uint256 units) external onlyProject { _burn(who,id,units); }
    function ownedCount(address who) external view returns(uint256) { return owned[who].length(); }
    function ownedAt(address who,uint256 index) external view returns(uint256) { return owned[who].at(index); }
    function shareWad(address who) public view returns(uint256) {
        return totalUnits == 0 ? 0 : Math.mulDiv(unitsOf[who],1e18,totalUnits);
    }

    /// @dev New boosted positions pledge the current balance to the latest maturity.
    function pledge(address who,uint256 until) external onlyProject {
        locks[who] = Lock(unitsOf[who],until);
        emit Pledged(who,unitsOf[who],until);
    }

    function list(uint256 id,uint256 units,uint256 price,uint256 expiry) external {
        if (units == 0 || balanceOf(msg.sender,id)<units || expiry<=block.timestamp ||
            price<ICollateralQuote(program).minimumPrice(id,units)) revert InvalidOffer();
        Lock memory lock=locks[msg.sender];
        if(block.timestamp<lock.until && unitsOf[msg.sender]-units<lock.units) revert Locked();
        uint256 nonce=++sequence;
        offers[msg.sender][id]=Offer(units,price,expiry,nonce);
        emit Listed(msg.sender,id,units,price,expiry,nonce);
    }

    function cancel(uint256 id) external {
        delete offers[msg.sender][id];
        emit Cancelled(msg.sender,id);
    }

    function buy(address seller,uint256 id,uint256 nonce,uint256 maxPrice) external nonReentrant {
        Offer memory o=offers[seller][id];
        if(msg.sender==seller || o.units==0 || o.nonce!=nonce || block.timestamp>=o.expiry ||
           o.price>maxPrice || o.price<ICollateralQuote(program).minimumPrice(id,o.units)) revert InvalidOffer();
        delete offers[seller][id];
        IERC20 usdt=IERC20(BotNetwork.USDT);
        uint256 beforeBalance=usdt.balanceOf(seller);
        usdt.safeTransferFrom(msg.sender,seller,o.price);
        if(usdt.balanceOf(seller)!=beforeBalance+o.price) revert InvalidOffer();
        _safeTransferFrom(seller,msg.sender,id,o.units,"");
        emit Purchased(seller,msg.sender,id,o.units,o.price);
    }

    function _afterTokenTransfer(address,address from,address to,uint256[] memory ids,uint256[] memory amounts,bytes memory) internal override {
        if(from==to) return;
        uint256 sum;
        for(uint256 i; i<ids.length; ++i) {
            if(amounts[i]==0) continue;
            sum+=amounts[i];
            if(from!=address(0)) {
                if(balanceOf(from,ids[i])==0) owned[from].remove(ids[i]);
                delete offers[from][ids[i]];
            }
            if(to!=address(0)) owned[to].add(ids[i]);
        }
        if(from==address(0)) totalUnits+=sum;
        else {
            unitsOf[from]-=sum;
            Lock memory lock=locks[from];
            if(block.timestamp<lock.until && unitsOf[from]<lock.units) revert Locked();
        }
        if(to==address(0)) totalUnits-=sum;
        else unitsOf[to]+=sum;
    }
}
