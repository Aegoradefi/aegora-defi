import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const script=await readFile(new URL('../dist/access.js',import.meta.url),'utf8');
const location=new URL('https://example.test/dashboard/?lang=ko#reward');
const proof={address:'0x'+'1'.repeat(40),chainId:'677'};

function fixture(){
  const window=new EventTarget(), document=new EventTarget(), calls=[], timers=new Map();
  const content={hidden:true,inert:true}, link={}, prompt={querySelector:()=>link};
  const root={dataset:{account:proof.address,chain:'677',expires:Date.now()+180000},hasAttribute:k=>['data-access','data-member'].includes(k)};
  Object.assign(document,{documentElement:root,readyState:'complete',hidden:false,
    getElementById:id=>id==='member-content'?content:prompt});
  const state={status:200,redirect:null};
  const fetch=async path=>{
    calls.push(path);
    return path==='/auth/status'?Response.json(proof,{status:state.status}):Response.json(true);
  };
  vm.runInNewContext(script,{window,document,fetch,location:{pathname:location.pathname,search:location.search,hash:location.hash,replace:url=>state.redirect=url},
    setTimeout:(fn,ms)=>{timers.set(ms,fn);return ms;},clearTimeout:id=>timers.delete(id)});
  const access=window.AegoraAccess;
  window.AegoraAccount={resumeAccess:async()=>access.ready(proof)};
  return {window,document,calls,timers,content,prompt,link,state,access};
}
const settle=()=>new Promise(resolve=>setImmediate(resolve));

test('member content stays locked during restoration and recovers from temporary session-check failure',async()=>{
  const t=fixture();
  assert.equal(t.content.hidden,true);
  assert.equal(t.link.href,'/membership/?next='+encodeURIComponent('/dashboard/?lang=ko#reward'));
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
