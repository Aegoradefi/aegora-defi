const {test}=require('node:test'),assert=require('node:assert/strict');
const e=require('ethers'),ganache=require('ganache');
const {compile}=require('../operator/checkout.cjs');
const {compileMembership}=require('../operator/compile.cjs');
const {ILOMembership}=compileMembership();
const {AegoraCheckout,MockPrice,Wallet}=compile(`// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
contract MockPrice {
  function decimals() external pure returns(uint8){return 8;}
  function latestRoundData() external view returns(uint80,int256,uint256,uint256,uint80){return (3,12500000,0,block.timestamp,3);}
  function getRoundData(uint80 r) external view returns(uint80,int256,uint256,uint256,uint80){
    return (r,r==1?int256(-5):int256(12500000),0,r==2?block.timestamp-901:block.timestamp,r);
  }
}
contract Wallet {
  function isValidSignature(bytes32,bytes calldata) external pure returns(bytes4){return 0x1626ba7e;}
  function batch(address registry,bytes calldata data,address checkout,bytes calldata charge) external payable {
    (bool ok,)=registry.call(data);require(ok);
    (ok,)=checkout.call{value:msg.value}(charge);require(ok);
  }
}`);
for(const chainId of [56,137,677])test('single native checkout on '+chainId,async t=>{
 const rpc=ganache.provider({chain:{chainId,hardfork:'shanghai'},logging:{quiet:true}});
 t.after(()=>rpc.disconnect());
 const provider=new e.BrowserProvider(rpc,undefined,{cacheTimeout:-1,pollingInterval:20});
 const owner=await provider.getSigner();
 async function deploy(a){const c=await new e.ContractFactory(a.abi,a.bytecode,owner).deploy();return c.waitForDeployment();}
 const pay=await deploy(AegoraCheckout);
 const {runtimeHash}=await import('../../site/membership/checkout.mjs');
 assert.equal(e.keccak256(await provider.getCode(pay.target)),runtimeHash);
 if(chainId===677){await assert.rejects(pay.quote(0));return;}
 const set=(a,code)=>rpc.request({method:'evm_setAccountCode',params:[a,code]});
 await set(await pay.feed(),MockPrice.runtime);
 const [round,,,fee]=await pay.quote(0);
 assert.equal(fee,e.parseEther('4'));
 for(const r of [1,2])await assert.rejects(pay.quote(r));
 const ref=e.id('order'),deadline=(await provider.getBlock('latest')).timestamp+300;
 await assert.rejects(pay.charge.staticCall(ref,round,0,deadline,{value:fee-1n}));
 await assert.rejects(pay.charge.staticCall(ref,round,0,deadline,{value:fee+1n}));
 await assert.rejects(pay.charge.staticCall(ref,round,0,1,{value:fee}));
 const dest=await pay.revenue(),before=await provider.getBalance(dest);
 if(chainId===56){
   const principal=e.parseEther('0.1'),sponsor=await pay.operator(),initial=await provider.getBalance(sponsor);
   await (await pay.charge(ref,round,principal,deadline,{value:principal+fee})).wait();
   assert.equal((await provider.getBalance(sponsor))-initial,principal);
   await assert.rejects(pay.charge.staticCall(ref,round,principal,deadline,{value:principal+fee}));
 }else{
   const registry=await deploy(ILOMembership),wallet=await deploy(Wallet),root=await registry.rootReferrer();
   await set(root,Wallet.runtime);
   const join=registry.interface.encodeFunctionData('join',[root,'0xab']);
   const charge=pay.interface.encodeFunctionData('charge',[ref,round,0n,deadline]);
   const batch=value=>wallet.batch(registry.target,join,pay.target,charge,{value,gasLimit:650000});
   await assert.rejects(async()=>await (await batch(fee-1n)).wait());
   assert.equal((await registry.members(wallet.target)).level,0n);
   await (await batch(fee)).wait();
   assert.equal((await registry.members(wallet.target)).referrer,root);
   assert.equal(await pay.used(wallet.target,ref),true);
   await assert.rejects(async()=>await (await batch(fee)).wait());
 }
 assert.equal((await provider.getBalance(dest))-before,fee);
 assert.equal(await provider.getBalance(pay.target),0n);
});

test('deployment verifier requires finalized operator creation, matching code and a fresh quote',async()=>{
  const {prepare,verify}=require('../operator/checkout.cjs');
  await assert.rejects(prepare(677));
  const q=await prepare(137),{tx}=q;
  const hash=e.id('created'),blockHash=e.id('block');
  const contractAddress=e.getCreateAddress({from:tx.from,nonce:4n});
  const block={number:'0x3',hash:blockHash};
  const common={blockHash,from:tx.from,to:null,blockNumber:block.number};
  const receipt={...common,status:'0x1',transactionHash:hash,contractAddress};
  const original={...common,hash,nonce:'0x4',value:'0x0',input:tx.data,chainId:'0x89'};
  const abi=new e.Interface(AegoraCheckout.abi);
  const data={eth_chainId:'0x89',eth_getTransactionByHash:original,eth_getTransactionReceipt:receipt,
    eth_getBlockByNumber:block,eth_getCode:AegoraCheckout.runtime,
    eth_call:abi.encodeFunctionResult('quote',[1,12500000,Math.floor(Date.now()/1000)+100,e.parseEther('4')])};
  const run=overrides=>verify(q,hash,async method=>({...data,...overrides})[method]);
  assert.equal((await run()).contract,contractAddress);
  for(const change of [{eth_chainId:'0x38'},{eth_getCode:'0x'},{eth_getTransactionByHash:{...original,value:'0x1'}},
    {eth_getTransactionReceipt:{...receipt,status:'0x0'}},{eth_getBlockByNumber:{...block,number:'0x2'}},
    {eth_call:abi.encodeFunctionResult('quote',[1,12500000,100,e.parseEther('4')])}])
    await assert.rejects(run(change));
});
