const {test} = require('node:test');
const assert = require('node:assert/strict');
const {ethers} = require('ethers');
const ganache = require('ganache');
const {compile} = require('../operator/compile.cjs');
const artifacts = compile(false,true);
const fs = require('node:fs');
const solc = require('solc');
const fixture = 'WithdrawalAGRFixture.sol';
const out = JSON.parse(solc.compile(JSON.stringify({
  language:'Solidity', sources:{[fixture]:{content:fs.readFileSync(require.resolve('./'+fixture),'utf8')}},
  settings:{evmVersion:'shanghai',outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}
}),{import:p=>({contents:fs.readFileSync(require.resolve(p),'utf8')})}));
assert.equal((out.errors || []).filter(e=>e.severity==='error').length,0);
const burnToken=out.contracts[fixture].WithdrawalAGRFixture;
artifacts.WithdrawalAGRFixture={abi:burnToken.abi,bytecode:'0x'+burnToken.evm.bytecode.object};
const mock = require('../../public/evm/bot-artifacts.json').SettlementTestToken;
const epoch = 28800, start = 1800000000 - 1800000000 % epoch;
const u = n => ethers.parseUnits(String(n),6);
const a = n => ethers.parseUnits(String(n),9);
const chains = {677:'0xaBabc7Ddc03e501d190C676BF3d92ef0e6e87a3C',137:'0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359'};

for (const [id,stable] of Object.entries(chains)) {
  test(id+' collateral, vested AGR, price history and mandatory atomic AGR burn',async t=>{
    const rpc=ganache.provider({chain:{chainId:Number(id),hardfork:'shanghai',time:new Date(start*1000)},miner:{timestampIncrement:0},wallet:{deterministic:true},logging:{quiet:true}});
    const provider=new ethers.BrowserProvider(rpc,undefined,{cacheTimeout:-1,pollingInterval:10});
    t.after(async()=>{provider.destroy();await rpc.disconnect();});
    const [governance,user,treasury,other]=await Promise.all([0,1,2,3].map(i=>provider.getSigner(i)));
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
    const agr=await deploy('WithdrawalAGRFixture');
    const policy=await deploy('USDREpochTerms',governance.address,u(12));
    const vault=(await deploy('USDRVault',agr.target,policy.target,treasury.address)).connect(user);
    await mined(stablecoin.mint(user.address,u(1200)));
    await assert.rejects(vault.issue.staticCall(u(1200)));
    await mined(stablecoin.connect(user).approve(vault.target,u(1200)));
    await mined(vault.issue(u(1200)));
    assert.equal(await stablecoin.balanceOf(vault.target),await vault.totalSupply());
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
    await mined(vault.withdraw(pos,u(600)));
    assert.equal(await vault.balanceOf(user.address),u(540));
    assert.equal(await vault.balanceOf(treasury.address),u(60));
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
    assert.equal(await vault.balanceOf(user.address),u(1080));
    assert.equal(await vault.balanceOf(treasury.address),u(120));
    assert.equal(await stablecoin.balanceOf(vault.target),u(1200));
    await assert.rejects(vault.claim.staticCall(pos,1));
    await mined(vault.checkpoint(pos));
    await mined(vault.checkpoint(pos));
    const closed=(await vault.preview(pos)).earned;
    let expected=third-a('.5');
    for(let i=0;i<40;i++)expected+=(a(25)+expected)*15n/10000n;
    assert.equal(closed,expected);
    await move(start+45*epoch);assert.equal((await vault.preview(pos)).earned,closed);
    // Internal releases produce USDR. External redemption always requires a separate AGR balance.
    const q=await vault.redemptionQuote(u(1080));
    assert.equal(q.burnAGR,a(45));assert.equal(q.price,u(24));
    assert.equal((await vault.redemptionQuote(1)).burnAGR,42n);
    await assert.rejects(vault.redeem.staticCall(u(1080),q.burnAGR));
    await mined(agr.connect(user).approve(vault.target,q.burnAGR));
    await assert.rejects(vault.redeem.staticCall(u(1080),q.burnAGR));
    await mined(agr.mint(user.address,a('44.5')));
    await assert.rejects(vault.redeem.staticCall(u(1080),q.burnAGR-1n));
    const obsolete=new ethers.Contract(vault.target,['function redeem(uint256)'],user);
    await assert.rejects(obsolete.redeem.staticCall(u(1080)));
    const agrSupply=await agr.totalSupply();
    await mined(stablecoin.setTransferFee(true));
    await assert.rejects(async()=>mined(vault.redeem(u(1080),q.burnAGR,{gasLimit:800000})));
    assert.equal(await agr.totalSupply(),agrSupply);
    assert.equal(await agr.allowance(user.address,vault.target),q.burnAGR);
    assert.equal(await vault.balanceOf(user.address),u(1080));
    assert.equal(await stablecoin.balanceOf(user.address),0n);
    await mined(stablecoin.setTransferFee(false));
    await mined(vault.redeem(u(1080),q.burnAGR));
    assert.equal(await agr.totalSupply(),agrSupply-q.burnAGR);
    assert.equal(await agr.balanceOf(user.address),0n);
    assert.equal(await agr.allowance(user.address,vault.target),0n);
    assert.equal(await vault.balanceOf(user.address),0n);
    assert.equal(await stablecoin.balanceOf(user.address),u(1080));
    assert.equal(await stablecoin.balanceOf(vault.target),await vault.totalSupply());
    await mined(vault.connect(treasury).stake(11));
    await mined(vault.connect(treasury).withdraw(2,1));
    assert.equal((await vault.withdrawalQuote(2,10)).fee,1n);
  });
}
