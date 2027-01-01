'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const e = require('ethers');
const ganache = require('ganache');
const solc = require('solc');

const operator = '0x4697F6d7f01E04D2Ae066C3f8183415cAFe10D0C';
const stable = '0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359';
const registry = '0xa102E3fdD64c88765A77F3a6B5DF20eef4a1512d';
const root = '0xfba46849FF30982b7cF1747780f4B13669f122Cb';
const revenue = '0x524b999661CA6b83d39c03c79Cb279aB634f9598';
const unit = 10n ** 6n, cap = 200_000n * unit, paid = 120n * unit;
const principal = 108n * unit, reserve = 12n * unit, issued = 20_000_000_000n;
const saleFile = 'contracts/polygon/PolygonCustodyILO.sol';

// Inject code only into an isolated in-memory Polygon network. The token can
// return false or credit one unit too little, including after a real transfer.
const fixtures = `// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
contract USD is ERC20 {
    constructor() ERC20("Test USDC", "USDC") {}
    uint8 public mode;
    function setMode(uint8 value) external { mode=value; }
    function decimals() public pure override returns(uint8) { return 6; }
    function seed(address who,uint n) external { _mint(who,n); }
    function transferFrom(address from,address to,uint n) public override returns(bool) {
        super.transferFrom(from,to,n);
        if (mode==1) _burn(to,1);
        return mode!=2;
    }
    function transfer(address to,uint n) public override returns(bool) {
        super.transfer(to,n);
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
const read = file => fs.readFileSync(file.startsWith('@') ? require.resolve(file) : path.resolve(__dirname,'../..',file),'utf8');
assert.match(solc.version(),/^0\.8\.24\+commit\.e11b9ed9\./);
const compilation = JSON.parse(solc.compile(JSON.stringify({
  language:'Solidity', sources:{[saleFile]:{content:read(saleFile)},'Fixtures.sol':{content:fixtures}},
  settings:{optimizer:{enabled:true,runs:200},evmVersion:'shanghai',
    outputSelection:{[saleFile]:{PolygonCustodyILO:['abi','evm.bytecode.object','evm.deployedBytecode.object']},
      'Fixtures.sol':{'*':['abi','evm.deployedBytecode.object']},'contracts/polygon/PolygonPrincipalV2.sol':{PrincipalAssetV2:['abi']}}}
}),{import:file=>({contents:read(file)})}));
assert.deepEqual((compilation.errors||[]).filter(err=>err.severity==='error'),[]);
const artifacts = compilation.contracts;
const build = artifacts[saleFile].PolygonCustodyILO;
const tokenABI = artifacts['contracts/polygon/PolygonPrincipalV2.sol'].PrincipalAssetV2.abi;
const mined = async tx => (await tx).wait();
const reverts = tx => assert.rejects(tx,{code:'CALL_EXCEPTION'});

async function setup(t,limit=cap) {
  const node = ganache.provider({
    chain:{chainId:137,hardfork:'shanghai',time:new Date('2026-12-30T00:00:00Z')},
    miner:{timestampIncrement:0},wallet:{deterministic:true,unlockedAccounts:[operator]},logging:{quiet:true}
  });
  const rpc = (method,...params) => node.request({method,params});
  const provider = new e.BrowserProvider(node,undefined,{cacheTimeout:-1,pollingInterval:10});
  t.after(async()=>{provider.destroy();await node.disconnect();});
  await rpc('evm_setAccountBalance',operator,e.toQuantity(e.parseEther('100')));
  // Use a free local nonce. Nonce zero is already the mocked registry.
  await rpc('evm_setAccountNonce',operator,'0x7');
  const [ops,user,other] = await Promise.all([operator,0,1].map(a=>provider.getSigner(a)));
  async function fixture(address,name) {
    const item = artifacts['Fixtures.sol'][name];
    await rpc('evm_setAccountCode',address,'0x'+item.evm.deployedBytecode.object);
    return new e.Contract(address,item.abi,user);
  }
  const usd = await fixture(stable,'USD'), members = await fixture(registry,'Members');
  const factory = new e.ContractFactory(build.abi,build.evm.bytecode.object,ops);
  const sale = await factory.deploy(limit);
  await sale.waitForDeployment();
  const member = sale.connect(user), owner = user.address;
  const usdr = new e.Contract(await sale.usdr(),tokenABI,user), agr = new e.Contract(await sale.agr(),tokenABI,user);
  const fund = async (n=paid,buyer=user) => {
    await mined(usd.seed(buyer.address,n));
    await mined(usd.connect(buyer).approve(sale.target,n));
  };
  return {rpc,provider,factory,owner,user,other,sale,member,usd,usdr,agr,members,fund,id:await sale.nextOrderId(owner)};
}

test('offline compiler matches the simulation and keeps the reviewed 200,000 USDC creation code distinct from V2',()=>{
  const {PolygonCustodyILO} = require('../operator/compile.cjs').compilePolygonCustodyILO();
  assert.equal(PolygonCustodyILO.bytecode,'0x'+build.evm.bytecode.object);
  const init=e.concat([PolygonCustodyILO.bytecode,e.AbiCoder.defaultAbiCoder().encode(['uint256'],[cap])]);
  assert.equal(e.keccak256(init),'0xcc9e3332690b0a32761252bbfea6211f56d93e4f7c36bd96336f9c3b4952018f');
});

test('the ILO has no spending, migration, staking, upgrade or reserve sweep entry point',()=>{
  const calls = build.abi.filter(item=>['function','receive','fallback'].includes(item.type) &&
    !['pure','view'].includes(item.stateMutability));
  assert.deepEqual(calls.map(item=>e.Fragment.from(item).format('sighash')).sort(),[
    'activate()', 'finalize()', 'pauseDeposits()', 'resumeDeposits()',
    'subscribe(bytes32,uint256)', 'withdraw(bytes32,uint256,uint256)'
  ]);
  assert.ok(build.evm.bytecode.object.length/2+32<=49152);
  assert.ok(build.evm.deployedBytecode.object.length/2<=24576);
});

test('Polygon ILO deploys closed, gates member orders, mints direct AGR and rejects duplicate or substituted orders',async t=>{
  const {sale,member,usd,usdr,agr,members,owner,other,fund,id} = await setup(t);
  assert.equal(await sale.receiptVersion(),3n);
  assert.equal(await sale.custodyOnly(),true);
  assert.equal(await sale.EXTERNAL_BPS(),0n);
  assert.equal(await sale.subscriptionReady(),false);
  assert.deepEqual([...(await sale.quote(paid))],[principal,issued]);
  assert.deepEqual([...(await sale.quote(100n*unit))],[90n*unit,16_666_666_666n]);
  const {iloPreview} = await import('../../site/one-touch/ilo-preview.mjs');
  for (const value of ['100','101','120','12345','50000']) {
    const amount = BigInt(value)*unit;
    const [usdr,agr] = await sale.quote(amount);
    assert.deepEqual(iloPreview(value),{paid:amount,usdr,agr,reserve:amount-usdr});
  }
  for (const [value,amount] of [['99',99n*unit],['100.000001',100n*unit+1n],['50001',50_001n*unit]]) {
    assert.throws(()=>iloPreview(value),/amount/);
    await reverts(sale.quote(amount));
  }
  assert.notEqual(id,await sale.nextOrderId(other.address));
  assert.equal(await usdr.decimals(),6n);
  assert.equal(await agr.decimals(),9n);
  assert.equal(await agr.issuer(),sale.target);
  assert.equal(await usdr.issuer(),sale.target);
  await fund(paid*2n);
  await reverts(member.subscribe.staticCall(id,paid));
  await reverts(member.activate.staticCall());
  await mined(sale.activate());
  await reverts(sale.activate.staticCall());
  await reverts(member.pauseDeposits.staticCall());
  await mined(sale.pauseDeposits());
  await reverts(member.subscribe.staticCall(id,paid));
  await reverts(member.resumeDeposits.staticCall());
  await mined(sale.resumeDeposits());
  await mined(members.exclude(owner));
  await reverts(member.subscribe.staticCall(id,paid));
  await mined(members.exclude(e.ZeroAddress));
  for (const n of [99n*unit,100n*unit+1n]) await reverts(member.subscribe.staticCall(id,n));
  for (const bad of [e.ZeroHash,e.id('arbitrary'),await sale.nextOrderId(other.address)])
    await reverts(member.subscribe.staticCall(bad,paid));
  const receipt = await mined(member.subscribe(id,paid));
  const events = receipt.logs.filter(l=>l.address===sale.target).map(l=>sale.interface.parseLog(l)).filter(l=>l.name==='ILOIssued');
  assert.equal(events.length,1);
  assert.deepEqual([...events[0].args],[owner,id,paid,principal,issued,reserve]);
  assert.equal(await sale.usedOrder(owner,id),true);
  assert.notEqual(await sale.nextOrderId(owner),id);
  // Both allowance and available balance can still fund a second order.
  await reverts(member.subscribe.staticCall(id,paid));
  await reverts(member.subscribe.staticCall(id,100n*unit));
  await reverts(member.subscribe.staticCall(e.id('replacement'),paid));
  assert.equal(await usd.balanceOf(owner),paid);
  assert.equal(await usd.balanceOf(sale.target),paid);
  for (const who of [operator,revenue,root]) assert.equal(await usd.balanceOf(who),0n);
  assert.equal(await sale.totalRaised(),paid);
  assert.equal(await sale.contributed(owner),paid);
  assert.equal(await sale.outstandingPrincipal(),principal);
  assert.equal(await sale.commonReserve(),reserve);
  assert.equal(await sale.reserveOf(owner,id),reserve);
  assert.equal(await sale.vaultBalance(owner,id),principal);
  assert.equal(await usdr.balanceOf(owner),principal);
  assert.equal(await agr.balanceOf(owner),issued);
  assert.equal(await agr.totalSupply(),issued);
  assert.equal(await agr.staked(owner),0n);
  await reverts(agr.transfer.staticCall(other.address,1n));
  await reverts(agr.mint.staticCall(owner,1n));
  await reverts(agr.adjustStake.staticCall(owner,1n,true));
  await reverts(usdr.mint.staticCall(owner,1n));
  await reverts(member.withdraw.staticCall(id,unit,0n));
});

test('inexact and failed USDC receipts revert the transfer, allowance, order, supply and reserve, then permit one retry',async t=>{
  const {sale,member,usd,usdr,agr,owner,fund,id} = await setup(t);
  await mined(sale.activate());
  await fund();
  for (const mode of [1,2]) {
    await mined(usd.setMode(mode));
    await reverts(mined(member.subscribe(id,paid,{gasLimit:1_000_000n})));
    assert.equal(await usd.balanceOf(owner),paid);
    assert.equal(await usd.allowance(owner,sale.target),paid);
    assert.equal(await usd.balanceOf(sale.target),0n);
    assert.equal(await sale.usedOrder(owner,id),false);
    assert.equal(await sale.nextOrderId(owner),id);
    assert.equal(await sale.totalRaised(),0n);
    assert.equal(await sale.contributed(owner),0n);
    assert.equal(await sale.outstandingPrincipal(),0n);
    assert.equal(await sale.commonReserve(),0n);
    assert.equal(await usdr.totalSupply(),0n);
    assert.equal(await agr.totalSupply(),0n);
  }
  await mined(usd.setMode(0));
  await mined(member.subscribe(id,paid));
  assert.equal(await usd.allowance(owner,sale.target),0n);
  assert.equal(await sale.totalRaised(),paid);
});

test('offer cap, cumulative wallet cap and deadline are based on paid USDC, including the reserve',async t=>{
  const {sale,member,usd,other,owner,user,provider,rpc,factory,fund,id} = await setup(t,50_100n*unit);
  const deploy = async (n,from) => provider.call({...await factory.getDeployTransaction(n),from});
  for (const invalid of [99n*unit,cap+unit,paid+1n]) await reverts(deploy(invalid,operator));
  await reverts(deploy(cap,user.address));
  await fund(cap);
  await fund(paid,other);
  await mined(sale.activate());
  await reverts(member.subscribe.staticCall(id,50_001n*unit));
  await mined(member.subscribe(id,50_000n*unit));
  await reverts(member.subscribe.staticCall(await sale.nextOrderId(owner),100n*unit));
  const another = sale.connect(other), next = await sale.nextOrderId(other.address);
  await reverts(another.subscribe.staticCall(next,101n*unit));
  await another.subscribe.staticCall(next,100n*unit);
  await reverts(sale.finalize.staticCall());
  await rpc('evm_setTime',Date.parse('2027-02-05T00:00:00Z'));
  await rpc('evm_mine');
  await reverts(another.subscribe.staticCall(next,100n*unit));
  await mined(member.finalize());
  assert.equal(await usd.balanceOf(sale.target),50_000n*unit);
  assert.equal(await sale.commonReserve(),5_000n*unit);
  assert.equal(await sale.outstandingPrincipal(),45_000n*unit);
  await reverts(sale.finalize.staticCall());
});

test('100 daily exits burn all 108 USDR and 20 AGR, and only 12 common USDC remains',async t=>{
  const {rpc,sale,member,owner,other,usd,usdr,agr,fund,id} = await setup(t,paid);
  await fund();
  await mined(sale.activate());
  await mined(member.subscribe(id,paid));
  assert.equal(await sale.subscriptionReady(),false);
  assert.equal(await sale.orderGrossLimit(owner,id),0n);
  await mined(member.finalize());
  assert.equal(await usd.balanceOf(sale.target),paid);
  const daily = principal/100n, net = daily*95n/100n;
  assert.equal(await sale.orderGrossLimit(owner,id),daily);
  assert.equal(await sale.burnQuote(owner,id,daily),issued/100n);
  await reverts(sale.connect(other).withdraw.staticCall(id,daily,net));
  await reverts(sale.withdraw.staticCall(id,daily,net));
  await reverts(member.withdraw.staticCall(id,daily+1n,net));
  await reverts(member.withdraw.staticCall(id,daily,net+1n));
  await mined(usd.setMode(3));
  await reverts(mined(member.withdraw(id,daily,net,{gasLimit:600_000n})));
  assert.equal(await usd.balanceOf(owner),0n);
  assert.equal(await usdr.balanceOf(owner),principal);
  assert.equal(await agr.balanceOf(owner),issued);
  assert.equal(await sale.orderGrossLimit(owner,id),daily);
  await mined(usd.setMode(0));
  await mined(member.withdraw(id,daily,net));
  await reverts(member.withdraw.staticCall(id,daily,net));
  for (let day=1;day<99;day++) {
    await rpc('evm_increaseTime',86400);
    await rpc('evm_mine');
    await mined(member.withdraw(id,daily,net,{gasLimit:600_000n}));
  }
  // The last micro-USDC is payable. The cumulative fee and AGR burn across
  // both withdrawals must match a single final redemption without dust.
  await rpc('evm_increaseTime',86400);
  await rpc('evm_mine');
  await mined(member.withdraw(id,daily-1n,net-1n));
  assert.equal(await sale.orderGrossLimit(owner,id),1n);
  assert.equal(await sale.burnQuote(owner,id,1n),await agr.totalSupply());
  await mined(member.withdraw(id,1n,1n));
  assert.equal(await usdr.totalSupply(),0n);
  assert.equal(await agr.totalSupply(),0n);
  assert.equal(await sale.outstandingPrincipal(),0n);
  assert.equal(await sale.orderGrossLimit(owner,id),0n);
  assert.equal(await sale.vaultBalance(owner,id),0n);
  assert.equal(await sale.commonReserve(),reserve);
  assert.equal(await sale.reserveOf(owner,id),reserve);
  assert.equal(await usd.balanceOf(sale.target),reserve);
  assert.equal(await usd.balanceOf(owner),102_600_000n);
  assert.equal(await usd.balanceOf(revenue),5_400_000n);
  await rpc('evm_increaseTime',86400);
  await rpc('evm_mine');
  await reverts(member.withdraw.staticCall(id,daily,0n));
});
