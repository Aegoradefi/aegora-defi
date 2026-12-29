import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const script=await readFile(new URL('../dist/access.js',import.meta.url),'utf8');
const defaultLocation=new URL('https://example.test/dashboard/?lang=ko#reward');
const proof={address:'0x'+'1'.repeat(40),chainId:'677'};

function fixture(location=defaultLocation,AbortSignal){
  const window=new EventTarget(), document=new EventTarget(), calls=[], timers=new Map();
  const content={hidden:true,inert:true}, link={}, prompt={querySelector:()=>link};
  const root={dataset:{account:proof.address,chain:'677',expires:Date.now()+180000},hasAttribute:k=>['data-access','data-member'].includes(k)};
  Object.assign(document,{documentElement:root,readyState:'complete',hidden:false,
    getElementById:id=>id==='member-content'?content:prompt});
  const state={status:200,redirect:null,gate:200,expiry:Date.now()+1800000};
  const fetch=async (path,options)=>{
    calls.push(path);
    if(path==='/auth/verify')return Response.json({...proof,expiry:state.expiry});
    if(path===location.pathname+location.search){
      assert.equal(options.method,'HEAD');
      assert.equal(options.redirect,'manual');
      assert.equal(options.cache,'no-store');
      if(state.gate==='stalled')return new Promise((_,reject)=>{
        options.signal.addEventListener('abort',()=>reject(options.signal.reason),{once:true});
      });
      return new Response(null,{status:state.gate});
    }
    if(path==='/auth/status'){
      if(state.statusReply){const reply=state.statusReply;state.statusReply=null;return reply;}
      return Response.json(proof,{status:state.status});
    }
    return Response.json(true);
  };
  vm.runInNewContext(script,{window,document,fetch,URLSearchParams,AbortSignal,Event,location:{pathname:location.pathname,search:location.search,hash:location.hash,replace:url=>state.redirect=url},
    setTimeout:(fn,ms)=>{timers.set(ms,fn);return ms;},clearTimeout:id=>timers.delete(id)});
  const access=window.AegoraAccess;
  window.AegoraAccount={resumeAccess:async()=>access.ready(proof)};
  return {window,document,calls,timers,content,prompt,link,state,access};
}
const settle=()=>new Promise(resolve=>setImmediate(resolve));

test('member content stays locked during restoration and recovers from temporary session-check failure',async()=>{
  const t=fixture();
  assert.equal(t.content.hidden,true);
  assert.equal(t.link.href,'/membership/?next='+encodeURIComponent('/dashboard/?lang=ko#reward')+'&chain=677');
  t.access.ready(proof);assert.equal(t.content.hidden,false);assert.equal(t.prompt.hidden,true);
  t.window.dispatchEvent(new Event('pagehide'));assert.equal(t.content.inert,true);
  t.state.status=503;t.document.dispatchEvent(new Event('visibilitychange'));await settle();
  t.access.ready(proof);assert.equal(t.content.hidden,true);assert.equal(t.state.redirect,null);
  t.state.status=200;await t.timers.get(3000)();
  assert.equal(t.content.inert,false);assert.equal(t.prompt.hidden,true);
  assert.deepEqual(t.calls,['/auth/status','/auth/status']);
});

test('an expired server session returns to signup with the complete destination',async()=>{
  const t=fixture();t.access.ready(proof);t.state.status=401;
  t.document.dispatchEvent(new Event('visibilitychange'));await settle();
  assert.equal(t.content.hidden,true);
  assert.equal(t.state.redirect,t.link.href);
  assert.deepEqual(t.calls,['/auth/status','/auth/logout']);
});

test('member reconnect links keep invitation fields alongside the full destination',async()=>{
  const address='0x'+'2'.repeat(40);
  for(const key of ['ref','recommId']){
    const destination=new URL('/fr/ilo/?lang=fr&asset=bot-usdt#terms',defaultLocation);
    destination.searchParams.set(key,address);
    destination.searchParams.set('sig','0x1234');
    const t=fixture(destination);
    const expected=destination.pathname+destination.search+destination.hash;
    const assertGate=href=>{
      const gate=new URL(href,destination);
      assert.equal(gate.pathname,'/membership/');
      assert.equal(gate.searchParams.get('next'),expected);
      assert.deepEqual(gate.searchParams.getAll(key),[address]);
      assert.deepEqual(gate.searchParams.getAll('sig'),['0x1234']);
      assert.equal(gate.searchParams.has('asset'),false);
    };
    assertGate(t.link.href);
    t.access.ready(proof);
    await t.access.lock();
    assert.equal(t.content.inert,true);
    assertGate(t.state.redirect);
  }
});

test('a visible member page stays locked throughout a passive server and wallet recheck',async()=>{
  const t=fixture();
  t.access.ready(proof);
  let attempts=0;
  t.window.AegoraAccount.resumeAccess=async()=>{
    if(++attempts===1)throw Object.assign(Error('empty accounts'),{code:'WALLET_NOT_READY'});
    t.access.ready(proof);
  };
  t.document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(t.access.waitingForServer,true);
  assert.equal(t.content.inert,true);
  assert.equal(t.content.hidden,true);
  await settle();
  assert.equal(t.state.redirect,null);
  assert.equal(t.content.hidden,true);
  await t.timers.get(500)();
  assert.equal(t.access.waitingForServer,false);
  assert.equal(t.content.hidden,false);
  assert.equal(t.content.inert,false);
  assert.deepEqual(t.calls,['/auth/status','/auth/status']);
});

test('in-place reconnect checks the original member route and rejects a redirect or outage',async()=>{
  const t=fixture();
  for(const status of [303,503]){
    t.state.gate=status;
    await assert.rejects(t.access.verify(proof),/Membership unavailable/);
    assert.equal(t.content.hidden,true);
  }
  t.state.gate=200;
  assert.deepEqual(await t.access.verify(proof),{...proof,expiry:t.state.expiry});
  assert.deepEqual(t.calls,Array(3).fill(['/auth/verify','/dashboard/?lang=ko']).flat());
  assert.equal(t.content.hidden,true);
  t.access.ready(proof);
  assert.equal(t.content.hidden,false);
});

test('in-place reconnect rejects a different address or chain before replacing the session',async()=>{
  for(const change of [{chainId:'137'},{address:'0x'+'2'.repeat(40)}]){
    const t=fixture();
    await assert.rejects(t.access.verify({...proof,...change}),/Wallet changed/);
    assert.equal(t.content.inert,true);
    assert.deepEqual(t.calls,['/auth/logout']);
  }
});

test('in-place reconnect times out a stalled member route and allows a fresh attempt',async()=>{
  const timeouts=[];
  const t=fixture(defaultLocation,{timeout(ms){
    const controller=new AbortController();
    timeouts.push({ms,controller});
    return controller.signal;
  }});
  t.state.gate='stalled';
  const result=t.access.verify(proof).catch(error=>error);
  await settle();
  assert.deepEqual(timeouts.map(({ms})=>ms),[15000,15000]);
  timeouts[1].controller.abort(new DOMException('Timed out','TimeoutError'));
  assert.equal((await result).name,'TimeoutError');
  assert.equal(t.content.inert,true);
  assert.equal(t.state.redirect,null);
  assert.equal(t.link.href,'/membership/?next='+encodeURIComponent('/dashboard/?lang=ko#reward')+'&chain=677');

  t.state.gate=200;
  await t.access.verify(proof);
  t.access.ready(proof);
  assert.equal(t.content.inert,false);
  assert.deepEqual(t.calls,Array(2).fill(['/auth/verify','/dashboard/?lang=ko']).flat());
});

test('only an admitted reconnect replaces the old page expiry and logout timer',async()=>{
  const t=fixture();
  const [original]=t.timers.keys();
  const root=t.document.documentElement;
  const previous=root.dataset.expires;
  t.state.gate=503;
  await assert.rejects(t.access.verify(proof));
  assert.equal(root.dataset.expires,previous);
  assert.deepEqual([...t.timers.keys()],[original]);
  t.state.gate=200;
  const start=Date.now();
  await t.access.verify(proof);
  assert.equal(Number(root.dataset.expires),t.state.expiry);
  assert.equal(t.timers.has(original),false);
  assert.equal(t.timers.size,1);
  const [delay]=t.timers.keys();
  assert.ok(delay>=t.state.expiry-Date.now() && delay<=t.state.expiry-start);
  t.access.ready(proof);
  assert.equal(t.content.hidden,false);
  await t.timers.get(delay)();
  assert.equal(t.content.inert,true);
  assert.equal(t.state.redirect,t.link.href);
  assert.equal(t.calls.filter(path=>path==='/auth/logout').length,1);
});

function deferred(){
  let resolve;
  const promise=new Promise(r=>{resolve=r;});
  return {promise,resolve};
}
function visibility(t,hidden){
  t.document.hidden=hidden;
  t.document.dispatchEvent(new Event('visibilitychange'));
}
function restoredPage(t){
  t.window.dispatchEvent(Object.assign(new Event('pageshow'),{persisted:true}));
}

test('a second mobile return cannot reopen a member page with the first server response',async()=>{
  const t=fixture();t.access.ready(proof);
  let resumes=0;
  t.window.AegoraAccount.resumeAccess=async()=>{resumes++;t.access.ready(proof);};
  const first=deferred();t.state.statusReply=first.promise;
  visibility(t,false);
  assert.deepEqual(t.calls,['/auth/status']);
  assert.equal(t.content.hidden,true);
  visibility(t,true);
  visibility(t,false);
  t.state.status=401; // The cookie is no longer admitted on the latest return.
  first.resolve(Response.json(proof));
  await settle();
  assert.equal(resumes,0,'discard the server result from before the second return');
  assert.equal(t.content.hidden,true);
  assert.equal(t.content.inert,true);
  assert.equal(t.state.redirect,t.link.href);
  assert.deepEqual(t.calls,['/auth/status','/auth/status','/auth/logout']);
});

test('an outstanding wallet check stays locked through pagehide and restores the latest return',async()=>{
  const t=fixture();t.access.ready(proof);
  const first=deferred();
  let resumes=0,staleUnlocked=false;
  t.window.AegoraAccount.resumeAccess=async()=>{
    if(++resumes===1)await first.promise;
    t.access.ready(proof);
    if(resumes===1)staleUnlocked=!t.content.hidden;
  };
  visibility(t,false);await settle();
  assert.equal(resumes,1);
  t.window.dispatchEvent(new Event('pagehide'));
  restoredPage(t);
  visibility(t,false); // duplicate browser event for the same return
  first.resolve();await settle();
  assert.equal(staleUnlocked,false,'a pre-pagehide wallet result must not unlock');
  assert.equal(resumes,2);
  assert.deepEqual(t.calls,['/auth/status','/auth/status']);
  assert.equal(t.state.redirect,null);
  assert.equal(t.content.hidden,false);
  assert.equal(t.content.inert,false);
  assert.equal(t.access.waitingForServer,false);
});

test('a delayed wallet response does not unlock a background member page before foreground recheck',async()=>{
  const t=fixture();t.access.ready(proof);
  const first=deferred();
  let resumes=0;
  t.window.AegoraAccount.resumeAccess=async()=>{
    if(++resumes===1)await first.promise;
    t.access.ready(proof);
  };
  visibility(t,false);await settle();
  visibility(t,true);
  first.resolve();await settle();
  assert.equal(t.content.hidden,true);
  assert.equal(t.content.inert,true);
  assert.equal(t.access.waitingForServer,true);
  assert.deepEqual(t.calls,['/auth/status']);
  visibility(t,false);await settle();
  assert.equal(t.content.hidden,false);
  assert.equal(t.content.inert,false);
  assert.equal(resumes,2);
});

test('an old refusal cannot redirect a later valid mobile return',async()=>{
  const t=fixture();t.access.ready(proof);
  const first=deferred();t.state.statusReply=first.promise;
  visibility(t,false);
  visibility(t,true);
  visibility(t,false);
  first.resolve(Response.json({}, {status:401}));
  await settle();
  assert.deepEqual(t.calls,['/auth/status','/auth/status']);
  assert.equal(t.state.redirect,null);
  assert.equal(t.content.hidden,false);
  assert.equal(t.content.inert,false);
});
