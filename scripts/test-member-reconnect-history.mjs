import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';
import {readMembershipStatus} from '../dist/membership/status.mjs';

const origin='https://example.test';
const source=await readFile(new URL('../dist/access.js',import.meta.url),'utf8');
const memberSource=(await readFile(new URL('../dist/membership/member.mjs',import.meta.url),'utf8')).replace(/^import [^;]+;/gm,'');
const address=ethers.getAddress('0x'+'1'.repeat(40));
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function deferred(){
  let resolve;
  const promise=new Promise(r=>{resolve=r;});
  return {promise,resolve};
}
function mount(path,{chain='677'}={}){
  const location=new URL(path,origin);
  const window=new EventTarget(),document=new EventTarget(),calls=[],timers=new Map();
  const content={hidden:true,inert:true},link={},prompt={querySelector:()=>link};
  const proof={address,chainId:chain};
  const root={dataset:{account:address,chain,expires:String(Date.now()+60000)},hasAttribute:k=>['data-access','data-member'].includes(k)};
  const state={reply:null,redirect:null};
  location.replace=url=>state.redirect=url;
  Object.assign(document,{documentElement:root,readyState:'complete',hidden:false,getElementById:id=>id==='member-content'?content:prompt});
  vm.runInNewContext(source,{
    window,document,location,URL,URLSearchParams,AbortSignal,
    fetch:async path=>{
      calls.push(path);
      if(path==='/auth/status')return state.reply??Response.json(proof);
      assert.equal(path,'/auth/logout');
      return Response.json(true);
    },
    setTimeout:(fn,ms)=>{timers.set(ms,fn);return ms;},clearTimeout:id=>timers.delete(id)
  });
  const access=window.AegoraAccess;
  window.AegoraAccount={resumeAccess:async()=>access.ready(proof)};
  return {window,document,location,proof,content,prompt,link,access,state,calls,timers,
    navigate(path,event){
      location.href=new URL(path,location).href;
      window.dispatchEvent(new Event(event));
    },
    gate:()=>new URL(link.href,origin)
  };
}
function assertLocked(m){
  assert.equal(m.content.hidden,true);
  assert.equal(m.content.inert,true);
  assert.equal(m.prompt.hidden,false);
}
function assertRoute(m,path,chain){
  const gate=m.gate();
  assert.equal(gate.pathname,'/membership/');
  assert.equal(gate.searchParams.get('next'),path);
  assert.equal(gate.searchParams.get('chain'),chain);
}

// Mock the membership state after user-initiated authentication. No wallet
// approval/signature is requested: switchNetwork is a test double.
async function memberReturn(gate,chain){
  const location=new URL(gate),window=new EventTarget(),nodes=new Map(),switches=[],calls=[];
  const choices=[137,677,56].map(id=>({dataset:{signupChain:String(id)},setAttribute(k,v){this[k]=v;}}));
  const el=id=>{
    if(!nodes.has(id))nodes.set(id,{querySelectorAll:()=>id==='gas-networks'?choices:[],replaceChildren(){}});
    return nodes.get(id);
  };
  const account=window.AegoraAccount={address:null,chainId:null,async switchNetwork(id){
    switches.push(id);
    account.address=address;
    account.chainId=id;
    window.dispatchEvent(new Event('aegora:account'));
  }};
  const storage={getItem:()=>null,setItem(){},removeItem(){}};
  vm.runInNewContext(memberSource,{
    window,document:{getElementById:el},URL,location,ethers,AbortSignal,localStorage:storage,sessionStorage:storage,
    readMembershipStatus,refreshGas:async()=>null,setGasInvite(){},fetch:async path=>{
      calls.push(path);
      assert.equal(path,'/api/referrals/status');
      return Response.json({address,chainId:chain,joined:true,localMember:true,compare:false,root:address,registry:null});
    }
  });
  assert.equal(el('enter').hidden,true);
  assert.deepEqual(switches,[]);
  await el('connect-wallet').onclick({stopPropagation(){}});
  await tick();
  assert.deepEqual(switches,[BigInt(chain)]);
  assert.deepEqual(calls,['/api/referrals/status']);
  assert.equal(el('enter').hidden,false);
  return el('enter').href;
}

test('locked dashboard reconnect follows back and forward across staking and reward menus during a pending status check',async()=>{
  for(const [lang,chain] of [['fr','677'],['ja','137']]){
    const root='/dashboard/?lang='+lang;
    const m=mount(root+'#stake',{chain});
    m.access.ready(m.proof);
    const request=deferred();
    m.state.reply=request.promise;
    m.document.dispatchEvent(new Event('visibilitychange'));
    assertLocked(m);
    assertRoute(m,root+'#stake',chain);

    // A same-document history traversal emits popstate, then hashchange.
    m.navigate(root+'#reward','popstate');
    m.window.dispatchEvent(new Event('hashchange'));
    assertRoute(m,root+'#reward',chain);
    assertLocked(m);
    assert.equal(m.link.hidden,true);
    assert.equal(m.link.inert,true);
    assert.deepEqual(m.calls,['/auth/status']);
    assert.equal(await memberReturn(m.gate().href,chain),origin+root+'#reward');

    m.navigate(root+'#stake','popstate');
    m.window.dispatchEvent(new Event('hashchange'));
    assertRoute(m,root+'#stake',chain);
    assertLocked(m);
    request.resolve(Response.json({}, {status:503}));
    await tick();
    assertLocked(m);
    assertRoute(m,root+'#stake',chain);
    assert.equal(m.link.hidden,true);
    assert.deepEqual(m.calls,['/auth/status']);
  }
});

test('same-document query history refreshes the reconnect link without changing invite fields or routing rules',()=>{
  const start=new URL('/dashboard/?lang=ko#stake',origin);
  const m=mount(start.href,{chain:'677'});
  // A same-document history entry may retain the same hash while changing the query.
  // Leave malformed evidence unmodified for the existing downstream validation.
  for(const [lang,key,ref] of [
    ['zh','ref','0x'+'2'.repeat(40)],
    ['ru','recommId','0x'+'3'.repeat(40)+'\u200b'],
    ['ja','ref','０x'+'4'.repeat(40)]
  ]){
    const url=new URL('/dashboard/?chain=137&lang='+lang+'#stake',origin);
    url.searchParams.set(key,ref);
    url.searchParams.set('sig','0x1234');
    m.navigate(url.href,'popstate');
    const gate=m.gate();
    assert.equal(gate.searchParams.get('next'),url.pathname+url.search+url.hash);
    assert.equal(gate.searchParams.get(key),ref);
    assert.equal(gate.searchParams.get('sig'),'0x1234');
    assert.equal(gate.searchParams.has('chain'),false,'explicit chain remains inside next');
    assertLocked(m);
  }
  m.navigate(start.href,'popstate');
  assertRoute(m,start.pathname+start.search+start.hash,'677');
  assert.equal(m.gate().searchParams.has('ref'),false);
  assert.equal(m.gate().searchParams.has('recommId'),false);
  assert.equal(m.gate().searchParams.has('sig'),false);
  assert.deepEqual(m.calls,[]);
});

test('a user hash navigation updates the fallback without exposing or relocking authenticated content',()=>{
  const m=mount('/fr/ilo/?lang=fr&asset=bot-usdt#terms');
  m.navigate('#ilo','hashchange');
  assertRoute(m,'/fr/ilo/?lang=fr&asset=bot-usdt#ilo',null);
  assertLocked(m);
  m.access.ready(m.proof);
  assert.equal(m.content.hidden,false);
  assert.equal(m.content.inert,false);
  assert.equal(m.prompt.hidden,true);
  m.navigate('#terms','hashchange');
  assertRoute(m,'/fr/ilo/?lang=fr&asset=bot-usdt#terms',null);
  assert.equal(m.content.hidden,false);
  assert.equal(m.content.inert,false);
  assert.equal(m.prompt.hidden,true);
  assert.deepEqual(m.calls,[]);
});

test('an actual session refusal still redirects to the latest complete member destination',async()=>{
  const m=mount('/dashboard/?lang=ru#stake');
  m.access.ready(m.proof);
  const request=deferred();
  m.state.reply=request.promise;
  m.document.dispatchEvent(new Event('visibilitychange'));
  m.navigate('#reward','hashchange');
  request.resolve(Response.json({}, {status:401}));
  await tick();
  assertLocked(m);
  assertRoute(m,'/dashboard/?lang=ru#reward','677');
  assert.equal(m.state.redirect,m.link.href);
  assert.deepEqual(m.calls,['/auth/status','/auth/logout']);
});
