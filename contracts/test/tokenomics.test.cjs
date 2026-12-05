const {test}=require('node:test');
const assert=require('node:assert/strict');
const {ethers}=require('ethers');
const ganache=require('ganache');
const {compile}=require('../operator/compile.cjs');
const deployedArtifacts=require('../../public/evm/bot-artifacts.json');
const tokenArtifact=deployedArtifacts.SettlementTestToken;
const day=86400, first=21000, start=first*day;
const usdr=n=>ethers.parseUnits(String(n),6);
const agr=n=>ethers.parseUnits(String(n),9);

test('wallet time-weighting, daily Fed changes, lock maturities, independent claims and reserves',async t=>{
  const rpc=ganache.provider({chain:{chainId:677,hardfork:'shanghai',time:new Date(start*1000)},miner:{timestampIncrement:0},logging:{quiet:true}});
  const provider=new ethers.BrowserProvider(rpc,undefined,{cacheTimeout:-1,pollingInterval:10});
  t.after(async()=>{provider.destroy();await rpc.disconnect();});
  const [operator,holder,recipient]=await Promise.all([0,1,2].map(i=>provider.getSigner(i)));
  const mine=async tx=>(await tx).wait();
  const move=async seconds=>{await rpc.request({method:'evm_setTime',params:[(start+seconds)*1000]});await rpc.request({method:'evm_mine',params:[]});};
  const arts={...compile(false,true),AGR:deployedArtifacts.AGR,ERC1967Proxy:deployedArtifacts.ERC1967Proxy};
  async function deploy(name,...args){const a=arts[name];return (await new ethers.ContractFactory(a.abi,a.bytecode,operator).deploy(...args)).waitForDeployment();}
  async function token(address,decimals){await rpc.request({method:'evm_setAccountCode',params:[address,tokenArtifact.runtime]});const t=new ethers.Contract(address,tokenArtifact.abi,operator);await mine(t.setDecimals(decimals));return t;}
  const stable=await token('0xaBabc7Ddc03e501d190C676BF3d92ef0e6e87a3C',6);
  const implementation=await deploy('AGR');
  const init=implementation.interface.encodeFunctionData('initialize',[operator.address]);
  const proxy=await deploy('ERC1967Proxy',implementation.target,init);
  const reward=implementation.attach(proxy.target);
  await mine(reward.grantRole(await reward.MINTER_ROLE(),operator.address));
  const fed=await deploy('FedRateBook',operator.address);
  const policy=await deploy('USDREpochTerms',operator.address,usdr(10));
  const v=await deploy('AegoraYieldUSDR',reward.target,policy.target,operator.address,fed.target);
  const h=v.connect(holder);
  for(const [who,n] of [[holder,36500],[operator,1000]]){
    await mine(stable.mint(who.address,usdr(n)));await mine(stable.connect(who).approve(v.target,usdr(n)));await mine(v.connect(who).issue(usdr(n)));
  }
  await mine(v.fundBase(usdr(1000)));
  assert.equal((await v.baseDue(v.target))[0],0n);
  await assert.rejects(fed.connect(holder).report.staticCall(first,[400]));
  await assert.rejects(fed.report.staticCall(first,[400,400]));
  await mine(fed.report(first,[400]));
  for(const days of [0,360,540,720]) await mine(h.openProduct(days,usdr(1000)));
  assert.equal(await h.balanceOf(holder.address),usdr(32500));
  await assert.rejects(h.openProduct.staticCall(365,usdr(1)));
  // Isolate a wallet holding only the new product. Its exit happens before the reporter catches up.
  const saved=await rpc.request({method:'evm_snapshot',params:[]});
  const benchmark=await provider.getSigner(3), b=v.connect(benchmark);
  await mine(stable.mint(benchmark.address,usdr(1000)));
  await mine(stable.connect(benchmark).approve(v.target,usdr(1000)));
  await mine(b.issue(usdr(1000)));await mine(b.openProduct(360,usdr(1000)));
  assert.deepEqual([...(await b.productPolicy(360))],[0n,19637n,144n]);
  await move(360*day-1);await assert.rejects(b.releaseProduct.staticCall(0,usdr(1)));
  await move(360*day);await mine(b.releaseProduct(0,usdr(400)));await mine(b.releaseProduct(0,usdr(600)));
  assert.equal((await b.productQuote(benchmark.address,0)).valueUSDR,14_889_650n);
  await mine(reward.mint(await v.inventory(),agr(600)));
  await mine(b.claimProduct(0,1));
  assert.equal((await b.productQuote(benchmark.address,0)).valueUSDR,0n);
  for (let d=1; d<360; d+=32) await mine(fed.report(first+d,Array(Math.min(32,360-d)).fill(400)));
  const baseAtMaturity=(await b.baseDue(benchmark.address))[0];
  const remaining=await b.productQuote(benchmark.address,0);
  assert.equal(baseAtMaturity,19_726_027n);
  assert.equal(remaining.valueUSDR+14_889_650n,5_360_273_973n);
  assert.equal(baseAtMaturity+remaining.valueUSDR+14_889_650n,usdr(5380));
  await mine(b.claimProduct(0,remaining.agrOut));await mine(b.claimBase());
  assert.equal(await b.balanceOf(benchmark.address),usdr(1000)+baseAtMaturity);
  assert.equal(await reward.balanceOf(benchmark.address),536_027_397_300n);
  assert.equal((await b.productQuote(benchmark.address,0)).valueUSDR,0n);
  // Original principal plus claimed USDR base interest redeem under one burn rule.
  const externalAmount=usdr(1000)+baseAtMaturity;
  const expectedBurn=externalAmount*100n; // One AGR = 10 USDR, 9 vs 6 decimals.
  await assert.rejects(b.redeem.staticCall(externalAmount,expectedBurn));
  await mine(reward.connect(benchmark).approve(b.target,expectedBurn));
  await mine(b.redeem(externalAmount,expectedBurn));
  assert.equal(await stable.balanceOf(benchmark.address),externalAmount);
  assert.equal(await reward.balanceOf(benchmark.address),536_027_397_300n-expectedBurn);
  assert.equal(await b.balanceOf(benchmark.address),0n);
  await mine(fed.report(first+360,[800]));await move(361*day);
  assert.equal((await b.productQuote(benchmark.address,0)).valueUSDR,0n);
  await rpc.request({method:'evm_revert',params:[saved]});
  await move(day/2);await mine(h.transfer(recipient.address,usdr(7300)));
  await move(2*day);
  assert.equal((await h.baseDue(holder.address))[0],usdr(1.8));
  assert.equal((await h.baseDue(recipient.address))[0],usdr(.2));
  // Backfill day two after a delayed report. 3% on 29,200 = 2.40, day three is floored at zero.
  await mine(fed.report(first+1,[500,150]));
  assert.equal((await h.baseDue(holder.address))[0],usdr(4.2));
  assert.equal((await h.baseDue(recipient.address))[0],usdr(.8));
  await assert.rejects(fed.report.staticCall(first+1,[500]));
  for(const [i,n] of [[0,3],[1,33.488014],[2,9.6],[3,10.8]]){
    const q=await h.productQuote(holder.address,i);
    assert.equal(q.valueUSDR,usdr(n));assert.equal(q.agrOut,q.valueUSDR*100n);
  }
  await assert.rejects(h.releaseProduct.staticCall(1,usdr(1)));
  await assert.rejects(h.claimProduct.staticCall(0,agr(.3)));
  await mine(h.releaseProduct(0,usdr(500)));
  await mine(reward.mint(await v.inventory(),agr(300)));
  await assert.rejects(h.claimProduct.staticCall(0,agr(1)));
  await mine(h.claimProduct(0,agr(.3)));
  assert.equal(await reward.balanceOf(holder.address),agr(.3));
  assert.equal((await h.productQuote(holder.address,0)).agrOut,0n);
  await mine(h.claimBase());
  assert.equal(await v.baseReserve(),usdr(995.8));
  await move(3*day);assert.equal((await h.baseDue(holder.address))[0],0n);
  assert.equal((await h.productQuote(holder.address,0)).valueUSDR,usdr(.75));
  // A positive 1.50% upper still earns AGR when USDR base APR hits zero.
  assert.equal((await h.productQuote(holder.address,1)).valueUSDR,39_092_180n);
  await mine(fed.report(first+3,[-25]));await move(4*day);
  assert.equal((await h.productQuote(holder.address,1)).valueUSDR,39_092_180n);
  // Missing later Fed observations must not block principal exits at exact maturities.
  for(const [i,d,n] of [[1,360,39.092180],[2,540,2592],[3,720,3888]]){
    await move(d*day-1);await assert.rejects(h.releaseProduct.staticCall(i,usdr(1000)));
    await move(d*day);assert.equal((await h.productQuote(holder.address,i)).valueUSDR,usdr(n));
    await mine(h.releaseProduct(i,usdr(1000)));await move(d*day+1);
    assert.equal((await h.productQuote(holder.address,i)).valueUSDR,usdr(n));
  }
});
