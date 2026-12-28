import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ethers from '../public/evm/ethers.umd.min.js';
import {mount} from '../dist/one-touch/workspace.mjs';
import {polygon} from '../dist/one-touch/polygon.mjs';
import worker from '../worker/access.mjs';

const origin='https://aegora-defi.com';
const owner=ethers.getAddress('0x1111111111111111111111111111111111111111');
const file=path=>readFile(new URL('../dist/'+path,import.meta.url),'utf8');
const noWallet=()=>assert.fail('Read-only navigation must not request a wallet action');
const element=()=>({children:[],value:'',hidden:false,textContent:'',
  setAttribute(){},removeAttribute(){},classList:{toggle(){}},
  after(node){this.next=node;},focus(){}});
function install(t,globals){
  for(const [key,value] of Object.entries(globals)){
    const previous=Object.getOwnPropertyDescriptor(globalThis,key);
    t.after(()=>{if(previous)Object.defineProperty(globalThis,key,previous);else delete globalThis[key];});
    globalThis[key]=value;
  }
}

test('the member workspace carries only the supported locale to the unopened Polygon calculator',async t=>{
  const wallet={address:owner,chainId:137n,switchNetwork:noWallet,provider:{request:noWallet}};
  let localMember=true,joined=true;
  const calls=[];
  install(t,{ethers,window:{AegoraAccount:wallet},
    document:{documentElement:{lang:'ko'},createElement:element},
    fetch:async(path,options)=>{
      assert.equal(path,'/api/referrals/status');assert.equal(options.body,'{}');calls.push(path);
      return Response.json({address:owner,chainId:String(wallet.chainId),joined,localMember,registry:polygon.registry});
    }});
  async function render(lang){
    document.documentElement.lang=lang;
    const fields=new Map(),panel={isConnected:true,
      set innerHTML(html){
        for(const [,key] of html.matchAll(/<[^>]*data-ot="([^"]+)"[^>]*>/g))fields.set(key,element());
      },
      querySelector:selector=>fields.get(selector.match(/"([^"]+)"/)[1]),
      querySelectorAll:()=>[]
    };
    await mount(panel);
    return fields;
  }
  for(const local of [true,false]){
    localMember=local;
    for(const [lang,query] of [['ko','ko'],['zh-Hans','zh'],['ja','ja'],['fr','fr'],['ru','ru'],
      ['',''],['en',''],['fr\u200b',''],['ｆｒ','']]){
      const fields=await render(lang);
      assert.equal(fields.get('state').textContent,'지갑 확인 완료');
      assert.equal(fields.get('availability').next.href,
        '/one-touch/?chain=137'+(query?'&lang='+query:'')+'#principal-plan',lang);
      assert.equal(fields.get('check').hidden,true);
    }
  }
  for(const chain of [677n,56n]){
    wallet.chainId=chain;
    assert.equal((await render('fr')).get('availability').next,undefined);
  }
  wallet.chainId=137n;joined=false;
  assert.equal((await render('fr')).get('availability').next,undefined);
  assert.equal(calls.length,21);
});

test('the read-only calculator returns directly to the guarded dashboard in the selected locale',async t=>{
  const html=await file('one-touch/index.html');
  assert.match(html,/<details id="principal-plan" hidden>[\s\S]*?<a\b[^>]*id="principal-dashboard"[^>]*href="\/dashboard\/#one-touch"/);
  const elements=Object.fromEntries([...html.matchAll(/ id="([^"]+)"/g)].map(([,id])=>[id,element()]));
  const values={paid:'120',share:'1',income:'0',epochs:'27',match:'0','reinvest-rate':'0'};
  const fields=Object.fromEntries([...html.matchAll(/data-plan="([^"]+)"/g)].map(([,key])=>[key,{...element(),value:values[key]}]));
  elements['principal-plan'].querySelector=selector=>fields[selector.match(/"([^"]+)"/)[1]];
  elements['principal-plan'].addEventListener=()=>{};
  elements.steps.children=[element(),element(),element()];
  const wallet={switchNetwork:noWallet,provider:{request:noWallet}};
  install(t,{ethers,window:{AegoraAccount:wallet,addEventListener(){}},
    document:{getElementById:id=>elements[id],querySelector:()=>({})},
    location:{origin,href:''},fetch:noWallet});
  let count=0;
  for(const [lang,query] of [['ko','ko'],['zh','zh'],['ja','ja'],['fr','fr'],['ru','ru'],['en',''],['fr\u200b',''],['ｆｒ',''],['','']]){
    const input=new URL('/one-touch/?chain=137#principal-plan',origin);
    if(lang)input.searchParams.set('lang',lang);
    location.href=input.href;
    await import('../dist/one-touch/entry.mjs?preview-navigation='+count++);
    assert.equal(elements['principal-plan'].hidden,false);
    assert.equal(elements['principal-plan'].open,true);
    assert.equal(fields.principal.textContent,'120 USDR');
    assert.equal(fields.agr.textContent,'120 AGR');
    assert.equal(fields.initial.textContent,'120 USDC');
    assert.equal(fields.review.disabled,true);
    assert.equal(elements['principal-dashboard'].href,'/dashboard/'+(query?'?lang='+query:'')+'#one-touch');
    assert.equal(elements['principal-dashboard'].onclick,undefined);
    const gate=await worker.fetch(new Request(origin+elements['principal-dashboard'].href),{ASSETS:{fetch:noWallet}});
    assert.equal(gate.status,303);
    const next=new URL(gate.headers.get('Location'),origin);
    assert.equal(next.pathname,'/membership/');
    assert.equal(next.searchParams.get('next'),'/dashboard/'+(query?'?lang='+query:''));
  }
});
