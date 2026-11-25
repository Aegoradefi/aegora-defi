const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const { ethers } = require('ethers');
const ganache = require('ganache');
const solc = require('solc');

const root = path.resolve(__dirname, '../..');
const names = ['BotGsAGRILO', 'ILOGsAGR'];
const contracts = require('../../public/evm/bot-artifacts.json');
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
  const rpc = ganache.provider({chain:{chainId:677,hardfork:'shanghai'},
    miner:{timestampIncrement:0}, wallet:{deterministic:true}, logging:{quiet:true}});
  const provider = new ethers.BrowserProvider(rpc,undefined,{cacheTimeout:-1,pollingInterval:20});
  t.after(async () => { provider.destroy(); await rpc.disconnect(); });
  const [admin,alice,bob,vault] = await Promise.all([0,1,2,3].map(i=>provider.getSigner(i)));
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
  const gate=await deploy('BotSettlement',vault.address,g('2'));
  const agr=new ethers.Contract(await gate.agr(),contracts.AGR.abi,admin);
  const factory=await deploy('Factory',admin.address);
  const nft=await deploy('SenatorNFT');
  const stakeSource = await deploy('SettlementTestToken');
  const now=(await provider.getBlock('latest')).timestamp;
  const nonce=await provider.getTransactionCount(admin.address);
  const predicted=ethers.getCreateAddress({from:admin.address,nonce:nonce+1});
  const receipt=await deploy('ILOGsAGR',stakeSource.target,stakeSource.target,agr.target,[],predicted);
  const ilo=await deploy('BotGsAGRILO',gate.target,factory.target,receipt.target,g('0.8'),nft.target,
    ethers.ZeroAddress,5000,now+100,now+200,now+300);
  assert.equal(ilo.target,predicted);
  async function jump(at) {
    await rpc.request({method:'evm_setTime',params:[at*1000]});
    await rpc.request({method:'evm_mine',params:[]});
  }
  const sponsorAmount = u('100000');
  await mined(usdt.mint(admin.address,sponsorAmount));
  await mined(usdt.approve(gate.target,sponsorAmount));
  await mined(gate.depositDirect(ethers.id('treasury backing'),sponsorAmount));
  await mined(agr.approve(ilo.target,await ilo.rewardBudget()));
  await mined(ilo.fundRewards());
  await mined(usdt.mint(alice.address,u('50000')));
  await mined(usdt.connect(alice).approve(ilo.target,u('50000')));
  await mined(usdt.mint(bob.address,u('100')));
  await mined(usdt.connect(bob).approve(ilo.target,u('100')));
  const sale=ilo.connect(alice);
  globalThis.ethers=ethers;
  const {readSale,phase,decision}=await import('../../closed-beta/sale.mjs');
  const cfg={sale:ilo.target,gsAGR:receipt.target},chain={id:677n,assets:[{address:usdtAddress}]};
  const view=()=>readSale(provider,cfg,chain,alice.address);
  assert.equal(phase(await view()),'모집 준비 중');
  await assert.rejects(readSale(provider,{...cfg,gsAGR:agr.target},chain,alice.address));
  await assert.rejects(readSale(provider,cfg,{...chain,id:137n},alice.address));
  const order=ethers.id('alice first');
  await assert.rejects(sale.subscribe.staticCall(order,u('100')));
  await jump(now+101);
  const open=await view();
  assert.equal(phase(open),'모집 중');
  assert.equal(decision(open,u('100'))[0],'subscribe');
  assert.equal(decision(open,u('99'))[0],null);
  assert.equal(decision({...open,allowance:0n},u('100'))[0],'approve');
  assert.equal(decision({...open,allowance:1n},u('100'))[0],'reset');
  await mined(sale.subscribe(order,u('100')));
  assert.equal(await receipt.balanceOf(alice.address),0n);
  assert.equal(await ilo.rewardCredit(alice.address),g('80'));
  await assert.rejects(sale.subscribe.staticCall(order,u('100')));
  await assert.rejects(sale.claimRewards.staticCall());
  await assert.rejects(receipt.connect(alice).issueBacked.staticCall(alice.address,1));
  const snapshot=await rpc.request({method:'evm_snapshot',params:[]});
  await jump(now+201);
  assert.equal(decision(await view(),0n)[0],'refund');
  await mined(sale.refund());
  assert.equal(await usdt.balanceOf(alice.address),u('50000'));
  await assert.rejects(sale.refund.staticCall());
  await assert.rejects(sale.claimRewards.staticCall());
  await rpc.request({method:'evm_revert',params:[snapshot]});
  await mined(sale.subscribe(ethers.id('alice remaining'),u('49900')));
  await mined(ilo.connect(bob).subscribe(ethers.id('bob'),u('100')));
  await jump(now+201);
  const late=await rpc.request({method:'evm_snapshot',params:[]});
  await jump(now+301);
  assert.equal(decision(await view(),0n)[0],'refund');
  await mined(sale.refund());
  await assert.rejects(ilo.finalize.staticCall());
  await rpc.request({method:'evm_revert',params:[late]});
  await mined(ilo.finalize({gasLimit:7500000}));
  assert.notEqual(await factory.getPair(usdt.target,agr.target),ethers.ZeroAddress);
  await assert.rejects(sale.refund.staticCall());
  assert.equal(decision(await view(),0n)[0],'claimRewards');
  await mined(sale.claimRewards());
  assert.equal(decision(await view(),0n)[0],null);
  await mined(ilo.connect(bob).claimRewards());
  assert.equal(await receipt.balanceOf(alice.address),g('40000'));
  assert.equal(await receipt.balanceOf(bob.address),g('80'));
  assert.equal(await agr.balanceOf(receipt.target),await receipt.totalSupply());
  await assert.rejects(sale.claimRewards.staticCall());
  await assert.rejects(receipt.connect(alice).transfer.staticCall(bob.address,1n));
  await mined(receipt.connect(bob).redeem(g('80')));
  assert.equal(await agr.balanceOf(bob.address),g('76'));
  assert.equal(await agr.balanceOf(receipt.target),await receipt.totalSupply());
  await mined(ilo.releaseUnusedRewards());
  assert.equal(await agr.balanceOf(ilo.target),0n);
});
