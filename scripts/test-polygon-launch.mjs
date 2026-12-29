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

test('POL admin separates activated direct ILO from the legacy V1 review',async()=>{
  const html=await readFile(new URL('../dist/admin/index.html',import.meta.url),'utf8');
  assert.match(html,/신규 ILO 배포 완료/);
  assert.doesNotMatch(html,/신규 ILO 배포 전|별도 계약이 필요합니다/);
  assert.match(html,/120 USDC → 108 USDR \+ 20 AGR/);
  assert.match(html,/12 USDC는 공동 준비금/);
  assert.match(html,/기존 V1 · gsAGR 지급/);
  assert.doesNotMatch(html,/108 USDR과 20 gsAGR/);
});

test('Polygon launch requires the designated owner on Polygon, same origin and a known release',async()=>{
  for(const path of ['status','plan','estimate','register']){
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

test('POL status only restores saved registrations and performs no chain reads',async()=>{
  for(const kind of ['checkout','receipts']){
    for(const current of [null,{...record,kind}]){
      const stored={WALLET_ACCESS:{idFromName:key=>key,get:()=>({fetch:async()=>Response.json(current)})}};
      const r=await launchRoute(req('status',origin,{kind}),stored,async()=>session,assert.fail);
      assert.equal(r.status,200);
      assert.match(r.headers.get('Cache-Control'),/no-store/);
      assert.deepEqual(await r.json(),{current});
    }
  }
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

const iloSource=(await readFile(new URL('../dist/admin/polygon-ilo.mjs',import.meta.url),'utf8')).replace(/^import .*;\n/m,'');
async function iloScreen({overrides={},planError,estimate,register,fastTimeout=false}={}){
  const dom=new Map(),sent=[],storage=new Map();
  const el=k=>{if(!dom.has(k))dom.set(k,{value:'',checked:false,removeAttribute(name){delete this[name];}});return dom.get(k);};
  const at=n=>el('ilo137-'+n);
  const actions=[],requests=[];
  const wallet={chainId:137n,address:operator,provider:{request:async({method,params})=>{
    requests.push({method,params});
    if(overrides[method])return overrides[method](wallet);
    if(method==='eth_accounts')return [operator];
    if(method==='eth_chainId')return ethers.toQuantity(wallet.chainId);
    if(method==='eth_estimateGas')return '0x123';
    if(method==='eth_gasPrice')return '0x11';
    if(method==='eth_getBalance')return '0x10000';
    assert.equal(method,'eth_sendTransaction');
    sent.push(params[0]);return record.txHash;
  }}};
  const state={corrupt:false};
  const fetch=async(path,{body,method,credentials,cache})=>{
    const {kind}=JSON.parse(body);
    const action=path.split('/').pop();
    actions.push(action);
    if(action==='ilo-review'){
      state.review={path,body,method,credentials,cache};
      return state.snapshot();
    }
    assert.equal(kind,'checkout');
    const plan={...release.checkout,kind,operator,chainId:137};
    if(action==='status')return Response.json({current:null});
    if(action==='estimate')return estimate ? estimate(plan) : Response.json({...plan,gas:'0x123',price:'0x11',balance:'0x10000'});
    if(action==='register')return register ? register() : Response.json({...record,kind,codeHash:release.checkout.runtimeHash});
    assert.equal(action,'plan');
    const problem=planError?.();
    if(problem)return problem;
    return Response.json(state.corrupt?{...plan,bytecode:plan.bytecode+'00'}:plan);
  };
  vm.runInNewContext(iloSource,{document:{getElementById:el},window:{AegoraAccount:wallet},operator,ethers,fetch,AbortSignal,
    setTimeout:(cb,ms)=>setTimeout(cb,fastTimeout || ms===600?0:ms),clearTimeout,
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}});
  await tick();
  assert.deepEqual(actions,['status']);
  return {at,sent,wallet,state,actions,requests};
}

const unopened={
  chainId:137,sale:'0x997FA9744DCdA60B45D6286fc0b220802e170ac3',block:'99911129',timestamp:'1798572400',
  ready:false,finalized:false,startsAt:'0',raised:'0',usdr:'108000000',gsAgr:'20000000000'
};
test('POL ILO shows V1 receipts and direct ILO opening separately, with no wallet calls on review or double tap',async()=>{
  const html=await readFile(new URL('../dist/admin/index.html',import.meta.url),'utf8');
  const panel=html.match(/<section id="pol-ilo"[^>]* hidden[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(panel);
  for(const id of ['check','result','snapshot','quote','raised','explorer'])assert.ok(panel.includes('id="ilo137-'+id+'"'));
  assert.equal(panel.match(/<button\b/g)?.length,1);
  assert.match(panel,/개시 확정/);
  assert.doesNotMatch(panel,/웹 납입 닫힘/);
  const {at,actions,requests,state}=await iloScreen();
  let finish;
  state.snapshot=()=>new Promise(resolve=>{finish=resolve;});
  const pending=at('check').onclick();
  assert.equal(at('check').disabled,true);
  assert.equal(at('snapshot').hidden,true);
  await at('check').onclick();
  assert.deepEqual(actions,['status','ilo-review']);
  assert.deepEqual(state.review,{path:'/api/polygon/ilo-review',body:'{}',method:'POST',credentials:'same-origin',cache:'no-store'});
  finish(Response.json(unopened));
  await pending;
  assert.equal(at('check').disabled,false);
  assert.equal(at('snapshot').hidden,false);
  assert.match(at('result').textContent,/개시 전.*99911129/);
  assert.equal(at('raised').textContent,'0 USDC');
  assert.equal(at('quote').textContent,'108 USDR + 20 gsAGR');
  assert.equal(at('explorer').href,'https://polygonscan.com/address/'+unopened.sale);
  state.snapshot=()=>Response.json({...unopened,raised:'120000000',startsAt:'1798500000',ready:true});
  await at('check').onclick();
  assert.equal(at('raised').textContent,'120 USDC');
  assert.match(at('result').textContent,/온체인 납입 가능.*웹 납입 차단/);
  assert.equal(at('send').disabled,true);
  assert.deepEqual(requests,[]);
});

test('POL ILO clears the previous quote on empty, failed, unauthorized or mismatched reads and allows retry',async()=>{
  const {at,requests,state,wallet}=await iloScreen();
  for(const response of [
    ()=>Response.json(null),()=>{throw TypeError('offline');},
    ...[401,403,503].map(status=>()=>new Response(null,{status})),
    ...[{chainId:677},{sale:record.address},{gsAgr:'10000000000'},{usdr:'120000000'},
      {block:'0'},{ready:true},{raised:'1'}].map(change=>()=>Response.json({...unopened,...change})),
    ()=>{wallet.chainId=677n;return Response.json(unopened);}
  ]){
    state.snapshot=()=>Response.json(unopened);
    await at('check').onclick();
    assert.equal(at('snapshot').hidden,false);
    let status;
    state.snapshot=()=>{const r=response();status=r.status;return r;};
    await at('check').onclick();
    assert.match(at('result').textContent,[401,403].includes(status)?/다시 인증/:/다시 조회/);
    assert.equal(at('snapshot').hidden,true);
    assert.equal(at('raised').textContent,'');
    assert.equal(at('quote').textContent,'');
    assert.equal(at('explorer').href,undefined);
    assert.equal(at('check').disabled,false);
    assert.equal(at('send').disabled,true);
  }
  assert.deepEqual(requests,[]);
});

test('POL admin can review the exact deployment when the server estimate is unavailable',async()=>{
  const page=await iloScreen({estimate:()=>Response.json({error:'verification_unavailable'},{status:503})});
  await page.at('prepare').onclick();
  assert.deepEqual(page.actions,['status','plan']);
  const estimate=page.requests.find(r=>r.method==='eth_estimateGas');
  assert.deepEqual(JSON.parse(JSON.stringify(estimate.params)),[{from:operator,data:release.checkout.bytecode,value:'0x0'}]);
  assert.equal(page.at('review').hidden,false);
  assert.equal(page.at('cost').textContent,ethers.formatEther(0x123n*0x11n)+' POL');
  assert.equal(page.at('send').disabled,true);
  assert.equal(page.sent.length,0);
});

const network=()=>{throw TypeError('Failed to fetch');};
test('POL admin recovers from read timeout, unsupported method and network error only with a pinned quote',async()=>{
  for(const read of [network,()=>new Promise(()=>{}),()=>{throw Object.assign(Error(),{code:4200});}]){
    const page=await iloScreen({overrides:{eth_estimateGas:read},fastTimeout:true});
    await page.at('prepare').onclick();
    assert.deepEqual(page.actions,['status','plan','estimate']);
    assert.equal(page.at('review').hidden,false);
    assert.equal(page.at('send').disabled,true);
    assert.equal(page.sent.length,0);
  }
  for(const [estimate,error] of [
    [plan=>Response.json({...plan,hash:ethers.ZeroHash,gas:'0x1',price:'0x1',balance:'0x2'}),/일치/],
    [()=>new Response(null,{status:503}),/지갑과 서버/],
    [()=>new Response(null,{status:403}),/다시 로그인/]
  ]){
    const page=await iloScreen({overrides:{eth_estimateGas:network},estimate});
    await page.at('prepare').onclick();
    assert.match(page.at('status').textContent,error);
    assert.equal(page.at('review').hidden,true);
    assert.equal(page.at('send').disabled,true);
    assert.equal(page.sent.length,0);
  }
});

test('POL admin distinguishes login and nonce errors and retries only a transient plan read once',async()=>{
  for(const [status,attempts,message] of [[403,1,/다시 로그인/],[409,1,/거래 순서/],[503,2,/배포 조건/]]){
    const page=await iloScreen({planError:()=>Response.json({error:status===409?'nonce_changed':'verification_unavailable'},{status})});
    await page.at('prepare').onclick();
    assert.equal(page.actions.length,1+attempts);
    assert.match(page.at('status').textContent,message);
    assert.equal(page.requests.length,0);
    assert.equal(page.at('send').disabled,true);
  }
  let count=0;
  const page=await iloScreen({planError:()=>++count===1?new Response(null,{status:503}):null});
  await page.at('prepare').onclick();
  assert.equal(page.at('review').hidden,false);
  assert.equal(count,2);
  assert.equal(page.sent.length,0);
});

test('POL admin blocks wallet rejections, reverts, malformed estimates, insufficient gas and changed accounts',async()=>{
  for(const overrides of [
    ...[4001,3,-32002].map(code=>({eth_gasPrice:network,eth_estimateGas:()=>{throw Object.assign(Error('Failed to fetch'),{code});}})),
    {eth_estimateGas:()=>{throw Error('execution reverted');}},
    {eth_estimateGas:()=>'0x0'},{eth_getBalance:()=>'0x1'},{eth_gasPrice:()=>'invalid'},
    {eth_estimateGas:w=>{w.address=rootReferrer;return '0x123';}},
    {eth_getBalance:w=>{w.chainId=677n;return '0x10000';}}
  ]){
    const page=await iloScreen({overrides});
    await page.at('prepare').onclick();
    page.at('consent').checked=true;page.at('consent').onchange();await page.at('send').onclick();
    assert.deepEqual(page.actions,['status','plan']);
    assert.equal(page.at('send').disabled,true);
    assert.equal(page.sent.length,0);
  }
});

test('a lost POL submission or registration response never triggers an automatic retry',async()=>{
  const interrupted=await iloScreen({overrides:{eth_sendTransaction:network}});
  await interrupted.at('prepare').onclick();
  interrupted.at('consent').checked=true;
  await interrupted.at('send').onclick();
  assert.match(interrupted.at('status').textContent,/거래 해시/);
  assert.equal(interrupted.requests.filter(r=>r.method==='eth_sendTransaction').length,1);
  assert.equal(interrupted.at('send').disabled,true);
  assert.deepEqual(interrupted.actions,['status','plan','plan']);

  const saved=await iloScreen({register:()=>new Response(null,{status:503})});
  await saved.at('prepare').onclick();
  saved.at('consent').checked=true;
  await saved.at('send').onclick();
  await saved.at('confirm').onclick();
  assert.deepEqual(saved.actions,['status','plan','plan','register']);
  assert.equal(saved.sent.length,1);
  assert.equal(saved.at('receipt').value,record.txHash);
  assert.match(saved.at('status').textContent,/같은 거래 해시/);
  assert.equal(saved.at('confirm').disabled,false);
  assert.equal(saved.at('prepare').disabled,true);
  assert.equal(saved.at('send').disabled,true);
});

test('Polygon operator signing checks the exact fee contract first and never auto-submits',async()=>{
  const {at,sent,wallet,state}=await iloScreen();
  await at('prepare').onclick();await at('send').onclick();
  assert.equal(sent.length,0);
  at('consent').checked=true;state.corrupt=true;await at('send').onclick();
  assert.equal(sent.length,0);
  state.corrupt=false;await at('prepare').onclick();at('consent').checked=true;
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
