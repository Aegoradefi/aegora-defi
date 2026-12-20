const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),e=require('ethers'),solc=require('solc'),ganache=require('ganache');
const base=path.resolve(__dirname,'..'),file='polygon/PolygonPrincipalV2.sol';
const sources={
  [file]:{content:fs.readFileSync(path.join(base,file),'utf8')},
  'Mock.sol':{content:`// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
contract USD is ERC20 {
    constructor() ERC20("USD","USD") {}
    function decimals() public pure override returns(uint8){return 6;}
    function seed(address to,uint n) external { _mint(to,n); }
}
contract Members {
    address public constant rootReferrer=0xfba46849FF30982b7cF1747780f4B13669f122Cb;
    function members(address who) external pure returns(uint,address){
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
async function setup(t){
  const operator='0x4697F6d7f01E04D2Ae066C3f8183415cAFe10D0C',reserve='0x04BB135F464671d5F61Dc10b3348C13aFa4d80bb';
  const root='0xfba46849FF30982b7cF1747780f4B13669f122Cb';
  const rpc=ganache.provider({chain:{chainId:137,time:new Date('2026-12-18T00:00:00Z')},
    wallet:{unlockedAccounts:[operator,reserve,root]},logging:{quiet:true},miner:{timestampIncrement:0}});
  const p=new e.BrowserProvider(rpc,undefined,{cacheTimeout:-1,pollingInterval:15});
  t.after(async()=>{p.destroy();await rpc.disconnect();});
  const send=(method,...params)=>rpc.request({method,params});
  const mine=async x=>(await x).wait();
  for(const a of [operator,reserve,root])await send('evm_setAccountBalance',a,e.toQuantity(e.parseEther('10')));
  const user=await p.getSigner(),owner=await user.getAddress(),other=await p.getSigner(1);
  const stable='0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359',registry='0xa102E3fdD64c88765A77F3a6B5DF20eef4a1512d';
  for(const [to,k] of [[stable,'USD'],[registry,'Members']])
    await send('evm_setAccountCode',to,'0x'+build.contracts['Mock.sol'][k].evm.deployedBytecode.object);
  const usd=new e.Contract(stable,build.contracts['Mock.sol'].USD.abi,user);
  await send('evm_setAccountNonce',operator,'0x3');
  return {operator,reserve,root,p,send,mine,user,owner,other,usd};
}
test('Polygon V2 issues only after collection, blocks AGR transfers and settles proportional exits atomically',async t=>{
  const {operator,reserve,p,send,mine,user,owner,other,usd}=await setup(t);
  const sale=await new e.ContractFactory(art.abi,art.evm.bytecode.object,await p.getSigner(operator)).deploy(120000000);
  await sale.waitForDeployment();
  const buyer=sale.connect(user),id=e.id('unit'),asset=addr=>new e.Contract(addr,build.contracts[file].PrincipalAssetV2.abi,user);
  const agr=asset(await sale.agr()),usdr=asset(await sale.usdr());
  await assert.rejects(buyer.subscribe.staticCall(id,120000000));
  const second=await new e.ContractFactory(art.abi,art.evm.bytecode.object,await p.getSigner(operator)).deploy(200000018);
  await second.waitForDeployment();
  await mine(second.activate());
  await mine(usd.seed(owner,200000018));await mine(usd.approve(second.target,200000018));
  await mine(second.connect(user).subscribe(id,100000009));
  await assert.rejects(second.connect(user).subscribe.staticCall(id,100000009));
  await mine(second.connect(user).subscribe(e.id('another'),100000009));
  await mine(second.finalize());
  assert.equal(await second.allocatedBudget(),20000000n);
  assert.equal(await asset(await second.usdr()).totalSupply(),180000018n);
  const initialReserve=await usd.balanceOf(reserve);
  assert.equal(initialReserve,54000006n);
  await mine(sale.activate());
  await assert.rejects(buyer.subscribe.staticCall(id,120000000));
  assert.equal(await agr.totalSupply(),0n);
  await mine(usd.seed(owner,120000000));await mine(usd.approve(sale.target,120000000));
  await mine(buyer.subscribe(id,120000000));
  assert.equal(await agr.balanceOf(owner),120000000000n);
  assert.equal(await usdr.balanceOf(owner),108000000n);
  await assert.rejects(agr.transfer.staticCall(reserve,1));
  await mine(agr.approve(other.address,100));
  await assert.rejects(agr.connect(other).transferFrom.staticCall(owner,reserve,100));
  await assert.rejects(agr.mint.staticCall(owner,1));
  await assert.rejects(buyer.withdraw.staticCall(id,1080000,0));
  await mine(buyer.finalize());
  assert.equal(await usd.balanceOf(reserve),initialReserve+32400000n);
  assert.equal(await usd.balanceOf(await sale.operatingWallet()),126000012n+75600000n);
  assert.equal(await sale.referralReserve(),6000000n);
  assert.equal(await buyer.burnQuote(owner,id,108000000),120000000000n);
  await assert.rejects(mine(buyer.withdraw(id,1080000,0,{gasLimit:900000})));
  assert.equal(await agr.balanceOf(owner),120000000000n);
  assert.equal(await usdr.balanceOf(owner),108000000n);
  await mine(usd.connect(await p.getSigner(reserve)).approve(sale.target,108000000));
  await mine(agr.setStake(120000000000n));
  await assert.rejects(buyer.withdraw.staticCall(id,1080000,0));
  await mine(agr.setStake(0));
  await assert.rejects(buyer.withdraw.staticCall(id,1080001,0));
  await assert.rejects(buyer.withdraw.staticCall(id,1080000,1080000));
  await mine(buyer.withdraw(id,333333,0));
  await mine(buyer.withdraw(id,746667,0));
  assert.equal(await usd.balanceOf(owner),1026000n);
  assert.equal(await usdr.balanceOf(owner),106920000n);
  assert.equal(await agr.balanceOf(owner),118800000000n);
  assert.equal(await buyer.burnQuote(owner,id,106920000),118800000000n);
  await assert.rejects(buyer.withdraw.staticCall(id,100,0));
  await send('evm_increaseTime',86400);await send('evm_mine');
  await mine(buyer.withdraw(id,1080000,0));
  assert.equal(await agr.balanceOf(owner),117600000000n);
});

test('V2 referral settlement and fractional principal close out with exact cumulative fees',async t=>{
  const {operator,reserve,root,p,send,mine,user,owner,usd}=await setup(t);
  const paid=100000001n;
  const sale=await new e.ContractFactory(art.abi,art.evm.bytecode.object,await p.getSigner(operator)).deploy(paid);
  await sale.waitForDeployment();
  const buyer=sale.connect(user),id=e.id('cycle'),asset=addr=>new e.Contract(addr,build.contracts[file].PrincipalAssetV2.abi,user);
  const agr=asset(await sale.agr()),usdr=asset(await sale.usdr());
  const ref=sale.connect(await p.getSigner(root));
  await mine(sale.activate());await mine(usd.seed(owner,paid));await mine(usd.approve(sale.target,paid));
  await mine(buyer.subscribe(id,paid));
  assert.equal(await sale.orderGrossLimit(owner,id),0n);
  await assert.rejects(ref.claimReferral.staticCall());
  await mine(sale.finalize());await mine(ref.claimReferral());
  assert.equal(await usd.balanceOf(root),5000000n);
  assert.equal(await sale.referralReserve(),0n);
  await assert.rejects(ref.claimReferral.staticCall());
  const revenue=await sale.revenueVault(),before=await usd.balanceOf(revenue);
  assert.equal(before,5000000n);
  assert.equal(await usd.balanceOf(reserve),27000001n);
  await mine(usd.connect(await p.getSigner(reserve)).approve(sale.target,90000001n));
  const next=async()=>{await send('evm_increaseTime',86400);await send('evm_mine');};
  for(let day=1;day<=101;day++){
    if(day===31){
      assert.equal(await usd.balanceOf(reserve),1n);
      await assert.rejects(buyer.withdraw.staticCall(id,900000,0));
      // Test fixture supplies the operating share. The contract cannot recall it.
      await mine(usd.seed(reserve,63000000n));
    }
    const gross=await sale.orderGrossLimit(owner,id);
    assert.equal(gross,day<=99?900000n:day===100?899999n:2n);
    if(day===100)await assert.rejects(buyer.withdraw.staticCall(id,900000,0),/InvalidExit/);
    await mine(buyer.withdraw(id,gross,1,{gasLimit:500000}));
    if(day===100)assert.equal(await sale.orderGrossLimit(owner,id),0n);
    await next();
  }
  assert.equal(await sale.orderGrossLimit(owner,id),0n);
  assert.equal(await usdr.totalSupply(),0n);
  assert.equal(await agr.totalSupply(),0n);
  assert.equal(await usd.balanceOf(reserve),0n);
  assert.equal(await usd.balanceOf(owner),85500000n);
  assert.equal(await usd.balanceOf(revenue)-before,4500001n);
});
