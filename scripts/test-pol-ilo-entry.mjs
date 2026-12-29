import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import worker from '../worker/access.mjs';
import {connectPolIlo} from '../site/one-touch/pol-ilo-entry.mjs';
import {polIloRelease} from '../site/one-touch/pol-ilo-chain.mjs';
const site='https://aegora-defi.com',page='/dashboard/pol-ilo/';
test('member document and explicit index require admission and ignore unsigned payment parameters',async()=>{
  for(const path of [page,page+'index.html']){
    const res=await worker.fetch(new Request(site+path+'?sale=old&amount=1000&ref=bad&chain=677'),{});
    assert.equal(res.status,303);
    const url=new URL(res.headers.get('Location'),site);
    assert.equal(url.pathname,'/membership/');assert.equal(url.searchParams.get('chain'),'137');
    assert.equal(url.searchParams.get('next'),page+'?chain=137');assert.equal(url.searchParams.size,2);
    assert.match(res.headers.get('cache-control'),/no-store/);
  }
  const html=await readFile(new URL('../dist/dashboard/pol-ilo/index.html',import.meta.url),'utf8');
  assert.match(html,/pol-ilo-entry\.mjs/);
  assert.doesNotMatch(html,/gsAGR|connect-v2|fee-review|one-touch\/entry\.mjs/);
});

function frame(){
  const data={chain:'137',account:'0x'+'a'.repeat(40),walletReady:'true',expires:String(Date.now()+60000)};
  const auth={address:data.account,chainId:data.chain,expiry:+data.expires};
  const box={replaceChildren(){},hidden:true},state={};
  const events={},provider={request:()=>assert.fail('no wallet prompts')};
  const doc={hidden:false,documentElement:{dataset:data,hasAttribute:k=>k==='data-member'},
    getElementById:n=>n==='pol-ilo-member'?box:state};
  const win={AegoraAccount:{chainId:137n,address:data.account,provider},
    AegoraAccess:{status:async()=>auth},location:{search:'?activationTx=bogus'},
    MutationObserver:class{constructor(fn){events.observe=fn;}observe(){}},
    addEventListener(key,fn){events[key]=fn;}};
  return {data,box,state,auth,doc,win,events};
}

test('deployment cannot release member payments, including on an explicit link',()=>{
  const f=frame();
  assert.equal(polIloRelease,null);
  connectPolIlo(f.win,f.doc,undefined,()=>assert.fail());
  assert.equal(f.box.hidden,true);
  assert.match(f.state.textContent,/개시 영수증/);
});

test('session and wallet must agree before mount and on every user operation',async()=>{
  for(const change of ['wrongChain','expiry','provider','hidden','account','access','valid']){
    const f=frame();let mounted,disposed=false;
    if(change==='wrongChain')f.win.AegoraAccount.chainId=677n;
    if(change==='expiry')f.auth.expiry++;
    if(change==='provider')f.win.AegoraAccount.provider=null;
    if(change==='hidden')f.doc.hidden=true;
    if(change==='account')f.data.account='other';
    if(change==='access')f.auth.address='other';
    await connectPolIlo(f.win,f.doc,{},()=>({}),v=>{mounted=v;return {dispose:()=>{disposed=true;}};});
    if(change!=='valid'){assert.equal(mounted,undefined);continue;}
    assert.equal(await mounted.authorize(),true);
    f.auth.address='other';assert.equal(await mounted.authorize(),false);
    f.events.pagehide();assert.equal(disposed,true);
    f.auth.address=f.data.account;assert.equal(await mounted.authorize(),false);
  }
});

test('a slow auth result cannot remount after logout',async()=>{
  const f=frame();let resolve;
  f.win.AegoraAccess.status=()=>new Promise(ok=>resolve=ok);
  const pending=connectPolIlo(f.win,f.doc,{},()=>assert.fail('stale'));
  f.data.walletReady='false';await f.events.observe();resolve(f.auth);await pending;
  assert.equal(f.box.hidden,true);
});
