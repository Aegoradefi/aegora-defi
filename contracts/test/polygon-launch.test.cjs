const {test}=require('node:test');
const assert=require('node:assert/strict');
const ganache=require('ganache');
const {ethers}=require('ethers');
const release=require('../operator/polygon-release.json');

test('the Polygon init code is reproducible and pinned on the signing screen',()=>{
  assert.deepEqual(release,require('../operator/polygon-release.cjs').release());
  const ui=require('node:fs').readFileSync(require('node:path').join(__dirname,'../../site/admin/polygon-setup.mjs'),'utf8');
  assert.ok(ui.includes(release.membership.hash));
  const ilo=require('node:fs').readFileSync(require('node:path').join(__dirname,'../../site/admin/polygon-ilo.mjs'),'utf8');
  assert.ok(ilo.includes(release.receipts.hash));
  assert.ok(ilo.includes(release.checkout.hash));
});

test('Polygon launch verifies a real local CREATE receipt, then reads and locks the registry',async t=>{
  const {launchRoute,verifyLaunch,rootReferrer}=await import('../../worker/polygon-launch.mjs');
  const {admitted}=await import('../../worker/referrals.mjs');
  const {WalletAccess}=await import('../../worker/access.mjs');
  const {operator}=await import('../../closed-beta/bot.mjs');
  const rpc=ganache.provider({chain:{chainId:137,hardfork:'shanghai'},wallet:{unlockedAccounts:[operator]},logging:{quiet:true}});
  t.after(()=>rpc.disconnect());
  const query=(method,params)=>rpc.request({method,params});
  await query('evm_setAccountBalance',[operator,'0x56bc75e2d63100000']);
  const binding=new Map();
  const env={WALLET_ACCESS:{idFromName:k=>k,get:k=>{
    if(!binding.has(k)){
      const data=new Map(),storage={get:name=>data.get(name),put:(name,v)=>data.set(name,v),transaction:fn=>fn(storage)};
      const object=new WalletAccess({storage},env);
      binding.set(k,{fetch:(url,options)=>object.fetch(new Request(url,options))});
    }
    return binding.get(k);
  }}};
  const auth=async()=>({ownerKey:true,address:operator,chainId:'137'});
  const origin='https://example.com';
  const run=(action,txHash,q=query)=>launchRoute(new Request(origin+'/api/polygon/'+action,
    {method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({kind:'membership',txHash})}),env,auth,q);
  const {bytecode}=await (await run('plan')).json();
  assert.equal(bytecode,release.membership.bytecode);
  const send=()=>query('eth_sendTransaction',[{from:operator,data:bytecode,gas:'0x2dc6c0',maxFeePerGas:'0x174876e800',maxPriorityFeePerGas:'0x3b9aca00'}]);
  const hash=await send();
  const receipt=await query('eth_getTransactionReceipt',[hash]);
  const address=ethers.getAddress(receipt.contractAddress);
  const alter=(changed,fn)=>async(method,params)=>{
    const r=await query(method,params);
    return method===changed?fn(r,params):r;
  };
  for(const [m,fn] of [
    ['eth_getTransactionByHash',v=>({...v,from:rootReferrer})],
    ['eth_getTransactionByHash',v=>({...v,input:v.input+'00'})],
    ['eth_getTransactionByHash',v=>({...v,chainId:'0x2a5'})],
    ['eth_getTransactionByHash',v=>({...v,value:'0x1'})],
    ['eth_getTransactionReceipt',v=>({...v,contractAddress:rootReferrer})],
    ['eth_getTransactionReceipt',v=>({...v,blockHash:ethers.ZeroHash})],
    ['eth_getBlockByNumber',(v,[tag])=>tag==='finalized'?v:{...v,hash:ethers.ZeroHash}],
    ['eth_getCode',()=> '0x']
  ])assert.equal((await verifyLaunch('membership',hash,alter(m,fn))).error,'invalid_deployment',m);
  const waiting=await run('register',hash,alter('eth_getBlockByNumber',v=>({...v,number:'0x0'})));
  assert.equal((await waiting.json()).error,'awaiting_finality');
  assert.equal((await run('register',hash,alter('eth_chainId',()=> '0x2a5'))).status,503);
  const linked=await run('register',hash);
  const registration=await linked.json();
  assert.equal(linked.status,200,JSON.stringify(registration));
  assert.equal(registration.address,address);
  assert.equal((await (await run('plan')).json()).current.address,address);
  assert.equal(await admitted(env,{chainId:'137',ownerKey:true,address:rootReferrer},()=>assert.fail(),query),true);
  assert.equal((await run('register',hash)).status,200);
  const second=await send();
  assert.equal((await run('register',second)).status,409);
  assert.equal((await (await run('plan')).json()).current.address,address);
});
