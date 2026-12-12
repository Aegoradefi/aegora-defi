const {test}=require('node:test'),assert=require('node:assert/strict');
const e=require('ethers'),ganache=require('ganache');
const {compile}=require('../operator/checkout.cjs');
const {compileMembership}=require('../operator/compile.cjs');
const {ILOMembership}=compileMembership();
const {AegoraCheckout,MockPrice,Wallet,Stable}=compile(`// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
contract MockPrice {
  function decimals() external pure returns(uint8){return 8;}
  function latestRoundData() external view returns(uint80,int256,uint256,uint256,uint80){return (3,12500000,0,block.timestamp,3);}
  function getRoundData(uint80 r) external view returns(uint80,int256,uint256,uint256,uint80){
    return (r,r==1?int256(-5):int256(12500000),0,r==2?block.timestamp-901:block.timestamp,r);
  }
}
contract Stable {
  mapping(address=>uint256) public balanceOf;
  mapping(address=>mapping(address=>uint256)) public allowance;
  event Transfer(address indexed from,address indexed to,uint256 amount);
  event Approval(address indexed owner,address indexed spender,uint256 amount);
  function decimals() external pure returns(uint8){return 6;}
  function seed(address to,uint256 amount) external {balanceOf[to]+=amount;}
  function approve(address to,uint256 amount) external returns(bool){
    allowance[msg.sender][to]=amount; emit Approval(msg.sender,to,amount);return true;
  }
  function transferFrom(address from,address to,uint256 amount) external returns(bool){
    allowance[from][msg.sender]-=amount;balanceOf[from]-=amount;balanceOf[to]+=amount;
    emit Transfer(from,to,amount);return true;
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

// In-memory chain only. The web route remains null. Feed, USDC, invitation
// signer and EIP-5792 adapter are fixtures, all six release runtimes must match.
test('POL launch rehearsal, pinned deployments, atomic signup and repeat participation',async t=>{
  const {preflight,candidate,collector,revenue}=await import('../../site/one-touch/preflight.mjs');
  const {sendStep,savedProof,clearProof}=await import('../../site/one-touch/bundle.mjs');
  const {orders}=await import('../../site/one-touch/flow.mjs');
  const release=require('../operator/polygon-release.json');
  const operator='0x4697F6d7f01E04D2Ae066C3f8183415cAFe10D0C';
  const rpc=ganache.provider({chain:{chainId:137,hardfork:'shanghai',time:new Date('2026-12-12T10:00:00Z')},
    wallet:{unlockedAccounts:[operator]},logging:{quiet:true},miner:{timestampIncrement:0}});
  const provider=new e.BrowserProvider(rpc,undefined,{cacheTimeout:-1,pollingInterval:12});
  const send=(method,params)=>rpc.request({method,params});
  const at=1797069600;
  const clock=Date.now,previous=global.localStorage;
  const records=new Map();
  global.localStorage={setItem:(k,v)=>records.set(k,v),removeItem:k=>records.delete(k),getItem:k=>records.get(k)};
  t.after(async()=>{Date.now=clock;global.localStorage=previous;provider.destroy();await rpc.disconnect();});
  const admin=await provider.getSigner(operator),payer=await provider.getSigner();
  const mine=async promise=>(await promise).wait();
  const set=(addr,code)=>send('evm_setAccountCode',[addr,code]);
  await send('evm_setAccountBalance',[operator,e.toQuantity(e.parseEther('20'))]);
  await set(candidate.root,Wallet.runtime);
  await set(candidate.stable,Stable.runtime);
  await set('0xAB594600376Ec9fD91F8e885dADF0CE036862dE0',MockPrice.runtime);
  for(const [kind,address] of [['membership',candidate.registry],['checkout',collector],['receipts',candidate.sale]]){
    const deployed=await mine(admin.sendTransaction({data:release[kind].bytecode,gasLimit:9000000}));
    assert.equal(deployed.contractAddress,address);
  }
  const batch=await new e.ContractFactory(Wallet.abi,Wallet.bytecode,payer).deploy();
  await batch.waitForDeployment();
  const owner=batch.target;
  const stable=new e.Contract(candidate.stable,Stable.abi,payer);
  const sale=new e.Contract(candidate.sale,['function activate()','function totalRaised()view returns(uint256)',
    'function referralCredit(address)view returns(uint256)'],admin);
  await mine(stable.seed(owner,220000000));
  const fund=pol=>send('evm_setAccountBalance',[owner,e.toQuantity(e.parseEther(pol))]);
  await fund('20');
  const check=()=>preflight(e,send,owner,120000000n,()=>at);
  assert.equal((await check()).open,false);
  const {verify}=orders(e,candidate);
  const plan={owner,order:'0',signature:'0xab',ref:candidate.root,amount:'120000000'};
  let receipt,posted=0,short=false,support='supported',cancel=false,hide=false;
  const adapter={request:async({method,params})=>{
    const [arg]=params;
    if(method==='eth_accounts')return [owner];
    if(method==='wallet_getCapabilities')return {'0x89':{atomic:{status:support}}};
    if(method==='wallet_sendCalls'){
      if(cancel)throw Object.assign(Error('cancelled'),{code:4001});
      posted++;
      const [tx,payment]=arg.calls;
      assert.equal(arg.atomicRequired,true);
      assert.equal(payment.to,collector);
      const value=BigInt(payment.value)-(short?1n:0n);
      try{
        receipt=await mine(batch.batch(tx.to,tx.data,payment.to,payment.data,{value,gasLimit:1800000}));
      }catch(error){receipt=error.receipt;}
      return {id:arg.id};
    }
    if(method==='wallet_getCallsStatus'){
      if(hide)throw Error('timeout');
      return {id:arg,chainId:'0x89',atomic:true,status:receipt.status?200:500,
        receipts:[{transactionHash:receipt.hash,status:e.toQuantity(receipt.status),logs:receipt.logs}]};
    }
    return send(method,params);
  }};
  Date.now=()=>at*1000;
  const run=(step,release=candidate)=>sendStep(e,adapter,plan,step,
    {collector,id:e.id(step+plan.order),deadline:String(at+800)},()=>true,()=>true,release);
  const finish=async step=>{
    const hash=await run(step);
    assert(verify(plan,step,receipt.logs));
    assert.equal(savedProof(owner).hash,hash);
    clearProof(owner,hash);
  };
  await assert.rejects(run('join',null),/changed/);
  await assert.rejects(run('join'),/closed/);
  const {openingRoute,releaseStatus}=await import('../../worker/polygon-opening.mjs');
  const {activeSale,hashes}=await import('../../site/one-touch/preflight.mjs');
  const {launchRecord}=await import('../../worker/polygon-launch.mjs');
  const db=new Map(),storage={get:k=>db.get(k),put:(k,v)=>db.set(k,v),transaction:fn=>fn(storage)};
  const pins={membership:{address:candidate.registry},checkout:{address:collector,codeHash:hashes.collector},
    receipts:{address:candidate.sale,codeHash:hashes.sale}};
  const env={WALLET_ACCESS:{idFromName:k=>k,get:key=>({fetch:(url,init)=>{
    const kind=key.split(':')[2];
    return kind==='opening'?launchRecord(storage,new Request(url,init)):Response.json(pins[kind]);
  }})}};
  const origin='https://example.test';
  const request=(input,query=send)=>openingRoute(new Request(origin+'/api/polygon/opening',{
    method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(input)
  }),env,async()=>({address:operator,chainId:'137',ownerKey:true}),query,()=>at).then(r=>r.json());
  const current=()=>activeSale(path=>releaseStatus(new Request(origin+path),env));
  assert.equal(await current(),null);
  const review={action:'review'};
  const before=await request(review);
  assert.equal(before.state,'review',JSON.stringify(before));
  assert.equal(before.tx.to,candidate.sale);
  assert.equal(before.tx.value,'0x0');
  assert.equal(before.tx.data,e.id('activate()').slice(0,10));
  assert.equal((await request(review,(m,p)=>m==='eth_getCode' && p[0]===candidate.sale?'0x00':send(m,p))).error,'pin');
  const activation=await mine(sale.activate());
  assert.equal((await request(review)).state,'opened');
  assert.equal(await current(),null);
  const confirm={action:'confirm',hash:activation.hash};
  const corrupt=field=>async(m,p)=>{
    const result=await send(m,p);
    if(m==='eth_getTransactionReceipt' && field==='logs')return {...result,logs:[]};
    if(m==='eth_getTransactionByHash' && field==='to')return {...result,to:collector};
    if(m==='eth_getBlockByNumber' && p[0]!=='finalized' && field==='block')return {...result,hash:e.ZeroHash};
    return result;
  };
  for(const field of ['logs','to','block']){
    assert.equal((await request(confirm,corrupt(field))).error,'mismatch');
    assert.equal(await current(),null);
  }
  const ok=await request(confirm);
  assert.equal(ok.state,'connected',JSON.stringify(ok));
  assert.equal(ok.opening.txHash,activation.hash);
  assert.equal((await request(confirm)).state,'connected');
  assert.deepEqual(await current(),candidate);
  assert.equal((await request(review)).tx,undefined);
  for(support of ['ready','unsupported',undefined])await assert.rejects(run('join'),/unsupported/);
  support='supported';
  await fund('9');
  await assert.rejects(run('join'),/budget/);
  await fund('20');
  cancel=true;await assert.rejects(run('join'),/cancel/);cancel=false;
  assert.equal(posted,0);
  hide=true;await assert.rejects(run('join'),/interrupted/);hide=false;
  await finish('join');
  assert.equal(posted,1);
  await fund('7.9');
  await assert.rejects(run('approve'),/budget/);
  assert.equal(await stable.allowance(owner,candidate.sale),0n);
  await fund('20');
  await finish('approve');
  short=true;
  await assert.rejects(run('subscribe'),/recheck/);
  assert.equal(await stable.balanceOf(owner),220000000n);
  assert.equal(await sale.totalRaised(),0n);
  assert.equal(await stable.allowance(owner,candidate.sale),120000000n);
  short=false;
  await finish('subscribe');
  assert.equal(await sale.totalRaised(),120000000n);
  assert.equal(await sale.referralCredit(candidate.root),6000000n);
  assert.equal(await provider.getBalance(revenue),e.parseEther('12'));
  plan.order='120000000';plan.amount='100000000';
  await finish('approve');
  await finish('subscribe');
  assert.equal(await sale.totalRaised(),220000000n);
  assert.equal(await sale.referralCredit(candidate.root),11000000n);
  assert.equal(await provider.getBalance(revenue),e.parseEther('20'));
  assert.equal(await stable.balanceOf(owner),0n);
});
