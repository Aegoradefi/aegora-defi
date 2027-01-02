import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import worker from '../worker/access.mjs';
import {connectPolIlo} from '../site/one-touch/pol-ilo-entry.mjs';
import {polIloRelease} from '../site/one-touch/pol-ilo-chain.mjs';
const site='https://aegora-defi.com',page='/dashboard/pol-ilo/';
test('member document and explicit index require admission and ignore unsigned payment parameters',async()=>{
  for(const path of [page.slice(0,-1),page,page+'index.html']){
    const res=await worker.fetch(new Request(site+path+'?sale=old&amount=1000&ref=bad&chain=677'),{});
    assert.equal(res.status,303);
    const url=new URL(res.headers.get('Location'),site);
    assert.equal(url.pathname,'/membership/');assert.equal(url.searchParams.get('chain'),'137');
    assert.equal(url.searchParams.get('next'),'/dashboard/?chain=137#one-touch');assert.equal(url.searchParams.size,2);
    assert.match(res.headers.get('cache-control'),/no-store/);
  }
  await assert.rejects(readFile(new URL('../dist/dashboard/pol-ilo/index.html',import.meta.url)),{code:'ENOENT'});
  for(const query of ['lang=ja','lang=fr&lang=ru','lang=unknown']){
    const res=await worker.fetch(new Request(site+page+'?'+query),{});
    const url=new URL(res.headers.get('Location'),site);
    assert.equal(url.searchParams.get('lang'),query==='lang=ja'?'ja':null);
    assert.equal(url.searchParams.get('next'),'/dashboard/?chain=137'+(query==='lang=ja'?'&lang=ja':'')+'#one-touch');
  }
});

test('leaving One Touch detaches observers and rejects late session results',async()=>{
  const f=frame(),panel={isConnected:true};
  f.win.location.hash='#one-touch';
  let finish,mounts=0,disconnected=false;
  f.win.MutationObserver=class{observe(){} disconnect(){disconnected=true;}};
  f.win.removeEventListener=(key,fn)=>{assert.equal(f.events[key],fn);delete f.events[key];};
  f.win.AegoraAccess.status=()=>new Promise(resolve=>{finish=resolve;});
  const pending=connectPolIlo(f.win,f.doc,{},()=>({}),()=>{mounts++;},{panel});
  panel.disposeIlo();
  finish(f.auth);await pending;
  assert.equal(disconnected,true);assert.equal(mounts,0);
  assert.deepEqual(f.events,{});assert.equal(f.box.hidden,true);
});

test('the member consent and public terms distinguish this vault, redemption and V2 fees',async()=>{
  const get=path=>readFile(new URL('../dist/'+path,import.meta.url),'utf8');
  for(const file of ['one-touch/workspace.mjs','one-touch/pol-ilo-member.mjs'])
    assert.ok((await get(file)).includes('href="/whitepapers/terms/#polygon-ilo"'));
  const terms=await get('whitepapers/terms/index.html');
  const panel=terms.split('<section id="polygon-ilo">')[1].split('</section>')[0];
  for(const value of ['80,000 USDC','20,000 USDC','100 USDC','108 USDR','20 AGR','12 USDC','1%','5%',
    '상환','가스비','별도 서비스 수수료를 요청하지 않습니다',polIloRelease.activationTx])
    assert.ok(panel.includes(value),value);
  assert.ok(terms.includes('일반 납입 V2 · 배포 완료 · 납입 닫힘'));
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
  connectPolIlo(f.win,f.doc,null,()=>assert.fail());
  assert.equal(f.box.hidden,true);
  assert.match(f.state.textContent,/개시 영수증/);
});

test('the live member link ignores user-supplied activation evidence and uses the pinned release',async()=>{
  const f=frame();let used;
  await connectPolIlo(f.win,f.doc,undefined,(_e,_p,release)=>{used=release;return {};},()=>({dispose(){}}));
  assert.deepEqual(used,polIloRelease);
  assert.equal(used.activationTx,'0x93caba9c4db11528c70ba98e8f5a084e01eb40f8861d331887ff1174ca47f4e7');
  assert.equal(used.chainId,137);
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

test('entry deadline rejects late authorization and allows a fresh read without a reload',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const f=frame(),retry={},find=f.doc.getElementById;
  f.doc.getElementById=id=>id==='pol-ilo-retry'?retry:find(id);
  let finish,mounts=0;
  f.win.AegoraAccess.status=()=>new Promise(resolve=>{finish=resolve;});
  const pending=connectPolIlo(f.win,f.doc,{},()=>({}),()=>{mounts++;return {dispose(){}};});
  t.mock.timers.tick(15000);
  await pending;
  assert.match(f.state.textContent,/접속이 실패했습니다/);
  assert.doesNotMatch(f.state.textContent,/Polygon|폴리곤/);
  assert.equal(retry.hidden,false);
  f.win.AegoraAccess.status=async()=>f.auth;
  retry.onclick();
  await new Promise(resolve=>setImmediate(resolve));
  finish(f.auth);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(mounts,1);
  assert.equal(retry.hidden,true);
});
