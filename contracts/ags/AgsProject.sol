// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {DecemberOffering} from "../DecemberOffering.sol";
import {BotNetwork} from "../BotNetwork.sol";
import {ProjectCalendar} from "./ProjectCalendar.sol";
import {ProjectAssetsFactory,ProjectAssets,ProjectAGS} from "./ProjectAssets.sol";

interface IAgsHub {
    function projectOf(address user) external view returns(address);
    function referrerOf(address user) external view returns(address);
    function agr() external view returns(IERC20);
    function treasury() external view returns(address);
    function issueAGR(address recipient,uint256 amount) external;
}

contract AgsProject is ReentrancyGuard {
    using SafeERC20 for IERC20;
    IERC20 public constant USDT=IERC20(BotNetwork.USDT);
    uint256 public constant OPEN_USDT=60_000e6;
    uint256 public constant MIN_ILO=100e6;
    uint256 public constant TERM=30 days;
    uint256 public constant EXIT_FEE_BPS=500;
    ProjectAssetsFactory private immutable factory=new ProjectAssetsFactory();
    IAgsHub public hub;
    IERC20 public agr;
    ProjectAssets public assets;
    ProjectAGS public ags;
    address public founder;
    address public treasury;
    uint256 public start;
    uint256 public totalILO;
    uint256 public collateral;
    uint256 public referralLiability;
    uint256 public seriesCount;
    uint256 public freeRewards;
    uint256 public reservedRewards;
    uint256 public activePrincipal;
    mapping(address=>uint256) public referrals;
    mapping(address=>uint256) public orders;
    mapping(uint256=>uint256) public dailyPaid;
    struct Series { uint256 units; uint256 backing; uint256 unlockAt; }
    mapping(uint256=>Series) public series;
    struct Stake { uint256 principal; uint256 reward; uint256 unlockAt; }
    mapping(address=>Stake[]) private positions;

    error InvalidOrder();
    error NotMember();
    error NotOpen();
    error Unfunded();
    error InexactPayment();
    event Subscribed(address indexed buyer,uint256 indexed seriesId,uint256 gross,uint256 backing,uint256 units,uint256 unlockAt);
    event Referral(address indexed buyer,address indexed referrer,uint8 level,uint256 amount);
    event ReferralPaid(address indexed referrer,uint256 amount);
    event Converted(address indexed holder,uint256 indexed seriesId,uint256 units,uint256 released);
    event Funded(address indexed from,uint256 units);
    event Staked(address indexed holder,uint256 indexed id,uint256 principal,uint256 baseReward,uint256 bonus,uint256 unlockAt);
    event Withdrawn(address indexed holder,uint256 indexed id,uint256 paid,uint256 fee);

    // Seal the template. Clones start with empty storage and are initialized by the hub in join().
    constructor(){ founder=address(this); }
    function initialize(address registry,address root) external {
        if(founder!=address(0) || msg.sender!=registry || root==address(0)) revert InvalidOrder();
        founder=root; hub=IAgsHub(registry); agr=hub.agr(); treasury=hub.treasury();
        start=Math.max(block.timestamp,DecemberOffering.START);
        assets=factory.create(); ags=assets.ags();
    }
    function voting() external view returns(address){ return address(assets.voting()); }
    function stageBoundary(uint256 index) public view returns(uint256) {
        if(index>10) revert InvalidOrder();
        return ProjectCalendar.addMonths(start,index*6);
    }
    function stage() public view returns(uint8) {
        if(block.timestamp<start || block.timestamp>=stageBoundary(10)) return 0;
        for(uint8 i=1;i<10;++i) if(block.timestamp<stageBoundary(i)) return i;
        return 10;
    }
    function stakingOpen() public view returns(bool){return totalILO>=OPEN_USDT || block.timestamp>=stageBoundary(2);}
    function quote(uint256 paid) public pure returns(uint256){return Math.mulDiv(paid,1e9,DecemberOffering.USDT_PER_AGR);}
    function _pay(address to,uint256 amount) private {
        uint256 beforeBalance=USDT.balanceOf(to);
        USDT.safeTransferFrom(msg.sender,to,amount);
        if(USDT.balanceOf(to)!=beforeBalance+amount) revert InexactPayment();
    }
    function _credit(address buyer,address ref,uint8 level,uint256 amount) private {
        referrals[ref]+=amount;
        referralLiability+=amount;
        emit Referral(buyer,ref,level,amount);
    }
    function subscribe(uint256 paid,uint8 expectedStage,uint256 expectedOrder) external nonReentrant {
        if(hub.projectOf(msg.sender)!=address(this)) revert NotMember();
        uint8 s=stage();
        if(s==0 || s!=expectedStage || paid<MIN_ILO || orders[msg.sender]!=expectedOrder) revert InvalidOrder();
        orders[msg.sender]=expectedOrder+1;
        _pay(address(this),paid);
        uint256 net=paid;
        address first=hub.referrerOf(msg.sender);
        if(first!=address(0)) {
            uint256 direct=paid*3/100;
            _credit(msg.sender,first,1,direct); net-=direct;
            address second=hub.referrerOf(first);
            if(second!=address(0)) {
                uint256 indirect=paid*2/100;
                _credit(msg.sender,second,2,indirect); net-=indirect;
            }
        }
        totalILO+=paid; collateral+=net;
        dailyPaid[block.timestamp/1 days]+=paid;
        uint256 units=Math.mulDiv(paid,(11-uint256(s))*1e9,DecemberOffering.USDT_PER_AGR);
        uint256 id=++seriesCount;
        uint256 unlockAt=ProjectCalendar.addMonths(block.timestamp,60);
        series[id]=Series(units,net,unlockAt);
        assets.record(msg.sender,paid,s==10);
        ags.issue(msg.sender,id,units);
        emit Subscribed(msg.sender,id,paid,net,units,unlockAt);
    }
    function collectReferral() external nonReentrant {
        uint256 amount=referrals[msg.sender];
        if(amount==0) revert InvalidOrder();
        delete referrals[msg.sender]; referralLiability-=amount;
        USDT.safeTransfer(msg.sender,amount); emit ReferralPaid(msg.sender,amount);
    }
    function minimumPrice(uint256 id,uint256 amount) public view returns(uint256) {
        Series storage lot=series[id];
        if(amount==0 || amount>lot.units) revert InvalidOrder();
        return Math.mulDiv(lot.backing,amount,lot.units,Math.Rounding.Up);
    }
    function claimILO(uint256 id,uint256 units) external nonReentrant {
        Series storage lot=series[id];
        if(units==0 || units>lot.units || block.timestamp<lot.unlockAt) revert InvalidOrder();
        uint256 released=Math.mulDiv(lot.backing,units,lot.units);
        lot.units-=units; lot.backing-=released; collateral-=released;
        ags.settle(msg.sender,id,units);
        hub.issueAGR(msg.sender,units);
        if(released!=0) USDT.safeTransfer(treasury,released);
        emit Converted(msg.sender,id,units,released);
    }
    function marketVolume() public view returns(uint256 volume) {
        uint256 today=block.timestamp/1 days;
        for(uint256 i=1;i<=30;++i) volume+=dailyPaid[today-i];
    }
    function stakeQuote(address who,uint256 amount,bool boost) public view returns(uint256 baseBps,uint256 share,uint256 base,uint256 bonus) {
        uint256 useBps=Math.min(activePrincipal+amount,10_000e9)*10000/10_000e9;
        uint256 salesBps=Math.min(marketVolume(),120_000e6)*10000/120_000e6;
        baseBps=400+2800*Math.min(useBps,salesBps)/10000;
        base=Math.mulDiv(amount,baseBps,10000);
        share=ags.shareWad(who);
        if(boost) bonus=Math.mulDiv(amount,share,50e18);
    }
    function fundRewards(uint256 amount) external nonReentrant {
        if(amount==0) revert InvalidOrder();
        agr.safeTransferFrom(msg.sender,address(this),amount);
        freeRewards+=amount; emit Funded(msg.sender,amount);
    }
    function stakeCount(address who) external view returns(uint256){ return positions[who].length; }
    function stakeAt(address who,uint256 id) external view returns(Stake memory){return positions[who][id];}
    function stake(uint256 input,bool buy,bool boost,uint256 minReward,uint256 expectedId) external nonReentrant {
        if(!stakingOpen()) revert NotOpen();
        if(hub.projectOf(msg.sender)!=address(this) && ags.unitsOf(msg.sender)==0) revert NotMember();
        if(positions[msg.sender].length!=expectedId) revert InvalidOrder();
        uint256 amount=buy?quote(input):input;
        (,,uint256 base,uint256 bonus)=stakeQuote(msg.sender,amount,boost);
        uint256 reward=base+bonus;
        if(base==0 || reward<minReward) revert InvalidOrder();
        if(reward>freeRewards) revert Unfunded();
        if(buy) {
            _pay(treasury,input); dailyPaid[block.timestamp/1 days]+=input;
            hub.issueAGR(address(this),amount);
        } else agr.safeTransferFrom(msg.sender,address(this),amount);
        uint256 unlockAt=block.timestamp+TERM;
        if(bonus!=0) ags.pledge(msg.sender,unlockAt);
        activePrincipal+=amount; freeRewards-=reward; reservedRewards+=reward;
        positions[msg.sender].push(Stake(amount,reward,unlockAt));
        emit Staked(msg.sender,expectedId,amount,base,bonus,unlockAt);
    }
    function withdraw(uint256 id) external nonReentrant {
        Stake memory pos=positions[msg.sender][id];
        if(pos.principal==0 || block.timestamp<pos.unlockAt) revert InvalidOrder();
        delete positions[msg.sender][id];
        activePrincipal-=pos.principal; reservedRewards-=pos.reward;
        uint256 fee=pos.principal*EXIT_FEE_BPS/10000;
        if(fee!=0) agr.safeTransfer(treasury,fee);
        agr.safeTransfer(msg.sender,pos.principal-fee+pos.reward);
        emit Withdrawn(msg.sender,id,pos.principal-fee+pos.reward,fee);
    }
}
