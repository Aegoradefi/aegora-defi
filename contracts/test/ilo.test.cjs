const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const { ethers } = require('ethers');
const ganache = require('ganache');
const solc = require('solc');

const root = path.resolve(__dirname, '../..');
const names = ['BotGsAGRILO', 'ILOGsAGR', 'ILOMembership', 'ReferralILO'];
const production = require('../../closed-beta/operator/deploy-artifacts.json');
assert.deepEqual(production,require('../operator/compile.cjs').compile());
const contracts = {...require('../../public/evm/bot-artifacts.json'),...production};
const sources = Object.fromEntries(names.map(name => {
  const file = 'contracts/' + name + '.sol';
  return [file, {content: fs.readFileSync(path.join(root, file), 'utf8')}];
}));
const walletFixture = 'contracts/test/InviteWalletFixture.sol';
sources[walletFixture] = {content:fs.readFileSync(path.join(root,walletFixture),'utf8')};
const legacyFixture='contracts/test/LegacyQuoteFixture.sol';
sources[legacyFixture]={content:fs.readFileSync(path.join(root,legacyFixture),'utf8')};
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

const rootAddress = '0xfba46849FF30982b7cF1747780f4B13669f122Cb';
async function localInvites(rpc,provider,admin,registry) {
  const {signInvite} = await import('../../closed-beta/sale.mjs');
  const chainId = (await provider.getNetwork()).chainId;
  assert.equal(await registry.rootReferrer(),rootAddress);
  assert.deepEqual([...(await registry.members(rootAddress))],[1n,ethers.ZeroAddress]);
  const fixture=output.contracts[walletFixture].InviteWalletFixture;
  const wallet=await new ethers.ContractFactory(fixture.abi,fixture.evm.bytecode.object,admin).deploy(admin.address);
  await wallet.waitForDeployment();
  await rpc.request({method:'evm_setAccountCode',params:[rootAddress,await provider.getCode(wallet.target)]});
  return (referrer,network=chainId,verifier=registry.target,signAs=referrer)=>{
    const localSigner=signAs===rootAddress?admin.address:signAs;
    const key=rpc.getInitialAccounts()[localSigner.toLowerCase()].secretKey;
    return signInvite(new ethers.Wallet(key),network,verifier,referrer);
  };
}

test('only direct subscription entry points ship in the new release', () => {
  const settlement=new ethers.Interface(production.BotSettlement.abi);
  const sale=new ethers.Interface(contracts.ReferralILO.abi);
  for(const name of ['bindPolygonGateway','bindBnbGateway','polygonGateway','bnbGateway','settleSourceOrder'])
    assert.equal(settlement.hasFunction(name),false);
  assert.equal(sale.hasFunction('recordFundedILO'),false);
  assert.ok(sale.hasFunction('subscribe') && settlement.hasFunction('issueSubscription'));
  const bundle=fs.readFileSync(path.join(root,'closed-beta/operator/deploy-artifacts.json'));
  assert.ok(fs.readFileSync(path.join(root,'closed-beta/operator/operator.mjs'),'utf8').includes(ethers.sha256(bundle)));
});

test('BOT subscriptions, ten referral tiers, actual-receipts settlement and claims', async t => {
  const rpc = ganache.provider({chain:{chainId:677,hardfork:'shanghai',time:new Date('2026-11-26T00:00:00Z')},
    miner:{timestampIncrement:0}, wallet:{deterministic:true,totalAccounts:16,unlockedAccounts:['0x5dC9cd28dBe17DC11e3DcEB0623C22b551b102b4']}, logging:{quiet:true}});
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
  const operating=await provider.getSigner(6), reserve=await provider.getSigner(7);
  await assert.rejects(deploy('BotSettlement',ethers.ZeroAddress,reserve.address));
  await assert.rejects(deploy('BotSettlement',operating.address,ethers.ZeroAddress));
  const gate=await deploy('BotSettlement',operating.address,reserve.address);
  assert.equal(await gate.treasury(),ops.treasury);
  assert.equal(await gate.quote(u('24')),g('2'));
  const agr=new ethers.Contract(await gate.agr(),contracts.AGR.abi,admin);
  const historicalFactory='0x117115f3B72C8d1989178089A67D0C26f8EE0AA3';
  const factoryFixture=await deploy('Factory',admin.address);
  await rpc.request({method:'evm_setAccountCode',params:[historicalFactory,await provider.getCode(factoryFixture.target)]});
  const factory=factoryFixture.attach(historicalFactory);
  await ops.network(provider);
  const start=Date.parse('2026-12-06T00:00:00Z')/1000;
  const end=Date.parse('2027-02-05T00:00:00Z')/1000,deadline=end+360*86400;
  assert.equal(ops.saleEnd,end);
  assert.equal(ethers.getAddress(ops.operator),'0x4697F6d7f01E04D2Ae066C3f8183415cAFe10D0C');
  const launch=await deploy('ClosedBetaLaunch',gate.target);
  const receipt=new ethers.Contract(await launch.gsAGR(),contracts.ILOGsAGR.abi,admin);
  const ilo=new ethers.Contract(await launch.sale(),contracts.ReferralILO.abi,admin);
  for(const [target,sig] of [[gate.target,'bindPolygonGateway(address)'],[gate.target,'bindBnbGateway(address)'],
      [gate.target,'settleSourceOrder(address,bytes32,uint256,bool)'],[ilo.target,'recordFundedILO(address,bytes32,uint256)']]){
    await assert.rejects(provider.call({from:admin.address,to:target,data:ethers.id(sig).slice(0,10)+'0'.repeat(256)}));
  }
  const nft=new ethers.Contract(await launch.nft(),contracts.SenatorNFT.abi,admin);
  assert.equal(await nft.hasRole(await nft.MINTER_ROLE(),ilo.target),true);
  assert.equal(await receipt.issuer(),ilo.target);
  assert.equal(await receipt.ballotAuthority(),ops.treasury);
  assert.equal(await ilo.quoteReward(u('24')),g('4'));
  assert.equal(await ilo.quoteReward(u('240')),g('40'));
  assert.equal(await ilo.operatingWallet(),operating.address);
  assert.equal(await ilo.exitReserveWallet(),reserve.address);
  assert.equal(await ilo.poolBps(),0n);assert.equal(await ilo.settleBy(),0n);assert.equal(await ilo.SOFT_CAP(),0n);
  assert.equal(await ilo.startsAt(),BigInt(start));assert.equal(await ilo.endsAt(),BigInt(end));
  assert.equal((await ops.deployed(provider,launch.deploymentTransaction().hash,production.ClosedBetaLaunch,1,admin.address)).target,launch.target);
  await assert.rejects(ops.deployed(provider,launch.deploymentTransaction().hash,production.BotSettlement));
  async function jump(at) {
    await rpc.request({method:'evm_setTime',params:[at*1000]});
    await rpc.request({method:'evm_mine',params:[]});
  }
  const emptySnapshot = await rpc.request({method:'evm_snapshot',params:[]});
  await jump(end - 1);
  await assert.rejects(ilo.finalize.staticCall());
  await jump(deadline + 1);
  const emptyPlan = await ops.fundingPlan(admin.address,provider,gate,ilo.target,BigInt(deadline + 1));
  const emptyReceipt = await mined(admin.sendTransaction(emptyPlan.tx));
  const emptyEvent = emptyReceipt.logs.map(l => ilo.interface.parseLog(l)).find(e => e?.name === 'Finalized');
  assert.deepEqual([...emptyEvent.args],[ethers.ZeroAddress,ops.treasury,0n,0n,0n,0n]);
  assert.equal(await factory.getPair(agr.target,usdt.target),ethers.ZeroAddress);
  assert.equal(await ilo.finalized(),true);
  assert.equal(await ilo.referralReserve(),0n);
  await assert.rejects(ilo.finalize.staticCall());
  await rpc.request({method:'evm_revert',params:[emptySnapshot]});
  const usdr = new ethers.Contract(await gate.usdr(),[
    'function balanceOf(address) view returns(uint256)', 'function totalSupply() view returns(uint256)',
    'function decimals() view returns(uint8)', 'function MINTER_ROLE() view returns(bytes32)',
    'function hasRole(bytes32,address) view returns(bool)', 'function mint(address,uint256)'
  ],admin);
  assert.equal(await usdr.decimals(),6n);
  assert.equal(await usdr.hasRole(await usdr.MINTER_ROLE(),gate.target),true);
  await assert.rejects(usdr.mint.staticCall(alice.address,1n));
  await assert.rejects(gate.issueSubscription.staticCall(alice.address,ethers.ZeroHash,u('120')));
  assert.equal(await ilo.subscriptionReady(),false);
  assert.equal(await ilo.rewardBudget(),0n);
  await assert.rejects(ilo.fundRewards.staticCall());
  await assert.rejects(gate.connect(bob).bindSale.staticCall(ilo.target));
  const binding = await ops.fundingPlan(admin.address,provider,gate,ilo.target,BigInt(start-1));
  await mined(admin.sendTransaction(binding.tx));
  assert.equal(await ilo.subscriptionReady(),true);
  const linked=await ops.fundingPlan(admin.address,provider,gate,ilo.target,BigInt(start-1));
  assert.match(linked.done,/BOT ILO와 정산 계약 연결 완료 · 누적 납입 0 USDT/);
  assert.match(linked.done,/웹 신규 납입은 중단/);
  assert.equal(linked.tx,undefined);
  assert.equal(await ilo.sponsor(),ethers.ZeroAddress);
  assert.equal(await agr.totalSupply(),0n);
  assert.equal(await usdr.totalSupply(),0n);
  await mined(usdt.mint(alice.address,u('50000')));
  await mined(usdt.connect(alice).approve(gate.target,u('50000')));
  await mined(usdt.mint(bob.address,u('100')));
  await mined(usdt.connect(bob).approve(gate.target,u('100')));
  const sale=ilo.connect(alice);
  globalThis.ethers=ethers;
  const {readSale,phase,decision}=await import('../../closed-beta/sale.mjs');
  const cfg={sale:ilo.target,gsAGR:receipt.target},chain={id:677n,assets:[{address:usdtAddress,symbol:'USDT'}]};
  const view=()=>readSale(provider,cfg,chain,alice.address);
  assert.equal(phase(await view()),'모집 준비 중');
  await assert.rejects(readSale(provider,{...cfg,gsAGR:agr.target},chain,alice.address));
  await assert.rejects(readSale(provider,cfg,{...chain,id:137n},alice.address));
  // A configured earlier sale remains readable even though it has no registry selector.
  const fixed=output.contracts[legacyFixture].LegacyQuoteFixture;
  const legacyGate=await new ethers.ContractFactory(fixed.abi,fixed.evm.bytecode.object,admin).deploy(agr.target,ops.treasury,usdt.target);
  await legacyGate.waitForDeployment();
  const nonce=await admin.getNonce();
  const legacyAddress=ethers.getCreateAddress({from:admin.address,nonce:nonce+1});
  const legacyReceipt=await deploy('ILOGsAGR',agr.target,legacyAddress,ops.treasury);
  const legacy=await deploy('BotGsAGRILO',legacyGate.target,historicalFactory,legacyReceipt.target,nft.target,ethers.ZeroAddress,5000,deadline);
  const legacyView=await readSale(provider,{sale:legacy.target,gsAGR:legacyReceipt.target},chain,alice.address);
  assert.equal(legacyView.registry,null);
  assert.equal(decision(legacyView,0n,alice.address,true)[0],null);
  const order=ethers.id('alice first');
  await assert.rejects(sale.subscribe.staticCall(order,u('100')));
  await jump(start-1);
  await assert.rejects(sale.subscribe.staticCall(order,u('100')));
  const registry = new ethers.Contract(await ilo.referralRegistry(),contracts.ILOMembership.abi,admin);
  const ref = await provider.getSigner(3), root = await provider.getSigner(4), outsider = await provider.getSigner(5);
  const sign=await localInvites(rpc,provider,admin,registry);
  const firstInvite=await sign(rootAddress);
  assert.equal(decision(await view(),u('100'))[0],null);
  const invited=await readSale(provider,cfg,chain,alice.address,0n,alice.address,{address:rootAddress,signature:firstInvite});
  assert.equal(decision(invited,u('100'))[0],'join');
  await assert.rejects(sale.subscribe.staticCall(order,u('100')));
  await assert.rejects(registry.connect(alice).join.staticCall(ethers.ZeroAddress,'0x'));
  await assert.rejects(registry.connect(alice).join.staticCall(rootAddress,'0x'));
  await assert.rejects(registry.connect(alice).join.staticCall(alice.address,await sign(alice.address)));
  await assert.rejects(registry.connect(alice).join.staticCall(ref.address,await sign(ref.address)));
  await assert.rejects(registry.connect(alice).join.staticCall(rootAddress,await sign(rootAddress,137n)));
  await assert.rejects(registry.connect(alice).join.staticCall(rootAddress,await sign(rootAddress,677n,ilo.target)));
  await assert.rejects(registry.connect(alice).join.staticCall(rootAddress,await sign(rootAddress,677n,registry.target,alice.address)));
  await mined(registry.connect(root).join(rootAddress,firstInvite));
  await mined(registry.connect(ref).join(root.address,await sign(root.address)));
  const {orders}=await import('../../site/one-touch/flow.mjs');
  const flow=orders(ethers,{chainId:677,registry:registry.target,sale:ilo.target,stable:usdt.target,
    settlement:gate.target,usdrToken:usdr.target,agrToken:agr.target});
  const plan={owner:alice.address,ref:ref.address,signature:await sign(ref.address),order:'0',amount:String(u('120'))};
  async function oneTouch(step){
    const tx=flow.transaction(plan,step);
    const result=await mined(alice.sendTransaction(tx));
    assert.equal(flow.verify(plan,step,result.logs),true);
    return result.logs;
  }
  await oneTouch('join');
  await mined(registry.connect(bob).join(alice.address,await sign(alice.address)));
  await mined(registry.connect(outsider).join(rootAddress,firstInvite));
  await assert.rejects(registry.connect(root).join.staticCall(bob.address,await sign(bob.address)));
  await assert.rejects(registry.connect(alice).join.staticCall(outsider.address,await sign(outsider.address)));
  assert.equal((await registry.members(bob.address)).level,5n);
  assert.equal(await registry.childrenCountOf(outsider.address),0n);
  assert.deepEqual([...(await registry.childrenOf(ref.address,0,10)).page],[alice.address]);
  assert.equal((await registry.childrenOf(ref.address,1,10)).page.length,0);
  assert.equal((await registry.childrenOf(ref.address,0,0)).page.length,0);
  const isolated=await rpc.request({method:'evm_snapshot',params:[]});
  await mined(usdt.mint(outsider.address,u('240')));
  await mined(usdt.connect(outsider).approve(gate.target,u('240')));
  const referredSale = ilo.connect(outsider);
  await assert.rejects(referredSale.subscribe.staticCall(order,u('240')),
    error => error.revert?.name === 'SaleClosed');
  await jump(start);
  const firstPurchase = await mined(referredSale.subscribe(order,u('240')));
  assert.equal((await provider.getBlock(firstPurchase.blockNumber)).timestamp,start);
  assert.equal(await ilo.referralCredit(rootAddress),u('12'));
  assert.equal(await ilo.referralReserve(),u('12'));
  assert.equal(await ilo.rewardCredit(outsider.address),0n);
  assert.equal(await agr.balanceOf(outsider.address),g('40'));
  assert.equal(await usdr.balanceOf(outsider.address),u('216'));
  await assert.rejects(ilo.connect(outsider).subscribe.staticCall(order,u('240')));
  // The leaf has eleven ancestors. Only the nearest ten earn credit.
  let parent = outsider;
  const ancestors = [];
  for (let i = 6; i <= 15; ++i) {
    const child = await provider.getSigner(i);
    await mined(registry.connect(child).join(parent.address,await sign(parent.address)));
    ancestors.unshift(parent.address);
    parent = child;
  }
  const paid = u('1000.123456');
  await mined(usdt.mint(parent.address,paid));
  await mined(usdt.connect(parent).approve(gate.target,paid));
  const receiptDeep = await mined(ilo.connect(parent).subscribe(order,paid));
  assert.equal(await usdr.balanceOf(parent.address),paid-paid/10n);
  assert.equal(await agr.balanceOf(parent.address),paid*2000000000n/u('12'));
  const accruals = receiptDeep.logs.filter(l => l.address === ilo.target)
    .map(l => ilo.interface.parseLog(l)).filter(e => e?.name === 'ReferralAccrued');
  const bps = [500n,200n,100n,50n,40n,35n,30n,20n,15n,10n];
  assert.deepEqual([...(await ilo.referralRatesBps())],bps);
  assert.equal(await ilo.directReferralBps(),500n);
  assert.equal(accruals.length,10);
  let total = 0n;
  for (const [i,rate] of bps.entries()) {
    const share = paid * rate / 10000n;
    total += share;
    assert.deepEqual([...accruals[i].args],[parent.address,ancestors[i],BigInt(i+1),share]);
    assert.equal(await ilo.referralCredit(ancestors[i]),share);
  }
  assert.ok(total <= paid / 10n);
  assert.equal(await ilo.referralReserve(),u('12') + total);
  assert.equal(await ilo.referralCredit(rootAddress),u('12'));
  await jump(end);
  const deepSettlement=await mined(ilo.finalize());
  const allocation=deepSettlement.logs.filter(l=>l.address===ilo.target)
    .map(l=>ilo.interface.parseLog(l)).find(e=>e.name==='ReceiptsAllocated');
  const gross=paid+u('240'), budget=gross/10n, net=gross-budget, working=net*70n/100n;
  assert.deepEqual([...allocation.args],[operating.address,reserve.address,budget,u('12')+total,working,net-working]);
  assert.equal(await usdt.balanceOf(ilo.target),budget);
  await assert.rejects(ilo.finalize.staticCall());
  await rpc.request({method:'evm_revert',params:[isolated]});
  await jump(start);
  const subtree=await readSale(provider,cfg,chain,alice.address,0n,ref.address);
  assert.equal(subtree.branchParent,root.address);
  assert.deepEqual([...subtree.children.page],[alice.address]);
  await assert.rejects(sale.buyRegular.staticCall(0,u('240')));
  await assert.rejects(gate.connect(alice).depositDirect.staticCall(order,u('240')));
  await assert.rejects(gate.connect(alice).openBnbOrder.staticCall(order,u('240')));
  const open=await view();
  assert.equal(phase(open),'모집 중');
  assert.equal(open.spender,gate.target);
  assert.equal(open.usdr,usdr.target);
  // The BOT contract can be open while the web blocks new deposits.
  // Check the real readSale state before exercising the legacy paths in isolation.
  function checkBotPause(state, amount, legacyStep) {
    assert.equal(state.depositPaused,true);
    assert.deepEqual(decision(state,amount),[null,'BOT 신규 납입 일시 중단']);
    assert.equal(decision({...state,depositPaused:false},amount)[0],legacyStep);
  }
  checkBotPause(open,u('100'),'subscribe');
  const initialOrder = flow.orderId(plan);
  const issuanceSnapshot = await rpc.request({method:'evm_snapshot',params:[]});
  await oneTouch('reset');
  await assert.rejects(sale.subscribe.staticCall(initialOrder,u('120')));
  assert.equal(await ilo.usedOrder(alice.address,initialOrder),false);
  assert.equal(await usdr.totalSupply(),0n);
  await oneTouch('approve');
  // A late AGR mint failure must also roll back the stable transfer, the USDR mint and the order.
  await rpc.request({method:'evm_setAccountBalance',params:[ops.treasury,'0xde0b6b3a7640000']});
  const guardian = await provider.getSigner(ops.treasury);
  await mined(agr.connect(guardian).pause());
  const beforeFailedPayment = await usdt.balanceOf(alice.address);
  await assert.rejects(mined(sale.subscribe(initialOrder,u('120'),{gasLimit:1500000})));
  assert.equal(await usdt.balanceOf(alice.address),beforeFailedPayment);
  assert.equal(await usdt.balanceOf(ilo.target),0n);
  assert.equal(await usdt.allowance(alice.address,gate.target),u('120'));
  assert.equal(await usdr.totalSupply(),0n);
  assert.equal(await agr.totalSupply(),0n);
  assert.equal(await ilo.totalRaised(),0n);
  assert.equal(await ilo.usedOrder(alice.address,initialOrder),false);
  await mined(agr.connect(guardian).unpause());
  const paidLogs=await oneTouch('subscribe');
  assert.equal(flow.verify(plan,'subscribe',paidLogs.filter(log=>log.address!==agr.target)),false);
  assert.equal(flow.verify(plan,'subscribe',paidLogs.filter(log=>log.address!==usdr.target)),false);
  assert.equal(flow.verify({...plan,ref:root.address},'subscribe',paidLogs),false);
  assert.equal(flow.verify({...plan,order:'1'},'subscribe',paidLogs),false);
  assert.equal(await usdt.balanceOf(ilo.target),u('120'));
  assert.equal(await usdr.balanceOf(alice.address),u('108'));
  assert.equal(await agr.balanceOf(alice.address),g('20'));
  assert.equal(await ilo.claimableReward(alice.address),0n);
  assert.equal((await view()).usdrBalance,u('108'));
  await assert.rejects(sale.subscribe.staticCall(initialOrder,u('120')));
  await jump(end);
  await mined(ilo.finalize());
  assert.equal(await usdt.balanceOf(ilo.target),u('12'));
  assert.equal(await usdt.balanceOf(operating.address),u('75.6'));
  assert.equal(await usdt.balanceOf(reserve.address),u('32.4'));
  await rpc.request({method:'evm_revert',params:[issuanceSnapshot]});
  checkBotPause(open,u('99'),null);
  checkBotPause({...open,allowance:0n},u('100'),'approve');
  checkBotPause({...open,allowance:1n},u('100'),'reset');
  await mined(sale.subscribe(order,u('100')));
  assert.equal(await receipt.balanceOf(alice.address),0n);
  assert.equal((await view()).grandparent,root.address);
  assert.equal(await ilo.referralCredit(ref.address),u('5'));
  assert.equal(await ilo.referralCredit(root.address),u('2'));
  assert.equal(await ilo.referralCredit(rootAddress),u('1'));
  assert.equal(await ilo.referralReserve(),u('8'));
  await assert.rejects(ilo.connect(ref).claimReferral.staticCall());
  assert.equal(await ilo.rewardCredit(alice.address),0n);
  assert.equal(await agr.balanceOf(alice.address),await ilo.quoteReward(u('100')));
  await assert.rejects(sale.subscribe.staticCall(order,u('100')));
  await assert.rejects(sale.claimRewards.staticCall());
  await assert.rejects(receipt.connect(alice).issueBacked.staticCall(alice.address,1));
  const snapshot=await rpc.request({method:'evm_snapshot',params:[]});
  await jump(end-1);
  assert.equal(phase(await view()),'모집 중');
  await jump(end);
  await assert.rejects(ilo.connect(bob).subscribe.staticCall(ethers.id('closed'),u('100')));
  assert.equal(phase(await view()),'정산 대기');
  assert.equal(await ilo.refundable(),false);
  await assert.rejects(sale.refund.staticCall());
  assert.equal(await legacy.refundable(),true);
  await jump(deadline+1);
  assert.equal(await ilo.refundable(),false);
  await assert.rejects(sale.refund.staticCall());
  const partialPlan = await ops.fundingPlan(admin.address,provider,gate,ilo.target,BigInt(deadline+1));
  await mined(admin.sendTransaction({...partialPlan.tx,gasLimit:7500000}));
  assert.equal(await ilo.finalized(),true);
  assert.equal(await ilo.totalRaised(),u('100'));
  assert.equal(await usdt.balanceOf(ilo.target),u('10'));
  assert.equal(await usdt.balanceOf(operating.address),u('63'));
  assert.equal(await usdt.balanceOf(reserve.address),u('27'));
  await mined(ilo.connect(ref).claimReferral());
  await assert.rejects(ilo.connect(ref).claimReferral.staticCall());
  await rpc.request({method:'evm_revert',params:[snapshot]});
  await mined(sale.subscribe(ethers.id('alice remaining'),u('49900')));
  await mined(ilo.connect(bob).subscribe(ethers.id('bob'),u('100')));
  await jump(end);
  await assert.rejects(ilo.connect(bob).subscribe.staticCall(ethers.id('closed'),u('100')));
  assert.equal(await sale.regularOpen(),false);
  assert.equal(await gate.usdtPerAgr(),u('12'));
  await assert.rejects(sale.buyRegular.staticCall(0,u('240')));
  assert.equal(await ilo.referralCredit(rootAddress),u('500.5'));
  assert.equal(await ilo.referralCredit(root.address),u('1001'));
  assert.equal(await ilo.referralCredit(ref.address),u('2502'));
  assert.equal(await ilo.referralCredit(alice.address),u('5'));
  assert.equal(await ilo.referralCredit(outsider.address),0n);
  assert.equal(await ilo.referralReserve(),u('4008.5'));
  const settlementTx=await ops.fundingPlan(admin.address,provider,gate,ilo.target,BigInt(end));
  assert.ok(settlementTx.tx);await mined(admin.sendTransaction({...settlementTx.tx,gasLimit:7500000}));
  const pairAddress=await factory.getPair(usdt.target,agr.target);
  assert.equal(pairAddress,ethers.ZeroAddress);
  assert.equal(await usdt.balanceOf(operating.address),u('31563'));
  assert.equal(await usdt.balanceOf(reserve.address),u('13527'));
  assert.equal(await usdt.balanceOf(ops.treasury),0n);
  await assert.rejects(sale.refund.staticCall());
  assert.equal(await ilo.claimableReward(alice.address),0n);
  await assert.rejects(sale.claimRewards.staticCall());
  assert.equal(await usdt.balanceOf(ilo.target),u('5010'));
  assert.equal(decision(await view(),0n)[0],'claimReferral');
  await mined(sale.claimReferral());
  assert.equal(await usdt.balanceOf(alice.address),u('5'));
  await assert.rejects(sale.claimReferral.staticCall());
  await mined(ilo.connect(ref).claimReferral());
  await mined(ilo.connect(root).claimReferral());
  const rootWallet = new ethers.Contract(rootAddress,output.contracts[walletFixture].InviteWalletFixture.abi,admin);
  await mined(rootWallet.claim(ilo.target));
  assert.equal(await usdt.balanceOf(rootAddress),u('500.5'));
  assert.equal(await usdt.balanceOf(ilo.target),u('1001.5'));
  assert.equal(await ilo.referralReserve(),0n);
  assert.equal(decision(await view(),0n)[0],null);
  await assert.rejects(ilo.connect(bob).claimRewards.staticCall());
  await jump(end + 731 * 86400);
  assert.equal(await agr.balanceOf(alice.address),(await ilo.quoteReward(u('100')))+(await ilo.quoteReward(u('49900'))));
  assert.equal(await agr.balanceOf(bob.address),await ilo.quoteReward(u('100')));
  assert.equal(await receipt.totalSupply(),0n);
  await assert.rejects(sale.claimRewards.staticCall());
  assert.equal(await gate.usdtPerAgr(),u('12'));
  assert.equal(await ilo.regularOpen(),true);
  // Every regular BOT route issues half the ILO AGR and the same USDR and USDT allocations.
  await mined(usdt.mint(bob.address,u('360')));
  await mined(usdt.connect(bob).approve(gate.target,u('240')));
  const regularView=await readSale(provider,cfg,chain,bob.address);
  assert.equal(regularView.spender,gate.target);
  checkBotPause(regularView,u('120'),'buyRegular');
  async function checkRegular(send) {
    const balances = () => Promise.all([
      agr.balanceOf(bob.address),usdr.balanceOf(bob.address),usdt.balanceOf(ilo.target),
      usdt.balanceOf(operating.address),usdt.balanceOf(reserve.address),ilo.referralCredit(alice.address)
    ]);
    const before = await balances();
    await mined(send());
    const after = await balances();
    assert.deepEqual(after.map((value,i)=>value-before[i]),[g('10'),u('108'),u('12'),u('75.6'),u('32.4'),u('6')]);
  }
  await checkRegular(()=>ilo.connect(bob).buyRegular(0,u('120')));
  await assert.rejects(ilo.connect(bob).buyRegular.staticCall(0,u('120')));
  await assert.rejects(ilo.connect(bob).allocateRegularPayment.staticCall(bob.address,u('120')));
  const directId = ethers.id('direct regular');
  await checkRegular(()=>gate.connect(bob).depositDirect(directId,u('120')));
  await assert.rejects(gate.connect(bob).depositDirect.staticCall(directId,u('120')));
  const remoteId = ethers.id('BOT-side order');
  await mined(gate.connect(bob).openBnbOrder(remoteId,u('120')));
  await assert.rejects(gate.settleBnbOrder.staticCall(bob.address,remoteId));
  await mined(usdt.connect(bob).transfer(await gate.bnbOrders(bob.address,remoteId),u('120')));
  await checkRegular(()=>gate.settleBnbOrder(bob.address,remoteId));
  await assert.rejects(gate.settleBnbOrder.staticCall(bob.address,remoteId));
  const beforeReferral = await usdt.balanceOf(alice.address);
  await mined(ilo.connect(alice).claimReferral());
  assert.equal(await usdt.balanceOf(alice.address)-beforeReferral,u('18'));
  await mined(sale.claimNFT({gasLimit:6500000}));
  assert.equal(await nft.balanceOf(alice.address),50n);
  await assert.rejects(ilo.releaseUnusedRewards.staticCall());
  assert.equal(await agr.balanceOf(ilo.target),0n);
});


test('Polygon signed ILO and regular AGR delivery from inventory', async t => {
  const polygon = {...contracts,...require('../operator/compile.cjs').compile(true)};
  const rpc = ganache.provider({chain:{chainId:137,hardfork:'shanghai',time:new Date('2026-12-05T01:00:00Z')},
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
  await assert.rejects(deploy('ClosedBetaLaunch',settle.target));
  const launch=await deploy('PolygonILOLaunch',settle.target,5000,0,0,200_000_000n);
  const sale=new ethers.Contract(await launch.sale(),polygon.ReferralILO.abi,buyer);
  const receipt=new ethers.Contract(await launch.gsAGR(),polygon.ILOGsAGR.abi,buyer);
  const cfg={sale:sale.target,gsAGR:receipt.target};
  const chain={id:137n,assets:[{symbol:'USDT',address:ethers.ZeroAddress},{symbol:'USDC',address:stable}]};
  const {readSale,phase,decision}=await import('../../closed-beta/sale.mjs');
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
  const registry=new ethers.Contract(await sale.referralRegistry(),contracts.ILOMembership.abi,owner);
  const sign=await localInvites(rpc,provider,owner,registry);
  await assert.rejects(registry.join.staticCall(rootAddress,'0x'));
  await mined(registry.join(rootAddress,await sign(rootAddress)));
  await mined(registry.connect(buyer).join(owner.address,await sign(owner.address)));
  assert.equal(decision(await view(),100_000_000n)[0],'approve');
  await mined(usdc.connect(buyer).approve(sale.target,200_000_000n));
  await mined(sale.subscribe(ethers.id('part1'),100_000_000n));
  assert.equal((await view()).symbol,'USDC');
  await assert.rejects(readSale(provider,cfg,{...chain,assets:[{symbol:'USDC',address:agr.target}]},buyer.address));
  const snapshot=await rpc.request({method:'evm_snapshot',params:[]});
  await rpc.request({method:'evm_setTime',params:[end*1000]});
  await rpc.request({method:'evm_mine',params:[]});
  assert.equal(phase(await view()),'정산 대기');
  await assert.rejects(sale.refund.staticCall());
  assert.equal(await sale.refundable(),false);
  await rpc.request({method:'evm_revert',params:[snapshot]});
  await mined(sale.subscribe(ethers.id('part2'),100_000_000n));
  await assert.rejects(sale.finalize.staticCall());
  await mined(agr.approve(settle.target,await settle.quote(100_000_000n)));
  await mined(sale.finalize({gasLimit:7_500_000}));
  assert.equal(await usdc.balanceOf(owner.address),93_000_000n);
  assert.equal(await sale.referralCredit(rootAddress),4_000_000n);
  assert.equal(await sale.referralCredit(owner.address),10_000_000n);
  await mined(sale.connect(owner).claimReferral());
  assert.equal(await usdc.balanceOf(owner.address),103_000_000n);
  const rootWallet = new ethers.Contract(rootAddress,output.contracts[walletFixture].InviteWalletFixture.abi,owner);
  await mined(rootWallet.claim(sale.target));
  assert.equal(decision(await view(),0n)[0],'claimRewards');
  await mined(sale.claimRewards());
  assert.equal(await agr.balanceOf(buyer.address),2n*await sale.quoteReward(100_000_000n));
  assert.equal(await receipt.balanceOf(buyer.address),0n);
  assert.equal(await sale.regularOpen(),false);
  await assert.rejects(sale.buyRegular.staticCall(0,240_000_000n));
  await rpc.request({method:'evm_setTime',params:[end*1000]});
  await rpc.request({method:'evm_mine',params:[]});
  assert.equal(await sale.regularOpen(),true);
  await mined(usdc.mint(buyer.address,240_000_000n));
  await mined(usdc.connect(buyer).approve(sale.target,240_000_000n));
  await assert.rejects(sale.buyRegular.staticCall(0,240_000_000n));
  assert.equal(await sale.regularOrders(buyer.address),0n);
  await mined(agr.approve(settle.target,20_000_000_000n));
  const balance=await agr.balanceOf(buyer.address);
  const supply=await agr.totalSupply();
  await mined(sale.buyRegular(0,240_000_000n));
  assert.equal(await agr.balanceOf(buyer.address)-balance,20_000_000_000n);
  assert.equal(await agr.totalSupply(),supply);
  assert.equal(await sale.referralReserve(),0n);
});

test('standalone Polygon membership accepts a local invitation and finalizes without a BOT transaction', async t => {
  const {referralsRoute, admitted} = await import('../../worker/referrals.mjs');
  const {ILOMembership} = require('../operator/compile.cjs').compileMembership();
  const rpc = ganache.provider({chain:{chainId:137,hardfork:'shanghai'},logging:{quiet:true}});
  const provider = new ethers.BrowserProvider(rpc,undefined,{cacheTimeout:-1,pollingInterval:20});
  t.after(async () => { provider.destroy(); await rpc.disconnect(); });
  const admin = await provider.getSigner(0), user = await provider.getSigner(1);
  const registry = await new ethers.ContractFactory(ILOMembership.abi,ILOMembership.bytecode,admin).deploy();
  await registry.waitForDeployment();
  const sign = await localInvites(rpc,provider,admin,registry);
  const store = new Map();
  const env = {POLYGON_MEMBERSHIP:registry.target,WALLET_ACCESS:{
    idFromName:key=>key, get:key=>({fetch:async (_url,options)=>{
      if(options.method==='POST')store.set(key,JSON.parse(options.body));
      return Response.json(store.get(key)??null);
    }})
  }};
  const origin='https://example.com';
  const polygon=(method,params)=>rpc.request({method,params});
  const wrongNetwork=()=>assert.fail('Unexpected call to BOT');
  const session={address:user.address,chainId:'137',ownerKey:false};
  const route=(path,body,address=user.address)=>referralsRoute(new Request(origin+'/api/referrals/'+path,
    body?{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)}:{}),
    env,async()=>({...session,address}),async()=>false,wrongNetwork,polygon);
  const wrong=await sign(rootAddress,677);
  assert.equal((await route('default',{signature:wrong},rootAddress)).status,403);
  const signature=await sign(rootAddress);
  assert.equal((await route('default',{signature},rootAddress)).status,200);
  assert.equal((await route('resolve?chain=677')).status,409);
  const invitation=await (await route('resolve?chain=137')).json();
  assert.equal(invitation.signature,signature);
  assert.equal(invitation.registry,registry.target);
  const input={ref:rootAddress,kind:'default',chainId:137,registry:registry.target};
  assert.equal((await route('join-cost',{...input,chainId:677})).status,409);
  const cost=await route('join-cost',input);
  assert.equal(cost.status,200);
  const {gas,gasPrice}=await cost.json();
  const receipt=await (await registry.connect(user).join(rootAddress,signature,{gasLimit:gas,gasPrice})).wait();
  assert.equal(receipt.status,1);
  assert.equal(await admitted(env,session,wrongNetwork,polygon),true);
  assert.equal((await (await route('status',{})).json()).joined,true);
  assert.equal((await route('join-cost',input)).status,409);
  assert.equal((await registry.members(user.address)).referrer,rootAddress);
});

test('Polygon receipt ILO uses the existing registry, issues atomically and settles native USDC', async t=>{
  const {polygon,polygonSale}=await import('../../site/one-touch/polygon.mjs');
  const {operator,operatingWallet,exitReserveWallet}=await import('../../closed-beta/operator/transactions.mjs');
  const {orders,outputs}=await import('../../site/one-touch/flow.mjs');
  const {plan,verify}=require('../operator/polygon-receipts.cjs');
  const artifacts=require('../operator/compile.cjs').compilePolygonReceipts();
  const rpc=ganache.provider({chain:{chainId:137,hardfork:'shanghai',time:new Date('2026-12-12T00:00:00Z')},
    miner:{timestampIncrement:0},wallet:{deterministic:true,unlockedAccounts:[operator]},logging:{quiet:true}});
  const provider=new ethers.BrowserProvider(rpc,undefined,{cacheTimeout:-1,pollingInterval:15});
  t.after(async()=>{provider.destroy();await rpc.disconnect();});
  const query=(method,...params)=>rpc.request({method,params});
  const mine=async tx=>(await tx).wait();
  const [admin,buyer,owner]=await Promise.all([0,1,operator].map(s=>provider.getSigner(s)));
  await query('evm_setAccountBalance',operator,'0x56bc75e2d63100000');
  const membership=contracts.ILOMembership;
  const registry=await new ethers.ContractFactory(membership.abi,membership.bytecode,owner).deploy();
  await registry.waitForDeployment();
  assert.equal(registry.target,polygon.registry);
  const sign=await localInvites(rpc,provider,admin,registry);
  const signature=await sign(rootAddress);
  await query('evm_setAccountCode',polygon.stable,contracts.SettlementTestToken.runtime);
  const usdc=new ethers.Contract(polygon.stable,contracts.SettlementTestToken.abi,admin);
  await mine(usdc.setDecimals(6));
  const cap=200000000000n;
  await assert.rejects(plan(artifacts,cap+1n));
  const draft=await plan(artifacts,cap);
  const {revenueVault}=await import('../../worker/ai-deployment.mjs');
  const {launchRoute,verifyLaunch}=await import('../../worker/polygon-launch.mjs');
  const {WalletAccess}=await import('../../worker/access.mjs');
  const stores=new Map();
  const env={POLYGON_MEMBERSHIP:registry.target,WALLET_ACCESS:{idFromName:k=>k,get:k=>{
    if(!stores.has(k))stores.set(k,new Map());
    const data=stores.get(k);
    const storage={get:name=>data.get(name),put:(name,v)=>data.set(name,v),transaction:fn=>fn(storage)};
    const obj=new WalletAccess({storage},env);
    return {fetch:(url,options)=>obj.fetch(new Request(url,options))};
  }}};
  const rpcRead=(method,params)=>rpc.request({method,params});
  const request=(step,txHash,kind='receipts')=>launchRoute(new Request('https://example.test/api/polygon/'+step,
    {method:'POST',headers:{Origin:'https://example.test','Content-Type':'application/json'},body:JSON.stringify({kind,txHash})}),
    env,async()=>({address:operator,chainId:'137',ownerKey:true}),rpcRead);
  assert.equal((await (await request('plan')).json()).error,'checkout_required');
  const release=require('../operator/polygon-release.json');
  const pending=await (await request('plan',undefined,'checkout')).json();
  assert.equal(pending.hash,release.checkout.hash);
  const pay=await mine(owner.sendTransaction({data:pending.bytecode}));
  const {Feed}=require('../operator/checkout.cjs').compile(`pragma solidity 0.8.24;
  contract Feed {
    function decimals() external pure returns(uint8){return 8;}
    function latestRoundData() external view returns(uint80,int256,uint256,uint256,uint80){return (3,12500000,0,block.timestamp,3);}
  }`);
  await query('evm_setAccountCode','0xAB594600376Ec9fD91F8e885dADF0CE036862dE0',Feed.runtime);
  const registered=await (await request('register',pay.hash,'checkout')).json();
  assert.equal(registered.address,pay.contractAddress);
  assert.equal(registered.codeHash,release.checkout.runtimeHash);
  const approved=await (await request('plan')).json();
  assert.equal(approved.bytecode===draft.data,true);
  assert.equal(approved.cap,String(cap));
  assert.equal(approved.nonce,'0x2');
  assert.equal(approved.hash,ethers.keccak256(draft.data));
  assert(BigInt((await (await request('estimate')).json()).gas)>0n);
  await assert.rejects(provider.call({...draft,from:buyer.address}));
  const deployed=await mine(owner.sendTransaction(draft));
  const sale=new ethers.Contract(deployed.contractAddress,artifacts.PolygonReceiptILO.abi,buyer);
  assert.equal((await (await request('plan')).json()).error,'nonce_changed');
  const deployRecord=await verifyLaunch('receipts',deployed.hash,rpcRead);
  assert.equal(deployRecord.address,sale.target);
  assert.equal(deployRecord.gsAGR,await sale.gsAGR());
  assert.equal(deployRecord.usdrToken,await sale.usdr());
  assert.equal(deployRecord.agrToken,await sale.agr());
  const wrong=await verifyLaunch('receipts',deployed.hash,(m,p)=>
    m==='eth_call' && p[0].data===ethers.id('revenueVault()').slice(0,10)?ethers.ZeroHash:rpcRead(m,p));
  assert.equal(wrong.error,'invalid_deployment');
  assert.deepEqual(await (await request('register',deployed.hash)).json(),deployRecord);
  assert.deepEqual((await (await request('plan')).json()).current,deployRecord);
  const pre=await verify(provider,artifacts,cap,deployed.hash);
  assert.equal(pre.active,false);
  assert.equal(await sale.subscriptionReady(),false);
  await assert.rejects(sale.activate.staticCall());
  await assert.rejects(sale.subscribe.staticCall(ethers.id('early'),120000000));
  const opened=await mine(owner.sendTransaction(pre.activation));
  await assert.rejects(sale.connect(owner).activate.staticCall());
  await assert.rejects(verify(provider,artifacts,cap-1n,deployed.hash,opened.hash));
  await assert.rejects(verify(provider,artifacts,cap,deployed.hash,deployed.hash));
  const verified=await verify(provider,artifacts,cap,deployed.hash,opened.hash);
  const route=polygonSale(verified.record);
  const {transaction,verify:check,orderId}=orders(ethers,route);
  const input={owner:buyer.address,ref:rootAddress,signature,amount:'120000000',order:'0'};
  const id=orderId(input);
  const gs=new ethers.Contract(route.gsAGR,artifacts.ILOGsAGR.abi,buyer);
  const agr=new ethers.Contract(route.agrToken,artifacts.PolygonIssuedAsset.abi,buyer);
  const usdr=agr.attach(route.usdrToken);
  assert.deepEqual(outputs(120000000n,route),{usdr:'108000000',gsAgr:'20000000000'});
  await assert.rejects(usdr.mint.staticCall(buyer.address,1));
  await assert.rejects(agr.mint.staticCall(buyer.address,1));
  await assert.rejects(gs.issueBacked.staticCall(buyer.address,1));
  await assert.rejects(sale.subscribe.staticCall(id,input.amount));
  const step=async name=>{
    const sent=await mine(buyer.sendTransaction({...transaction(input,name),gasLimit:1200000}));
    assert(check(input,name,sent.logs));
    return sent.logs;
  };
  await step('join');
  await assert.rejects(sale.subscribe.staticCall(id,input.amount));
  await step('approve');
  assert.equal(await usdr.totalSupply(),0n);
  await assert.rejects(mine(sale.subscribe(id,input.amount,{gasLimit:1200000})));
  assert.equal(await sale.usedOrder(buyer.address,id),false);
  assert.equal(await sale.totalRaised(),0n);
  await mine(usdc.mint(buyer.address,120000000));
  const logs=await step('subscribe');
  for(const addr of [route.gsAGR,route.usdrToken,route.stable,route.agrToken,route.sale]){
    assert(!check(input,'subscribe',logs.filter(log=>log.address!==addr)));
  }
  assert.equal(await usdr.balanceOf(buyer.address),108000000n);
  assert.equal(await gs.balanceOf(buyer.address),20000000000n);
  assert.equal(await agr.balanceOf(buyer.address),0n);
  assert.equal(await agr.balanceOf(gs.target),20000000000n);
  assert.equal(await usdc.allowance(buyer.address,route.sale),0n);
  assert.equal(await sale.referralCredit(rootAddress),6000000n);
  await assert.rejects(sale.subscribe.staticCall(id,input.amount));
  await assert.rejects(sale.subscribe.staticCall(ethers.id('below minimum'),99999999));
  await assert.rejects(sale.subscribe.staticCall(ethers.id('above limit'),50000000000));
  await assert.rejects(gs.transfer.staticCall(admin.address,1));
  await mine(gs.redeem(20000000000n));
  assert.equal(await agr.balanceOf(buyer.address),19000000000n);
  assert.equal(await gs.totalSupply(),0n);
  assert.equal(await usdr.balanceOf(buyer.address),108000000n);
  await assert.rejects(sale.finalize.staticCall());
  await query('evm_setTime',1801785600000);
  await query('evm_mine');
  await mine(sale.finalize());
  assert.equal(await usdc.balanceOf(operatingWallet),75600000n);
  assert.equal(await usdc.balanceOf(exitReserveWallet),32400000n);
  assert.equal(await sale.revenueVault(),revenueVault);
  assert.equal(await usdc.balanceOf(revenueVault),6000000n);
  assert.equal(await usdc.balanceOf(sale.target),6000000n);
  assert.equal(await sale.referralReserve(),6000000n);
  await assert.rejects(sale.finalize.staticCall());
  const rootWallet=new ethers.Contract(rootAddress,['function claim(address)'],admin);
  await mine(rootWallet.claim(sale.target));
  await assert.rejects(rootWallet.claim.staticCall(sale.target));
  assert.equal(await usdc.balanceOf(rootAddress),6000000n);
  assert.equal(await usdc.balanceOf(sale.target),0n);
  assert.equal(await usdc.balanceOf(revenueVault),6000000n);
});
