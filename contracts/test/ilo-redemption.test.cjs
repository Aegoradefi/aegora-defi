const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const path=require('node:path');
const {ethers}=require('ethers');
const solc=require('solc');
const ganache=require('ganache');

const root=path.resolve(__dirname,'../..');
const sale='0x4E35c3aa6F0890CCF971eb99EF92a7D024C1c94F';
const backing='0xaBabc7Ddc03e501d190C676BF3d92ef0e6e87a3C';
const files=['contracts/usdr/BotIloRedemption.sol','contracts/test/IloRedemptionFixture.sol'];
const input={language:'Solidity',sources:Object.fromEntries(files.map(f=>[f,{content:readFileSync(path.join(root,f),'utf8')}])),
  settings:{optimizer:{enabled:true,runs:200},evmVersion:'shanghai',outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}};
const output=JSON.parse(solc.compile(JSON.stringify(input),{import(f){return {contents:readFileSync(f.startsWith('@')?require.resolve(f):path.join(root,f),'utf8')}}}));
assert.deepEqual((output.errors||[]).filter(e=>e.severity==='error').map(e=>e.formattedMessage),[]);

test('ILO holder burns both existing tokens and receives prefunded BOT USDT atomically',async t=>{
  const rpc=ganache.provider({chain:{chainId:677},wallet:{deterministic:true},logging:{quiet:true}});
  const p=new ethers.BrowserProvider(rpc,undefined,{cacheTimeout:-1,pollingInterval:10});
  t.after(async()=>{p.destroy();await rpc.disconnect();});
  const operator=await p.getSigner(0),holder=await p.getSigner(1);
  const mined=async tx=>(await tx).wait();
  async function deploy(name,...args){
    const artifact=output.contracts[files[0]][name]||output.contracts[files[1]][name];
    return (await new ethers.ContractFactory(artifact.abi,'0x'+artifact.evm.bytecode.object,operator).deploy(...args)).waitForDeployment();
  }
  async function alias(address,contract){
    await rpc.request({method:'evm_setAccountCode',params:[address,await p.getCode(contract.target)]});
    return new ethers.Contract(address,contract.interface,operator);
  }
  const u=n=>ethers.parseUnits(String(n),6),a=n=>ethers.parseUnits(String(n),9);
  const stable=await deploy('RedemptionTestToken',6),agr=await deploy('RedemptionTestToken',9);
  const cash=await alias(backing,stable);
  const route=await deploy('RedemptionRouteFixture',sale,stable.target,agr.target,backing);
  await alias(sale,route);await mined(route.setPrice(u(12)));
  const vault=(await deploy('BotIloRedemption')).connect(holder);
  assert.equal(await vault.usdr(),stable.target);assert.equal(await vault.agr(),agr.target);
  assert.deepEqual([...(await vault.quote(u(100)))],[u(12),8333333334n]);
  await mined(stable.mint(holder.address,u(100)));await mined(agr.mint(holder.address,a(10)));
  const before=async()=>Promise.all([stable.totalSupply(),agr.totalSupply(),stable.balanceOf(holder.address),agr.balanceOf(holder.address),cash.balanceOf(holder.address),cash.balanceOf(vault.target)]);
  async function rejected(max){
    const old=await before();await assert.rejects(mined(vault.redeem(u(100),max,{gasLimit:400000})));assert.deepEqual(await before(),old);
  }
  await mined(stable.connect(holder).approve(vault.target,u(100)));
  await rejected(a(9)); // Insufficient USDT
  await mined(cash.mint(vault.target,u(100)));await rejected(a(9)); // Missing AGR approval
  await mined(agr.connect(holder).approve(vault.target,a(9)));await rejected(8333333333n);
  await mined(cash.setFailure(true));await rejected(a(9));await mined(cash.setFailure(false));
  const receipt=await mined(vault.redeem(u(100),8333333334n));
  assert.deepEqual(await before(),[0n,a(10)-8333333334n,0n,a(10)-8333333334n,u(100),0n]);
  const event=vault.interface.parseLog(receipt.logs.at(-1));
  assert.equal(event.name,'Redeemed');assert.deepEqual([...event.args],[holder.address,u(100),8333333334n,u(100)]);
  assert.deepEqual([...(await vault.quote(1n))],[u(12),84n]);
  await assert.rejects(vault.quote(0n));await mined(route.setPrice(0));await assert.rejects(vault.quote(1n));
});
