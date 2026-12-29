import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import e from '../public/evm/ethers.umd.min.js';
import {operator} from '../site/admin/polygon-v2-review.mjs';

const src=await readFile(new URL('../site/admin/polygon-v2.mjs',import.meta.url),'utf8');
const hash=e.id('mock transaction'),other='0x'+'7'.repeat(40),nonce='0x4';
let serial=0;
// Substitute the pinned release module in memory. No configurable plan or
// transaction source is exposed in the shipped admin UI.
async function fixture(action='activate',patch={}){
  const data=action==='deploy'?'0x60016000':e.id(({activate:'activate()',pause:'pauseDeposits()',
    resume:'resumeDeposits()',finalize:'finalize()'})[action]||'forbidden()').slice(0,10);
  const sale=e.getCreateAddress({from:operator,nonce});
  const plan=action===null?null:Object.freeze({action,chainId:137,mode:'dao',nonce,sale,cap:'200000000000',
    ...(patch.mode==='custody-only'?{}:{dao:'0x'+'8'.repeat(40),governor:'0x'+'9'.repeat(40)}),hash:e.keccak256(data),...patch});
  const f={sent:[],records:new Map(),calls:0,account:operator,network:'0x89',price:2n,
    tx:{from:operator,value:'0x0',chainId:'0x89',nonce,gas:'0x10000',data,...(action==='deploy'?{}:{to:sale})}};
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
    operator,adminPlan:plan,
    window:{localStorage:store,addEventListener:(name,fn)=>{listeners[name]=fn;}},
    navigator:{locks:{request:async(key,opts,fn)=>fn(f.locked?null:{name:key})}},
    document:{createElement:()=>({})},
    async reviewV2(library,p,pinned){
      assert.equal(library,e);assert.equal(provider,p);assert.equal(pinned,plan);
      f.calls++;
      return {...pinned,tx:{...f.tx,gasPrice:e.toQuantity(f.price)},gasWei:65536n*f.price,...f.review};
    }
  };
  const key='__mockOperator'+(++serial);
  const body=src.replace(/^import .*polygon-v2-review\.mjs';$/m,
    'const {operator,adminPlan,reviewV2,window,navigator,document}=globalThis.'+key+';');
  globalThis[key]=mocks;
  const {mountV2Operator}=await import('data:text/javascript;base64,'+Buffer.from(body).toString('base64'));
  delete globalThis[key];
  function mount(){
    const nodes={},box={
      insertAdjacentHTML(_,markup){this.markup=markup;},
      querySelector(selector){
        const name=selector.match(/data-v="(\w+)"/)?.[1]??selector;
        return nodes[name]??={hidden:false,disabled:false,replaceChildren(){},append(){}};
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
  if(policy.mode!=='custody-only' || policy.deploymentTx || !policy.deploymentNonce)return;
  assert.equal(v2Release,null);
  assert.equal(polygonRoute,null);
  assert.equal(plan.action,'deploy');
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
