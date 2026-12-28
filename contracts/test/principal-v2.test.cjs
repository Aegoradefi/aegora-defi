const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),e=require('ethers'),solc=require('solc'),ganache=require('ganache');
const base=path.resolve(__dirname,'..'),file='polygon/PolygonPrincipalV2.sol';
const sources={
  'polygon/AllocationVotes.sol':{content:fs.readFileSync(path.join(base,'polygon/AllocationVotes.sol'),'utf8')},
  [file]:{content:fs.readFileSync(path.join(base,file),'utf8')},
  'Mock.sol':{content:`// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/governance/Governor.sol";
import "@openzeppelin/contracts/governance/extensions/GovernorCountingSimple.sol";
contract USD is ERC20 {
    constructor() ERC20("USD","USD") {}
    function decimals() public pure override returns(uint8){return 6;}
    function seed(address to,uint n) external { _mint(to,n); }
}
// Real Governor state transitions with test-only electorate, quorum and voting window.
contract TestGovernor is Governor, GovernorCountingSimple {
    address private immutable elector;
    constructor() Governor("Test council"){elector=msg.sender;}
    function clock() public view override returns(uint48){return uint48(block.number);}
    function CLOCK_MODE() public pure override returns(string memory){return "mode=blocknumber&from=default";}
    function votingDelay() public pure override returns(uint256){return 1;}
    function votingPeriod() public pure override returns(uint256){return 4;}
    function quorum(uint256) public pure override returns(uint256){return 1;}
    function _getVotes(address a,uint256,bytes memory) internal view override returns(uint256){return a==elector?1:0;}
}
// Mock the result of a vote, not a production voting system.
contract GovernorFixture {
    mapping(uint256=>uint8) public state;
    function mark(uint256 id,uint8 status) external { state[id]=status; }
    function hashProposal(address[] memory a,uint256[] memory v,bytes[] memory c,bytes32 d) public pure returns(uint256){
        return uint256(keccak256(abi.encode(a,v,c,d)));
    }
}
contract Votes {
    mapping(bytes32 => bool) public approved;
    function vote(bytes32 proposal,bool accepted) external { approved[proposal] = accepted; }
}
contract Members {
    address public constant rootReferrer=0xfba46849FF30982b7cF1747780f4B13669f122Cb;
    address public nonMember;
    function exclude(address who) external { nonMember=who; }
    function members(address who) external view returns(uint,address){
        if (who==nonMember) return (0,address(0));
        return who==rootReferrer?(uint(1),address(0)):(uint(2),rootReferrer);
    }
    function referrerOf(address) external pure returns(address){return address(0);}
}`}
};
const build=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources,settings:{
  optimizer:{enabled:true,runs:200},outputSelection:{'*':{'*':['abi','evm.bytecode','evm.deployedBytecode']}}
}}),{import:name=>({contents:fs.readFileSync(name.startsWith('@')?require.resolve(name):path.join(base,name),'utf8')})}));
assert.deepEqual((build.errors||[]).filter(x=>x.severity==='error'),[]);
const art=build.contracts[file].PolygonPrincipalV2;
async function setup(t,cap,useGovernor=false){
  const operator='0x4697F6d7f01E04D2Ae066C3f8183415cAFe10D0C';
  const root='0xfba46849FF30982b7cF1747780f4B13669f122Cb';
  const rpc=ganache.provider({chain:{chainId:137,time:new Date('2026-12-18T00:00:00Z')},
    wallet:{unlockedAccounts:[operator]},logging:{quiet:true},miner:{timestampIncrement:0}});
  const p=new e.BrowserProvider(rpc,undefined,{cacheTimeout:-1,pollingInterval:15});
  t.after(async()=>{p.destroy();await rpc.disconnect();});
  const send=(method,...params)=>rpc.request({method,params});
  const mine=async x=>(await x).wait();
  await send('evm_setAccountBalance',operator,e.toQuantity(e.parseEther('10')));
  const user=await p.getSigner(),owner=await user.getAddress(),other=await p.getSigner(1);
  const stable='0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359',registry='0xa102E3fdD64c88765A77F3a6B5DF20eef4a1512d';
  for(const [to,k] of [[stable,'USD'],[registry,'Members']])
    await send('evm_setAccountCode',to,'0x'+build.contracts['Mock.sol'][k].evm.deployedBytecode.object);
  const usd=new e.Contract(stable,build.contracts['Mock.sol'].USD.abi,user);
  await send('evm_setAccountNonce',operator,'0x3');
  const deploy=async (artifact,...args)=>{
    const c=await new e.ContractFactory(artifact.abi,artifact.evm.bytecode.object,user).deploy(...args);
    await c.waitForDeployment();return c;
  };
  const gov=useGovernor ? await deploy(build.contracts['Mock.sol'].TestGovernor) : null;
  const dao=gov ? await deploy(build.contracts['polygon/AllocationVotes.sol'].AllocationVotes,gov.target)
                : await deploy(build.contracts['Mock.sol'].Votes);
  const members=new e.Contract(registry,build.contracts['Mock.sol'].Members.abi,user);
  const sale=await new e.ContractFactory(art.abi,art.evm.bytecode.object,await p.getSigner(operator)).deploy(cap,dao.target);
  await sale.waitForDeployment();
  const buyer=sale.connect(user),asset=addr=>new e.Contract(addr,build.contracts[file].PrincipalAssetV2.abi,user);
  const agr=asset(await sale.agr()),usdr=asset(await sale.usdr());
  const next=async()=>{await send('evm_increaseTime',86400);await send('evm_mine');};
  const fund=async()=>{await mine(usd.seed(owner,cap));await mine(usd.approve(sale.target,cap));};
  return {root,mine,next,owner,other,usd,dao,sale,buyer,agr,usdr,fund,send,gov,members};
}

test('ordinary deposits keep all USDC in the vault, without referral deductions or automatic staking',async t=>{
  const paid=120000000n,id=e.id('ordinary');
  const {root,mine,owner,other,usd,sale,buyer,agr,usdr,fund}=await setup(t,paid);
  await assert.rejects(buyer.subscribe.staticCall(id,paid));
  await mine(sale.activate());
  await assert.rejects(buyer.subscribe.staticCall(id,paid));
  assert.equal(await agr.totalSupply(),0n);
  await fund();
  await mine(buyer.subscribe(id,paid));
  assert.equal(await agr.balanceOf(owner),paid*1000n);
  assert.equal(await usdr.balanceOf(owner),paid);
  assert.equal(await agr.staked(owner),0n);
  assert.equal(await usd.balanceOf(sale.target),paid);
  await assert.rejects(agr.transfer.staticCall(other.address,1));
  await mine(agr.approve(other.address,100));
  await assert.rejects(agr.connect(other).transferFrom.staticCall(owner,other.address,100));
  await assert.rejects(agr.mint.staticCall(owner,1));
  await assert.rejects(buyer.withdraw.staticCall(id,1200000,0));
  await mine(buyer.finalize());
  assert.equal(await sale.vaultBalance(owner,id),paid);
  assert.equal(await sale.totalOutstanding(),0n);
  assert.equal(await usd.balanceOf(sale.target),paid);
  assert.equal(await usd.balanceOf(root),0n);
  assert.equal(await usd.balanceOf(await sale.revenueVault()),0n);
  assert.equal(sale.interface.hasFunction('claimReferral'),false);
  assert.equal(await buyer.burnQuote(owner,id,paid),paid*1000n);
  await assert.rejects(buyer.withdraw.staticCall(id,1200001,0));
  await assert.rejects(buyer.withdraw.staticCall(id,1200000,1200000));
  await mine(buyer.withdraw(id,333333,0));
  await mine(buyer.withdraw(id,866667,0));
  assert.equal(await usd.balanceOf(owner),1140000n);
  assert.equal(await usdr.balanceOf(owner),118800000n);
  assert.equal(await agr.balanceOf(owner),118800000000n);
  assert.equal(await sale.vaultBalance(owner,id),118800000n);
  await assert.rejects(buyer.withdraw.staticCall(id,100,0));
});

test('one-click stakes only with consent and releases 70% only after the approved vote and settlement',async t=>{
  const paid=120000000n,id=e.id('one-click'),plain=e.id('ordinary');
  const {mine,next,owner,other,usd,dao,sale,buyer,agr,usdr,fund}=await setup(t,2n*paid);
  const terms=e.id('terms'),deadline=1900000000,external=84000000n;
  const args=[other.address,terms,external,deadline],proposal=await sale.proposalHash(...args);
  await mine(sale.activate());await fund();
  await assert.rejects(buyer.subscribeAndStake.staticCall(id,paid,proposal,false));
  await assert.rejects(buyer.subscribeAndStake.staticCall(id,paid,e.ZeroHash,true));
  assert.equal(await usd.balanceOf(sale.target),0n);
  await mine(buyer.subscribeAndStake(id,paid,proposal,true));
  await assert.rejects(buyer.subscribe.staticCall(id,paid));
  assert.equal(await agr.staked(owner),paid*1000n);
  assert.equal(await sale.vaultBalance(owner,id),paid);
  await mine(buyer.subscribe(plain,paid));
  await mine(dao.vote(proposal,true));
  await assert.rejects(buyer.deployStake.staticCall(owner,id,...args));
  await mine(dao.vote(proposal,false));
  await mine(sale.finalize());
  assert.equal(await usd.balanceOf(sale.target),2n*paid);
  assert.equal(await sale.orderGrossLimit(owner,id),0n);
  await assert.rejects(buyer.withdraw.staticCall(id,1200000,0));
  await assert.rejects(buyer.deployStake.staticCall(owner,id,...args));
  await mine(dao.vote(proposal,true));
  await assert.rejects(buyer.deployStake.staticCall(owner,id,other.address,e.id('different'),external,deadline));
  await assert.rejects(buyer.deployStake.staticCall(owner,plain,...args));
  await mine(buyer.deployStake(owner,id,...args));
  await assert.rejects(buyer.deployStake.staticCall(owner,id,...args));
  await assert.rejects(buyer.cancelStake.staticCall(id));
  assert.equal(await sale.vaultBalance(owner,id),36000000n);
  assert.equal(await sale.vaultBalance(owner,plain),paid);
  assert.equal(await usd.balanceOf(other.address),external);
  assert.equal(await sale.totalOutstanding(),external);
  assert.equal(await usd.balanceOf(sale.target),156000000n);
  await mine(buyer.withdraw(id,1200000,1140000));
  assert.equal(await sale.vaultBalance(owner,id),34800000n);
  assert.equal(await sale.vaultBalance(owner,plain),paid);
  assert.equal(await agr.staked(owner),118800000000n);
  assert.equal(await usdr.balanceOf(owner),238800000n);
  for(let day=2;day<=30;day++){
    await next();
    await mine(buyer.withdraw(id,1200000,1140000,{gasLimit:500000}));
  }
  await next();
  // All the remaining cash belongs to the untouched order.
  assert.equal(await sale.orderGrossLimit(owner,id),0n);
  assert.equal(await sale.vaultBalance(owner,id),0n);
  await assert.rejects(buyer.withdraw.staticCall(id,1200000,0));
  assert.equal(await usd.balanceOf(sale.target),paid);
  assert.equal(await sale.orderGrossLimit(owner,plain),1200000n);
  await mine(usd.connect(other).approve(sale.target,external));
  await mine(sale.connect(other).repay(owner,id,40000000));
  assert.equal(await sale.vaultBalance(owner,id),40000000n);
  assert.equal(await sale.totalOutstanding(),44000000n);
  await mine(sale.connect(other).repay(owner,id,44000000));
  assert.equal(await sale.vaultBalance(owner,id),84000000n);
  assert.equal(await sale.orderGrossLimit(owner,id),1200000n);
  assert.equal(await sale.totalOutstanding(),0n);
  assert.equal(await agr.staked(owner),0n);
  assert.equal(await usd.balanceOf(sale.target),204000000n);
});

test('partial participation isolates uninvolved funds, enforces mandate budget and supports cancellation',async t=>{
  const paid=100000009n,id=e.id('first'),second=e.id('second');
  const {mine,owner,other,usd,dao,sale,buyer,agr,fund}=await setup(t,2n*paid);
  const args=[other.address,e.id('partial'),35000000n,1900000000],proposal=await sale.proposalHash(...args);
  await mine(sale.activate());await fund();
  await mine(buyer.subscribe(id,paid));await mine(buyer.subscribe(second,paid));
  await mine(sale.finalize());
  await assert.rejects(buyer.stake.staticCall(id,50000000,proposal,false));
  await mine(buyer.stake(id,50000000,proposal,true));
  await mine(buyer.stake(second,50000000,proposal,true));
  assert.equal(await agr.staked(owner),100000000000n);
  await mine(dao.vote(proposal,true));
  await mine(buyer.deployStake(owner,id,...args));
  assert.equal(await usd.balanceOf(other.address),35000000n);
  assert.equal(await sale.vaultBalance(owner,id),65000009n);
  await assert.rejects(buyer.deployStake.staticCall(owner,second,...args));
  await mine(buyer.cancelStake(second));
  await assert.rejects(buyer.deployStake.staticCall(owner,second,...args));
  assert.equal(await agr.staked(owner),50000000000n);
  assert.equal(await sale.vaultBalance(owner,second),paid);
  assert.equal(await usd.balanceOf(sale.target),165000018n);
});

test('fractional principal closes over 101 days without an external top-up or wallet allowance',async t=>{
  const paid=100000001n,id=e.id('cycle');
  const {mine,next,owner,usd,sale,buyer,agr,usdr,fund}=await setup(t,paid);
  await mine(sale.activate());await fund();
  await mine(buyer.subscribe(id,paid));
  assert.equal(await sale.orderGrossLimit(owner,id),0n);
  await mine(sale.finalize());
  for(let day=1;day<=101;day++){
    const gross=await sale.orderGrossLimit(owner,id);
    assert.equal(gross,day<=99?1000000n:day===100?999999n:2n);
    if(day===100)await assert.rejects(buyer.withdraw.staticCall(id,1000000,0),/InvalidExit/);
    await mine(buyer.withdraw(id,gross,1,{gasLimit:500000}));
    if(day===100)assert.equal(await sale.orderGrossLimit(owner,id),0n);
    await next();
  }
  assert.equal(await sale.orderGrossLimit(owner,id),0n);
  assert.equal(await usdr.totalSupply(),0n);
  assert.equal(await agr.totalSupply(),0n);
  assert.equal(await usd.balanceOf(sale.target),0n);
  assert.equal(await usd.balanceOf(owner),95000000n);
  assert.equal(await usd.balanceOf(await sale.revenueVault()),5000001n);
});

test('DAO adapter links only the executed vote for the exact mandate',async t=>{
  const {mine,buyer}=await setup(t,120000000n);
  const buildContract=async (artifact,...args)=>{
    const c=await new e.ContractFactory(artifact.abi,artifact.evm.bytecode.object,buyer.runner).deploy(...args);
    await c.waitForDeployment();return c;
  };
  const adapter=build.contracts['polygon/AllocationVotes.sol'].AllocationVotes;
  const governor=await buildContract(build.contracts['Mock.sol'].GovernorFixture);
  const votes=await buildContract(adapter,governor.target);
  const mandate=e.id('terms + destination'),description=e.id('vote');
  const id=await votes.idFor(mandate,description);
  await votes.acknowledge(mandate);
  assert.equal(await votes.approved(mandate),false);
  for(const state of [0,3,4,5]){
    await mine(governor.mark(id,state));
    await assert.rejects(votes.linkVote.staticCall(mandate,description));
  }
  await mine(governor.mark(id,7));
  await assert.rejects(votes.linkVote.staticCall(e.id('other'),description));
  await assert.rejects(votes.linkVote.staticCall(mandate,e.id('other')));
  await mine(votes.linkVote(mandate,description));
  assert.equal(await votes.approved(mandate),true);
  assert.equal(await votes.voteId(mandate),id);
  await assert.rejects(votes.linkVote.staticCall(mandate,description));
});

test('only the operator can pause or resume, without resetting the sale or blocking exits',async t=>{
  const paid=120000000n,id=e.id('ordinary order'),id2=e.id('next order'),proposal=e.id('pending');
  const {mine,owner,usd,sale,buyer,agr,fund}=await setup(t,paid*2n);
  const closed=x=>x.revert?.name==='SaleClosed';
  await assert.rejects(sale.pauseDeposits.staticCall(),closed);
  await assert.rejects(sale.resumeDeposits.staticCall(),closed);
  await assert.rejects(buyer.activate.staticCall(),closed);
  await mine(sale.activate());await fund();
  const start=await sale.startsAt();
  await mine(buyer.subscribe(id,paid));
  await mine(buyer.stake(id,paid,proposal,true));
  await assert.rejects(buyer.pauseDeposits.staticCall(),closed);
  const paused=await mine(sale.pauseDeposits());
  assert.equal(sale.interface.parseLog(paused.logs[0]).name,'DepositsPaused');
  assert.equal(await sale.depositsPaused(),true);
  assert.equal(await sale.subscriptionReady(),false);
  await assert.rejects(sale.pauseDeposits.staticCall(),closed);
  await assert.rejects(sale.activate.staticCall(),closed);
  await assert.rejects(buyer.resumeDeposits.staticCall(),closed);
  await assert.rejects(buyer.subscribe.staticCall(id2,paid),closed);
  await assert.rejects(buyer.subscribeAndStake.staticCall(id2,paid,proposal,true),closed);
  assert.equal(await usd.balanceOf(sale.target),paid);
  assert.equal(await usd.allowance(owner,sale.target),paid);
  assert.equal(await sale.usedOrder(owner,id2),false);
  await mine(buyer.cancelStake(id));
  assert.equal(await agr.staked(owner),0n);
  await assert.rejects(buyer.stake.staticCall(id,paid,proposal,true),closed);
  await assert.rejects(sale.finalize.staticCall(),closed);
  const resumed=await mine(sale.resumeDeposits());
  assert.equal(sale.interface.parseLog(resumed.logs[0]).name,'DepositsResumed');
  assert.equal(await sale.subscriptionReady(),true);
  assert.equal(await sale.startsAt(),start);
  await assert.rejects(sale.resumeDeposits.staticCall(),closed);
  await assert.rejects(buyer.subscribe.staticCall(id,paid),x=>x.revert?.name==='InvalidOrder');
  await mine(buyer.subscribe(id2,paid));
  await mine(sale.pauseDeposits());
  await mine(buyer.finalize());
  await mine(buyer.withdraw(id,1200000n,1140000n));
  assert.equal(await usd.balanceOf(owner),1140000n);
  await mine(sale.resumeDeposits());
  assert.equal(await sale.subscriptionReady(),false);
  assert.equal(await sale.totalRaised(),2n*paid);
});

test('a passed vote needs execution and exact linking, and pausing blocks deployment but not repayments',async t=>{
  const paid=120000000n,id=e.id('voluntary'),idle=e.id('idle'),external=42000000n;
  const {gov,send,owner,other,buyer,dao,sale,mine,usd,agr,fund}=await setup(t,2n*paid,true);
  const args=[other.address,e.id('terms'),external,1900000000];
  const proposal=await sale.proposalHash(...args);
  await mine(sale.activate());await fund();
  await mine(buyer.subscribe(id,paid));await mine(buyer.subscribe(idle,paid));
  await mine(buyer.stake(id,60000000n,proposal,true));
  await mine(sale.finalize());
  const desc='Test partial allocation',hash=e.id(desc);
  const action=[[dao.target],[0n],[dao.interface.encodeFunctionData('acknowledge',[proposal])]];
  const vote=await dao.idFor(proposal,hash);
  await mine(gov.propose(...action,desc));
  await send('evm_mine');await send('evm_mine');
  await mine(gov.castVote(vote,1));
  for(let i=0;i<5;i++)await send('evm_mine');
  assert.equal(await gov.state(vote),4n);
  await assert.rejects(dao.linkVote.staticCall(proposal,hash));
  await assert.rejects(buyer.deployStake.staticCall(owner,id,...args));
  await mine(gov.execute(...action,hash));
  assert.equal(await gov.state(vote),7n);
  await assert.rejects(buyer.deployStake.staticCall(owner,id,...args));
  await mine(dao.linkVote(proposal,hash));
  await mine(sale.pauseDeposits());
  await assert.rejects(buyer.deployStake.staticCall(owner,id,...args),x=>x.revert?.name==='SaleClosed');
  assert.equal(await usd.balanceOf(sale.target),2n*paid);
  assert.equal(await usd.balanceOf(other.address),0n);
  await mine(sale.resumeDeposits());
  await assert.rejects(buyer.deployStake.staticCall(owner,idle,...args));
  await mine(buyer.deployStake(owner,id,...args));
  assert.equal(await sale.vaultBalance(owner,id),78000000n);
  assert.equal(await sale.vaultBalance(owner,idle),paid);
  assert.equal(await usd.balanceOf(other.address),external);
  await mine(sale.pauseDeposits());
  await mine(usd.connect(other).approve(sale.target,external));
  await mine(sale.connect(other).repay(owner,id,external));
  assert.equal(await sale.vaultBalance(owner,id),paid);
  assert.equal(await agr.staked(owner),0n);
  await mine(buyer.withdraw(id,1200000n,1140000n));
  assert.equal(await usd.balanceOf(owner),1140000n);
  assert.equal(await usd.balanceOf(await sale.revenueVault()),60000n);
});

test('at the sale deadline deposits close, pending orders require cancellation and expired mandates stay closed',async t=>{
  const paid=120000000n,id=e.id('pending');
  const {send,owner,other,dao,buyer,sale,mine,agr,fund}=await setup(t,200000000000n);
  const end=Number(await sale.endsAt());
  assert.equal(end,Date.parse('2027-02-05T00:00:00Z')/1000);
  const args=[other.address,e.id('terms'),84000000n,end],proposal=await sale.proposalHash(...args);
  await mine(sale.activate());await fund();
  await mine(buyer.subscribeAndStake(id,paid,proposal,true));
  await mine(dao.vote(proposal,true));
  await send('evm_mine',end-1);
  assert.equal(await sale.subscriptionReady(),true);
  await assert.rejects(sale.finalize.staticCall());
  await send('evm_mine',end);
  assert.equal(await sale.subscriptionReady(),false);
  assert.equal(await sale.finalized(),false);
  await assert.rejects(buyer.subscribe.staticCall(e.id('late'),paid),x=>x.revert?.name==='SaleClosed');
  await assert.rejects(buyer.withdraw.staticCall(id,1200000n,0n));
  await mine(sale.finalize());
  await assert.rejects(buyer.deployStake.staticCall(owner,id,...args));
  assert.equal(await sale.orderGrossLimit(owner,id),0n);
  await mine(buyer.cancelStake(id));
  assert.equal(await sale.orderGrossLimit(owner,id),1200000n);
  assert.equal(await agr.staked(owner),0n);
});

test('membership and USDC approval required, enforcing 100 minimum and 50,000 cumulative per address',async t=>{
  const {members,owner,buyer,sale,mine,usd,usdr,agr}=await setup(t,200000000000n);
  const min=100000000n,limit=50000000000n,id=e.id('minimum');
  assert.equal(await sale.HARD_CAP(),200000000000n);
  assert.equal(await sale.MIN_PER_CALL(),min);
  assert.equal(await sale.MAX_PER_ADDRESS(),limit);
  await mine(sale.activate());
  await mine(usd.seed(owner,limit+min));
  await assert.rejects(buyer.subscribe.staticCall(id,min));
  await mine(usd.approve(sale.target,min));
  await mine(members.exclude(owner));
  await assert.rejects(buyer.subscribe.staticCall(id,min),x=>x.revert?.name==='MembershipRequired');
  await mine(members.exclude(e.ZeroAddress));
  await assert.rejects(buyer.subscribe.staticCall(id,min-1n),x=>x.revert?.name==='InvalidOrder');
  await mine(buyer.subscribe(id,min));
  assert.equal(await usd.allowance(owner,sale.target),0n);
  await mine(usd.approve(sale.target,limit));
  await mine(buyer.subscribe(e.id('top-up'),limit-min));
  await assert.rejects(buyer.subscribe.staticCall(e.id('overflow'),min),x=>x.revert?.name==='InvalidOrder');
  assert.equal(await sale.contributed(owner),limit);
  assert.equal(await usd.balanceOf(sale.target),limit);
  assert.equal(await usdr.balanceOf(owner),limit);
  assert.equal(await agr.balanceOf(owner),limit*1000n);
  assert.equal(await agr.staked(owner),0n);
});

test('transferring USDR leaves the order with its owner, who needs USDR to withdraw',async t=>{
  const paid=120000000n,id=e.id('order');
  const {owner,other,buyer,sale,mine,usdr,fund}=await setup(t,paid);
  await mine(sale.activate());await fund();await mine(buyer.subscribe(id,paid));await mine(sale.finalize());
  await mine(usdr.transfer(other.address,paid));
  assert.equal(await sale.orderGrossLimit(owner,id),1200000n);
  assert.equal(await sale.orderGrossLimit(other.address,id),0n);
  await assert.rejects(buyer.withdraw.staticCall(id,1200000n,1140000n));
  await assert.rejects(sale.connect(other).withdraw.staticCall(id,1200000n,1140000n));
  await mine(usdr.connect(other).transfer(owner,1200000n));await mine(buyer.withdraw(id,1200000n,1140000n));
  assert.equal(await usdr.balanceOf(owner),0n);
});
