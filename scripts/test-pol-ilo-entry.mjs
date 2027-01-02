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

test('the member consent and public terms distinguish this vault, redemption and V2 fees',async()=>{
  const get=path=>readFile(new URL('../dist/'+path,import.meta.url),'utf8');
  for(const file of ['dashboard/pol-ilo/index.html','one-touch/pol-ilo-member.mjs'])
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

test('only the same verified Polygon session resumes a suspended order draft',async()=>{
  for(const change of ['none','account','provider','expiry','chain','pagehide','denied']){
    const f=frame(),mounts=[],wallet=f.win.AegoraAccount;
    const draft='0x'+'8'.repeat(64);
    await connectPolIlo(f.win,f.doc,{},()=>({}),options=>{
      mounts.push(options);
      return {readOrderDraft:()=>draft,dispose(){}};
    });
    f.doc.hidden=true;delete f.data.walletReady;
    await f.events.observe();
    assert.equal(f.box.hidden,true);
    assert.equal(await mounts[0].authorize(),false);
    if(change==='account')wallet.address=f.data.account=f.auth.address='0x'+'b'.repeat(40);
    if(change==='provider')wallet.provider={...wallet.provider};
    if(change==='expiry')f.data.expires=String(++f.auth.expiry);
    if(change==='pagehide')f.events.pagehide();
    if(change==='chain'){
      wallet.chainId=677n;await f.events['aegora:account']();wallet.chainId=137n;
    }
    f.doc.hidden=false;await f.events.observe();
    assert.equal(mounts.length,1);
    f.data.walletReady='true';
    if(change==='denied'){
      f.auth.address='other';await f.events.observe();
      assert.equal(mounts.length,1);f.auth.address=f.data.account;
    }
    await f.events.observe();
    assert.equal(mounts.length,2);
    assert.equal(mounts[1].orderDraft,change==='none'?draft:undefined,change);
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
  assert.equal(retry.hidden,false);
  f.win.AegoraAccess.status=async()=>f.auth;
  retry.onclick();
  await new Promise(resolve=>setImmediate(resolve));
  finish(f.auth);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(mounts,1);
  assert.equal(retry.hidden,true);
});

test('a timed-out return discards the unsubmitted order before retry and ignores the late reply',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const f=frame(),retry={},find=f.doc.getElementById,mounts=[];
  f.doc.getElementById=id=>id==='pol-ilo-retry'?retry:find(id);
  await connectPolIlo(f.win,f.doc,{},()=>({}),options=>{
    mounts.push(options);
    return {readOrderDraft:()=>'0x'+'8'.repeat(64),dispose(){}};
  });
  f.doc.hidden=true;delete f.data.walletReady;
  await f.events.observe();
  f.doc.hidden=false;f.data.walletReady='true';
  const late=Promise.withResolvers();
  f.win.AegoraAccess.status=()=>late.promise;
  const returning=f.events.observe();
  t.mock.timers.tick(15000);
  await returning;
  assert.equal(f.box.hidden,true);
  assert.equal(retry.hidden,false);
  f.win.AegoraAccess.status=async()=>f.auth;
  retry.onclick();
  await new Promise(resolve=>setImmediate(resolve));
  late.resolve(f.auth);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(mounts.length,2);
  assert.equal(mounts[1].orderDraft,undefined);
  assert.equal(retry.hidden,true);
});
