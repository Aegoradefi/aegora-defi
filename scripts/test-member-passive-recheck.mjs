import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const script=await readFile(new URL('../dist/access.js',import.meta.url),'utf8');
const proof={address:'0x'+'1'.repeat(40),chainId:'677'};
const labels={
  ko:['지갑 연결을 확인하고 있습니다.','서버 인증','새 서명 없이'],
  fr:['Vérification du portefeuille…','serveur','sans nouvelle signature'],
  ja:['ウォレットの接続を確認しています。','サーバー','新しい署名なし'],
  ru:['Проверяем подключение кошелька…','сервер','без новой подписи'],
  zh:['正在确认钱包连接…','服务器','无需重新签名']
};
function fixture({path='/dashboard/?lang=ko#reward',lang='ko',expected='ko',preview=true}={}){
  const location=new URL(path,'https://example.test');
  const window=new EventTarget(),document=new EventTarget(),calls=[],timers=new Map();
  const content={hidden:true,inert:true},link={hidden:false,inert:false},status={textContent:labels[expected][0]};
  const prompt={querySelector:s=>s==='a'?link:s.includes('status')?status:null};
  const root={lang,dataset:{account:proof.address,chain:proof.chainId,expires:String(Date.now()+180000)},
    hasAttribute:k=>['data-access','data-member'].includes(k)};
  const state={reply:()=>Response.json(proof),redirect:null,resumes:0,memberReturns:0};
  window.addEventListener('aegora:member-resumed',()=>{state.memberReturns++;});
  Object.assign(document,{documentElement:root,readyState:'complete',hidden:false,
    getElementById:id=>id==='member-content'?content:prompt});
  if(preview)window.AegoraPreviewLocale={translate:s=>s};
  const fetch=async path=>{
    calls.push(path);
    if(path==='/auth/status')return state.reply();
    assert.equal(path,'/auth/logout','no challenge, verify or transaction request');
    return Response.json(true);
  };
  vm.runInNewContext(script,{window,document,fetch,URLSearchParams,Event,
    location:{pathname:location.pathname,search:location.search,hash:location.hash,replace:url=>state.redirect=url},
    setTimeout:(fn,ms)=>{timers.set(ms,fn);return ms;},clearTimeout:id=>timers.delete(id)});
  const access=window.AegoraAccess;
  window.AegoraAccount={resumeAccess:async()=>{state.resumes++;access.ready(proof);}};
  return {window,document,calls,timers,content,prompt,link,status,state,access,location,expected};
}
const settle=()=>new Promise(resolve=>setImmediate(resolve));
function visibility(t,hidden){
  t.document.hidden=hidden;
  t.document.dispatchEvent(new Event('visibilitychange'));
}
function pending(){
  let resolve;
  return {promise:new Promise(r=>{resolve=r;}),resolve};
}
function assertPassive(t){
  assert.equal(t.prompt.hidden,false);
  assert.equal(t.content.hidden,true);
  assert.equal(t.content.inert,true);
  assert.equal(t.link.hidden,true);
  assert.equal(t.link.inert,true);
  const [,server,noSign]=labels[t.expected];
  assert.ok(t.status.textContent.includes(server),t.status.textContent);
  assert.ok(t.status.textContent.includes(noSign),t.status.textContent);
}
function assertWallet(t){
  assert.equal(t.status.textContent,labels[t.expected][0]);
  assert.equal(t.link.hidden,false);
  assert.equal(t.link.inert,false);
}
test('mobile return: status outage explains automatic recheck without offering a new signature',async()=>{
  const t=fixture();assertWallet(t);
  t.access.ready(proof);assert.equal(t.content.hidden,false);
  visibility(t,true);assertPassive(t);
  const first=pending();t.state.reply=()=>first.promise;
  visibility(t,false);assertPassive(t);
  first.resolve(Response.json({}, {status:503}));await settle();
  assertPassive(t);assert.match(t.status.textContent,/지연/);
  t.access.ready(proof);assert.equal(t.content.hidden,true);
  assert.equal(t.state.resumes,0);
  assert.equal(t.state.memberReturns,0);
  assert.equal(t.state.redirect,null);
  t.state.reply=()=>Response.json(proof);
  await t.timers.get(3000)();
  assertWallet(t);assert.equal(t.prompt.hidden,true);assert.deepEqual(t.content,{hidden:false,inert:false});
  assert.equal(t.state.redirect,null);
  assert.equal(t.state.memberReturns,1);
  assert.deepEqual(t.calls,['/auth/status','/auth/status']);
});

test('localized server notice survives route parameters and restores wallet action after server success',async()=>{
  for(const [path,lang,expected,preview] of [
    ['/dashboard/?lang=ko#reward','ko','ko',true],
    ['/dashboard/?lang=fr#reward','fr','fr',true],
    ['/dashboard/?ref=0x1234#reward','zh-Hans','zh',true],
    ['/dashboard/?lang=%E2%80%8Bfr#reward','ja','ja',true],
    ['/dashboard/?lang=%EF%BD%86%EF%BD%92#reward','ru','ru',true],
    ['/fr/ilo/?lang=ko&ref=0x1234#terms','fr','fr',false],
    ['/settlement/?lang=ru#history','ko','ru',false],
    ['/settlement/?lang=constructor#history','ko','ko',false]
  ]){
    const t=fixture({path,lang,expected,preview});
    const original=t.link.href;
    t.access.ready(proof);
    t.state.reply=()=>Response.json({}, {status:503});visibility(t,false);await settle();
    assertPassive(t);assert.equal(t.link.href,original);
    const gate=new URL(t.link.href,t.location);
    assert.equal(gate.searchParams.get('next'),t.location.pathname+t.location.search+t.location.hash);
    if(t.location.searchParams.has('ref'))assert.equal(gate.searchParams.get('ref'),'0x1234');
    // Server recovered, but wallet is absent. A user must still be able to reconnect.
    t.state.reply=()=>Response.json(proof);
    t.window.AegoraAccount.resumeAccess=async()=>{};
    await t.timers.get(3000)();
    assertWallet(t);assert.equal(t.content.hidden,true);assert.equal(t.prompt.hidden,false);
    assert.deepEqual(t.calls,['/auth/status','/auth/status']);
  }
});

test('wallet not ready after a successful server check keeps the original reconnect prompt',async()=>{
  const t=fixture();t.access.ready(proof);
  t.window.AegoraAccount.resumeAccess=async()=>{throw Object.assign(Error('empty account'),{code:'WALLET_NOT_READY'});};
  visibility(t,false);await settle();
  assertWallet(t);assert.equal(t.content.inert,true);assert.equal(t.prompt.hidden,false);
  assert.equal(t.state.redirect,null);assert.ok(t.timers.has(500));
  t.window.AegoraAccount.resumeAccess=async()=>t.access.ready(proof);
  await t.timers.get(500)();assert.equal(t.content.hidden,false);assertWallet(t);
});

test('authorization denial, changed identity and expiry retain the membership gate',async()=>{
  for(const reply of [()=>Response.json({}, {status:401}),()=>Response.json({}, {status:403}),
    ()=>Response.json({...proof,chainId:'137'}),null]){
    const t=fixture();t.access.ready(proof);
    if(reply){t.state.reply=reply;visibility(t,false);await settle();}
    else {const expiry=[...t.timers.values()][0];await expiry();}
    assertWallet(t);assert.equal(t.content.inert,true);assert.equal(t.state.redirect,t.link.href);
    assert.equal(t.state.memberReturns,0);
    assert.deepEqual(t.calls,reply?['/auth/status','/auth/logout']:['/auth/logout']);
  }
});

test('stale status failure cannot overwrite a newer mobile return',async()=>{
  const t=fixture();t.access.ready(proof);const first=pending();
  t.state.reply=()=>first.promise;visibility(t,false);assertPassive(t);
  visibility(t,true);visibility(t,false);
  t.state.reply=()=>Response.json(proof);first.resolve(Response.json({}, {status:503}));
  await settle();assertWallet(t);assert.equal(t.content.inert,false);assert.equal(t.prompt.hidden,true);
  assert.equal(t.state.redirect,null);assert.equal(t.state.resumes,1);
  assert.deepEqual(t.calls,['/auth/status','/auth/status']);
});

test('network rejection and expiry during a pending status request do not reopen the page',async()=>{
  const t=fixture();t.access.ready(proof);
  t.state.reply=()=>Promise.reject(Error('offline'));
  visibility(t,false);await settle();
  assertPassive(t);assert.match(t.status.textContent,/새로고침/);
  const first=pending();t.state.reply=()=>first.promise;
  const retry=t.timers.get(3000)();
  const expiry=[...t.timers.values()][0];await expiry();
  first.resolve(Response.json(proof));await retry;
  assertWallet(t);assert.equal(t.content.inert,true);assert.equal(t.state.redirect,t.link.href);
  assert.equal(t.state.resumes,0);
  assert.deepEqual(t.calls,['/auth/status','/auth/status','/auth/logout']);
});

test('account stylesheet cannot override the hidden reconnect link',async()=>{
  const css=await readFile(new URL('../dist/account.css',import.meta.url),'utf8');
  assert.match(css,/#member-connection a\[hidden\]\s*\{\s*display:none\s*!important;/);
});
