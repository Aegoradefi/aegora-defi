const test = require('node:test');
const assert = require('node:assert/strict');
const {ethers} = require('ethers');
const ganache = require('ganache');
const {compileRwa} = require('../operator/compile-rwa.cjs');
const deployedCode = require('../../closed-beta/operator/rwa-launch.json');

const operator = '0x4697F6d7f01E04D2Ae066C3f8183415cAFe10D0C';
const artifacts = compileRwa();
assert.deepEqual(artifacts.launch,deployedCode);

async function chainFixture(t, chainId) {
  const rpc = ganache.provider({chain:{chainId,hardfork:'shanghai'},miner:{timestampIncrement:0},
    wallet:{unlockedAccounts:[operator]},logging:{quiet:true}});
  const provider = new ethers.BrowserProvider(rpc,undefined,{cacheTimeout:-1,pollingInterval:20});
  t.after(async () => { provider.destroy(); await rpc.disconnect(); });
  await rpc.request({method:'evm_setAccountBalance',params:[operator,ethers.toQuantity(10n**20n)]});
  const [admin,alice,bob] = await Promise.all([operator,0,1].map(x=>provider.getSigner(x)));
  const factory = new ethers.ContractFactory(artifacts.launch.abi,artifacts.launch.bytecode,admin);
  return {rpc,provider,admin,alice,bob,factory};
}
test('only the designated BOT operator can launch',async t=>{
  const {factory} = await chainFixture(t,137);
  await assert.rejects(factory.deploy());
});
test('BOT launch, three independent locks, principal return and exactly-once mint at maturity',async t=>{
  const {rpc,admin,alice,bob,factory} = await chainFixture(t,677);
  const mined = async promise => (await promise).wait();
  await assert.rejects(factory.connect(alice).deploy());
  const launch = await factory.deploy(); await launch.waitForDeployment();
  const usdr = new ethers.Contract(await launch.usdr(),artifacts.usdr.abi,admin);
  const vault = new ethers.Contract(await launch.lockup(),artifacts.lockup.abi,alice);
  assert.equal(await vault.usdr(),usdr.target);
  assert.equal(await usdr.totalSupply(),0n);
  assert.equal(await usdr.decimals(),6n);
  assert.equal(await launch.OPERATOR(),operator);
  const minter = await usdr.MINTER_ROLE();
  assert.equal(await usdr.hasRole(minter,vault.target),true);
  assert.equal(await usdr.hasRole(minter,operator),false);
  assert.equal(await usdr.hasRole(ethers.ZeroHash,launch.target),false);
  await assert.rejects(usdr.mint.staticCall(alice.address,1n));
  await assert.rejects(usdr.connect(bob).grantRole.staticCall(minter,bob.address));
  // Provide existing principal in this local test only.
  await mined(usdr.grantRole(minter,bob.address));
  const one = 1000000n, principal = 1000n*one;
  await mined(usdr.connect(bob).mint(alice.address,3n*principal));
  await mined(usdr.revokeRole(minter,bob.address));
  await mined(usdr.connect(alice).approve(vault.target,3n*principal));
  await assert.rejects(vault.deposit.staticCall(0,1,principal));
  await assert.rejects(vault.deposit.staticCall(0,180,0n));
  await assert.rejects(vault.deposit.staticCall(3,180,principal));
  assert.equal(await vault.quoteReward(11n,180),2n);
  for (const [id,days] of [180,360,720].entries()) await mined(vault.deposit(id,days,principal));
  assert.equal(await vault.positionCount(alice.address),3n);
  assert.equal(await usdr.totalSupply(),principal*3n);
  assert.equal(await usdr.balanceOf(vault.target),principal*3n);
  const jump = async at => {
    await rpc.request({method:'evm_setTime',params:[Number(at)*1000]});
    await rpc.request({method:'evm_mine',params:[]});
  };
  let mintedTotal = 0n;
  for (const [id,reward] of [200n*one,500n*one,1200n*one].entries()) {
    const position = await vault.positions(alice.address,id);
    assert.equal(position.category,BigInt(id));
    assert.equal(position.rewardDue,reward);
    await jump(position.unlockAt-1n);
    await assert.rejects(vault.redeem.staticCall(id));
    await assert.rejects(vault.withdrawPrincipal.staticCall(id));
    await jump(position.unlockAt);
    await assert.rejects(vault.connect(bob).redeem.staticCall(id));
    if (id===1) {
      await mined(usdr.revokeRole(minter,vault.target));
      await assert.rejects(vault.redeem.staticCall(id));
      await mined(vault.withdrawPrincipal(id));
      assert.equal((await vault.positions(alice.address,id)).rewardDue,reward);
      assert.equal(await usdr.totalSupply(),3n*principal+mintedTotal);
      await mined(usdr.grantRole(minter,vault.target));
    }
    await mined(vault.redeem(id));
    mintedTotal+=reward;
    assert.equal(await usdr.totalSupply(),3n*principal+mintedTotal);
    assert.equal(await usdr.balanceOf(alice.address),BigInt(id+1)*principal+mintedTotal);
    await assert.rejects(vault.redeem.staticCall(id));
    await assert.rejects(vault.withdrawPrincipal.staticCall(id));
  }
  assert.equal(await usdr.balanceOf(vault.target),0n);
});
