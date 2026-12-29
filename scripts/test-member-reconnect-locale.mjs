import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {readMembershipStatus} from '../site/membership/status.mjs';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';

const file=path=>readFile(new URL('../dist/'+path,import.meta.url),'utf8');
const access=await file('access.js');
const member=(await file('membership/member.mjs')).replace(/^import [^;]+;/gm,'');
const origin='https://example.test';
const owner='0x'+'1'.repeat(40),ref='0x'+'2'.repeat(40);
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const denied=()=>assert.fail('No wallet request or transaction should run');

function reconnect(destination){
  const location=new URL(destination,origin);
  const content={hidden:true,inert:true},link={},prompt={querySelector:()=>link};
  const root={dataset:{account:owner,chain:'677',expires:String(Date.now()+60000)},hasAttribute:name=>['data-access','data-member'].includes(name)};
  const document=Object.assign(new EventTarget(),{documentElement:root,readyState:'complete',getElementById:id=>id==='member-content'?content:prompt});
  vm.runInNewContext(access,{window:new EventTarget(),document,location,URL,URLSearchParams,fetch:denied,setTimeout:()=>1,clearTimeout(){}});
  assert.deepEqual(content,{hidden:true,inert:true});
  return new URL(link.href,origin);
}

async function mount(location,{joined=true}={}){
  const nodes=new Map(),window=new EventTarget(),calls=[],switches=[];
  const choices=[137,677,56].map(id=>({dataset:{signupChain:String(id)},setAttribute(key,value){this[key]=value;}}));
  const el=id=>{
    if(!nodes.has(id))nodes.set(id,{querySelectorAll:()=>id==='gas-networks'?choices:[]});
    return nodes.get(id);
  };
  const account=window.AegoraAccount={address:null,chainId:null,provider:{request:denied},
    async switchNetwork(id){
      // Simulate the already authenticated wallet; never request a signature or transaction.
      switches.push(id);account.address=owner;account.chainId=id;
      window.dispatchEvent(new Event('aegora:account'));
    }};
  let replaced;
  location.replace=url=>{replaced=url;};
  const storage={getItem:()=>null,setItem(){},removeItem(){}};
  vm.runInNewContext(member,{window,document:{getElementById:el},location,URL,ethers,AbortSignal,
    localStorage:storage,sessionStorage:storage,readMembershipStatus,refreshGas:async()=>null,setGasInvite(){},
    fetch:async path=>{
      calls.push(path);
      assert.equal(path,'/api/referrals/status');
      return Response.json({address:owner,chainId:String(account.chainId),joined,localMember:joined,compare:false,root:ref,registry:null});
    }});
  assert.equal(el('enter').hidden,true);
  assert.deepEqual(calls,[]);assert.deepEqual(switches,[]);
  return {el,calls,switches,get replaced(){return replaced;},async authenticate(){
    await el('connect-wallet').onclick({stopPropagation(){}});await tick();
  }};
}

const assertion=(anchor,path,locale)=>{
  const url=new URL(anchor.href,origin);
  assert.equal(url.pathname,path);
  assert.deepEqual(url.searchParams.getAll('lang'),locale?[locale]:[]);
  return url;
};

for(const lang of ['ko','zh','ja','fr','ru']){
  test(lang+' original member reconnect keeps the locale on alternate one-touch routes',async()=>{
    const original='/dashboard/?lang='+lang+'#reward';
    const gate=reconnect(original);
    assert.equal(gate.searchParams.get('next'),original);
    assert.equal(gate.searchParams.has('lang'),false); // locale belongs to the nested original destination
    const view=await mount(gate);
    const entry=assertion(view.el('one-touch-link'),'/one-touch/',lang);
    assert.equal(entry.searchParams.get('chain'),'677');
    await view.authenticate();
    assert.deepEqual(view.switches,[677n]);assert.deepEqual(view.calls,['/api/referrals/status']);
    assert.equal(view.el('enter').hidden,false);
    assert.equal(view.el('enter').href,origin+original);
    const alternate=assertion(view.el('one-touch-link'),'/dashboard/',lang);
    assert.equal(alternate.hash,'#one-touch');
    let prevented=false;
    view.el('enter').onclick({button:0,preventDefault(){prevented=true;}});
    assert.equal(prevented,true);assert.equal(view.replaced,origin+original);
  });
}

test('localized ILO path takes precedence over nested query and retains the original invitation',async()=>{
  const original='/fr/ilo/?lang=ru&asset=bot-usdt&ref='+ref+'&sig=0x1234#terms';
  const gate=reconnect(original);
  const view=await mount(gate);
  const entry=assertion(view.el('one-touch-link'),'/one-touch/','fr');
  assert.equal(entry.searchParams.get('chain'),'677');
  assert.deepEqual(entry.searchParams.getAll('ref'),[ref]);
  assert.deepEqual(entry.searchParams.getAll('sig'),['0x1234']);
  await view.authenticate();
  assert.equal(view.el('enter').href,origin+original);
  assert.equal(view.el('enter').hidden,false);
  assert.equal(assertion(view.el('one-touch-link'),'/dashboard/','fr').hash,'#one-touch');
});

test('explicit membership language remains authoritative for alternate routes and never rewrites next',async()=>{
  const original='/dashboard/?lang=fr#stake';
  const gate=reconnect(original);gate.searchParams.set('lang','ja');
  const view=await mount(gate);assertion(view.el('one-touch-link'),'/one-touch/','ja');
  await view.authenticate();
  assert.equal(view.el('enter').href,origin+original);
  assertion(view.el('one-touch-link'),'/dashboard/','ja');
});

test('invalid or unrelated return URLs cannot supply an alternate language',async()=>{
  for(const next of ['/dashboard/?lang=fr\u200b','/dashboard/?lang=ｆｒ','/dashboard/?lang=FR','https://outside.example/fr/ilo/?lang=fr','/unrelated/?lang=fr','/dashboard/']){
    const gate=new URL('/membership/?chain=677',origin);gate.searchParams.set('next',next);
    const view=await mount(gate,{joined:false});
    assertion(view.el('one-touch-link'),'/one-touch/',null);
    assert.equal(view.el('enter').hidden,true);
    assert.deepEqual(view.calls,[]);
  }
});
