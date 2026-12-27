'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const e=require('ethers'), ganache=require('ganache'), solc=require('solc');
const {compileV2,materialize}=require('../operator/v2-artifacts.cjs');
const operator='0x4697F6d7f01E04D2Ae066C3f8183415cAFe10D0C',stable='0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359',registry='0xa102E3fdD64c88765A77F3a6B5DF20eef4a1512d';
const root='0xfba46849FF30982b7cF1747780f4B13669f122Cb', revenue='0x524b999661CA6b83d39c03c79Cb279aB634f9598';
const cap=200000000000n, paid=120000000n, id=e.id('custody order');
const source=`// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
contract USD is ERC20 {
 constructor() ERC20("Test USDC","USDC") {}
 function decimals() public pure override returns(uint8){return 6;}
 function seed(address who,uint n) external {_mint(who,n);}
}
contract Members {
 address public constant rootReferrer=${root};
 address public nonMember;
 function exclude(address who) external {nonMember=who;}
 function members(address who) external view returns(uint,address){
  if(who==nonMember)return(0,address(0));
  return who==rootReferrer?(uint(1),address(0)):(uint(2),rootReferrer);
 }
}`;
const compilation=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources:{'Fixture.sol':{content:source}},settings:{outputSelection:{'*':{'*':['abi','evm.deployedBytecode.object']}}}}),{import:n=>({contents:require('node:fs').readFileSync(require.resolve(n),'utf8')})}));
assert.deepEqual((compilation.errors||[]).filter(x=>x.severity==='error'),[]);
const fixture=compilation.contracts['Fixture.sol'];
const build=compileV2('custody-only');
const saleABI=[
 'function custodyOnly() view returns(bool)','function EXTERNAL_BPS() view returns(uint256)',
 'function activate()','function pauseDeposits()','function resumeDeposits()','function finalize()',
 'function subscriptionReady() view returns(bool)','function startsAt() view returns(uint256)',
 'function usdr() view returns(address)','function agr() view returns(address)',
 'function subscribe(bytes32,uint256)','function withdraw(bytes32,uint256,uint256)',
 'function vaultBalance(address,bytes32) view returns(uint256)','function orderGrossLimit(address,bytes32) view returns(uint256)',
 'function totalRaised() view returns(uint256)','function contributed(address) view returns(uint256)'
];
const assetABI=['function balanceOf(address) view returns(uint256)','function totalSupply() view returns(uint256)',
 'function transfer(address,uint256) returns(bool)','function staked(address) view returns(uint256)','function mint(address,uint256)','function adjustStake(address,uint256,bool)'];
async function setup(t,limit=cap){
 const rpc=ganache.provider({chain:{chainId:137,hardfork:'shanghai',time:new Date('2026-12-27T00:00:00Z')},
  wallet:{unlockedAccounts:[operator]},logging:{quiet:true},miner:{timestampIncrement:0}});
 const p=new e.BrowserProvider(rpc,undefined,{cacheTimeout:-1,pollingInterval:15});
 t.after(async()=>{p.destroy();await rpc.disconnect();});
 const send=(method,...params)=>rpc.request({method,params});
 await send('evm_setAccountBalance',operator,e.toQuantity(e.parseEther('100')));
 await send('evm_setAccountNonce',operator,'0x3');
 for(const [address,name] of [[stable,'USD'],[registry,'Members']])
  await send('evm_setAccountCode',address,'0x'+fixture[name].evm.deployedBytecode.object);
 const ops=await p.getSigner(operator),user=await p.getSigner(),other=await p.getSigner(1),owner=await user.getAddress();
 const tx=await ops.sendTransaction({data:e.concat([build.sale.creation,e.AbiCoder.defaultAbiCoder().encode(['uint256'],[limit])])});
 const receipt=await tx.wait(),sale=new e.Contract(receipt.contractAddress,saleABI,ops),member=sale.connect(user);
 const usd=new e.Contract(stable,fixture.USD.abi,user),members=new e.Contract(registry,fixture.Members.abi,user);
 const usdr=new e.Contract(await sale.usdr(),assetABI,user),agr=new e.Contract(await sale.agr(),assetABI,user);
 const mine=async tx=>(await tx).wait();
 const fund=async(n=limit)=>{await mine(usd.seed(owner,n));await mine(usd.approve(sale.target,n));};
 return {send,ops,user,other,owner,sale,member,usd,members,usdr,agr,mine,fund,receipt,tx};
}
test('custody bytecode is reproducible with no DAO; finalized receipt verifies the exact three runtimes',async t=>{
 const {send,sale,usdr,agr,receipt,tx}=await setup(t);
 const {deployment,verifyDeployment}=await import('../operator/v2-plan.mjs');
 const policy={mode:'custody-only',chainId:137,cap:String(cap),dao:null,governor:null,governorHash:null,deploymentNonce:'0x3'};
 const dep=deployment(policy,build);
 assert.equal(dep.release.sale,sale.target);
 assert.equal(dep.release.usdr,usdr.target);assert.equal(dep.release.agr,agr.target);
 assert.deepEqual(Object.keys(dep.release.hashes).sort(),['agr','sale','usdr']);
 assert.equal(Object.hasOwn(dep.release,'dao'),false);assert.equal(Object.hasOwn(dep.release,'governor'),false);
 assert.equal(await sale.custodyOnly(),true);assert.equal(await sale.EXTERNAL_BPS(),0n);
 await verifyDeployment(send,dep,receipt.hash);
 for(const change of [{dao:root},{governor:root},{governorHash:e.id('bad')},{deploymentNonce:null},{mode:'dao'}])
  assert.throws(()=>deployment({...policy,...change},build));
 assert.throws(()=>materialize(build.sale,{HARD_CAP:cap,usdr:usdr.target,agr:agr.target,dao:root},'custody-only'));
 const altered=(m,...args)=>m==='eth_getCode'&&args[0]===dep.release.sale?'0x1234':send(m,...args);
 await assert.rejects(verifyDeployment(altered,dep,receipt.hash),/runtime/);
 assert.equal(await sale.subscriptionReady(),false);
});
test('custody accepts whole member deposits only, prevents duplicates, keeps full cash with no external call',async t=>{
 const f=await setup(t,paid),{sale,member,usd,usdr,agr,other,owner,mine,fund,members,send}=f;
 await fund();await assert.rejects(member.subscribe.staticCall(id,paid));
 await assert.rejects(member.activate.staticCall());
 await mine(sale.activate());
 await mine(members.exclude(owner));await assert.rejects(member.subscribe.staticCall(id,paid));await mine(members.exclude(e.ZeroAddress));
 await assert.rejects(member.subscribe.staticCall(id,99999999n));
 await assert.rejects(member.subscribe.staticCall(id,100000001n));
 await assert.rejects(member.subscribe.staticCall(e.ZeroHash,paid));
 await mine(sale.pauseDeposits());await assert.rejects(member.subscribe.staticCall(id,paid));await mine(sale.resumeDeposits());
 await mine(member.subscribe(id,paid));
 assert.equal(await sale.totalRaised(),paid);
 assert.equal(await usd.balanceOf(sale.target),paid);assert.equal(await usd.balanceOf(revenue),0n);
 assert.equal(await usdr.balanceOf(owner),paid);assert.equal(await agr.balanceOf(owner),paid*1000n);
 assert.equal(await agr.staked(owner),0n);
 await assert.rejects(member.subscribe.staticCall(id,paid));
 await assert.rejects(agr.mint.staticCall(owner,1n));
 await assert.rejects(agr.adjustStake.staticCall(owner,1n,true));
 await assert.rejects(agr.transfer.staticCall(other.address,1n));
 const forbidden=new e.Interface(['function subscribeAndStake(bytes32,uint256,bytes32,bool)','function stake(bytes32,uint256,bytes32,bool)',
 'function deployStake(address,bytes32,address,bytes32,uint256,uint256)','function repay(address,bytes32,uint256)',
 'function setDAO(address)','function setGovernor(address)','function transferOwnership(address)','function withdraw(address)','function migrate(address)',
 'function execute(address,bytes)','function upgradeTo(address)','function approve(address,uint256)']);
 for(const [name,args] of [['subscribeAndStake',[id,paid,e.id('vote'),true]],['stake',[id,paid,e.id('vote'),true]],
 ['deployStake',[owner,id,other.address,e.id('terms'),paid,1900000000]],['repay',[owner,id,1]],['setDAO',[other.address]],['setGovernor',[other.address]],
 ['transferOwnership',[other.address]],['withdraw',[other.address]],['migrate',[other.address]],['execute',[other.address,'0x']],['upgradeTo',[other.address]],['approve',[other.address,paid]]]){
  for(const from of [owner,operator])await assert.rejects(send('eth_call',{from,to:sale.target,data:forbidden.encodeFunctionData(name,args)},'latest'));
 }
 assert.equal(await usd.balanceOf(sale.target),paid);
 await assert.rejects(member.withdraw.staticCall(id,1200000n,0n));
 await mine(member.finalize());await mine(sale.pauseDeposits());
 assert.equal(await member.orderGrossLimit(owner,id),1200000n);
 await assert.rejects(member.withdraw.staticCall(id,1200001n,0n));
 await mine(member.withdraw(id,1200000n,1140000n));
 assert.equal(await usd.balanceOf(owner),1140000n);assert.equal(await usd.balanceOf(revenue),60000n);
 assert.equal(await usd.balanceOf(sale.target),118800000n);assert.equal(await sale.vaultBalance(owner,id),118800000n);
 assert.equal(await usdr.totalSupply(),118800000n);assert.equal(await agr.totalSupply(),118800000000n);
 await assert.rejects(member.withdraw.staticCall(id,1n,0n));
 await assert.rejects(member.connect(other).withdraw.staticCall(id,1n,0n));
 await send('evm_increaseTime',86400);await send('evm_mine');
 assert.equal(await member.orderGrossLimit(owner,id),1200000n);
});
test('custody cap, deadline and owner-bound redemption survive without external funds',async t=>{
 const {sale,member,owner,other,mine,fund,usd,usdr,agr,send}=await setup(t);
 await fund(cap);await mine(sale.activate());await assert.rejects(member.subscribe.staticCall(id,50001000000n));
 await mine(member.subscribe(id,50000000000n));await assert.rejects(member.subscribe.staticCall(e.id('second'),100000000n));
 await assert.rejects(member.finalize.staticCall()); await send('evm_setTime',Date.parse('2027-02-05T00:00:00Z'));await send('evm_mine');
 assert.equal(await sale.subscriptionReady(),false);await mine(member.finalize());assert.equal(await usd.balanceOf(sale.target),50000000000n);
 await mine(usdr.transfer(other.address,50000000000n));
 await assert.rejects(member.withdraw.staticCall(id,500000000n,475000000n));
 await assert.rejects(member.connect(other).withdraw.staticCall(id,500000000n,475000000n));
 await mine(usdr.connect(other).transfer(owner,50000000000n));
 await mine(member.withdraw(id,500000000n,475000000n));
 assert.equal(await agr.balanceOf(owner),49500000000000n);
 assert.equal(await usd.balanceOf(sale.target),49500000000n);
});
