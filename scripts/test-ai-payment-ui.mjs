import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {webcrypto} from 'node:crypto';
import ethers from '../public/evm/ethers.umd.min.js';

const source=readFileSync(new URL('../dist/ecosystem/ai.js',import.meta.url),'utf8');
const address='0x'+'1'.repeat(40), other='0x'+'4'.repeat(40);
const agr='0x'+'2'.repeat(40), revenueVault='0x'+'3'.repeat(40);
const hash='0x'+'a'.repeat(64);
const key='aegora.ai.tx:'+agr+':'+revenueVault+':'+address;
const fee={usdCents:10,agrUnits:8333333,agrPriceCents:1200};
const payment={agr,revenueVault,units:'8333333',priceMicros:'12000000'};
function fixture({store=new Map(),who=address,send=async()=>hash,confirm=()=>false,
  consent=()=>true,receipt=()=>({ok:true,body:{remaining:'1'}}),write=()=>true}={}){
  const nodes=new Map(), documentEvents={}, windowEvents={}, transfers=[], verifications=[], confirms=[];
  function get(id){
    if(!nodes.has(id))nodes.set(id,{value:'',textContent:'',isConnected:true,disabled:false,
      setAttribute(){},replaceChildren(){}});
    return nodes.get(id);
  }
  const localStorage={getItem:k=>store.get(k)??null,setItem(k,v){
    if(!write(k,v))throw Error('storage unavailable');
    store.set(k,v);
  }};
  const wallet={address:who,chainId:677n,provider:{async request(req){
    if(req.method==='eth_chainId')return '0x2a5';
    if(req.method==='eth_accounts')return [wallet.address];
    assert.equal(req.method,'eth_sendTransaction');
    transfers.push(req.params[0]);return send(req);
  }}};
  const window={AegoraAccount:wallet,AegoraGasFees:{consent,track(){}},
    addEventListener:(name,fn)=>windowEvents[name]=fn,
    confirm(message){confirms.push(message);return confirm(message);}};
  const document={documentElement:{lang:'ko'},getElementById:get,addEventListener:(name,fn)=>documentEvents[name]=fn};
  let remaining='0';
  const context={window,document,ethers,localStorage,sessionStorage:localStorage,crypto:webcrypto,
    setTimeout:fn=>{fn();return 0;},async fetch(url,options){
      if(url==='/api/ai/status')return {ok:true,json:async()=>({ready:true,address:wallet.address,remaining,fee,payment,revenueVault})};
      assert.equal(url,'/api/ai/payment');const request=JSON.parse(options.body);verifications.push(request);
      const r=receipt(request);if(r.ok)remaining=r.body.remaining;
      return {ok:r.ok,json:async()=>r.body};
    }};
  vm.runInNewContext(source,context);
  async function flush(){for(let i=0;i<10;i++)await new Promise(resolve=>setImmediate(resolve));}
  return {get,store,transfers,verifications,confirms,wallet,
    async mount(){await window.AegoraAI.mount();await flush();},
    async click(id){documentEvents.click({target:{closest:selector=>selector==='#'+id}});await flush();},
    async changeAccount(who){wallet.address=who;windowEvents['aegora:account']();await flush();}};
}

for(const [name,send] of [
  ['timeout without hash',async()=>{throw Object.assign(Error('wallet timeout'),{code:'WALLET_TIMEOUT'});}],
  ['malformed wallet response',async()=>null],
  ['conflicting rejection and timeout',async()=>{throw Object.assign(Error('timeout'),{code:4001,error:{code:'WALLET_TIMEOUT'}});}]
]){
  test('AI payment blocks a repeat after '+name+' and after reopening the page',async()=>{
    const f=fixture({send});await f.mount();
    assert.equal(f.get('ai-pay').disabled,false);
    await f.click('ai-pay');
    assert.equal(f.transfers.length,1);
    // Reproduce a second tap on the same panel after an uncertain response.
    await f.click('ai-pay');
    assert.equal(f.transfers.length,1);
    assert.equal(f.get('ai-pay').disabled,true);
    assert.match(f.get('ai-status').textContent,/미확정/);
    const fresh=fixture({store:f.store,send});await fresh.mount();
    assert.equal(fresh.get('ai-pay').disabled,true);
    assert.match(fresh.get('ai-status').textContent,/미확정/);
    await fresh.click('ai-pay');assert.equal(fresh.transfers.length,0);
    assert.equal(fresh.verifications.length,0);
  });
}
test('explicit wallet refusal clears the request and a new click can start another attempt',async()=>{
  const f=fixture({send:async()=>{throw Object.assign(Error('reject'),{code:4001});}});
  await f.mount();await f.click('ai-pay');
  assert.equal(f.transfers.length,1);assert.equal(f.get('ai-pay').disabled,false);
  assert.match(f.get('ai-status').textContent,/취소/);
  await f.click('ai-pay');assert.equal(f.transfers.length,2);
});
test('a valid returned hash is checked as before and not re-sent while awaiting confirmation',async()=>{
  const f=fixture({receipt:()=>({ok:false,body:{error:'confirming'}})});
  await f.mount();await f.click('ai-pay');
  assert.equal(f.transfers.length,1);assert.equal(f.get('ai-pay').disabled,true);
  assert.equal(JSON.parse(f.store.get(key)),hash);
  const fresh=fixture({store:f.store});await fresh.mount();
  assert.equal(fresh.transfers.length,0);
  assert.deepEqual(fresh.verifications,[{hash,address}]);
  assert.equal(fresh.get('ai-pay').disabled,true);
});
test('no-hash recovery requires an explicit wallet check and never sends a transaction itself',async()=>{
  let approved=false;
  const f=fixture({send:async()=>null,confirm:()=>approved});
  await f.mount();await f.click('ai-pay');
  await f.click('ai-refresh');
  assert.equal(f.get('ai-pay').disabled,true);
  assert.equal(f.get('ai-retry-payment').hidden,false);
  await f.click('ai-retry-payment');
  assert.equal(f.confirms.length,1);assert.match(f.confirms[0],/대기 중인 승인·거래가 없는/);
  assert.equal(f.get('ai-pay').disabled,true);assert.equal(f.transfers.length,1);
  approved=true;await f.click('ai-retry-payment');
  assert.equal(f.get('ai-pay').disabled,false);assert.equal(f.get('ai-retry-payment').hidden,true);
  assert.equal(f.transfers.length,1);assert.equal(f.verifications.length,0);
  await f.click('ai-pay');assert.equal(f.transfers.length,2);
});
test('a no-hash record is wallet-scoped and a verified manually entered receipt does not automatically erase it',async()=>{
  const f=fixture({send:async()=>null});
  await f.mount();await f.click('ai-pay');
  const attempt=f.store.get(key);assert.ok(attempt);
  await f.changeAccount(other);
  assert.equal(f.get('ai-pay').disabled,false);
  assert.equal(f.get('ai-retry-payment').hidden,true);
  await f.changeAccount(address);
  assert.equal(f.get('ai-pay').disabled,true);
  assert.equal(f.get('ai-retry-payment').hidden,false);
  for(const invalid of ['0x'+'a'.repeat(63)+'\u200b','0x'+'a'.repeat(63)+'а','0x'+'ａ'.repeat(64)]){
    f.get('ai-hash').value=invalid;await f.mount();
    assert.equal(f.get('ai-restore').disabled,true);
    await f.click('ai-restore');assert.equal(f.verifications.length,0);
  }
  f.get('ai-hash').value=hash;await f.mount();
  assert.equal(f.get('ai-restore').disabled,false);
  await f.click('ai-restore');
  assert.deepEqual(f.verifications,[{hash,address}]);
  assert.equal(f.store.get(key),attempt);
  assert.equal(f.get('ai-pay').disabled,true);
  assert.match(f.get('ai-status').textContent,/결제를 확인했습니다/);
});
test('refusing the gas consent or failing to persist the attempt does not reach the wallet send method',async()=>{
  const refused=fixture({consent:()=>false});
  await refused.mount();await refused.click('ai-pay');
  assert.equal(refused.transfers.length,0);assert.equal(refused.store.has(key),false);
  const denied=fixture({write:()=>false});
  await denied.mount();await denied.click('ai-pay');
  assert.equal(denied.transfers.length,0);
  assert.match(denied.get('ai-status').textContent,/저장할 수 없습니다/);
});
test('failure to persist a returned hash keeps the no-hash guard if the receipt is not confirmed',async()=>{
  const f=fixture({write:(k,v)=>typeof JSON.parse(v)!=='string',receipt:()=>({ok:false,body:{error:'confirming'}})});
  await f.mount();await f.click('ai-pay');
  assert.equal(f.transfers.length,1);assert.equal(f.get('ai-hash').value,hash);
  assert.equal(f.get('ai-pay').disabled,true);
  assert.equal(typeof JSON.parse(f.store.get(key)).attempt,'string');
  const reopened=fixture({store:f.store});
  await reopened.mount();assert.equal(reopened.get('ai-pay').disabled,true);
  assert.match(reopened.get('ai-status').textContent,/미확정/);
});
test('a confirmed exact returned hash can clear its own attempt if storing the hash failed',async()=>{
  const f=fixture({write:(k,v)=>typeof JSON.parse(v)!=='string'});
  await f.mount();await f.click('ai-pay');
  assert.equal(f.transfers.length,1);assert.deepEqual(f.verifications,[{hash,address}]);
  assert.equal(JSON.parse(f.store.get(key)),null);
  assert.equal(f.get('ai-pay').disabled,true); // one verified credit
  assert.equal(f.get('ai-retry-payment').hidden,true);
});
test('a hash already stored before the change resumes the existing receipt flow',async()=>{
  const f=fixture({store:new Map([[key,JSON.stringify(hash)]])});
  await f.mount();
  assert.deepEqual(f.verifications,[{hash,address}]);
  assert.equal(f.transfers.length,0);
  assert.equal(JSON.parse(f.store.get(key)),null);
  assert.equal(f.get('ai-pay').disabled,true);
});
test('recovery text and controls exist in the built dashboard and active preview languages',()=>{
  const dashboard=readFileSync(new URL('../dist/dashboard/index.html',import.meta.url),'utf8');
  const locales=readFileSync(new URL('../dist/aegora-preview-language.js',import.meta.url),'utf8');
  assert.match(dashboard,/id="ai-retry-payment" hidden disabled/);
  const keys=['결제 전송 여부 미확정','지갑 거래 내역 확인 완료',
    ...['uncertain','refusal','storageError','recoveryQuestion','recovered'].map(name=>source.match(new RegExp("const "+name+"='([^']+)'"))[1])];
  for(const locale of ['ko','zh','ja','fr','ru']){
    const root={querySelectorAll:()=>[]};
    const window={};
    vm.runInNewContext(locales,{window,URL,NodeFilter:{SHOW_TEXT:4},MutationObserver:class{observe(){}},
      localStorage:{getItem:()=>null},location:{href:'https://example.test/dashboard/?lang='+locale},
      document:{body:root,head:root,title:'Aegora',documentElement:{lang:'ko'},addEventListener(){},
        querySelectorAll:()=>[],createTreeWalker:()=>({nextNode:()=>null})}});
    for(const phrase of keys){
      const translated=window.AegoraPreviewLocale.translate(phrase);
      if(locale==='ko')assert.equal(translated,phrase);
      else assert.notEqual(translated,phrase,locale+': '+phrase);
    }
  }
});
test('the request is saved before the wallet responds and blocks a second tab after that point',async()=>{
  let resolve;
  const f=fixture({send:()=>new Promise(r=>resolve=r)});
  await f.mount();await f.click('ai-pay');
  assert.equal(f.transfers.length,1);
  assert.equal(typeof JSON.parse(f.store.get(key)).attempt,'string');
  const reopened=fixture({store:f.store});
  await reopened.mount();await reopened.click('ai-pay');
  assert.equal(reopened.transfers.length,0);
  resolve(hash);await f.click('ai-refresh');
  assert.equal(f.verifications.length,1);
  assert.equal(JSON.parse(f.store.get(key)),null);
});
test('wrapped refusal is a cancellation, but a refusal containing a hash is uncertain',async()=>{
  const wrapper=fixture({send:async()=>{throw Object.assign(Error('rejected'),{code:'UNKNOWN_ERROR',info:{error:{code:4001}}});}});
  await wrapper.mount();await wrapper.click('ai-pay');
  assert.equal(wrapper.get('ai-pay').disabled,false);
  const conflict=fixture({send:async()=>{throw Object.assign(Error('rejected?'),{code:4001,transaction:{hash}});}});
  await conflict.mount();await conflict.click('ai-pay');
  assert.equal(conflict.get('ai-pay').disabled,true);
  assert.match(conflict.get('ai-status').textContent,/미확정/);
});
