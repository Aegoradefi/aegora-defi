const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const { ethers } = require('ethers');
const ganache = require('ganache');
const solc = require('solc');

const root = path.resolve(__dirname, '../..');
const names = ['BotGsAGRILO', 'ILOGsAGR'];
const production = require('../../closed-beta/operator/deploy-artifacts.json');
assert.deepEqual(production,require('../operator/compile.cjs').compile());
const contracts = {...require('../../public/evm/bot-artifacts.json'),...production};
const sources = Object.fromEntries(names.map(name => {
  const file = 'contracts/' + name + '.sol';
  return [file, {content: fs.readFileSync(path.join(root, file), 'utf8')}];
}));
const output = JSON.parse(solc.compile(JSON.stringify({
  language: 'Solidity', sources,
  settings: { optimizer: {enabled:true, runs:200}, evmVersion:'shanghai',
    outputSelection: {'*': {'*': ['abi','evm.bytecode.object']}} }
}), {import(file) {
  const resolved = file.startsWith('@') ? require.resolve(file) : path.join(root,file);
  return {contents: fs.readFileSync(resolved,'utf8')};
}}));
assert.deepEqual((output.errors || []).filter(e => e.severity === 'error').map(e => e.formattedMessage), []);
for (const name of names) {
  const entry = output.contracts['contracts/' + name + '.sol'][name];
  contracts[name] = {abi:entry.abi, bytecode:'0x'+entry.evm.bytecode.object};
}

test('BOT ILO lifecycle with backed gsAGR and escrow refunds', async t => {
  const rpc = ganache.provider({chain:{chainId:677,hardfork:'shanghai',time:new Date('2026-11-26T00:00:00Z')},
    miner:{timestampIncrement:0}, wallet:{deterministic:true}, logging:{quiet:true}});
  const provider = new ethers.BrowserProvider(rpc,undefined,{cacheTimeout:-1,pollingInterval:20});
  t.after(async () => { provider.destroy(); await rpc.disconnect(); });
  const [admin,alice,bob] = await Promise.all([0,1,2].map(i=>provider.getSigner(i)));
  const mined = async tx => (await tx).wait();
  const deploy = async (name,...args) => {
    const a=contracts[name];
    const c=await new ethers.ContractFactory(a.abi,a.bytecode,admin).deploy(...args);
    return c.waitForDeployment();
  };
  const usdtAddress='0xaBabc7Ddc03e501d190C676BF3d92ef0e6e87a3C';
  await rpc.request({method:'evm_setAccountCode',params:[usdtAddress,contracts.SettlementTestToken.runtime]});
  const usdt=new ethers.Contract(usdtAddress,contracts.SettlementTestToken.abi,admin);
  const u=n=>ethers.parseUnits(n,6), g=n=>ethers.parseUnits(n,9);
  await mined(usdt.setDecimals(6));
  globalThis.ethers=ethers;
  const ops=await import('../../closed-beta/operator/transactions.mjs');
  const gate=await deploy('BotSettlement');
  assert.equal(await gate.treasury(),ops.treasury);
  assert.equal(await gate.quote(u('12')),g('1'));
  const agr=new ethers.Contract(await gate.agr(),contracts.AGR.abi,admin);
  const factoryFixture=await deploy('Factory',admin.address);
  await rpc.request({method:'evm_setAccountCode',params:[ops.FACTORY,await provider.getCode(factoryFixture.target)]});
  const factory=factoryFixture.attach(ops.FACTORY);
  await ops.network(provider);
  const start=Date.parse('2026-11-28T00:00:00Z')/1000;
  const end=Date.parse('2027-02-05T00:00:00Z')/1000,deadline=end+86400;
  assert.equal(ops.saleEnd,end);
  const launch=await deploy('ClosedBetaLaunch',gate.target,...ops.terms({pool:'50',grace:'1'},start-1));
  const receipt=new ethers.Contract(await launch.gsAGR(),contracts.ILOGsAGR.abi,admin);
  const ilo=new ethers.Contract(await launch.sale(),contracts.BotGsAGRILO.abi,admin);
  const nft=new ethers.Contract(await launch.nft(),contracts.SenatorNFT.abi,admin);
  assert.equal(await nft.hasRole(await nft.MINTER_ROLE(),ilo.target),true);
  assert.equal(await receipt.issuer(),ilo.target);
  assert.equal(await receipt.ballotAuthority(),ops.treasury);
  assert.equal(await ilo.quoteReward(u('12')),g('2'));
  assert.equal(await ilo.quoteReward(u('120')),g('20'));
  assert.equal(await ilo.startsAt(),BigInt(start));assert.equal(await ilo.endsAt(),BigInt(end));
  assert.equal((await ops.deployed(provider,launch.deploymentTransaction().hash,production.ClosedBetaLaunch)).target,launch.target);
  await assert.rejects(ops.deployed(provider,launch.deploymentTransaction().hash,production.BotSettlement));
  async function jump(at) {
    await rpc.request({method:'evm_setTime',params:[at*1000]});
    await rpc.request({method:'evm_mine',params:[]});
  }
  assert.equal(await ilo.rewardBudget(),33333333333333n);
  const sponsorAmount=u('400000');
  await mined(usdt.mint(admin.address,sponsorAmount));
  const labels=[];
  for(let i=0;i<4;i++){
    const plan=await ops.fundingPlan(admin.address,provider,gate,ilo.target,BigInt(start-1));
    labels.push(plan.label); assert.ok(plan.tx); await mined(admin.sendTransaction(plan.tx));
  }
  assert.equal(await ilo.sponsor(),admin.address);
  assert.equal(await agr.balanceOf(ilo.target),await ilo.rewardBudget());
  assert.equal(await usdt.balanceOf(ops.treasury),sponsorAmount);
  await mined(usdt.mint(alice.address,u('50000')));
  await mined(usdt.connect(alice).approve(ilo.target,u('50000')));
  await mined(usdt.mint(bob.address,u('100')));
  await mined(usdt.connect(bob).approve(ilo.target,u('100')));
  const sale=ilo.connect(alice);
  globalThis.ethers=ethers;
  const {readSale,phase,decision}=await import('../../closed-beta/sale.mjs');
  const cfg={sale:ilo.target,gsAGR:receipt.target},chain={id:677n,assets:[{address:usdtAddress,symbol:'USDT'}]};
  const view=()=>readSale(provider,cfg,chain,alice.address);
  assert.equal(phase(await view()),'모집 준비 중');
  await assert.rejects(readSale(provider,{...cfg,gsAGR:agr.target},chain,alice.address));
  await assert.rejects(readSale(provider,cfg,{...chain,id:137n},alice.address));
  const order=ethers.id('alice first');
  await assert.rejects(sale.subscribe.staticCall(order,u('100')));
  await jump(start-1);
  await assert.rejects(sale.subscribe.staticCall(order,u('100')));
  await jump(start);
  const open=await view();
  assert.equal(phase(open),'모집 중');
  assert.equal(decision(open,u('100'))[0],'subscribe');
  assert.equal(decision(open,u('99'))[0],null);
  assert.equal(decision({...open,allowance:0n},u('100'))[0],'approve');
  assert.equal(decision({...open,allowance:1n},u('100'))[0],'reset');
  await mined(sale.subscribe(order,u('100')));
  assert.equal(await receipt.balanceOf(alice.address),0n);
  assert.equal(await ilo.rewardCredit(alice.address),await ilo.quoteReward(u('100')));
  await assert.rejects(sale.subscribe.staticCall(order,u('100')));
  await assert.rejects(sale.claimRewards.staticCall());
  await assert.rejects(receipt.connect(alice).issueBacked.staticCall(alice.address,1));
  const snapshot=await rpc.request({method:'evm_snapshot',params:[]});
  await jump(end-1);
  assert.equal(phase(await view()),'모집 중');
  await jump(end);
  await assert.rejects(ilo.connect(bob).subscribe.staticCall(ethers.id('closed'),u('100')));
  assert.equal(decision(await view(),0n)[0],'refund');
  await mined(sale.refund());
  assert.equal(await usdt.balanceOf(alice.address),u('50000'));
  await assert.rejects(sale.refund.staticCall());
  await assert.rejects(sale.claimRewards.staticCall());
  await rpc.request({method:'evm_revert',params:[snapshot]});
  await mined(sale.subscribe(ethers.id('alice remaining'),u('49900')));
  await mined(ilo.connect(bob).subscribe(ethers.id('bob'),u('100')));
  await jump(end);
  await assert.rejects(ilo.connect(bob).subscribe.staticCall(ethers.id('closed'),u('100')));
  const late=await rpc.request({method:'evm_snapshot',params:[]});
  await jump(deadline);
  assert.equal(decision(await view(),0n)[0],'refund');
  await mined(sale.refund());
  await assert.rejects(ilo.finalize.staticCall());
  await rpc.request({method:'evm_revert',params:[late]});
  const settlementTx=await ops.fundingPlan(admin.address,provider,gate,ilo.target,BigInt(end));
  assert.ok(settlementTx.tx);await mined(admin.sendTransaction({...settlementTx.tx,gasLimit:7500000}));
  assert.notEqual(await factory.getPair(usdt.target,agr.target),ethers.ZeroAddress);
  await assert.rejects(sale.refund.staticCall());
  assert.equal(decision(await view(),0n)[0],'claimRewards');
  await mined(sale.claimRewards());
  assert.equal(decision(await view(),0n)[0],null);
  await mined(ilo.connect(bob).claimRewards());
  assert.equal(await receipt.balanceOf(alice.address),(await ilo.quoteReward(u('100')))+(await ilo.quoteReward(u('49900'))));
  assert.equal(await receipt.balanceOf(bob.address),await ilo.quoteReward(u('100')));
  assert.equal(await agr.balanceOf(receipt.target),await receipt.totalSupply());
  await assert.rejects(sale.claimRewards.staticCall());
  await assert.rejects(receipt.connect(alice).transfer.staticCall(bob.address,1n));
  await mined(receipt.connect(bob).redeem(await ilo.quoteReward(u('100'))));
  assert.equal(await agr.balanceOf(bob.address),(await ilo.quoteReward(u('100')))-(await ilo.quoteReward(u('100')))/20n);
  assert.equal(await agr.balanceOf(receipt.target),await receipt.totalSupply());
  await mined(sale.claimNFT({gasLimit:6500000}));
  assert.equal(await nft.balanceOf(alice.address),50n);
  await mined(ilo.releaseUnusedRewards());
  assert.equal(await agr.balanceOf(ilo.target),0n);
});


test('Polygon USDC subscription, same-asset refund, funded settlement and gsAGR claim', async t => {
  const polygon = {...contracts,...require('../operator/compile.cjs').compile(true)};
  const rpc = ganache.provider({chain:{chainId:137,hardfork:'shanghai',time:new Date('2026-11-28T01:00:00Z')},
    miner:{timestampIncrement:0},wallet:{deterministic:true},logging:{quiet:true}});
  const provider=new ethers.BrowserProvider(rpc,undefined,{cacheTimeout:-1,pollingInterval:20});
  t.after(async()=>{provider.destroy();await rpc.disconnect();});
  const [owner,buyer]=await Promise.all([0,1].map(i=>provider.getSigner(i)));
  const stable='0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359';
  const factory='0x5757371414417b8C6CAad45bAeF941aBc7d3Ab32';
  const end=1801785600;
  const mined=async tx=>(await tx).wait();
  async function deploy(name,...args){
    return (await new ethers.ContractFactory(polygon[name].abi,polygon[name].bytecode,owner).deploy(...args)).waitForDeployment();
  }
  const tokenFixture=polygon.SettlementTestToken;
  await rpc.request({method:'evm_setAccountCode',params:[stable,tokenFixture.runtime]});
  const usdc=new ethers.Contract(stable,tokenFixture.abi,owner);
  const backing='0x000000000000000000000000000000000000A610';
  await rpc.request({method:'evm_setAccountCode',params:[backing,tokenFixture.runtime]});
  const agr=new ethers.Contract(backing,tokenFixture.abi,owner);
  await mined(usdc.setDecimals(6));await mined(agr.setDecimals(9));
  const v2=await deploy('Factory',owner.address);
  await rpc.request({method:'evm_setAccountCode',params:[factory,await provider.getCode(v2.target)]});
  const settle=await deploy('PolygonInventorySettlement',agr.target,owner.address);
  await assert.rejects(deploy('ClosedBetaLaunch',settle.target,5000,end+86400));
  const launch=await deploy('PolygonILOLaunch',settle.target,5000,end+86400,200_000_000n,200_000_000n);
  const sale=new ethers.Contract(await launch.sale(),polygon.BotGsAGRILO.abi,buyer);
  const receipt=new ethers.Contract(await launch.gsAGR(),polygon.ILOGsAGR.abi,buyer);
  const cfg={sale:sale.target,gsAGR:receipt.target};
  const chain={id:137n,assets:[{symbol:'USDT',address:ethers.ZeroAddress},{symbol:'USDC',address:stable}]};
  const {readSale,decision}=await import('../../closed-beta/sale.mjs');
  globalThis.ethers=ethers;
  const view=()=>readSale(provider,cfg,chain,buyer.address);
  await assert.rejects(settle.connect(buyer).bindSale.staticCall(sale.target));
  await mined(settle.bindSale(sale.target));
  await assert.rejects(settle.bindSale.staticCall(sale.target));
  await assert.rejects(settle.connect(buyer).depositDirect.staticCall(ethers.id('direct'),100_000_000n));
  assert.equal(await sale.paymentToken(),stable);
  await assert.rejects(sale.USDT());
  await mined(agr.mint(owner.address,100_000_000_000n));
  await mined(agr.approve(sale.target,await sale.rewardBudget()));
  await mined(sale.connect(owner).fundRewards());
  await mined(usdc.mint(buyer.address,200_000_000n));
  assert.equal(decision(await view(),100_000_000n)[0],'approve');
  await mined(usdc.connect(buyer).approve(sale.target,200_000_000n));
  await mined(sale.subscribe(ethers.id('part1'),100_000_000n));
  assert.equal((await view()).symbol,'USDC');
  await assert.rejects(readSale(provider,cfg,{...chain,assets:[{symbol:'USDC',address:agr.target}]},buyer.address));
  const snapshot=await rpc.request({method:'evm_snapshot',params:[]});
  await rpc.request({method:'evm_setTime',params:[end*1000]});
  await rpc.request({method:'evm_mine',params:[]});
  assert.equal(decision(await view(),0n)[0],'refund');
  await mined(sale.refund());
  assert.equal(await usdc.balanceOf(buyer.address),200_000_000n);
  await rpc.request({method:'evm_revert',params:[snapshot]});
  await mined(sale.subscribe(ethers.id('part2'),100_000_000n));
  await assert.rejects(sale.finalize.staticCall());
  await mined(agr.approve(settle.target,await settle.quote(100_000_000n)));
  await mined(sale.finalize({gasLimit:7_500_000}));
  assert.equal(await usdc.balanceOf(owner.address),100_000_000n);
  assert.equal(decision(await view(),0n)[0],'claimRewards');
  await mined(sale.claimRewards());
  assert.equal(await receipt.balanceOf(buyer.address),2n*await sale.quoteReward(100_000_000n));
});
