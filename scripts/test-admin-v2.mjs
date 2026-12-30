import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import e from '../public/evm/ethers.umd.min.js';
import {operator,ReviewReadFailed,checkReviewWallet,adminPlan as verifiedV2,iloPlan as approvedILO,iloOpening as confirmedOpening} from '../site/admin/polygon-v2-review.mjs';

const src=await readFile(new URL('../site/admin/polygon-v2.mjs',import.meta.url),'utf8');
const hash=e.id('mock transaction'),other='0x'+'7'.repeat(40),nonce='0x4';
let serial=0;
// Substitute the pinned release module in memory. No configurable plan or
// transaction source is exposed in the shipped admin UI.
async function fixture(action='activate',patch={},ilo=false){
  const data=action==='deploy'?'0x60016000':e.id(({activate:'activate()',pause:'pauseDeposits()',
    resume:'resumeDeposits()',finalize:'finalize()'})[action]||'forbidden()').slice(0,10);
  const sale=e.getCreateAddress({from:operator,nonce});
  // Keep the old creation regression cases isolated from the confirmed release.
  const plan=ilo?(action==='confirmed'?{...approvedILO,...patch}:{...approvedILO,action:'deploy'}):action===null?null:Object.freeze({action,chainId:137,mode:'dao',nonce,sale,cap:'200000000000',
    ...(patch.mode==='custody-only'?{}:{dao:'0x'+'8'.repeat(40),governor:'0x'+'9'.repeat(40)}),hash:e.keccak256(data),...patch});
  const f={sent:[],records:new Map(),calls:0,account:operator,network:'0x89',price:2n,
    tx:{from:operator,value:'0x0',chainId:'0x89',nonce,gas:'0x10000',data:ilo?plan.init:data,...(action==='deploy'?{}:{to:sale})}};
  const store={
    getItem:key=>f.records.get(key)??null,setItem:(key,value)=>f.records.set(key,value),
    removeItem:key=>f.records.delete(key)
  };
  const provider={async request({method,params}){
    if(method==='eth_accounts')return [f.account];
    if(method==='eth_chainId')return f.network;
    if(method==='eth_getTransactionByHash')return f.recovery;
    assert.equal(method,'eth_sendTransaction');
    f.sent.push(params[0]);f.pendingBeforeRequest=[...f.records.values()].includes('pending');
    if(f.error)throw f.error;
    return hash;
  }};
  const wallet={provider,address:operator,chainId:137n};
  const listeners={};
  const mocks={
    operator,ReviewReadFailed,checkReviewWallet,adminPlan:ilo?verifiedV2:plan,iloPlan:ilo?plan:undefined,iloOpening:confirmedOpening,
    fetch:(...args)=>f.fetch(...args),
    window:{localStorage:store,addEventListener:(name,fn)=>{listeners[name]=fn;}},
    navigator:{locks:{request:async(key,opts,fn)=>fn(f.locked?null:{name:key})}},
    document:{createElement:()=>({})},
    async reviewV2(library,p,pinned,clock,step){
      assert.equal(library,e);assert.ok(p && typeof p.request==='function');assert.equal(pinned,plan);
      f.calls++;
      if(f.onRead)await f.onRead(step);
      if(f.reviewRead)await f.reviewRead(p,step);
      return {...pinned,tx:{...f.tx,gasPrice:e.toQuantity(f.price)},gasWei:65536n*f.price,...f.review};
    }
  };
  const key='__mockOperator'+(++serial);
  const body=src.replace(/^import .*polygon-v2-review\.mjs\?v=__REVIEW_BUILD__';$/m,
    'const {operator,ReviewReadFailed,checkReviewWallet,adminPlan:v2Plan,iloPlan,iloOpening,reviewV2,window,navigator,document,fetch}=globalThis.'+key+';');
  globalThis[key]=mocks;
  // Standalone provider tests must not reuse a review after its lifetime ends.
  const {mountV2Operator,readProvider}=await import('data:text/javascript;base64,'+
    Buffer.from(body+'\nexport {readProvider};').toString('base64'));
  f.readProvider=readProvider(provider);
  delete globalThis[key];
  function mount(){
    const nodes={},box={
      insertAdjacentHTML(_,markup){this.markup=markup;},
      querySelector(selector){
        const name=selector.match(/data-v="(\w+)"/)?.[1]??selector;
        return nodes[name]??={hidden:false,disabled:false,replaceChildren(){},append(){},
          after(node){this.next=node;},scrollIntoView(options){this.scrolled=options.block;}};
      }
    };
    mountV2Operator({box,wallet,e});
    return Object.assign(nodes,{box});
  }
  return Object.assign(f,{store,plan,wallet,listeners,mocks,mount});
}
async function reviewAndAgree(ui){
  await ui.review.onclick();
  assert.equal(ui.details.hidden,false);assert.equal(ui.send.disabled,true);
  ui.confirm.checked=true;ui.confirm.onchange();assert.equal(ui.send.disabled,false);
}

test('mobile review keeps progress, error and success beside the button and never requests a signature',async()=>{
  const f=await fixture('deploy',{mode:'custody-only'}),ui=f.mount(),status=ui['[role=status]'];
  assert.equal(ui.review.next,status);
  for(const [name,label] of [['wallet',/운영 계정/],['block',/확정 블록/],['nonce',/거래 순번/],
    ['time',/기기의 시간/],['contract',/계약 코드/],['gas',/가스비/],['balance',/POL 잔액/]]){
    f.onRead=step=>{step(name);throw Error('untrusted RPC response');};
    await ui.review.onclick();
    assert.match(status.textContent,label);
    assert.doesNotMatch(status.textContent,/untrusted/);
    assert.equal(status.scrolled,'center');
    assert.ok(ui.details.hidden && ui.send.disabled && !ui.review.disabled);
  }
  f.onRead=null;
  await ui.review.onclick();
  assert.match(status.textContent,/검토 완료.*POL/);
  assert.equal(ui.review.scrolled,'start');
  assert.equal(f.sent.length,0);
});

test('stalled reads unlock manual review, ignore late results and keep timed-out rechecks from sending',async t=>{
  const f=await fixture(),ui=f.mount(),status=ui['[role=status]'];
  t.mock.timers.enable({apis:['setTimeout']});
  for(const recheck of [false,true]){
    if(recheck)await reviewAndAgree(ui);
    const delayed=Promise.withResolvers();
    f.onRead=step=>{step('gas');return delayed.promise;};
    const job=recheck?ui.send.onclick():ui.review.onclick();
    assert.match((recheck?ui.send:ui.review).textContent,/가스비.*중/);
    await ui.review.onclick();
    assert.equal(ui.review.disabled,true);
    t.mock.timers.tick(15000);
    await job;
    assert.match(status.textContent,/가스비.*응답이 늦어/);
    assert.ok(ui.details.hidden && ui.send.disabled && !ui.review.disabled && !ui.confirm.checked);
    f.onRead=null;
    await reviewAndAgree(ui);
    delayed.resolve();
    await new Promise(resolve=>setImmediate(resolve));
    assert.ok(ui.confirm.checked && !ui.send.disabled && !ui.details.hidden);
    assert.equal(f.sent.length,0);assert.equal(f.records.size,0);
  }
});

test('initial review is bounded at 75s, pre-signature review still at 45s',async t=>{
  const f=await fixture(),ui=f.mount();
  t.mock.timers.enable({apis:['setTimeout']});
  let advance;
  for(const recheck of [false,true]){
    if(recheck)await reviewAndAgree(ui);
    f.onRead=step=>{advance=step;return new Promise(()=>{});};
    const job=recheck?ui.send.onclick():ui.review.onclick();
    for(let i=0;i<(recheck?4:7);i++){
      t.mock.timers.tick(10000);
      advance('contract');
      await new Promise(resolve=>setImmediate(resolve));
      assert.equal(ui.review.disabled,true);
    }
    t.mock.timers.tick(5000);
    await job;
    assert.equal(ui.review.disabled,false);assert.equal(ui.details.hidden,true);
    assert.match(ui['[role=status]'].textContent,/응답이 늦어/);
    assert.equal(f.sent.length,0);
    f.onRead=null;
  }
});

test('a refresh while reading cannot restore stale details, and a slow wallet prompt stays pending',async t=>{
  const f=await fixture(),ui=f.mount();
  const delayed=Promise.withResolvers();
  f.onRead=()=>delayed.promise;
  const reading=ui.review.onclick();
  f.listeners['aegora:refresh']();
  delayed.resolve();await reading;
  assert.equal(ui.details.hidden,true);
  f.onRead=null;
  t.mock.timers.enable({apis:['setTimeout']});
  await reviewAndAgree(ui);
  const prompt=Promise.withResolvers(),original=f.wallet.provider.request;
  f.wallet.provider.request=async req=>{
    const result=await original(req);
    if(req.method==='eth_sendTransaction')await prompt.promise;
    return result;
  };
  const sending=ui.send.onclick();
  await new Promise(resolve=>setImmediate(resolve));
  t.mock.timers.tick(90000);
  assert.equal(f.sent.length,1);
  assert.equal(ui.review.hidden,true);
  assert.deepEqual([...f.records.values()],['pending']);
  prompt.resolve();await sending;
  assert.equal(f.sent.length,1);assert.equal(ui.scan.hidden,false);
});

test('no plan, invalid mode, arbitrary operator action or unauthorized wallet exposes a send control',async()=>{
  for(const f of [await fixture(null),await fixture('stake'),await fixture('subscribeAndStake'),
    await fixture('activate',{mode:'manual'}),await fixture('deploy',{cap:'100000000000'})]){
    const ui=f.mount();assert.equal(ui.box.markup,undefined);assert.equal(f.calls,0);assert.equal(f.sent.length,0);
  }
  const f=await fixture(null);
  assert.match(f.mount()['[role=status]'].textContent,/DAO.*V1/);
  f.wallet.address=other;assert.equal(f.mount().box.hidden,true);
  f.wallet.address=operator;f.wallet.chainId=677n;assert.equal(f.mount().box.hidden,true);
});

test('all five pinned admin actions require independent review, consent and send, never auto-advance',async()=>{
  for(const action of ['deploy','activate','pause','resume','finalize']){
    const f=await fixture(action),ui=f.mount();
    assert.equal(f.calls,0);assert.equal(f.sent.length,0);
    await reviewAndAgree(ui);
    assert.equal(f.calls,1);assert.equal(f.sent.length,0);
    if(action!=='resume')assert.doesNotMatch(ui.send.textContent,/재개/);
    f.price=1n;await ui.send.onclick();
    assert.equal(f.calls,2);assert.equal(f.sent.length,1);assert.ok(f.pendingBeforeRequest);
    assert.deepEqual(f.sent[0],{...f.tx,gasPrice:'0x1'});
    assert.equal(ui.scan.href,'https://polygonscan.com/tx/'+hash);
    const reopened=f.mount();
    assert.equal(reopened.review.hidden,true);assert.equal(reopened.scan.href,ui.scan.href);
    assert.equal(f.calls,2);
    const key=[...f.records.keys()][0];
    for(const part of [action,f.plan.sale.toLowerCase(),f.plan.hash,'4'])assert.ok(key.split('.').includes(part));
  }
});

test('a higher gas bound, altered recipient, data, nonce, wallet or governance cannot pass the second review',async()=>{
  for(const change of [
    f=>f.price++, f=>f.tx.to=other, f=>f.tx.value='0x1', f=>f.tx.nonce='0x5',f=>f.tx.data='0xdeadbeef',
    f=>f.account=other,f=>f.network='0x1',f=>f.wallet.address=other,f=>f.review={governor:other},
    f=>f.review={action:'resume'},f=>f.review={gasWei:1n},f=>f.locked=true,
    f=>f.store.setItem=()=>{throw Error('quota');}
  ]){
    const f=await fixture(),ui=f.mount();await reviewAndAgree(ui);
    change(f);await ui.send.onclick();
    assert.equal(f.sent.length,0);assert.equal(ui.confirm.checked,false);
  }
});

test('unchecked, refresh-invalidated or duplicate clicks cannot submit another request',async()=>{
  const f=await fixture(),ui=f.mount();
  await ui.review.onclick();await ui.send.onclick();assert.equal(f.sent.length,0);
  await reviewAndAgree(ui);f.listeners['aegora:refresh']();await ui.send.onclick();
  assert.equal(f.sent.length,0);
  await reviewAndAgree(ui);
  await Promise.all([ui.send.onclick(),ui.send.onclick()]);
  assert.equal(f.sent.length,1);
});

test('unknown outcome remains locked on reload, only a matching hash gives a link, never permission to retry',async()=>{
  const f=await fixture(),ui=f.mount();await reviewAndAgree(ui);
  f.error=Error('timeout');await ui.send.onclick();
  const reopened=f.mount();
  assert.equal(reopened.review.hidden,true);assert.equal(reopened.recover.hidden,false);
  reopened.box.querySelector('[data-v="receipt"]').value=hash;
  f.recovery={...f.tx,input:f.tx.data,hash,from:other};
  await reopened.lookup.onclick();assert.equal(reopened.scan.hidden,true);
  f.recovery.from=operator;await reopened.lookup.onclick();assert.equal(reopened.scan.hidden,false);
  assert.equal(reopened.scan.href,'https://polygonscan.com/tx/'+hash);
  assert.equal(f.mount().review.hidden,true);assert.equal(f.sent.length,1);
});

test('explicit wallet rejection removes the intent, new review required',async()=>{
  const f=await fixture(),ui=f.mount();await reviewAndAgree(ui);
  f.error=Object.assign(Error('decline'),{code:4001});await ui.send.onclick();
  assert.equal(f.records.size,0);assert.equal(ui.review.hidden,false);assert.equal(ui.details.hidden,true);
  assert.equal(f.sent.length,1);
});

test('custody admin renders an explicit no-governance plan, requires fresh confirmation and rejects injected DAO',async()=>{
  const f=await fixture('deploy',{mode:'custody-only'});
  const ui=f.mount();await reviewAndAgree(ui);await ui.send.onclick();
  assert.equal(f.sent.length,1);
  const bad=await fixture('deploy',{mode:'custody-only',dao:other});
  assert.equal(bad.mount().box.markup,undefined);
  const changed=await fixture('activate',{mode:'custody-only'});
  const v=changed.mount();await reviewAndAgree(v);
  changed.review={dao:other};await v.send.onclick();
  assert.equal(changed.sent.length,0);
});

test('custody deploy step binds the selected creation to the current policy with both payment routes still closed',async()=>{
  const {adminPlan:plan}=await import('../site/admin/polygon-v2-plan.mjs');
  const {v2Release}=await import('../site/one-touch/v2-release.mjs');
  const {polygonRoute}=await import('../site/one-touch/polygon.mjs');
  const policy=JSON.parse(await readFile(new URL('../contracts/operator/v2-policy.json',import.meta.url),'utf8'));
  assert.equal(policy.mode,'custody-only');
  assert.equal(policy.deploymentTx,'0x2199247c22443c8e4a0e8bad0eb47bdc6abd677933b37a14f310971f81099dc0');
  assert.equal(plan.deploymentTx,policy.deploymentTx);
  assert.equal(v2Release,null);
  assert.equal(polygonRoute,null);
  assert.equal(plan.action,'confirmed');
  assert.equal(plan.mode,policy.mode);
  assert.equal(plan.chainId,137);
  assert.equal(plan.cap,policy.cap);
  assert.equal(plan.nonce,policy.deploymentNonce);
  assert.equal(plan.sale,e.getCreateAddress({from:operator,nonce:plan.nonce}));
  for(const [key,n] of [['usdr',1],['agr',2]])assert.equal(plan[key],e.getCreateAddress({from:plan.sale,nonce:n}));
  assert.equal(e.keccak256(plan.init),plan.hash);
  assert.equal(plan.hash,'0x03d0a6c81806a84bae3f2dab8288436462e39f677a3d40f6b19b20c905e86161');
  assert.deepEqual(Object.keys(plan.hashes).sort(),['agr','sale','usdr']);
  assert.ok(!('dao' in plan) && !('governor' in plan));
  const html=await readFile(new URL('../dist/admin/index.html',import.meta.url),'utf8');
  assert.match(html,/스테이킹, 외부 운용과 자동 이관은 불가능합니다/);
  assert.doesNotMatch(html,/참여자가 동의한 금액만 금고 30%/);
});

test('V2 accepts only exact Polygon identity variants and keeps strict transaction quantities',async()=>{
  const f=await fixture(),ui=f.mount(),status=ui['[role=status]'];
  for(const id of ['0x89','0x089',137,'137',137n]){
    f.network=id;
    await ui.review.onclick();
    assert.match(status.textContent,/검토 완료/);
    assert.ok(ui.send.disabled);
  }
  for(const id of [1,'0x1','0x13881','0x137','0x89garbage',' 137',true,null,{},['0x89'],'0x'+'0'.repeat(63)+'89']){
    f.network=id;
    await ui.review.onclick();
    assert.match(status.textContent,/결과 표시 전.*Polygon/);
    assert.ok(ui.details.hidden && ui.send.disabled);
  }
  f.network=137;f.tx.gas='65536';
  await ui.review.onclick();
  assert.ok(ui.details.hidden && ui.send.disabled);
  assert.equal(f.sent.length,0);
});

test('review separates missing and different wallet, RPC rejection, storage and display errors',async()=>{
  const f=await fixture(),ui=f.mount(),status=ui['[role=status]'];
  const failed=async label=>{
    await ui.review.onclick();
    assert.match(status.textContent,label);
    assert.doesNotMatch(status.textContent,/private|운영 지갑, 계약 상태/);
    assert.ok(ui.details.hidden && ui.send.disabled && !ui.review.disabled);
    assert.equal(f.sent.length,0);
  };
  f.account=undefined;await failed(/결과 표시 전.*계정을 받지/);
  f.account=other;await failed(/결과 표시 전.*일치하지/);
  f.account=operator;
  const request=f.wallet.provider.request;
  f.wallet.provider.request=async()=>{throw Error('private response');};
  await failed(/결과 표시 전.*eth_chainId/);
  f.wallet.provider.request=request;
  const get=f.store.getItem;
  f.store.getItem=()=>{f.store.getItem=get;throw Error('private storage');};
  await failed(/전송 기록/);
  const dl=ui.box.querySelector('[data-v="summary"]');
  dl.append=()=>{throw Error('private display');};
  await failed(/표시하지/);
  dl.append=()=>{};
  status.scrollIntoView=ui.review.scrollIntoView=()=>{throw Error('not supported');};
  await ui.review.onclick();assert.match(status.textContent,/검토 완료/);
  assert.equal(f.sent.length,0);
});

test('only an isolated nonce read failure can show a non-actionable estimate, never on recheck',async()=>{
  const f=await fixture('deploy',{mode:'custody-only'}),ui=f.mount(),status=ui['[role=status]'];
  let fetches=0;
  f.fetch=async (url,options)=>{
    fetches++;
    assert.equal(url,'/api/admin/v2-estimate');
    assert.equal(options.cache,'no-store');
    assert.equal(options.redirect,'error');
    return Response.json({chainId:137,operator,sale:f.plan.sale,hash:f.plan.hash,nonce,gasWei:'1200000000000000000',checkedAt:Date.now()});
  };
  const fail=(code,stage='pending')=>step=>{
    step('wallet','조회 시작');step(stage);
    throw new ReviewReadFailed('eth_getTransactionCount',{code,message:'private message'});
  };
  for(const [code,reason] of [[4001,/거절/],[4100,/거절/],[-32002,/다른 요청/],[4900,/끊겼/]]){
    f.onRead=fail(code);
    await ui.review.onclick();
    assert.match(status.textContent,reason);
    assert.doesNotMatch(status.textContent,/private|조회 전용/);
    assert.equal(fetches,0);
  }
  f.onRead=fail(-32601);
  await ui.review.onclick();
  assert.match(status.textContent,/미결 거래 순번.*조회 전용.*1.2 POL/);
  assert.equal(fetches,1);
  assert.ok(ui.details.hidden && ui.send.disabled && !ui.confirm.checked);
  ui.confirm.checked=true;ui.confirm.onchange();assert.ok(ui.send.disabled);
  f.onRead=null;await reviewAndAgree(ui);
  f.onRead=fail(4200,'latest');
  await ui.send.onclick();
  assert.equal(fetches,1);
  assert.match(status.textContent,/최신 거래 순번/);
  assert.ok(ui.details.hidden && ui.send.disabled && !ui.confirm.checked);
  assert.equal(f.sent.length,0);assert.equal(f.records.size,0);
});

test('wrong, stale or late estimates cannot become wallet approval',async()=>{
  const f=await fixture('deploy',{mode:'custody-only'}),ui=f.mount(),status=ui['[role=status]'];
  f.onRead=step=>{
    step('pending');
    throw new ReviewReadFailed('eth_getTransactionCount',new TypeError('Failed to fetch'));
  };
  const quote={chainId:137,operator,sale:f.plan.sale,hash:f.plan.hash,nonce,gasWei:'100',checkedAt:Date.now()};
  for(const patch of [{chainId:1},{operator:other},{hash:e.ZeroHash},{nonce:'0x5'},{sale:other},
    {gasWei:'0'},{checkedAt:Date.now()-61000},{checkedAt:Date.now()+61000}]){
    f.fetch=async()=>Response.json({...quote,...patch});
    await ui.review.onclick();
    assert.doesNotMatch(status.textContent,/조회 전용|검토 완료/);
    assert.ok(ui.details.hidden && ui.send.disabled);
  }
  const late=Promise.withResolvers(),started=Promise.withResolvers();
  f.fetch=()=>{started.resolve();return late.promise;};
  const job=ui.review.onclick();await started.promise;
  f.listeners['aegora:refresh']();
  late.resolve(Response.json(quote));await job;
  assert.doesNotMatch(status.textContent,/조회 전용|검토 완료/);
  assert.ok(ui.details.hidden && ui.send.disabled);
  assert.equal(f.sent.length,0);assert.equal(f.records.size,0);
});

test('only a first pending transport outage triggers one fresh wallet review, never a send recheck',async()=>{
  const f=await fixture('deploy',{mode:'custody-only'}),ui=f.mount(),status=ui['[role=status]'];
  let estimates=0;
  f.fetch=async()=>{estimates++;return Response.json({error:'unavailable',stage:'pending',reason:'rate_limit'},{status:503});};
  const outage=step=>{
    step('wallet','조회 시작');step('pending');
    throw new ReviewReadFailed('eth_getTransactionCount',new TypeError('Failed to fetch'));
  };
  f.onRead=step=>{if(f.calls===1)outage(step);};
  await reviewAndAgree(ui);
  assert.equal(f.calls,2);
  f.onRead=outage;
  await ui.send.onclick();
  assert.equal(f.calls,3);assert.equal(estimates,0);
  assert.equal(f.sent.length,0);assert.equal(f.records.size,0);
  assert.ok(ui.details.hidden && ui.send.disabled);
  await ui.review.onclick();
  assert.equal(f.calls,5);assert.equal(estimates,1);
  assert.match(status.textContent,/서버.*미결 거래 순번.*한도/);
  assert.ok(ui.details.hidden && ui.send.disabled);
  assert.equal(f.sent.length,0);
});

test('review ignores stale transport failures and only reports fixed server reasons',async()=>{
  const f=await fixture('deploy',{mode:'custody-only'}),ui=f.mount(),status=ui['[role=status]'];
  let requests=0;
  f.fetch=async()=>{requests++;return Response.json({error:'unavailable',stage:'constructor',reason:'private text'},{status:503});};
  f.onRead=step=>{
    step('wallet','조회 시작');step('pending');
    f.listeners['aegora:refresh']();
    throw new ReviewReadFailed('eth_getTransactionCount',new TypeError('Failed to fetch'));
  };
  await ui.review.onclick();
  assert.equal(f.calls,1);assert.equal(requests,0);
  f.onRead=step=>{
    step('pending');
    throw new ReviewReadFailed('eth_getTransactionCount',{code:-32601});
  };
  await ui.review.onclick();
  assert.match(status.textContent,/HTTP 503/);
  assert.doesNotMatch(status.textContent,/constructor|private/);
  assert.equal(requests,1);
  assert.ok(ui.details.hidden && ui.send.disabled);
  assert.equal(f.sent.length,0);
});


test('CSP-blocked wallet reads use the pinned Polygon nodes and stay read-only',async()=>{
  const f=await fixture('deploy',{mode:'custody-only'}),ui=f.mount(),status=ui['[role=status]'];
  const wallet=f.wallet.provider.request;
  f.wallet.provider.request=async req=>{
    if(req.method==='eth_getTransactionCount')throw new TypeError('Failed to fetch');
    return wallet(req);
  };
  const seen=[];
  f.fetch=async(url,options)=>{
    assert.equal(options.method,'POST');assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');
    assert.equal(options.referrerPolicy,'no-referrer');
    const {id,method}=JSON.parse(options.body);seen.push([url,method]);
    const results={eth_chainId:'0x89',eth_getTransactionCount:'0x4'};
    assert.ok(Object.hasOwn(results,method));
    return Response.json({jsonrpc:'2.0',id,result:results[method]});
  };
  f.reviewRead=async p=>{
    assert.equal(await p.request({method:'eth_getTransactionCount',params:[operator,'pending']}),'0x4');
  };
  await ui.review.onclick();
  assert.deepEqual(seen,[['https://polygon-bor-rpc.publicnode.com','eth_chainId'],
    ['https://polygon-bor-rpc.publicnode.com','eth_getTransactionCount']]);
  assert.match(ui.box.markup,/PublicNode.*dRPC.*IP.*거래 해시/);
  assert.match(status.textContent,/공개 노드.*미결 거래/);
  assert.match(status.textContent,/검토 완료.*POL/);
  assert.equal(f.sent.length,0);
});

test('wallet identity, permissions, signatures and broadcasts never fall back to public nodes',async()=>{
  const f=await fixture('deploy',{mode:'custody-only'}),ui=f.mount();
  await ui.review.onclick();
  const reads=f.readProvider;
  let fetched=0;
  f.fetch=async()=>{fetched++;throw Error('unexpected public read');};
  f.wallet.provider.request=async()=>{throw new TypeError('Failed to fetch');};
  for(const method of ['eth_chainId','eth_accounts','eth_requestAccounts','personal_sign','eth_sendTransaction'])
    await assert.rejects(reads.request({method,params:[]}),/Failed to fetch/);
  assert.equal(fetched,0);
});

test('wallet refusals and contract reverts are returned without a public node read',async()=>{
  const f=await fixture('deploy',{mode:'custody-only'}),ui=f.mount();
  await ui.review.onclick();
  const reads=f.readProvider;
  let fetched=0;
  f.fetch=async()=>{fetched++;throw Error('unexpected public read');};
  for(const error of [Object.assign(new Error('denied'),{code:4001}),
    Object.assign(new Error('Network Error'),{code:4901}),
    Object.assign(new Error('Network Error'),{code:'4900'}),
    Object.assign(new Error('Network Error'),{code:'-32002'}),
    Object.assign(new Error('unsupported'),{code:-32601}),
    Object.assign(new Error('execution reverted: Failed to fetch'),{code:3,data:'0x08c379a0'})]){
    f.wallet.provider.request=async()=>{throw error;};
    await assert.rejects(reads.request({method:'eth_call',params:[]}),e=>e===error);
  }
  assert.equal(fetched,0);
});

test('Polygon read fallback fails over between pinned nodes and rejects a wrong chain',async()=>{
  const f=await fixture('deploy',{mode:'custody-only'}),ui=f.mount();
  await ui.review.onclick();
  const reads=f.readProvider;
  f.wallet.provider.request=async()=>{throw new TypeError('Failed to fetch');};
  const urls=[];
  f.fetch=async(url,options)=>{
    urls.push(url);
    const {id,method}=JSON.parse(options.body);
    if(url.includes('publicnode'))throw new TypeError('Failed to fetch');
    return Response.json({jsonrpc:'2.0',id,result:method==='eth_chainId'?'0x89':'0x4'});
  };
  assert.equal(await reads.request({method:'eth_getTransactionCount',params:[operator,'pending']}),'0x4');
  assert.deepEqual(urls,['https://polygon-bor-rpc.publicnode.com','https://polygon.drpc.org','https://polygon.drpc.org']);
  const g=await fixture('deploy',{mode:'custody-only'}),gu=g.mount();
  await gu.review.onclick();
  g.wallet.provider.request=async()=>{throw new TypeError('Failed to fetch');};
  const calls=[];
  g.fetch=async(url,options)=>{
    calls.push(url);
    const {id}=JSON.parse(options.body);
    return Response.json({jsonrpc:'2.0',id,result:'0x1'});
  };
  await assert.rejects(g.readProvider.request({method:'eth_getTransactionCount',params:[operator,'pending']}),/체인 ID가 137/);
  assert.deepEqual(calls,['https://polygon-bor-rpc.publicnode.com','https://polygon.drpc.org']);
  const h=await fixture('deploy',{mode:'custody-only'}),hu=h.mount();
  await hu.review.onclick();
  h.wallet.provider.request=async()=>{throw new TypeError('Failed to fetch');};
  const rpcCalls=[];
  h.fetch=async(url,options)=>{
    const {id,method}=JSON.parse(options.body);rpcCalls.push(url+' '+method);
    if(method==='eth_chainId')return Response.json({jsonrpc:'2.0',id,result:'0x89'});
    return Response.json({jsonrpc:'2.0',id,error:{code:-32000,message:'rpc'}});
  };
  await assert.rejects(h.readProvider.request({method:'eth_getTransactionCount',params:[operator,'pending']}),/rpc/);
  assert.deepEqual(rpcCalls,['https://polygon-bor-rpc.publicnode.com eth_chainId',
    'https://polygon-bor-rpc.publicnode.com eth_getTransactionCount']);
});

test('concurrent failovers keep their own starting node instead of re-trying the failed one',async()=>{
  const f=await fixture('deploy',{mode:'custody-only'}),ui=f.mount();
  await ui.review.onclick();
  const reads=f.readProvider;
  f.wallet.provider.request=async()=>{throw new TypeError('Failed to fetch');};
  const seen=[],slow=Promise.withResolvers();
  let slowStarted;
  const started=new Promise(resolve=>{slowStarted=resolve;});
  f.fetch=async(url,options)=>{
    const {id,method}=JSON.parse(options.body);seen.push(url+' '+method);
    if(url.includes('publicnode')){
      if(method==='eth_chainId')return Response.json({jsonrpc:'2.0',id,result:'0x89'});
      if(method==='eth_getTransactionCount'){
        slowStarted();await slow.promise;throw new TypeError('Failed to fetch');
      }
      throw new TypeError('Failed to fetch');
    }
    return Response.json({jsonrpc:'2.0',id,result:method==='eth_chainId'?'0x89':'0x10'});
  };
  const first=reads.request({method:'eth_getTransactionCount',params:[operator,'pending']});
  await started;
  assert.equal(await reads.request({method:'eth_gasPrice',params:[]}),'0x10');
  assert.ok(!seen.includes('https://polygon.drpc.org eth_getTransactionCount'));
  slow.resolve();
  assert.equal(await first,'0x10');
  assert.equal(seen.filter(call=>call==='https://polygon-bor-rpc.publicnode.com eth_getTransactionCount').length,1);
  assert.equal(seen.filter(call=>call==='https://polygon.drpc.org eth_getTransactionCount').length,1);
  assert.equal(seen.filter(call=>call==='https://polygon.drpc.org eth_gasPrice').length,1);
});

test('every failover endpoint is chain-checked before its read is accepted',async()=>{
  const f=await fixture('deploy',{mode:'custody-only'}),ui=f.mount();
  await ui.review.onclick();
  const reads=f.readProvider;
  f.wallet.provider.request=async()=>{throw new TypeError('Failed to fetch');};
  const seen=[];
  f.fetch=async(url,options)=>{
    const {id,method}=JSON.parse(options.body);seen.push(url+' '+method);
    if(url.includes('publicnode')){
      if(method==='eth_chainId')return Response.json({jsonrpc:'2.0',id,result:'0x89'});
      throw new TypeError('Failed to fetch');
    }
    return Response.json({jsonrpc:'2.0',id,result:method==='eth_chainId'?'0x1':'0x4'});
  };
  await assert.rejects(reads.request({method:'eth_getTransactionCount',params:[operator,'pending']}),/체인 ID가 137/);
  assert.deepEqual(seen,['https://polygon-bor-rpc.publicnode.com eth_chainId',
    'https://polygon-bor-rpc.publicnode.com eth_getTransactionCount',
    'https://polygon.drpc.org eth_chainId']);
});

test('pinned node reads keep their attempt timeout when AbortSignal.timeout is unavailable',async t=>{
  const f=await fixture('deploy',{mode:'custody-only'}),ui=f.mount();
  await ui.review.onclick();
  const reads=f.readProvider;
  f.wallet.provider.request=async()=>{throw new TypeError('Failed to fetch');};
  const native=globalThis.AbortSignal.timeout;
  globalThis.AbortSignal.timeout=undefined;
  t.mock.timers.enable({apis:['setTimeout']});
  t.after(()=>{globalThis.AbortSignal.timeout=native;});
  const seen=[],stalled=[];
  f.fetch=(url,options)=>{
    const {id,method}=JSON.parse(options.body);seen.push(url+' '+method);
    if(method==='eth_chainId')return Promise.resolve(Response.json({jsonrpc:'2.0',id,result:'0x89'}));
    stalled.push(options.signal);
    return new Promise((resolve,reject)=>{
      assert.ok(options.signal,'read must carry a timeout signal');
      options.signal.addEventListener('abort',()=>reject(Object.assign(new Error('The operation was aborted'),{name:'AbortError'})));
    });
  };
  const pending=reads.request({method:'eth_getTransactionCount',params:[operator,'pending']});
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(seen,['https://polygon-bor-rpc.publicnode.com eth_chainId',
    'https://polygon-bor-rpc.publicnode.com eth_getTransactionCount']);
  t.mock.timers.tick(5000);
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(seen.slice(2),['https://polygon.drpc.org eth_chainId',
    'https://polygon.drpc.org eth_getTransactionCount']);
  t.mock.timers.tick(5000);
  await assert.rejects(pending,/시간이 초과/);
  assert.equal(seen.length,4);
  for(const signal of stalled){assert.ok(signal instanceof AbortSignal);assert.equal(signal.aborted,true);}
  assert.equal(f.sent.length,0);
});

test('HTTP failures on both pinned nodes stay classified for the diagnostic server estimate',async()=>{
  const f=await fixture('deploy',{mode:'custody-only'}),ui=f.mount();
  await ui.review.onclick();
  const reads=f.readProvider;
  f.wallet.provider.request=async()=>{throw new TypeError('Failed to fetch');};
  for(const status of [429,503]){
    f.fetch=async()=>new Response('busy',{status});
    const error=await reads.request({method:'eth_getTransactionCount',params:[operator,'pending']}).catch(e=>e);
    assert.match(error.message,new RegExp('HTTP '+status));
    assert.equal(error.code,-32000);
    assert.equal(new ReviewReadFailed('eth_getTransactionCount',error).reason,'rpc');
  }
});

test('admin CSP allows only the pinned Polygon read nodes that the V2 fallback uses',async()=>{
  const html=await readFile(new URL('../site/admin/index.html',import.meta.url),'utf8');
  const csp=html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1]||'';
  assert.match(csp,/connect-src 'self' https:\/\/rpc\.botchain\.ai https:\/\/polygon-bor-rpc\.publicnode\.com https:\/\/polygon\.drpc\.org;/);
  for(const endpoint of ['https://polygon-bor-rpc.publicnode.com','https://polygon.drpc.org'])
    assert.ok(src.includes("'"+endpoint+"'"),endpoint);
});


test('recovery lookup falls back to pinned Polygon nodes when the wallet read is blocked',async()=>{
  const f=await fixture(),ui=f.mount();await reviewAndAgree(ui);
  f.error=Error('timeout');await ui.send.onclick();
  const reopened=f.mount();
  reopened.box.querySelector('[data-v="receipt"]').value=hash;
  const recovery={...f.tx,input:f.tx.data,hash,from:operator};
  const original=f.wallet.provider.request;
  f.wallet.provider.request=async req=>{
    if(req.method==='eth_getTransactionByHash')throw new TypeError('Failed to fetch');
    return original(req);
  };
  const seen=[];
  f.fetch=async(url,options)=>{
    const {id,method}=JSON.parse(options.body);seen.push(method);
    if(method==='eth_chainId')return Response.json({jsonrpc:'2.0',id,result:'0x89'});
    assert.equal(method,'eth_getTransactionByHash');
    return Response.json({jsonrpc:'2.0',id,result:recovery});
  };
  await reopened.lookup.onclick();
  assert.deepEqual(seen,['eth_chainId','eth_getTransactionByHash']);
  assert.equal(reopened.scan.hidden,false);
  assert.equal(reopened.scan.href,'https://polygonscan.com/tx/'+hash);
  assert.equal(f.sent.length,1);
});

for(const stop of ['deadline','refresh','storage'])test('hash lookup discards a late wallet response after '+stop,async t=>{
  const f=await fixture(),ui=f.mount();await reviewAndAgree(ui);
  f.error=Error('unknown result');await ui.send.onclick();
  const reopened=f.mount(),late=Promise.withResolvers();
  reopened.box.querySelector('[data-v="receipt"]').value=hash;
  f.wallet.provider.request=()=>late.promise;
  let external=0;
  f.fetch=async()=>{external++;throw Error('unexpected request');};
  mockClock(t);
  const pending=reopened.lookup.onclick();
  await flushRead();
  if(stop==='deadline')t.mock.timers.tick(15001);
  else if(stop==='refresh')f.listeners['aegora:refresh']();
  else{
    f.store.setItem([...f.records.keys()][0],e.id('different transaction'));
    f.listeners.storage({key:null});
  }
  await pending;
  assert.equal(reopened.lookup.disabled,false);
  if(stop==='deadline')late.reject(TypeError('Failed to fetch'));
  else late.resolve({...f.tx,input:f.tx.data,hash,from:operator});
  await flushRead();
  assert.deepEqual([...f.records.values()],[stop==='storage'?e.id('different transaction'):'pending']);
  assert.ok(reopened.review.hidden && reopened.send.disabled);
  assert.equal(f.sent.length,1);
  assert.equal(external,0);
});

// Run these with the repository's test-admin-v2.mjs fixture. No network or real wallet.
const flushRead=()=>new Promise(resolve=>setImmediate(resolve));
function mockClock(t){
  t.mock.timers.enable({apis:['setTimeout','Date']});
  t.mock.method(AbortSignal,'timeout',ms=>{
    const controller=new AbortController();
    setTimeout(()=>controller.abort(new DOMException('timed out','TimeoutError')),ms);
    return controller.signal;
  });
}
function pendingProbe(f){
  f.reviewRead=async (p,step)=>{
    step('wallet','조회 시작');step('pending');
    let value;
    try{value=await p.request({method:'eth_getTransactionCount',params:[operator,'pending']});}
    catch(error){throw new ReviewReadFailed('eth_getTransactionCount',error);}
    assert.equal(value,nonce);
  };
}

for(const delay of [4000,10500])test('backup Polygon node responds within the pending stage after a '+delay+'ms wallet delay',async t=>{
  const f=await fixture('deploy',{mode:'custody-only'}),ui=f.mount(),seen=[];
  pendingProbe(f);
  mockClock(t);
  if(delay===10500){
    const mocked=AbortSignal.timeout;
    globalThis.AbortSignal.timeout=undefined;
    t.after(()=>{globalThis.AbortSignal.timeout=mocked;});
  }
  const request=f.wallet.provider.request;
  f.wallet.provider.request=async req=>{
    if(req.method!=='eth_getTransactionCount')return request(req);
    await new Promise(resolve=>setTimeout(resolve,delay));
    throw TypeError('Failed to fetch');
  };
  f.fetch=async(url,options)=>{
    const {id,method}=JSON.parse(options.body||'{}');
    seen.push([Date.now(),url,method]);
    if(url.includes('publicnode'))return new Promise((_,reject)=>
      options.signal.addEventListener('abort',()=>reject(options.signal.reason)));
    return Response.json({jsonrpc:'2.0',id,result:method==='eth_chainId'?'0x89':nonce});
  };
  const cycle=ui.review.onclick();
  await flushRead();
  for(let i=0;i<65;i++){t.mock.timers.tick(250);await flushRead();}
  await cycle;
  assert.ok(seen.some(([time,url,method])=>time<15000&&url.includes('drpc')&&method==='eth_getTransactionCount'),
    JSON.stringify(seen));
  assert.match(ui['[role=status]'].textContent,/검토 완료/);
  assert.equal(ui.details.hidden,false);
  assert.equal(f.sent.length,0);
  assert.ok(ui.send.disabled);
});

test('a wallet read rejected after timeout cannot start fallback while a new review is active',async t=>{
  const f=await fixture('deploy',{mode:'custody-only'}),ui=f.mount(),late=Promise.withResolvers();
  pendingProbe(f);
  mockClock(t);
  const request=f.wallet.provider.request;
  f.wallet.provider.request=async req=>req.method==='eth_getTransactionCount'?late.promise:request(req);
  let calls=0;
  f.fetch=async()=>{calls++;throw Error('stale request');};
  const cycle=ui.review.onclick();
  await flushRead();t.mock.timers.tick(15000);await cycle;
  assert.match(ui['[role=status]'].textContent,/응답이 늦어/);
  const next=Promise.withResolvers();
  f.wallet.provider.request=async req=>req.method==='eth_getTransactionCount'?next.promise:request(req);
  const retry=ui.review.onclick();
  await flushRead();late.reject(TypeError('Failed to fetch'));await flushRead();
  next.resolve(nonce);await retry;
  assert.equal(calls,0);
  assert.match(ui['[role=status]'].textContent,/검토 완료/);
  assert.equal(f.sent.length,0);
  assert.ok(ui.send.disabled);
});

test('refresh aborts an in-flight public read before starting another node or a server estimate',async()=>{
  const f=await fixture('deploy',{mode:'custody-only'}),ui=f.mount();
  pendingProbe(f);
  f.wallet.provider.request=async()=>{throw TypeError('Failed to fetch');};
  const started=Promise.withResolvers(),seen=[];
  f.fetch=async(url,{signal})=>{
    seen.push(url);started.resolve(signal);
    return new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason)));
  };
  const cycle=ui.review.onclick(),signal=await started.promise;
  f.listeners['aegora:refresh']();
  assert.ok(signal.aborted);
  await cycle;
  assert.deepEqual(seen,['https://polygon-bor-rpc.publicnode.com']);
  assert.ok(ui.send.disabled && ui.details.hidden);
  assert.equal(f.sent.length,0);
});

test('an explicit 4100 refusal wins over Network Error without public or estimate requests',async()=>{
  const f=await fixture('deploy',{mode:'custody-only'}),ui=f.mount();
  pendingProbe(f);
  const request=f.wallet.provider.request;
  let calls=0;
  f.fetch=async(_,options)=>{
    calls++;
    const {id,method}=JSON.parse(options.body||'{}');
    return Response.json({jsonrpc:'2.0',id,result:method==='eth_chainId'?'0x89':nonce});
  };
  for(const extra of [{code:4100},{code:'4100'},{code:'ACTION_REJECTED'},{info:{error:{code:4100}}}]){
    f.wallet.provider.request=async req=>{
      if(req.method==='eth_getTransactionCount')throw Object.assign(Error('Network Error'),extra);
      return request(req);
    };
    await ui.review.onclick();
    assert.equal(calls,0,JSON.stringify(extra)+' must not use HTTP');
    assert.match(ui['[role=status]'].textContent,/거절/);
    assert.ok(ui.details.hidden&&ui.send.disabled);
    assert.equal(f.sent.length,0);
  }
});

test('confirmed V2 receipt remains separate from the next single, zero-value ILO creation',async()=>{
  const f=await fixture('deploy',{},true);
  const prior=['aegora.admin.v2',137,'deploy',verifiedV2.sale.toLowerCase(),verifiedV2.hash,3].join('.');
  f.records.set(prior,verifiedV2.deploymentTx);
  const ui=f.mount();
  await reviewAndAgree(ui);
  assert.ok(ui.summary);
  assert.equal(f.sent.length,0);
  assert.match(ui.send.textContent,/신규 ILO 계약 배포/);
  await Promise.all([ui.send.onclick(),ui.send.onclick()]);
  assert.equal(f.sent.length,1);
  assert.equal(f.calls,2);
  const [tx]=f.sent;
  assert.equal(tx.data,approvedILO.init);
  assert.equal(tx.value,'0x0');
  assert.equal(tx.nonce,'0x4');
  assert.equal(tx.chainId,'0x89');
  assert.ok(!('to' in tx));
  assert.equal(f.records.get(prior),verifiedV2.deploymentTx);
  assert.equal(f.records.size,2);
  assert.ok(f.mount().review.hidden);
});

test('rechecking an ILO never permits V2 creation bytes, an elevated quote or a changed nonce',async()=>{
  for(const scenario of ['v2','gas','nonce','value','recipient']){
    const f=await fixture('deploy',{},true),ui=f.mount();
    await reviewAndAgree(ui);
    if(scenario==='gas')f.price++;
    if(scenario==='v2')f.tx.data=verifiedV2.init;
    if(scenario==='nonce')f.tx.nonce='0x5';
    if(scenario==='value')f.tx.value='0x1';
    if(scenario==='recipient')f.tx.to=other;
    await ui.send.onclick();
    assert.equal(f.sent.length,0,scenario);
    assert.ok(ui.details.hidden && ui.send.disabled && !ui.confirm.checked);
  }
});

test('ILO long review allows many bounded reads but times out before an unresponsive signature recheck',async t=>{
  const f=await fixture('deploy',{},true),ui=f.mount();
  t.mock.timers.enable({apis:['setTimeout','Date']});
  f.onRead=async step=>{
    for(let i=0;i<7;i++){step('contract');t.mock.timers.tick(10000);}
  };
  await reviewAndAgree(ui);
  f.onRead=async step=>{
    for(let i=0;i<10;i++){step('contract');t.mock.timers.tick(10000);}
    step('contract');t.mock.timers.tick(5001);
  };
  await ui.send.onclick();
  assert.ok(ui.details.hidden && ui.send.disabled);
  assert.equal(f.sent.length,0);
});

test('both Polygon receipts survive a fresh browser and never present repeat creation or opening',async()=>{
  const f=await fixture('confirmed',{},true);
  const ui=f.mount();
  assert.match(ui.box.markup,/Polygon 신규 ILO · 개시 확정/);
  assert.match(ui.box.markup,/개시 블록 99,919,360/);
  assert.ok(ui.box.markup.includes(confirmedOpening.activationTx));
  assert.doesNotMatch(ui.box.markup,/개시 전|웹 납입 닫힘|별도 검토와 운영 지갑 서명/);
  assert.ok(ui.box.markup.includes(approvedILO.deploymentTx));
  for(const k of ['sale','agr','usdr'])assert.ok(ui.box.markup.includes(approvedILO[k]));
  assert.doesNotMatch(ui.box.markup,/<button|data-v="send"|data-v="review"/);
  assert.equal(f.calls,0);assert.deepEqual(f.sent,[]);
  for(const patch of [{chainId:56},{sale:verifiedV2.sale},{nonce:'0x5'},{deploymentTx:verifiedV2.deploymentTx},
    {max:'50000000000'},{usdr:verifiedV2.usdr},{agr:verifiedV2.agr},{hashes:null},{blockHash:e.ZeroHash}]){
    const bad=await fixture('confirmed',patch,true),state=bad.mount();
    assert.match(state['[role=status]'].textContent,/재전송하지 마세요/);
    assert.equal(state.send,undefined);assert.equal(bad.calls,0);
  }
});

test('ambiguous refusal retains the lock, only a known pre-dispatch failure can clear it',async()=>{
  for(const details of [{transactionHash:hash},{data:{hash}},{receipt:{transactionHash:hash}},{message:hash},{info:{transactionHash:hash}}]){
    const f=await fixture(),ui=f.mount();
    await reviewAndAgree(ui);
    f.error=Object.assign(Error('cancelled'),{code:4001},details);
    await ui.send.onclick();assert.deepEqual([...f.records.values()],['pending']);
    assert.equal(f.mount().review.hidden,true);
  }
  const f=await fixture(),ui=f.mount();
  await reviewAndAgree(ui);
  const local=Error('expired');
  f.wallet.notDispatched=err=>err===local;
  f.error=local;
  await ui.send.onclick();
  assert.equal(f.records.size,0);
  assert.match(ui['[role=status]'].textContent,/인증이 만료/);
});
