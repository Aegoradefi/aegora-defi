'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {allocation,policy}=require('../operator/review-network-ilo.cjs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const e = require('ethers');
const ganache = require('ganache');
const solc = require('solc');

const operator = '0x4697F6d7f01E04D2Ae066C3f8183415cAFe10D0C';
const networks = [
  {id:677,stable:'0xaBabc7Ddc03e501d190C676BF3d92ef0e6e87a3C',registry:'0x34b7b11AD27DDb2d0d0913838B6CBC974Ef65DF2'},
  {id:56,stable:'0x55d398326f99059fF775485246999027B3197955'},
  {id:137,stable:'0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359',registry:'0xa102E3fdD64c88765A77F3a6B5DF20eef4a1512d'}
];
const root = '0xfba46849FF30982b7cF1747780f4B13669f122Cb';
const revenue = '0x524b999661CA6b83d39c03c79Cb279aB634f9598';
const face = 10n**6n, principal = 108n*face, issued = 20n*10n**9n;
const build = require('../operator/compile-network-ilo.cjs').compileNetworkILO();
// Independently assert the operator-approved order BOT, BNB, POL.
const caps = [60000,60000,80000], wallets = [15000,15000,20000];
const planHash = allocation(caps,wallets);
const fixtures = `// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
contract USD is ERC20 {
    constructor() ERC20("Test USDC", "USDC") {}
    uint8 public mode;
    function setMode(uint8 value) external { mode=value; }
    function decimals() public view override returns(uint8) { return mode==5 ? 8 : block.chainid==56 ? 18 : 6; }
    function seed(address who,uint n) external { _mint(who,n); }
    function transferFrom(address from,address to,uint n) public override returns(bool) {
        super.transferFrom(from,to,n);
        if (mode==1) _burn(to,1);
        return mode!=2;
    }
    function transfer(address to,uint n) public override returns(bool) {
        super.transfer(to,n);
        if (mode==4) _burn(to,1);
        return mode!=3 || to!=${revenue};
    }
}
contract Members {
    address public constant rootReferrer=${root};
    address public excluded;
    function exclude(address who) external { excluded=who; }
    function members(address who) external view returns(uint,address) {
        if (who==excluded) return (0,address(0));
        return who==rootReferrer ? (uint(1),address(0)) : (uint(2),rootReferrer);
    }
}`;
const compilation = JSON.parse(solc.compile(JSON.stringify({
  language:'Solidity',sources:{'Fixtures.sol':{content:fixtures},
    'Invite.sol':{content:fs.readFileSync(require.resolve('./InviteWalletFixture.sol'),'utf8')}},
  settings:{outputSelection:{'*':{'*':['abi','evm.deployedBytecode.object','evm.bytecode.object']}}}
}),{import:p=>({contents:fs.readFileSync(require.resolve(p),'utf8')})}));
assert.deepEqual((compilation.errors||[]).filter(err=>err.severity==='error'),[]);
const artifacts = compilation.contracts;
const mined = async tx => (await tx).wait();
const reverts = tx => assert.rejects(tx,{code:'CALL_EXCEPTION'});

async function setup(t,{id:chainId,stable,registry},{nonce='0x7',beforeSale}={}) {
  const node = ganache.provider({
    chain:{chainId,hardfork:'shanghai',time:new Date('2026-12-30T00:00:00Z')},
    miner:{timestampIncrement:0},wallet:{deterministic:true,unlockedAccounts:[operator,root]},logging:{quiet:true}
  });
  const rpc = (method,...params) => node.request({method,params});
  const provider = new e.BrowserProvider(node,undefined,{cacheTimeout:-1,pollingInterval:10});
  t.after(async()=>{provider.destroy();await node.disconnect();});
  await rpc('evm_setAccountBalance',operator,e.toQuantity(e.parseEther('100')));
  await rpc('evm_setAccountNonce',operator,nonce);
  await rpc('evm_setAccountBalance',root,e.toQuantity(e.parseEther('100')));
  const [ops,user,other] = await Promise.all([operator,root,1].map(a=>provider.getSigner(a)));
  async function fixture(address,name) {
    const item = artifacts['Fixtures.sol'][name];
    await rpc('evm_setAccountCode',address,'0x'+item.evm.deployedBytecode.object);
    return new e.Contract(address,item.abi,user);
  }

  const usd = await fixture(stable,'USD');
  if (registry) await fixture(registry,'Members');
  if(beforeSale)await beforeSale(ops,provider);
  const factory = new e.ContractFactory(build.abi,build.bytecode,ops);
  const sale = await factory.deploy(chainId,caps,wallets);
  await sale.waitForDeployment();
  const member = sale.connect(user), owner = user.address;
  const usdr = new e.Contract(await sale.usdr(),build.assetABI,user);
  const agr = new e.Contract(await sale.agr(),build.assetABI,user);
  const unit = 10n**BigInt(chainId===56 ? 18 : 6);
  const fund = async n => {
    await mined(usd.seed(owner,n));
    await mined(usd.approve(sale.target,n));
  };
  return {rpc,provider,factory,owner,other,sale,member,usd,usdr,agr,unit,fund,id:await sale.nextOrderId(owner)};
}

for (const [index,chain] of networks.entries()) test('custody '+chain.id+': issue once, settle 100 days and preserve the reserve',async t=>{
  const {rpc,sale,member,owner,other,usd,usdr,agr,unit,fund,id} = await setup(t,chain);
  const paid=120n*unit, reserve=12n*unit;
  assert.equal(await sale.subscriptionReady(),false);
  assert.equal(await sale.paymentToken(),chain.stable);
  assert.equal(await sale.paymentScale(),unit/face);
  assert.equal(await sale.HARD_CAP(),BigInt(caps[index])*unit);
  assert.equal(await sale.MAX_PER_ADDRESS(),BigInt(wallets[index])*unit);
  assert.equal(await sale.allocationHash(),e.keccak256(e.AbiCoder.defaultAbiCoder().encode(
    ['uint256[3]','uint256[3]'],[caps,wallets])));
  assert.equal(await sale.receiptVersion(),4n);
  assert.equal(await sale.EXTERNAL_BPS(),0n);
  const registry=await sale.membershipRegistry();
  if (chain.registry) assert.equal(registry,chain.registry);
  else {
    const members=new e.Contract(registry,build.membershipABI,other);
    assert.equal(await members.rootReferrer(),root);
    assert.equal((await members.members(other.address))[0],0n);
    await reverts(members.join.staticCall(root,'0x'));
  }
  const {chainPreview}=await import('../../site/one-touch/ilo-preview.mjs');
  for(const text of ['100','101','120','10272',String(wallets[index])]) {
    const preview=chainPreview(chain.id,text);
    const [out,agrOut]=await sale.quote(preview.paid);
    assert.equal(preview.usdr,out);
    assert.equal(preview.agr,agrOut);
    assert.equal(preview.reserve,preview.paid/10n);
  }
  assert.deepEqual([...(await sale.quote(paid))],[principal,issued]);
  assert.deepEqual([...(await sale.quote(100n*unit))],[90n*face,16_666_666_666n]);
  for (const amount of [99n*unit,paid+1n,BigInt(wallets[index]+1)*unit]) await reverts(sale.quote(amount));
  if (chain.id===56) await reverts(sale.quote(120n*face));
  await fund(paid*2n);
  await reverts(member.subscribe.staticCall(id,paid));
  await reverts(member.activate.staticCall(planHash));
  await reverts(sale.activate.staticCall(e.ZeroHash));
  await mined(sale.activate(planHash));
  await reverts(sale.activate.staticCall(planHash));
  await mined(sale.pauseDeposits());
  await reverts(member.subscribe.staticCall(id,paid));
  await mined(sale.resumeDeposits());
  const otherId=await sale.nextOrderId(other.address);
  if (chain.id===56) {
    await mined(usd.seed(other.address,paid));
    await mined(usd.connect(other).approve(sale.target,paid));
    await reverts(sale.connect(other).subscribe.staticCall(otherId,paid));
  }
  for (const {id:network} of networks) {
    const key=e.keccak256(e.AbiCoder.defaultAbiCoder().encode(
      ['uint256','address','address','uint256'],[network,sale.target,owner,0]));
    if(network===chain.id) assert.equal(key,id);
    else await reverts(member.subscribe.staticCall(key,paid));
  }
  for (const mode of [1,2]) {
    await mined(usd.setMode(mode));
    await reverts(mined(member.subscribe(id,paid,{gasLimit:1000000})));
    assert.equal(await sale.usedOrder(owner,id),false);
    assert.equal(await usd.balanceOf(sale.target),0n);
    assert.equal(await sale.commonReserve(),0n);
    assert.equal(await usd.allowance(owner,sale.target),paid*2n);
    assert.equal(await usdr.totalSupply(),0n);
    assert.equal(await agr.totalSupply(),0n);
  }
  await mined(usd.setMode(0));
  await mined(member.subscribe(id,paid));
  await reverts(member.subscribe.staticCall(id,paid));
  await reverts(member.subscribe.staticCall(id,100n*unit));
  await reverts(member.subscribe.staticCall(await sale.nextOrderId(owner),BigInt(wallets[index])*unit));
  assert.equal(await sale.usedOrder(owner,id),true);
  assert.equal(await sale.totalRaised(),paid);
  assert.equal(await sale.commonReserve(),reserve);
  assert.equal(await sale.reserveOf(owner,id),reserve);
  assert.equal(await usd.balanceOf(sale.target),paid);
  assert.equal(await sale.outstandingPrincipal(),principal);
  assert.equal(await usdr.balanceOf(owner),principal);
  assert.equal(await agr.balanceOf(owner),issued);
  assert.equal(await agr.issuer(),sale.target);
  await reverts(agr.transfer.staticCall(other.address,1n));
  await reverts(usdr.mint.staticCall(owner,1n));
  await reverts(member.withdraw.staticCall(id,face,0));
  await reverts(sale.finalize.staticCall());
  await rpc('evm_setTime',Date.parse('2027-02-05T00:00:00Z'));
  await rpc('evm_mine');
  await reverts(member.subscribe.staticCall(await sale.nextOrderId(owner),paid));
  await mined(sale.connect(other).finalize());
  const daily=principal/100n, net=daily*95n/100n*(unit/face);
  assert.equal(await sale.orderGrossLimit(owner,id),daily);
  await reverts(member.withdraw.staticCall(id,daily+1n,0));
  await reverts(member.withdraw.staticCall(id,daily,net+1n));
  await reverts(sale.connect(other).withdraw.staticCall(id,daily,net));
  for (const mode of [3,4]) {
    await mined(usd.setMode(mode));
    await reverts(mined(member.withdraw(id,daily,net,{gasLimit:600000})));
    assert.equal(await sale.orderGrossLimit(owner,id),daily);
    assert.equal(await usdr.balanceOf(owner),principal);
    assert.equal(await usd.balanceOf(owner),paid);
  }
  await mined(usd.setMode(0));
  const data=sale.interface.encodeFunctionData('withdraw',[id,daily,net]);
  // All RPCs here go to this isolated Ganache instance.
  for (let day=0;day<100;day++) {
    if (day) { await rpc('evm_increaseTime',86400); await rpc('evm_mine'); }
    const hash=await rpc('eth_sendTransaction',{from:owner,to:sale.target,data,gas:'0x927c0'});
    assert.equal((await rpc('eth_getTransactionReceipt',hash)).status,'0x1');
    if (!day) await reverts(member.withdraw.staticCall(id,daily,net));
  }
  assert.equal(await usdr.totalSupply(),0n);
  assert.equal(await agr.totalSupply(),0n);
  assert.equal(await sale.outstandingPrincipal(),0n);
  assert.equal(await usd.balanceOf(owner)-paid,1026n*unit/10n);
  assert.equal(await usd.balanceOf(revenue),54n*unit/10n);
  assert.equal(await usd.balanceOf(sale.target),reserve);
  await reverts(member.withdraw.staticCall(id,1n,0));
});

test('reject chain, operator, allocation and token precision mismatches before deployment',async t=>{
  const {factory,provider,other,usd}=await setup(t,networks[1]);
  const deploy=async (id=56,c=caps,w=wallets,from=operator)=>
    provider.call({...await factory.getDeployTransaction(id,c,w),from});
  await reverts(deploy(137));
  await reverts(deploy(56,caps,wallets,other.address));
  await reverts(deploy(56,[60000,60001,80000]));
  // Same totals with a different split must not create a deployable alternative.
  await reverts(deploy(56,[50000,70000,80000]));
  await reverts(deploy(56,caps,[14000,16000,20000]));
  await reverts(deploy(56,[60000,60000,79999]));
  await reverts(deploy(56,caps,[15001,15000,20000]));
  await reverts(deploy(56,caps,[15000,99,20000]));
  await reverts(deploy(56,[14999,60000,80000]));
  await mined(usd.setMode(5));
  await reverts(deploy());
});

test('independent BNB membership rejects BOT and POL invites and a local member can subscribe once',async t=>{
  const {rpc,provider,other,sale,usd,usdr,agr,unit} = await setup(t,networks[1]);
  const addr=await sale.membershipRegistry();
  const registry=new e.Contract(addr,build.membershipABI,other);
  const local=e.Wallet.createRandom();
  const fixture=artifacts['Invite.sol'].InviteWalletFixture;
  const mock=await new e.ContractFactory(fixture.abi,fixture.evm.bytecode.object,other).deploy(local.address);
  await mock.waitForDeployment();
  await rpc('evm_setAccountCode',root,await provider.getCode(mock.target));
  const invite=chainId=>local.signTypedData({name:'Aegora ILO',version:'1',chainId,verifyingContract:addr},
    {ReferralInvite:[{name:'referrer',type:'address'}]},{referrer:root});
  for (const chainId of [677,137]) await reverts(registry.join.staticCall(root,await invite(chainId)));
  const id=await sale.nextOrderId(other.address), paid=120n*unit, buyer=sale.connect(other);
  await mined(sale.activate(planHash));
  await mined(usd.seed(other.address,paid));
  await mined(usd.connect(other).approve(sale.target,paid));
  await reverts(buyer.subscribe.staticCall(id,paid));
  const signature=await invite(56);
  await mined(registry.join(root,signature));
  await reverts(registry.join.staticCall(root,signature));
  assert.deepEqual([...(await registry.members(other.address))],[2n,root]);
  await mined(buyer.subscribe(id,paid));
  assert.equal(await usdr.balanceOf(other.address),principal);
  assert.equal(await agr.balanceOf(other.address),issued);
  assert.equal(await sale.commonReserve(),12n*unit);
});

// Run unchanged verification code against a private copy of the policy that
// pins this Ganache creation. Never replace or relax the mainnet receipt.
async function simulatedReview(t,txHash){
  const dir=fs.mkdtempSync(path.join(__dirname,'../.ilo-review-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  for(const file of ['compile-network-ilo.cjs','review-network-ilo.cjs','network-ilo-preflight.mjs',
      'polygon-ilo-order.mjs','polygon-ilo-receipt.cjs','v2-plan.mjs','v2-artifacts.cjs'])
    fs.copyFileSync(path.join(__dirname,'../operator',file),path.join(dir,file));
  const local={...require('../operator/v2-policy.json'),deploymentTx:txHash};
  fs.writeFileSync(path.join(dir,'v2-policy.json'),JSON.stringify(local));
  const load=file=>import(pathToFileURL(path.join(dir,file)));
  const {inspectSlot}=await load('network-ilo-preflight.mjs');
  const {verifyPriorV2}=await load('polygon-ilo-order.mjs');
  const {reviewDeployments}=require(path.join(dir,'review-network-ilo.cjs'));
  function pinILO(receipt){
    const recorded={...require('../operator/polygon-ilo-receipt.json'),deploymentTx:receipt.hash,
      blockHash:receipt.blockHash,blockNumber:e.toQuantity(receipt.blockNumber)};
    fs.writeFileSync(path.join(dir,'polygon-ilo-receipt.json'),JSON.stringify(recorded));
  }
  return {inspectSlot,verifyPriorV2,reviewDeployments,pinILO};
}

test('three exact creations share one cap table and cannot be substituted for each other',async t=>{
  const {deployment}=await import('../operator/v2-plan.mjs');
  const {release,nonce,init}=deployment(require('../operator/v2-policy.json'));
  const {candidate}=await import('../../site/one-touch/preflight.mjs');
  assert.equal(nonce,'0x3');
  let v2TxHash,local;
  async function deployV2First(ops,provider){
    const receipt=await mined(ops.sendTransaction({data:init,nonce:3}));
    assert.equal(receipt.contractAddress,release.sale);
    v2TxHash=receipt.hash;
    local=await simulatedReview(t,v2TxHash);
    const {inspectSlot,verifyPriorV2}=local;
    const v2=new e.Contract(release.sale,['function subscriptionReady() view returns(bool)'],provider);
    assert.equal(await v2.subscriptionReady(),false);
    const slot=await inspectSlot(137,async(method,params)=>{
      // Only the legacy Polygon ILO is absent from this local chain.
      if(method==='eth_call' && params[0].to===candidate.sale){
        assert.ok(['subscriptionReady()','totalRaised()'].some(name=>params[0].data===e.id(name).slice(0,10)));
        return e.toBeHex(0,32);
      }
      return provider.send(method,params);
    },v2TxHash);
    assert.equal(slot.confirmed,'4');
    assert.equal(slot.pending,'4');
    assert.equal(slot.addresses.sale,e.getCreateAddress({from:operator,nonce:4}));
    assert.deepEqual(slot.blockers,['polygon-ilo-already-deployed']);
    assert.deepEqual(slot.priorV2,{txHash:v2TxHash,sale:release.sale,block:String(receipt.blockNumber)});
    const read=(method,params)=>provider.send(method,params);
    await assert.rejects(verifyPriorV2(read,v2TxHash,3,receipt.blockNumber),/finalized Polygon V2/);
    await assert.rejects(verifyPriorV2(read,v2TxHash,4,receipt.blockNumber-1),/later/);
    for(const [mutate,reason] of [
      [(m,r)=>m==='eth_getTransactionReceipt'?{...r,status:'0x0'}:r,/creation/],
      [(m,r)=>m==='eth_getCode'?'0x6000':r,/runtime/],
      [(m,r)=>m==='eth_getBlockByNumber'?{...r,transactions:[]}:r,/Noncanonical/]
    ]){
      const altered=async(m,p)=>mutate(m,await read(m,p));
      await assert.rejects(verifyPriorV2(altered,v2TxHash,4,receipt.blockNumber),reason);
    }
  }
  const sources=[];
  for(const chain of networks) {
    // All three simulated ILOs still have the same address. Only Polygon needs V2.
    const pol=chain.id===137;
    const {provider,sale}=await setup(t,chain,pol?{nonce,beforeSale:deployV2First}:{nonce:'0x4'});
    assert.equal(sale.deploymentTransaction().nonce,4);
    if(pol)local.pinILO(await sale.deploymentTransaction().wait());
    sources.push({chainId:chain.id,provider,txHash:sale.deploymentTransaction().hash,...(pol?{v2TxHash}:{})});
  }
  const {reviewDeployments}=local;
  const reviewed=await reviewDeployments({sources,caps,walletCaps:wallets});
  assert.deepEqual(reviewed.map(x=>x.chainId),[677,56,137]);
  assert.ok(reviewed.every(x=>x.allocationHash===allocation(caps,wallets)));
  assert.equal(new Set(reviewed.map(x=>x.sale)).size,1); // Same address, different networks.
  const polygon=sources.find(s=>s.chainId===137);
  for(const invalid of [undefined,polygon.txHash]){
    const changed=sources.map(s=>s===polygon?{...s,v2TxHash:invalid}:s);
    await assert.rejects(reviewDeployments({sources:changed,caps,walletCaps:wallets}));
  }
  for(const invalid of [[200000,200000,200000],[100,200],['60000',60000,80000]])
    assert.throws(()=>allocation(invalid,wallets));
  await assert.rejects(reviewDeployments({sources,caps:[50000,70000,80000],walletCaps:wallets}),/allocation mismatch/);
  const swapped=sources.map((s,i)=>({...s,provider:sources[(i+1)%3].provider}));
  await assert.rejects(reviewDeployments({sources:swapped,caps,walletCaps:wallets}),/chain or finality/);
});

test('pinned Polygon ILO requires its own finalized creation and all three exact runtimes',async()=>{
  const {record,expectedPolygonCode,verifyPolygonReceipt}=require('../operator/polygon-ilo-receipt.cjs');
  const {init,code}=expectedPolygonCode(build);
  const {deploymentTx:hash,nonce,blockHash,blockNumber}=record;
  const tx={chainId:'0x89',from:operator,to:null,value:'0x0',nonce,hash,input:init,blockNumber,blockHash};
  const receipt={transactionHash:hash,status:'0x1',from:operator,to:null,contractAddress:record.sale,blockHash,blockNumber};
  const block={number:blockNumber,hash:blockHash,transactions:[hash]};
  const head={number:e.toQuantity(BigInt(blockNumber)+1n),hash:e.id('final')};
  async function read(method,[arg,tag]){
    if(method==='eth_chainId')return '0x89';
    if(method==='eth_getBlockByNumber')return arg===blockNumber?block:head;
    if(method==='eth_getCode'){
      assert.equal(tag,head.number);
      const key=Object.keys(code).find(key=>record[key]===arg);
      assert.ok(key);
      return code[key];
    }
    assert.equal(arg,hash);
    if(method==='eth_getTransactionByHash')return tx;
    if(method==='eth_getTransactionReceipt')return receipt;
    assert.fail('unexpected method '+method);
  }
  assert.equal(await verifyPolygonReceipt(read,hash,build),record);
  await assert.rejects(verifyPolygonReceipt(()=>assert.fail('unrelated receipt'),e.id('other'),build),/wrong Polygon ILO receipt/);
  for(const [method,replacement,reason] of [
    ['eth_chainId','0x38',/noncanonical/],
    ['eth_getTransactionReceipt',{...receipt,status:'0x0'},/inconsistent/],
    ['eth_getTransactionReceipt',{...receipt,contractAddress:record.agr},/inconsistent/],
    ['eth_getTransactionByHash',{...tx,input:init+'00'},/inconsistent/],
    ['eth_getTransactionByHash',{...tx,nonce:'0x5'},/inconsistent/],
    ['eth_getBlockByNumber',{...block,transactions:[]},/noncanonical/],
    ['eth_getBlockByNumber',{...block,number:'0x1'},/unfinalized/]
  ]){
    const changed=(m,p)=>m===method?replacement:read(m,p);
    await assert.rejects(verifyPolygonReceipt(changed,hash,build),reason);
  }
  for(const key of ['sale','usdr','agr']){
    const changed=(m,p)=>m==='eth_getCode' && p[0]===record[key]?'0x6000':read(m,p);
    await assert.rejects(verifyPolygonReceipt(changed,hash,build),new RegExp('bytecode '+key));
  }
});

test('the approved split has one hash and matches the new ILO calculator only',async()=>{
  const {iloLimits,chainPreview}=await import('../../site/one-touch/ilo-preview.mjs');
  assert.equal(planHash,policy.hash);
  assert.deepEqual(policy.caps,caps);
  assert.deepEqual(policy.walletCaps,wallets);
  for(const [index,{id}] of networks.entries()) {
    assert.deepEqual(iloLimits[id],{cap:caps[index],wallet:wallets[index]});
    assert.equal(chainPreview(id,String(wallets[index])).paid,BigInt(wallets[index])*10n**(id===56?18n:6n));
    assert.throws(()=>chainPreview(id,String(wallets[index]+1)),/amount/);
  }
  assert.throws(()=>allocation([60000,80000,60000],wallets),/mismatch/);
  assert.throws(()=>allocation(caps,[14000,16000,20000]),/mismatch/);
});
