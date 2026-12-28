import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const file=path=>readFile(new URL('../dist/'+path,import.meta.url),'utf8');
const swapScript=await file('aegora-swap-preview.js');
const accessScript=await file('access.js');

function page(href){
  const location=new URL(href), listeners={}, checks=[], links=[];
  const wallet={async request({method}){
    checks.push(method);
    if(method==='eth_chainId')return '0x38';
    if(method==='eth_accounts')return ['0x1111111111111111111111111111111111111111'];
    assert.fail('preview must not request wallet authorization or a transaction');
  }};
  const root={isConnected:true,querySelector:()=>null};
  const memberContent={hidden:true,inert:true};
  const prompt={querySelector:()=>({})};
  const document={readyState:'complete',documentElement:{
    hasAttribute:name=>['data-access','data-member'].includes(name),
    dataset:{chain:'677',expires:String(Date.now()+60000)}
  },addEventListener(name,action){listeners[name]=action;},getElementById:id=>id==='member-content'?memberContent:prompt};
  const state={original:true};
  const history={state,replaceState(current,_title,next){
    assert.equal(current,state);
    location.href=next;
  }};
  location.replace=target=>links.push(new URL(target,location));
  const window={location,history,ethereum:wallet,addEventListener(){}};
  const ctx=vm.createContext({window,location,history,document,URL,URLSearchParams,
    fetch:async path=>{assert.equal(path,'/auth/logout');return Response.json(true);},setTimeout(){},clearTimeout(){}});
  vm.runInContext(swapScript,ctx);
  vm.runInContext(accessScript,ctx);
  async function click(kind,network){
    const control={dataset:{swapNetwork:network},closest:()=>root};
    await listeners.click({target:{closest:selector=>selector==='[data-swap-'+kind+']'?control:null}});
  }
  return {window,location,memberContent,links,checks,click,render:()=>window.AegoraSwapPreview.render()};
}

test('member swap network and direction survive the full reauthentication return URL',async()=>{
  const t=page('https://example.test/dashboard/?lang=fr&ref=0x1234#swap');
  await t.click('network','bnb');
  await t.click('reverse');
  assert.match(t.render(),/id="swap-network-bnb"[^>]+aria-selected="true"/);
  assert.match(t.render(),/USDR → USDT/);

  await t.window.AegoraAccess.lock();
  assert.equal(t.memberContent.inert,true);
  const [gate]=t.links;
  assert.equal(gate.pathname,'/membership/');
  const next=new URL(gate.searchParams.get('next'),gate);
  assert.equal(next.hash,'#swap');
  assert.equal(next.searchParams.get('lang'),'fr');
  assert.equal(next.searchParams.get('ref'),'0x1234');
  const restored=page(next.href);
  const html=restored.render();
  assert.match(html,/id="swap-network-bnb"[^>]+aria-selected="true"/);
  assert.match(html,/USDR → USDT/);
  assert.match(html,/disabled>스왑 준비 중/);
  assert.doesNotMatch(html,/<input id="swap-amount"[^>]+\bvalue=/);
  assert.deepEqual([...t.checks,...restored.checks],[]);
});

test('unsupported, lookalike or duplicate swap view parameters fall back to Polygon and deposit preview',()=>{
  for(const query of [
    'swapNetwork=bn%CC%81b&swapDirection=redeem%E2%80%8B',
    'swapNetwork=%EF%BD%82%EF%BD%8E%EF%BD%82&swapDirection=REDEEM',
    'swapNetwork=bnb&swapNetwork=bot&swapDirection=redeem&swapDirection=deposit'
  ]){
    const t=page('https://example.test/dashboard/?'+query+'#swap');
    const html=t.render();
    assert.match(html,/id="swap-network-polygon"[^>]+aria-selected="true"/);
    assert.match(html,/USDC → USDR/);
    assert.deepEqual(t.checks,[]);
  }
});
