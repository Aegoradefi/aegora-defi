const test = require('node:test');
const assert = require('node:assert/strict');
const {ethers} = require('ethers');
const ganache = require('ganache');
const {finalizedEvidence} = require('../operator/polygon-evidence.cjs');
const {compile} = require('../operator/compile.cjs');
const launchArtifacts = require('../../closed-beta/operator/deploy-artifacts.json');
const tokenFixture = require('../../public/evm/bot-artifacts.json').SettlementTestToken;
const USDC = '0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359';
const USDT = '0xaBabc7Ddc03e501d190C676BF3d92ef0e6e87a3C';
const beneficiary = '0xfba46849FF30982b7cF1747780f4B13669f122Cb';
const unit = value => ethers.parseUnits(String(value),6);
const confirmed = async result => (await result).wait();
const artifact = compile(false,false,true);

test('Polygon USDC and ATH settle funded BOT ILO and regular orders, or refund after certified cancellation',async t=>{
  const start = Date.parse('2026-12-06T00:00:00Z')/1000;
  async function chain(id) {
    const rpc = ganache.provider({chain:{chainId:id,time:new Date(start*1000)},wallet:{deterministic:true,unlockedAccounts:[beneficiary]},miner:{timestampIncrement:0},logging:{quiet:true}});
    const provider = new ethers.BrowserProvider(rpc,undefined,{pollingInterval:10,cacheTimeout:-1});
    t.after(async()=>{provider.destroy();await rpc.disconnect();});
    const [admin,payer,lp,operations,reserve] = await Promise.all([0,1,2,3,4].map(i=>provider.getSigner(i)));
    async function deploy(build,...args) {
      const c=await new ethers.ContractFactory(build.abi,build.bytecode,admin).deploy(...args);
      return c.waitForDeployment();
    }
    async function mock(address, decimals) {
      await rpc.request({method:'evm_setAccountCode',params:[address,tokenFixture.runtime]});
      const token = new ethers.Contract(address,tokenFixture.abi,admin);
      await confirmed(token.setDecimals(decimals)); return token;
    }
    async function move(time) {
      await rpc.request({method:'evm_setTime',params:[time*1000]});
      await rpc.request({method:'evm_mine',params:[]});
    }
    return {rpc,provider,admin,payer,lp,operations,reserve,deploy,mock,move};
  }
  const pol=await chain(137), bot=await chain(677);
  const usdc=await pol.mock(USDC,6), usdt=await bot.mock(USDT,6);
  const ath=await pol.mock('0x0000000000000000000000000000000000aa7711',9);
  const target=await bot.deploy(launchArtifacts.BotSettlement,bot.operations.address,bot.reserve.address);
  const launch=await bot.deploy(launchArtifacts.ClosedBetaLaunch,target.target);
  const sale=new ethers.Contract(await launch.sale(),[
    'function finalize()', 'function totalRaised() view returns(uint256)', 'function endsAt() view returns(uint64)'
  ],bot.admin);
  await confirmed(target.bindSale(sale.target));
  const wallets=Array.from({length:3},()=>ethers.Wallet.createRandom()).sort((a,b)=>BigInt(a.address)<BigInt(b.address)?-1:1);
  const validators=wallets.map(w=>w.address);
  const nextBot=ethers.getCreateAddress({from:bot.admin.address,nonce:await bot.admin.getNonce()});
  const source=await pol.deploy(artifact.PolygonSourceEscrow,nextBot,ath.target,9,validators,2);
  const gateway=await bot.deploy(artifact.BotPolygonGateway,source.target,ath.target,9,validators,2,target.target);
  assert.equal(gateway.target,nextBot);
  await confirmed(target.bindPolygonGateway(gateway.target));
  await assert.rejects(target.bindPolygonGateway.staticCall(gateway.target));
  const agr=new ethers.Contract(await target.agr(),tokenFixture.abi,bot.admin);
  const usdr=new ethers.Contract(await target.usdr(),tokenFixture.abi,bot.admin);
  await confirmed(usdt.mint(bot.lp.address,unit(1000)));
  await confirmed(usdt.connect(bot.lp).approve(gateway.target,unit(1000)));
  await confirmed(usdc.mint(pol.payer.address,unit(600)));
  await confirmed(ath.mint(pol.payer.address,ethers.parseUnits('60',9)));
  for (const token of [usdc,ath]) await confirmed(token.connect(pol.payer).approve(source.target,ethers.MaxUint256));
  async function attest(contract,receipt,name,kind,id) {
    const log=receipt.logs.find(l=>l.address===contract.target && contract.interface.parseLog(l)?.name===name);
    assert.equal(contract.interface.parseLog(log).args.id,id);
    const h=await contract.evidence(id,kind,receipt.blockHash,receipt.hash,log.index);
    const sigs=await Promise.all(wallets.slice(0,2).map(w=>w.signMessage(ethers.getBytes(h))));
    return [receipt.blockHash,receipt.hash,log.index,sigs];
  }
  let clock=start;
  let seq=0;
  function order(asset,ilo) {
    return {payer:pol.payer.address,beneficiary,provider:bot.lp.address,asset:asset.target,
      amount:asset===usdc?unit(120):ethers.parseUnits('12',9),depositBy:clock+600,settleBy:clock+3600,ilo,nonce:ethers.id(String(++seq))};
  }
  async function acquire(o) {
    const id=await source.orderId(o);
    assert.equal(await gateway.orderId(o),id);
    const expectedGross=unit(o.asset===usdc.target?'120':'216.6');
    assert.equal(await source.grossValue(o.asset,o.amount),expectedGross);
    assert.equal(await gateway.grossValue(o.asset,o.amount),expectedGross);
    const beforeReserve=await usdt.balanceOf(gateway.target);
    const reserve=await confirmed(gateway.connect(bot.lp).reserve(o));
    assert.equal(await usdt.balanceOf(gateway.target)-beforeReserve,expectedGross);
    const deployment={source:source.target,gateway:gateway.target,ath:ath.target};
    const evidence=await finalizedEvidence(bot.provider,deployment,o,'Reserved',reserve.hash);
    assert.equal(evidence.orderId,id);
    const proof=await attest(gateway,reserve,'Reserved',0,id);
    assert.equal(ethers.verifyMessage(ethers.getBytes(evidence.digest),proof[3][0]),wallets[0].address);
    await assert.rejects(finalizedEvidence(bot.provider,deployment,o,'Settled',reserve.hash));
    await assert.rejects(finalizedEvidence(bot.provider,deployment,{...o,nonce:ethers.ZeroHash},'Reserved',reserve.hash));
    await assert.rejects(source.connect(pol.payer).deposit.staticCall({...o,beneficiary:pol.admin.address},proof));
    await assert.rejects(source.connect(pol.payer).deposit.staticCall(o,[...proof.slice(0,3),[proof[3][0],proof[3][0]]]));
    const deposit=await confirmed(source.connect(pol.payer).deposit(o,proof));
    await assert.rejects(source.connect(pol.payer).deposit.staticCall(o,proof));
    await assert.rejects(gateway.settle.staticCall(o,proof));
    return {id,proof:await attest(source,deposit,'SourceDeposited',1,id)};
  }
  async function paid(asset,ilo,expectedUSDR,expectedAGR) {
    const o=order(asset,ilo);
    const {id,proof}=await acquire(o);
    const before=await Promise.all([usdr.balanceOf(beneficiary),agr.balanceOf(beneficiary),asset.balanceOf(o.provider)]);
    const receipt=await confirmed(gateway.settle(o,proof));
    assert.equal(await usdr.balanceOf(beneficiary)-before[0],unit(expectedUSDR));
    assert.equal(await agr.balanceOf(beneficiary)-before[1],ethers.parseUnits(expectedAGR,9));
    await assert.rejects(gateway.settle.staticCall(o,proof));
    const done=await attest(gateway,receipt,'Settled',2,id);
    await assert.rejects(source.close.staticCall(o,false,done));
    await confirmed(source.close(o,true,done));
    assert.equal(await asset.balanceOf(o.provider)-before[2],o.amount);
    await assert.rejects(source.close.staticCall(o,true,done));
  }
  await paid(usdc,true,'108','20');
  await paid(ath,true,'194.94','36.1');
  assert.equal(await sale.totalRaised(),unit('336.6'));
  const bsc=await chain(56);
  const bscUsdt=await bsc.mock('0x55d398326f99059fF775485246999027B3197955',18);
  const nextGateway=ethers.getCreateAddress({from:bot.admin.address,nonce:await bot.admin.getNonce()});
  const bnbSource=await bsc.deploy(artifact.BnbUsdtSourceEscrow,nextGateway,validators,2);
  const bnbGateway=await bot.deploy(artifact.BotBnbUsdtGateway,bnbSource.target,validators,2,target.target);
  assert.equal(bnbGateway.target,nextGateway);
  await assert.rejects(target.bindBnbGateway.staticCall(gateway.target));
  await confirmed(target.bindBnbGateway(bnbGateway.target));
  await assert.rejects(target.bindBnbGateway.staticCall(bnbGateway.target));
  const amount=ethers.parseUnits('120',18);
  await assert.rejects(bnbGateway.grossValue(bscUsdt.target,amount+1n));
  await assert.rejects(bnbSource.grossValue(USDC,unit(120)));
  const bnbOrder={...order(usdc,true),asset:bscUsdt.target,payer:bsc.payer.address,amount};
  const bnbID=await bnbSource.orderId(bnbOrder);
  assert.equal(bnbID,await bnbGateway.orderId(bnbOrder));
  assert.notEqual(bnbID,await gateway.orderId(bnbOrder));
  const bnbSetup={sourceChainId:56,source:bnbSource.target,gateway:bnbGateway.target};
  await confirmed(usdt.connect(bot.lp).approve(bnbGateway.target,unit(120)));
  const reservation=await confirmed(bnbGateway.connect(bot.lp).reserve(bnbOrder));
  const reservationProof=await attest(bnbGateway,reservation,'Reserved',0,bnbID);
  await confirmed(bscUsdt.mint(bsc.payer.address,amount));
  await confirmed(bscUsdt.connect(bsc.payer).approve(bnbSource.target,amount));
  const deposit=await confirmed(bnbSource.connect(bsc.payer).deposit(bnbOrder,reservationProof));
  const ev=await finalizedEvidence(bsc.provider,bnbSetup,bnbOrder,'SourceDeposited',deposit.hash);
  assert.equal(ev.chainId,56);assert.equal(ev.orderId,bnbID);
  await assert.rejects(finalizedEvidence(pol.provider,bnbSetup,bnbOrder,'SourceDeposited',deposit.hash));
  const depositProof=await attest(bnbSource,deposit,'SourceDeposited',1,bnbID);
  const balances=[await usdr.balanceOf(beneficiary),await agr.balanceOf(beneficiary)];
  const issued=await confirmed(bnbGateway.settle(bnbOrder,depositProof));
  assert.equal(await usdr.balanceOf(beneficiary)-balances[0],unit(108));
  assert.equal(await agr.balanceOf(beneficiary)-balances[1],ethers.parseUnits('20',9));
  await assert.rejects(bnbGateway.settle.staticCall(bnbOrder,depositProof));
  await confirmed(bnbSource.close(bnbOrder,true,await attest(bnbGateway,issued,'Settled',2,bnbID)));
  assert.equal(await bscUsdt.balanceOf(bnbOrder.provider),amount);
  const early=order(ath,false);
  const locked=await acquire(early);
  await assert.rejects(gateway.settle.staticCall(early,locked.proof));
  assert.equal(await gateway.status(locked.id),1n);
  await assert.rejects(gateway.cancel.staticCall(early));
  clock=early.settleBy;
  await bot.move(clock);
  await assert.rejects(gateway.settle.staticCall(early,locked.proof));
  const prev=await usdt.balanceOf(bot.lp.address);
  const cancelled=await confirmed(gateway.cancel(early));
  assert.equal(await usdt.balanceOf(bot.lp.address)-prev,unit('216.6'));
  const cancelProof=await attest(gateway,cancelled,'Cancelled',3,locked.id);
  await assert.rejects(source.close.staticCall(early,true,cancelProof));
  const prevSource=await ath.balanceOf(pol.payer.address);
  await confirmed(source.close(early,false,cancelProof));
  assert.equal(await ath.balanceOf(pol.payer.address)-prevSource,early.amount);
  clock=Number(await sale.endsAt());
  await bot.move(clock); await pol.move(clock);
  await confirmed(sale.finalize());
  await paid(usdc,false,'108','10');
  await paid(ath,false,'194.94','18.05');
  assert.equal(await usdt.balanceOf(sale.target),unit('79.32'));
  assert.equal(await usdt.balanceOf(bot.operations.address),unit('499.716'));
  assert.equal(await usdt.balanceOf(bot.reserve.address),unit('214.164'));
  assert.equal(await source.grossValue(ath.target,ethers.parseUnits('1',9)),unit('18.05'));
  assert.equal(await source.grossValue(ath.target,ethers.parseUnits('0.00002',9)),361n);
  await assert.rejects(source.grossValue(ath.target,ethers.parseUnits('0.00001',9)));
  await assert.rejects(source.grossValue(ath.target,1n));
  await assert.rejects(source.grossValue(pol.admin.address,unit(120)));

});
