import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ethers from '../public/evm/ethers.umd.min.js';
import {polygon,polygonSale} from '../site/one-touch/polygon.mjs';
import {saveQuote} from '../site/one-touch/flow.mjs';

const origin='https://aegora-defi.com';
const address=n=>ethers.getAddress('0x'+n.toString(16).padStart(40,'0'));
const owner=address(100),ref=address(101);
const release=polygonSale({sale:address(102),gsAGR:address(103),agrToken:address(104),usdrToken:address(105),cap:'200000000000'});
const base=new URL('../site/one-touch/',import.meta.url);
const dataModule=source=>'data:text/javascript;base64,'+Buffer.from(source).toString('base64');

// Explicit test-only release: the production module remains null. Everything
// else (including the real entry event handlers) runs from the source under test.
const fakePolygon=dataModule(`export * from '${new URL('polygon.mjs',base)}';
export const polygonRoute=${JSON.stringify(release)};`);
const entry=(await readFile(new URL('entry.mjs',base),'utf8')).replace(/from '(\.\/[^']+)'/g,
  (_,path)=>"from '"+(path==='./polygon.mjs'?fakePolygon:new URL(path,base))+"'");
const html=await readFile(new URL('index.html',base),'utf8');

test('V1 manual amounts reject fractions and stale enabled submits; exact locked orders remain recoverable',async t=>{
  const keys=['window','document','location','ethers','fetch','localStorage','sessionStorage'];
  for(const key of keys){
    const previous=Object.getOwnPropertyDescriptor(globalThis,key);
    t.after(()=>{if(previous)Object.defineProperty(globalThis,key,previous);else delete globalThis[key];});
  }
  const nodes=()=>({value:'',hidden:false,disabled:false,checked:false,textContent:'',children:[],
    attrs:{},setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];},classList:{toggle(){}}});
  function storage(){
    const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
  }
  async function open(n,{locked,draft,signup=false,walletError}={}){
    const els=Object.fromEntries([...html.matchAll(/ id="([^"]+)"/g)].map(([,id])=>[id,nodes()]));
    els.steps.children=[nodes(),nodes(),nodes()];
    els.choices.children=[100,120,300,500].map(v=>({...nodes(),textContent:String(v)}));
    const calls=[],walletCalls=[];
    const wallet={address:owner,chainId:137n,async switchNetwork(...a){
      if(a.length===1)assert.deepEqual(a,[137n]);
      else assert.deepEqual(a,[137n,ref,null]);
    },provider:{request(...a){walletCalls.push(a);throw Error('unexpected wallet request');}}};
    t.after(()=>assert.deepEqual(walletCalls,[]));
    Object.assign(globalThis,{
      window:{AegoraAccount:wallet,addEventListener(){}},document:{getElementById:id=>els[id],querySelector:()=>nodes()},
      location:{origin,href:origin+'/one-touch/?chain=137'+(signup?'&ref='+ref:'&mode=member')},ethers,
      localStorage:storage(),sessionStorage:storage(),
      fetch:async(path,options)=>{
        if(signup && path==='/api/referrals/status')return Response.json({address:owner,chainId:'137',joined:false});
        assert.equal(path,'/api/one-touch');const req=JSON.parse(options.body);calls.push(req);
        if(req.action==='next'){
          if(walletError)return Response.json({sale:release.sale,member:true,ref,order:'0',
            amount:String(BigInt(req.amount)*1000000n),step:'approve',charge:{steps:['approve','subscribe'],ids:['mock-1','mock-2']}});
          return Response.json({error:'pending'},{status:409});
        }
        return Response.json({sale:release.sale,...(signup?{signature:'0x1234'}:{member:true,ref,order:'0'}),min:'100000000',
          max:'50000000000',balance:'50000000000',amount:locked});
      }
    });
    if(draft)saveQuote(owner,release,draft);
    // In the message-only cases, the real wallet error classifier is invoked
    // at the transport seam. Its recovery behavior is tested in test-one-touch.
    const bundleUrl=new URL('bundle.mjs',base).href;
    const mockBundle=walletError?dataModule(`export * from '${bundleUrl}';
      import {walletFailure} from '${bundleUrl}';
      export function sendStep(){walletFailure(${JSON.stringify(walletError)});}`):null;
    await import(dataModule(mockBundle?entry.replace(bundleUrl,mockBundle):entry)+'#case'+n);
    if(signup){
      await els.signup.onsubmit({preventDefault(){}});
      assert.equal(els['ref-fields'].hidden,false);
      await els.signup.onsubmit({preventDefault(){}});
    }else await els['member-start'].onclick();
    assert.equal(els.participate.hidden,false);
    els.agree.checked=true;els.agree.onchange();
    return {els,calls,submit:()=>els.participate.onsubmit({preventDefault(){}})};
  }
  {
    const {els,calls,submit}=await open(1);
    const input=value=>{els.amount.value=value;els.amount.oninput();};
    els.choices.children[1].onclick();
    assert.equal(els.amount.value,'120');assert.equal(els.go.disabled,false);
    assert.equal(els.usdr.textContent,'108');
    for(const bad of ['120.5','120.0','120,5','1e2','0']){
      input(bad);
      assert.equal(els.amount.value,bad);assert.equal(els.go.disabled,true,bad);
      assert.equal(els.usdr.textContent,'—');assert.equal(els.agr.textContent,'—');
      assert.equal(els.amount.attrs['aria-invalid'],'true');
      assert.match(els.status.textContent,/정수/);
      await submit();
    }
    input('121');assert.equal(els.usdr.textContent,'108.9');assert.equal(els.go.disabled,false);
    assert.equal(els.amount.attrs['aria-invalid'],'false');
    // A submit with no intervening input event must not bypass validation.
    els.amount.value='121.5';await submit();
    assert.deepEqual(calls.map(c=>c.action),['review']);
    input('121');await submit();
    assert.equal(calls.at(-1).amount,'121');
  }
  {
    const {els,calls,submit}=await open(2,{draft:'120.5'});
    assert.equal(els.amount.value,'120.5');assert.equal(els.amount.readOnly,false);
    assert.equal(els.go.disabled,true);assert.equal(els.usdr.textContent,'—');
    await submit();assert.equal(calls.length,1);
  }
  {
    const {els,calls,submit}=await open(3,{locked:'120500000'});
    assert.equal(els.amount.value,'120.5');assert.equal(els.amount.readOnly,true);
    assert.equal(els.go.disabled,false);
    assert.equal(els.usdr.textContent,'108.45');
    await submit();assert.equal(calls.at(-1).amount,'120.5');
    els.amount.value='121';els.amount.oninput();assert.equal(els.go.disabled,true);
    await submit();assert.equal(calls.length,2);
  }
  {
    const {els,calls,submit}=await open(4,{signup:true});
    els.amount.value='120.5';els.amount.oninput();
    assert.equal(els.go.disabled,true);assert.equal(els.usdr.textContent,'—');
    await submit();assert.equal(calls.length,1);
    els.amount.value='120';els.amount.oninput();assert.equal(els.go.disabled,false);
    await submit();assert.equal(calls.at(-1).amount,'120');
    assert.equal(calls.at(-1).ref,ref);
    assert.equal(calls.at(-1).signature,'0x1234');
  }
  for(const [i,walletError,message] of [
    [5,{code:'WALLET_TIMEOUT',error:{code:4001}},/원거래를 다시 보내지 마세요/],
    [6,{code:-32002,error:{code:4001}},/대기 중인 요청.*새로 결제하지 마세요/],
    [7,{code:'UNKNOWN_ERROR',error:{code:4001}},/결제를 취소했습니다/]
  ]){
    const {els,calls,submit}=await open(i,{walletError});
    els.choices.children[1].onclick();
    await submit();
    assert.match(els.status.textContent,message);
    assert.equal(els.status.hidden,false);
    assert.equal(els.amount.value,'120');
    assert.equal(els.amount.readOnly,true);
    assert.deepEqual(calls.map(c=>c.action),['review','next']);
    assert.equal(els.go.textContent,'진행 상태 확인 후 이어가기');
  }
  assert.match(html,/id="amount"[^>]+inputmode="numeric"/);
});
