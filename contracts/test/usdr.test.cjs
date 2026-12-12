const {test} = require('node:test');
const assert = require('node:assert/strict');
const {ethers} = require('ethers');
const ganache = require('ganache');
const {compile} = require('../operator/compile.cjs');
const artifacts = compile(false,true);
const mock = require('../../public/evm/bot-artifacts.json').SettlementTestToken;
const revenue='0x524b999661CA6b83d39c03c79Cb279aB634f9598';
const epoch = 28800, start = 1800000000 - 1800000000 % epoch;
const u = n => ethers.parseUnits(String(n),6);
const a = n => ethers.parseUnits(String(n),9);
const chains = {677:'0xaBabc7Ddc03e501d190C676BF3d92ef0e6e87a3C',137:'0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359'};

for (const [id,stable] of Object.entries(chains)) {
  test(id+' collateral, vested AGR, rate history and unrestricted principal exit',async t=>{
    const rpc=ganache.provider({chain:{chainId:Number(id),hardfork:'shanghai',time:new Date(start*1000)},miner:{timestampIncrement:0},wallet:{deterministic:true},logging:{quiet:true}});
    const provider=new ethers.BrowserProvider(rpc,undefined,{cacheTimeout:-1,pollingInterval:10});
    t.after(async()=>{provider.destroy();await rpc.disconnect();});
    const [governance,user,unused,other]=await Promise.all([0,1,2,3].map(i=>provider.getSigner(i)));
    const mined=async tx=>(await tx).wait();
    const deploy=async(name,...args)=>{
      const artifact=artifacts[name];
      return (await new ethers.ContractFactory(artifact.abi,artifact.bytecode,governance).deploy(...args)).waitForDeployment();
    };
    const move=async time=>{
      await rpc.request({method:'evm_setTime',params:[time*1000]});
      await rpc.request({method:'evm_mine',params:[]});
    };
    async function token(address,decimals){
      await rpc.request({method:'evm_setAccountCode',params:[address,mock.runtime]});
      const instance=new ethers.Contract(address,mock.abi,governance);
      await mined(instance.setDecimals(decimals));return instance;
    }
    const stablecoin=await token(stable,6);
    const agr=await token('0x000000000000000000000000000000000000a981',9);
    const policy=await deploy('USDREpochTerms',governance.address,u(12));
    await assert.rejects(deploy('USDRVault',agr.target,policy.target,unused.address));
    const vault=(await deploy('USDRVault',agr.target,policy.target,revenue)).connect(user);
    assert.equal(await vault.feeRecipient(),revenue);
    await mined(stablecoin.mint(user.address,u(1200)));
    await assert.rejects(vault.issue.staticCall(u(1200)));
    await mined(stablecoin.connect(user).approve(vault.target,u(1200)));
    await mined(vault.issue(u(1200)));
    assert.equal(await stablecoin.balanceOf(vault.target),await vault.totalSupply());
    if(id==='137'){
      const {checkVault}=await import('../operator/polygon-check.mjs');
      const config={vault:vault.target,agr:agr.target};
      const query=(method,params)=>rpc.request({method,params});
      const report=await checkVault(config,query);
      assert.equal(report.status,'read_checks_passed');
      assert.equal(report.backingUSDC,'1200.0');assert.equal(report.supplyUSDR,'1200.0');
      assert.equal(report.token,ethers.getAddress(stable));
      const insufficient=(method,params)=>method==='eth_call' && params[0].to===stable &&
        params[0].data.startsWith('0x70a08231') ? ethers.ZeroHash : query(method,params);
      await assert.rejects(checkVault(config,insufficient),/backing below/);
      await assert.rejects(checkVault(config,(m,p)=>m==='eth_chainId'?'0x2a5':query(m,p)),/finality/);
    }
    await mined(vault.stake(u(1200)));
    const pos=await vault.positionAt(user.address,0);assert.equal(pos,1n);
    await assert.rejects(vault.connect(other).withdraw.staticCall(pos,u(1)));
    await move(start+epoch-1);
    assert.equal((await vault.preview(pos)).earned,0n);
    await move(start+epoch);
    assert.equal((await vault.preview(pos)).earned,a('.25'));
    await assert.rejects(policy.schedule.staticCall(start+epoch,5,u(24)));
    await assert.rejects(policy.connect(other).schedule.staticCall(start+2*epoch,5,u(24)));
    await mined(policy.schedule(start+2*epoch,5,u(24)));
    await move(start+epoch*2);
    assert.equal((await vault.preview(pos)).earned,a('.500625'));
    await assert.rejects(vault.claim.staticCall(pos,a('.5')));
    assert.deepEqual([...(await vault.withdrawalQuote(pos,u(600)))],[u(30),u(570)]);
    const exit=await mined(vault.withdraw(pos,u(600)));
    const payouts=exit.logs.map(l=>vault.interface.parseLog(l)).filter(l=>l.name==='Transfer');
    assert.deepEqual(payouts.map(l=>[l.args.from,l.args.to,l.args.value]),[
      [vault.target,user.address,u(570)],[vault.target,revenue,u(30)]]);
    assert.equal(await vault.balanceOf(user.address),u(570));
    assert.equal(await vault.balanceOf(revenue),u(30));
    await move(start+3*epoch);
    // Half principal at the new 24 USDR/AGR price, plus the vested AGR units at the new 0.15% total rate.
    const third=a('.500625')+(a(25)+a('.500625'))*15n/10000n;
    assert.equal((await vault.preview(pos)).earned,third);
    await mined(agr.mint(vault.target,a(1)));
    await mined(vault.claim(pos,a('.5')));
    assert.equal(await agr.balanceOf(user.address),a('.5'));
    await move(start+43*epoch);
    // After a long absence the owner can still withdraw without processing reward epochs.
    await mined(vault.withdraw(pos,u(600)));
    assert.equal(await vault.balanceOf(user.address),u(1161));
    assert.equal(await vault.balanceOf(revenue),u(39));
    assert.equal(await stablecoin.balanceOf(vault.target),u(1200));
    await assert.rejects(vault.claim.staticCall(pos,1));
    await mined(vault.checkpoint(pos));
    await mined(vault.checkpoint(pos));
    const closed=(await vault.preview(pos)).earned;
    let expected=third-a('.5');
    for(let i=0;i<40;i++)expected+=(a(25)+expected)*15n/10000n;
    assert.equal(closed,expected);
    await move(start+45*epoch);assert.equal((await vault.preview(pos)).earned,closed);
    await mined(vault.redeem(u(1161)));
    assert.equal(await stablecoin.balanceOf(user.address),u(1161));
    assert.equal(await stablecoin.balanceOf(vault.target),await vault.totalSupply());
    // The same wallet can withdraw from two positions with separate day-one clocks.
    const opened=start+45*epoch, day=86400;
    await mined(stablecoin.connect(user).approve(vault.target,u(210)));
    await mined(vault.issue(u(210)));await mined(vault.stake(u(200)));
    const secondPosition=2n;
    await move(opened+day-1);
    assert.deepEqual([...(await vault.withdrawalQuote(secondPosition,u(100)))],[u(5),u(95)]);
    await move(opened+day);
    assert.deepEqual([...(await vault.withdrawalQuote(secondPosition,u(100)))],[u(4.75),u(95.25)]);
    await move(opened+10*day);
    await mined(vault.withdraw(secondPosition,u(100)));
    assert.equal(await vault.balanceOf(revenue),u(41.50));
    await move(opened+20*day-1);
    assert.deepEqual([...(await vault.withdrawalQuote(secondPosition,u(100)))],[u(.25),u(99.75)]);
    await move(opened+20*day);
    await mined(vault.stake(100));
    assert.deepEqual([...(await vault.withdrawalQuote(3,100))],[5n,95n]);
    assert.deepEqual([...(await vault.withdrawalQuote(secondPosition,u(100)))],[0n,u(100)]);
    const mature=await mined(vault.withdraw(secondPosition,u(100)));
    assert.equal(await vault.balanceOf(revenue),u(41.50));
    assert.equal(mature.logs.filter(l=>l.topics[0]===vault.interface.getEvent('Transfer').topicHash).length,1);
    await assert.rejects(vault.withdraw.staticCall(secondPosition,1));
    // The first sub-unit fee rounds up; fractional credit carries across a change in rate.
    await mined(vault.withdraw(3,1));
    assert.deepEqual([...(await vault.withdrawalQuote(3,10))],[0n,10n]);
    await move(opened+21*day);
    await mined(vault.withdraw(3,20));
    assert.deepEqual([...(await vault.withdrawalQuote(3,1))],[1n,0n]);
    assert.equal(await vault.balanceOf(revenue),u(41.50)+1n);
    assert.equal(await stablecoin.balanceOf(vault.target),await vault.totalSupply());
  });
}
