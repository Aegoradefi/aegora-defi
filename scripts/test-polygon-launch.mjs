import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';
import {operator} from '../closed-beta/bot.mjs';
import worker from '../worker/access.mjs';
import {launchRoute,launchRecord,rootReferrer} from '../worker/polygon-launch.mjs';
import release from '../contracts/operator/polygon-release.json' with {type:'json'};
const origin='https://example.test';
const session={address:operator,chainId:'137',ownerKey:true};
const record={address:ethers.getCreateAddress({from:operator,nonce:1}),txHash:'0x'+'5'.repeat(64),kind:'membership',chainId:137};
const env={WALLET_ACCESS:{idFromName:key=>key,get:()=>({fetch:async()=>Response.json(null)})}};
const req=(path='plan',site=origin,input={kind:'membership'})=>new Request(origin+'/api/polygon/'+path,
  {method:'POST',headers:{'Content-Type':'application/json',Origin:site},body:JSON.stringify(input)});

test('Polygon launch requires the designated owner on Polygon, same origin and a known release',async()=>{
  for(const path of ['plan','estimate','register']){
    assert.equal((await worker.fetch(req(path),env)).status,403);
    for(const user of [null,{...session,address:rootReferrer},{...session,chainId:'677'},{...session,ownerKey:false}]){
      assert.equal((await launchRoute(req(path),env,async()=>user)).status,403);
    }
    assert.equal((await launchRoute(req(path,'https://somewhere.example'),env,async()=>session)).status,403);
    for(const kind of ['unknown','__proto__','constructor','toString',null]){
      assert.equal((await launchRoute(req(path,origin,{kind}),env,async()=>session)).status,400);
    }
  }
  const plan=await launchRoute(req(),env,async()=>session);
  assert.match(plan.headers.get('Cache-Control'),/no-store/);
  assert.equal((await plan.json()).hash,release.membership.hash);
  const pinned={...env,POLYGON_MEMBERSHIP:record.address};
  assert.equal((await (await launchRoute(req(),pinned,async()=>session)).json()).current.address,record.address);
  assert.equal((await launchRoute(req('register',origin,record),pinned,async()=>session)).status,409);
});

test('first confirmed launch wins and repeat registration is idempotent',async()=>{
  const data=new Map(), storage={transaction:fn=>fn(storage),get:key=>data.get(key),put:(key,v)=>data.set(key,v)};
  const write=entry=>launchRecord(storage,new Request(origin,{method:'POST',body:JSON.stringify(entry)}));
  assert.equal((await write(record)).status,200);
  assert.equal((await write(record)).status,200);
  assert.equal((await write({...record,txHash:ethers.ZeroHash})).status,409);
  assert.deepEqual(await (await launchRecord(storage,new Request(origin))).json(),record);
});

const js=(await readFile(new URL('../dist/admin/polygon-setup.mjs',import.meta.url),'utf8')).replace(/^import .*;\n/,'');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function screen({user=operator,chain=137n,cancel=false,storage=new Map(),tamper=false,progress,gasError,estimate}={}){
  const nodes=new Map(),sent=[],events=new EventTarget();
  const node=id=>{if(!nodes.has(id))nodes.set(id,{value:id==='pol-kind'?'membership':''});return nodes.get(id);};
  let current=null;
  const provider={request:async({method,params})=>{
    if(method==='eth_estimateGas' && gasError)throw gasError;
    if(method==='eth_sendTransaction'){
      if(cancel)throw Object.assign(Error(),{code:4001});
      sent.push(params[0]);return record.txHash;
    }
    return {eth_chainId:'0x89',eth_accounts:[operator],eth_estimateGas:'0x200000',eth_gasPrice:'0x30000',eth_getBalance:'0x10000000000000'}[method];
  }};
  if(progress)events.location={href:origin+'/admin/?chain=137'};
  events.AegoraAccount={provider,address:user,chainId:chain};
  const fetch=async(path,{body})=>{
    if(path==='/api/referrals/resolve?chain=137')return progress();
    const input=JSON.parse(body);
    if(path==='/api/polygon/estimate')return estimate();
    if(path==='/api/polygon/plan')return Response.json(current?{current}:{...release.membership,kind:'membership',
      chainId:137,operator,rootReferrer,...tamper?{bytecode:'0x6000'}:{}});
    assert.equal(path,'/api/polygon/register');
    assert.equal(input.txHash,record.txHash);
    current=record;
    return Response.json(record);
  };
  vm.runInNewContext(js,{URL,window:events,document:{getElementById:node},fetch,ethers,operator,AbortSignal,Event,
    localStorage:{setItem:(key,value)=>storage.set(key,value),getItem:key=>storage.get(key),removeItem:key=>storage.delete(key)}});
  return {sent,events,id:key=>node('pol-'+key),storage};
}
test('mobile approval is explicit, the plan is pinned and the same transaction resumes after reload',async()=>{
  for(const opts of [{user:rootReferrer},{chain:677n}])assert.equal(screen(opts).id('setup').hidden,true);
  const wrong=screen({tamper:true});await tick();await wrong.id('prepare').onclick();
  assert.equal(wrong.id('deploy').disabled,true);
  const c=screen({cancel:true});await tick();await c.id('prepare').onclick();await c.id('deploy').onclick();
  assert.equal(c.sent.length,0);assert.equal(c.storage.size,0);
  const t=screen();await tick();
  await t.id('prepare').onclick();
  assert.equal(t.sent.length,0);
  assert.equal(t.id('deploy').disabled,false);
  await Promise.all([t.id('deploy').onclick(),t.id('deploy').onclick()]);
  assert.equal(t.sent.length,1);
  assert.equal(t.sent[0].from,operator);assert.equal(t.sent[0].value,'0x0');
  assert.equal(t.sent[0].chainId,'0x89');assert.equal(t.sent[0].data,release.membership.bytecode);
  assert.equal(t.sent[0].to,undefined);
  const reload=screen({storage:t.storage});await tick();
  assert.equal(reload.id('prepare').disabled,true);
  assert.equal(reload.id('receipt').value,record.txHash);
  assert.equal(reload.id('tx').href,'https://polygonscan.com/tx/'+record.txHash);
  await reload.id('register').onclick();await tick();
  assert.equal(reload.id('contract').textContent,'Polygon PoS · '+record.address);
  assert.equal(reload.sent.length,0);assert.equal(reload.storage.size,0);
});

test('Polygon native USDC cannot be configured as the vault or the AGR token',async()=>{
  const {checkVault}=await import('../contracts/operator/polygon-check.mjs');
  const {usdc}=await import('./polygon-config.mjs');
  assert.equal((await checkVault({vault:null,agr:null},assert.fail)).status,'unconfigured');
  for(const opts of [{vault:usdc},{agr:usdc.toLowerCase()},{vault:ethers.ZeroAddress},
    {vault:operator,agr:operator.toLowerCase()},{vault:operator,agr:'invalid'}])
    await assert.rejects(checkVault(opts,assert.fail),/distinct/);
});

test('read-only setup guide tracks both approvals and never sends a transaction',async()=>{
  let result={error:'polygon_unconfigured'},status=409;
  const page=screen({user:rootReferrer,progress:()=>Response.json(result,{status})});
  await tick();
  assert.equal(page.id('setup').hidden,true);
  assert.match(page.id('step').textContent,/1단계/);
  result={error:'root_setup'};page.events.dispatchEvent(new Event('aegora:refresh'));await tick();
  assert.match(page.id('step').textContent,/2단계/);
  result={chainId:137,registry:record.address,signature:'0x1234'};status=200;
  page.events.dispatchEvent(new Event('aegora:refresh'));await tick();
  assert.equal(page.id('scan').href,'https://polygonscan.com/address/'+record.address);
  assert.match(page.id('step').textContent,/등록이 완료/);
  result.chainId=677;page.events.dispatchEvent(new Event('aegora:refresh'));await tick();
  assert.equal(page.id('scan').hidden,true);
  assert.match(page.id('step').textContent,/반복하지/);
  assert.equal(page.sent.length,0);
});

test('POL gas check only queries the exact pinned transaction and chain',async()=>{
  const calls=[];
  const input={kind:'membership',data:'0xdead',from:rootReferrer,value:'0x7'};
  const out=await launchRoute(req('estimate',origin,input),env,async()=>session,async(method,params)=>{
    calls.push([method,params]);
    return {eth_chainId:'0x89',eth_estimateGas:'0x300',eth_gasPrice:'0x42',eth_getBalance:'0x100000'}[method];
  });
  assert.equal(out.status,200);
  assert.equal((await out.json()).hash,release.membership.hash);
  assert.deepEqual(calls,[['eth_chainId',[]],['eth_estimateGas',[{from:operator,data:release.membership.bytecode,value:'0x0'}]],
    ['eth_gasPrice',[]],['eth_getBalance',[operator,'latest']]]);
  const wrong=await launchRoute(req('estimate'),env,async()=>session,async()=>'0x2a5');
  assert.equal(wrong.status,503);
});
test('a POL gas transport error uses a read-only fallback, but cancellation or wrong code cannot authorize an action',async()=>{
  let calls=0;
  const estimate=()=>{calls++;return Response.json({operator,chainId:137,kind:'membership',hash:release.membership.hash,gas:'0x300',price:'0x42',balance:'0x100000'});};
  const gasError=TypeError('Failed to fetch');
  const gate=screen({gasError,estimate});await tick();await gate.id('prepare').onclick();
  assert.equal(calls,1);assert.equal(gate.sent.length,0);assert.equal(gate.id('deploy').disabled,false);
  for(const code of [4001,3,-32002]){
    const denied=screen({gasError:Object.assign(Error('Failed to fetch'),{code}),estimate});
    await tick();await denied.id('prepare').onclick();
    assert.equal(calls,1);assert.equal(denied.id('deploy').disabled,true);assert.equal(denied.sent.length,0);
  }
  const wrong=screen({gasError,estimate:()=>Response.json({operator,chainId:137,kind:'membership',hash:ethers.ZeroHash})});
  await tick();await wrong.id('prepare').onclick();assert.equal(wrong.id('deploy').disabled,true);
});

test('Polygon operator signing checks the exact fee contract first and never auto-submits',async()=>{
  const source=(await readFile(new URL('../dist/admin/polygon-ilo.mjs',import.meta.url),'utf8')).replace(/^import .*;\n/m,'');
  const dom=new Map(),sent=[],storage=new Map();
  const el=k=>{if(!dom.has(k))dom.set(k,{value:'',checked:false});return dom.get(k);};
  const at=n=>el('ilo137-'+n);
  const wallet={chainId:137n,address:operator,provider:{request:async({method,params})=>{
    if(method==='eth_accounts')return [operator];
    if(method==='eth_chainId')return ethers.toQuantity(wallet.chainId);
    assert.equal(method,'eth_sendTransaction');
    sent.push(params[0]);return record.txHash;
  }}};
  let corrupt=false;
  const fetch=async(path,{body})=>{
    const {kind}=JSON.parse(body);
    assert.equal(kind,'checkout');
    const plan={...release.checkout,kind,operator,chainId:137};
    if(path.endsWith('/estimate'))return Response.json({...plan,gas:'0x123',price:'0x11',balance:'0x10000'});
    if(path.endsWith('/register'))return Response.json({...record,kind,codeHash:release.checkout.runtimeHash});
    return Response.json(corrupt?{...plan,bytecode:plan.bytecode+'00'}:plan);
  };
  vm.runInNewContext(source,{document:{getElementById:el},window:{AegoraAccount:wallet},operator,ethers,fetch,AbortSignal,
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}});
  await new Promise(r=>setImmediate(r));
  await at('prepare').onclick();await at('send').onclick();
  assert.equal(sent.length,0);
  at('consent').checked=true;corrupt=true;await at('send').onclick();
  assert.equal(sent.length,0);
  corrupt=false;await at('prepare').onclick();at('consent').checked=true;
  wallet.chainId=677n;await at('send').onclick();assert.equal(sent.length,0);
  wallet.chainId=137n;await at('prepare').onclick();at('consent').checked=true;await at('send').onclick();
  assert.equal(sent.length,1);
  assert.equal(sent[0].data===release.checkout.bytecode,true);
  assert.equal(sent[0].nonce,'0x1');assert.equal(sent[0].value,'0x0');assert.equal(sent[0].to,undefined);
  assert.equal(at('prepare').disabled,true);
  await at('confirm').onclick();
  assert.equal(at('offer').hidden,false);assert.equal(at('send').disabled,true);
  assert.equal(sent.length,1);
});
