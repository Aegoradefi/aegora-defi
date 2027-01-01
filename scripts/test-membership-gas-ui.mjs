import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';
import {paymentWalletMessage} from '../site/membership/gas-api.mjs';

const raw=await readFile(new URL('../dist/membership/gas.mjs',import.meta.url),'utf8');
const source=raw.replace(/^import [^;]+;/,
  'const {send,symbol,units,stageText,paymentWalletMessage}=globalThis.dependencies;').replace(/export /g,'');
const owner=ethers.getAddress(ethers.toBeHex(41,20));
const collector=ethers.getAddress(ethers.toBeHex(42,20));
const referrer=ethers.getAddress(ethers.toBeHex(43,20));
const hash=ethers.id('membership gas payment');
const tick=()=>new Promise(resolve=>setImmediate(resolve));

async function mount(storage=new Map(),failure=Object.assign(Error('provider timeout'),{name:'TimeoutError'}),{
  expiresIn=900,stage,chainId=56n,page='https://example.test/membership/'
}={}){
  const nodes=new Map(),sent=[],calls=[];
  let paymentWaiting=false;
  const el=id=>{
    if(!nodes.has(id))nodes.set(id,{
      hidden:false,disabled:false,value:'',textContent:'',href:'',
      querySelectorAll:()=>[...nodes.values()].filter(node=>node.button),
      querySelector:()=>null,replaceChildren(...children){this.children=children;},
      scrollIntoView(){},focus(){},button:id.startsWith('gas-') && !['gas-panel','gas-status','gas-title','gas-terms','gas-evidence','gas-hash','gas-continue'].includes(id)
    });
    return nodes.get(id);
  };
  const now=Math.floor(Date.now()/1000);
  let time=now*1000;
  class Clock extends Date {static now(){return time;}}
  const validUntil=now+expiresIn;
  const quoted={key:'order-1',id:'0x'+'11'.repeat(32),payer:owner,referrer,invitation:'issued',targetChainId:677,
    chainId:56,stage:'quoted',validUntil,collector,feeBps:5000,baseWei:'100',feeWei:'50',amountWei:'150',botWei:'1',rate:'1'};
  let order={...quoted,stage:stage ?? (storage.get('aegora.gas.payment.uncertain.order-1')==='1'?'checkout':'quoted')};
  let readOrder=()=>order;
  const tx={from:owner,to:collector,data:quoted.id,value:'0x64',chainId:'0x38'};
  const send=async(action,data)=>{
    calls.push({action,data});
    if(action==='order')return readOrder();
    if(action==='checkout'){
      order={...quoted,stage:'checkout'};
      return {order,tx};
    }
    if(action==='payment' && paymentWaiting)throw Object.assign(Error('receipt pending'),{awaiting:true});
    if(action==='payment')return {...order,stage:'paid',paymentHash:data.hash};
    if(action==='cancel'){
      assert.equal(data.key,order.key);
      return order={...order,stage:'cancelled'};
    }
    if(action==='request'){
      assert.equal(order.stage,'cancelled');
      assert.equal(data.referrer,referrer);
      assert.equal(data.invitation,'issued');
      return order={...quoted,key:'order-2',stage:'requested'};
    }
    throw Error(action);
  };
  const account={address:owner,chainId,provider:{request:async request=>{
    assert.equal(request.method,'eth_sendTransaction');
    sent.push(request.params[0]);
    if(failure)throw failure;
    return hash;
  }},switchNetwork:async()=>{}};
  const window=new EventTarget();
  const timers=new Map();
  window.setTimeout=(fn,delay)=>{timers.set(fn,time+delay);return fn;};
  window.clearTimeout=fn=>timers.delete(fn);
  function advance(ms,deliver=true){
    time+=ms;
    if(deliver)for(const [fn,at] of [...timers]){
      if(at<=time && timers.delete(fn))fn();
    }
  }
  Object.assign(window,{AegoraAccount:account,AegoraGasFees:{track(){}},confirm:()=>false});
  const context=vm.createContext({
    dependencies:{send,paymentWalletMessage,symbol:id=>({56:'BNB',137:'POL',677:'BOT'})[Number(id)],units:v=>String(v),stageText:()=>({quoted:'quoted',checkout:'checkout',paid:'paid'})},
    window,document:{getElementById:el,createElement:()=>({textContent:''})},location:new URL(page),URL,Date:Clock,BigInt,ethers,
    localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,String(value)),removeItem:key=>storage.delete(key)},
    setTimeout:queueMicrotask,console
  });
  vm.runInContext(source,context);
  await context.refreshGas(677);
  context.setGasInvite({ref:referrer,kind:'issued'});
  await tick();
  return {el,window,account,sent,calls,storage,context,advance,waitForPayment(value){paymentWaiting=value;},setOrderLookup:lookup=>{readOrder=lookup;}};
}

test('a new gas quote labels its subtotal before receipt-based fees and network costs',async()=>{
  const result=await mount();
  const terms=result.el('gas-terms').children.map(node=>node.textContent);
  const quoteLabel='견적 소계 (결제 거래 수수료와 네트워크 가스비 별도)';
  for(const [label,amount] of [
    ['환산 가입 가스비','100 BNB'],['대행 수수료 50%','50 BNB'],[quoteLabel,'150 BNB']
  ]){
    const row=terms.indexOf(label);
    assert.notEqual(row,-1);
    assert.equal(terms[row+1],amount);
  }
  await result.el('gas-pay').onclick();
  assert.equal(BigInt(result.sent[0].value),100n);
});

test('lost membership gas payment response stays locked across reload until wallet history is checked',async()=>{
  const first=await mount();
  await first.el('gas-pay').onclick();
  assert.equal(first.sent.length,1);
  assert.equal(first.storage.get('aegora.gas.payment.uncertain.order-1'),'1');
  assert.match(first.el('gas-status').textContent,/전송 여부가 미확정.*다시 결제하지 말고/);
  assert.equal(first.el('gas-pay').textContent,'결제 전송 여부 확인');

  await first.el('gas-pay').onclick();
  assert.equal(first.sent.length,1);
  assert.match(first.el('gas-status').textContent,/다시 전송하지 말고/);

  const restored=await mount(first.storage);
  assert.equal(restored.el('gas-pay').textContent,'결제 전송 여부 확인');
  restored.window.confirm=()=>true;
  await restored.el('gas-pay').onclick();
  assert.equal(restored.sent.length,0);
  assert.equal(restored.storage.has('aegora.gas.payment.uncertain.order-1'),false);
  assert.match(restored.el('gas-status').textContent,/미전송을 확인.*다시 눌러/);
});

test('explicit payment rejection remains retryable without an uncertain transaction lock',async()=>{
  const rejected=await mount(new Map(),Object.assign(Error('rejected'),{code:4001}));
  await rejected.el('gas-pay').onclick();
  assert.equal(rejected.sent.length,1);
  assert.equal(rejected.storage.has('aegora.gas.payment.uncertain.order-1'),false);
  assert.match(rejected.el('gas-status').textContent,/취소.*전송되지 않았습니다/);
  assert.equal(rejected.el('gas-pay').textContent,'같은 결제 다시 열기');
});

test('ambiguous gas payment errors with nested rejection keep the payment locked',async()=>{
  for(const failure of [
    ...['WALLET_TIMEOUT','TIMEOUT','NETWORK_ERROR',-32002].map(code=>
      Object.assign(Error('provider response uncertain'),{code,info:{error:{code:4001}}})),
    Object.assign(Error('conflicting nested errors'),{code:'UNKNOWN_ERROR',info:{error:{code:4001}},error:{code:-32002}})
  ]){
    const code=failure.code;
    const result=await mount(new Map(),failure);
    await result.el('gas-pay').onclick();
    assert.equal(result.storage.get('aegora.gas.payment.uncertain.order-1'),'1',String(code));
    assert.match(result.el('gas-status').textContent,/전송 여부가 미확정/);
    assert.equal(result.el('gas-pay').textContent,'결제 전송 여부 확인');
    await result.el('gas-pay').onclick();
    assert.equal(result.sent.length,1);
    assert.equal(result.calls.filter(call=>call.action==='checkout').length,1);
  }
});

test('wallet rejection wrapped by a code-less or unknown error is still retryable',async()=>{
  for(const code of [undefined,'UNKNOWN_ERROR']){
    for(const nested of [4001,'ACTION_REJECTED']){
      const failure=Object.assign(Error('wallet rejected'),{code,data:{originalError:{code:nested}}});
      const result=await mount(new Map(),failure);
      await result.el('gas-pay').onclick();
      assert.equal(result.storage.has('aegora.gas.payment.uncertain.order-1'),false);
      assert.match(result.el('gas-status').textContent,/취소.*전송되지 않았습니다/);
      assert.equal(result.el('gas-pay').textContent,'같은 결제 다시 열기');
    }
  }
});

test('a pending wallet request keeps the lock and points to the existing approval',async()=>{
  for(const failure of [
    Object.assign(Error('pending'),{code:-32002}),
    Object.assign(Error('pending'),{code:'UNKNOWN_ERROR',error:{code:-32002}})
  ]){
    const result=await mount(new Map(),failure);
    await result.el('gas-pay').onclick();
    assert.equal(result.storage.get('aegora.gas.payment.uncertain.order-1'),'1');
    assert.match(result.el('gas-status').textContent,/대기 중.*기존 승인창.*전송 여부가 미확정/);
    const restored=await mount(result.storage,failure);
    restored.window.confirm=message=>{
      assert.match(message,/대기 중인 승인 요청이 없고.*제출된 결제가 없는/);
      return false;
    };
    await restored.el('gas-pay').onclick();
    assert.equal(restored.sent.length,0);
    assert.equal(restored.storage.get('aegora.gas.payment.uncertain.order-1'),'1');
    assert.match(restored.el('gas-status').textContent,/승인창과 거래내역/);
  }
});

test('receipt lookup exhaustion preserves the payment hash and offers manual verification',async()=>{
  const result=await mount(new Map(),null);
  result.waitForPayment(true);
  await result.el('gas-pay').onclick();
  await tick();
  assert.equal(result.calls.filter(call=>call.action==='payment').length,20);
  assert.equal(result.storage.get('aegora.gas.payment.order-1'),hash);
  assert.equal(result.el('gas-hash').value,hash);
  assert.equal(result.el('gas-pay').hidden,true);
  assert.equal(result.el('gas-confirm').disabled,false);
  assert.match(result.el('gas-status').textContent,/자동 확인을 마쳤지만.*다시 결제하지 말고.*결제 확인/);

  result.waitForPayment(false);
  await result.el('gas-confirm').onclick();
  assert.equal(result.calls.at(-1).data.hash,hash);
  assert.equal(result.sent.length,1);
});

test('a returned payment hash is saved before a late wallet identity change stops the flow',async()=>{
  const result=await mount(new Map(),null);
  result.account.provider.request=async request=>{
    result.sent.push(request.params[0]);
    result.account.address=referrer;
    return hash;
  };
  await result.el('gas-pay').onclick();
  assert.equal(result.sent.length,1);
  assert.equal(result.storage.get('aegora.gas.payment.order-1'),hash);
  assert.equal(result.storage.has('aegora.gas.payment.uncertain.order-1'),false);
  assert.match(result.el('gas-status').textContent,/지갑 또는 네트워크가 바뀌었습니다/);
});

test('funded membership continuation preserves the selected language and original return route',async()=>{
  const next='/fr/ilo/?asset=bot-usdt#ilo';
  for(const [lang,destination] of [['fr',null],['ja',next],['unsupported',null]]){
    const page=new URL('https://example.test/membership/?chain=56#dashboard');
    page.searchParams.set('lang',lang);
    if(destination)page.searchParams.set('next',destination);
    const result=await mount(new Map(),null,{stage:'funded',chainId:677n,page:page.href});
    const link=result.el('gas-continue'),url=new URL(link.href);
    assert.equal(link.hidden,false);
    assert.equal(url.pathname,'/membership/');
    assert.equal(url.searchParams.get('chain'),'677');
    assert.equal(url.searchParams.get('ref'),referrer);
    assert.equal(url.searchParams.get('lang'),lang==='unsupported'?null:lang);
    assert.equal(url.searchParams.get('next'),destination);
    assert.equal(url.hash,'#dashboard');
    assert.deepEqual(result.sent,[]);
  }
});

test('an open quote expires without another action and keeps checkout evidence available',async()=>{
  for(const stage of ['quoted','checkout']){
    const {el,advance,calls,sent}=await mount(new Map(),null,{stage});
    advance(899999);
    assert.equal(el('gas-pay').hidden,false);
    if(stage==='checkout')el('gas-hash').value=hash;
    advance(1);
    assert.equal(el('gas-pay').hidden,true);
    assert.equal(el('gas-cancel').disabled,false);
    assert.match(el('gas-status').textContent,/견적이 만료/);
    if(stage==='checkout'){
      assert.equal(el('gas-hash').value,hash);
      assert.equal(el('gas-confirm').disabled,false);
    }
    assert.deepEqual(calls.map(c=>c.action),['order']);
    assert.deepEqual(sent,[]);
  }
});

test('a suspended timer cannot allow checkout or a wallet request after quote expiry',async()=>{
  for(const pending of [false,true]){
    const {el,advance,calls,sent,storage}=await mount();
    advance(899999);
    const checkout=pending && el('gas-pay').onclick();
    advance(1,false);
    await (checkout || el('gas-pay').onclick());
    assert.deepEqual(calls.map(c=>c.action),pending?['order','checkout']:['order']);
    assert.deepEqual(sent,[]);
    assert.equal(storage.size,0);
    assert.equal(el('gas-pay').hidden,true);
    assert.equal(el('gas-confirm').hidden,!pending);
    assert.match(el('gas-status').textContent,/견적이 만료/);
  }
});

test('expiry does not discard a hash from a wallet request already in progress',async()=>{
  const {account,el,advance,calls,storage}=await mount();
  let requests=0;
  account.provider.request=async()=>{
    requests++;
    advance(900000);
    assert.equal(el('gas-pay').hidden,true);
    assert.equal(el('gas-cancel').disabled,true);
    return hash;
  };
  await el('gas-pay').onclick();
  await tick();
  assert.equal(requests,1);
  assert.equal(storage.get('aegora.gas.payment.order-1'),hash);
  assert.deepEqual(calls.map(c=>c.action),['order','checkout','payment']);
  assert.equal(calls.at(-1).data.hash,hash);
});

test('an expired quote explains how to cancel and request a fresh quote without wallet requests',async()=>{
  const result=await mount(new Map(),null,{expiresIn:0});
  assert.equal(result.el('gas-pay').hidden,true);
  assert.match(result.el('gas-status').textContent,/견적이 만료.*취소.*새 견적/);
  assert.equal(result.el('gas-cancel').disabled,false);
  await result.el('gas-cancel').onclick();
  assert.equal(result.el('gas-request').disabled,false);
  await result.el('gas-request').onclick();
  assert.deepEqual(result.calls.map(call=>call.action),['order','cancel','request']);
  assert.deepEqual(result.sent,[]);
});

test('an expired checkout keeps transaction hash recovery available at the expiry boundary',async()=>{
  const storage=new Map([['aegora.gas.payment.uncertain.order-1','1'],['aegora.gas.payment.order-1',hash]]);
  const result=await mount(storage,null,{expiresIn:0});
  assert.equal(result.el('gas-pay').hidden,true);
  assert.match(result.el('gas-status').textContent,/견적이 만료.*거래 해시.*확인/);
  assert.equal(result.el('gas-hash').value,hash);
  assert.equal(result.el('gas-confirm').disabled,false);
  assert.equal(result.el('gas-cancel').disabled,false);
  assert.deepEqual(result.sent,[]);
});

test('a failed lookup after switching BNB accounts cannot reopen the previous wallet quote',async()=>{
  const {el,account,context,sent,calls,setOrderLookup}=await mount();
  assert.equal(el('gas-panel').hidden,false);
  assert.equal(el('gas-pay').hidden,false);
  assert.equal(el('gas-cancel').hidden,false);
  assert.ok(el('gas-terms').children.some(node=>node.textContent===owner));

  account.address=ethers.getAddress(ethers.toBeHex(44,20));
  let failLookup;
  setOrderLookup(()=>new Promise((_,reject)=>{failLookup=reject;}));
  const refresh=context.refreshGas(677);
  assert.equal(el('gas-panel').hidden,true);
  failLookup(Error('가입비 상태를 확인하지 못했습니다.'));
  await refresh;

  assert.equal(el('gas-panel').hidden,false);
  assert.equal(el('gas-status').textContent,'가입비 상태를 확인하지 못했습니다.');
  assert.deepEqual(el('gas-terms').children,[]);
  for(const id of ['gas-pay','gas-cancel','gas-fee','gas-next','gas-confirm','gas-evidence'])
    assert.equal(el(id).hidden,true,id);
  assert.equal(el('gas-refresh').disabled,false);
  assert.equal(sent.length,0);
  assert.deepEqual(calls.map(call=>call.action),['order','order']);

  setOrderLookup(()=>({payer:account.address,chainId:56,stage:'requested',referrer,targetChainId:677}));
  await el('gas-refresh').onclick();
  const terms=el('gas-terms').children.map(node=>node.textContent);
  assert.ok(terms.includes(account.address));
  assert.ok(!terms.includes(owner));
  assert.equal(sent.length,0);
});

test('a failed fee closes the matching sponsored order controls without triggering another payment',async()=>{
  const ui=await mount(new Map(),null,{stage:'fee_due'});
  const readOrder=()=>({key:'order-1',payer:owner,chainId:56,targetChainId:677,stage:'fee_due',paymentHash:hash});
  ui.setOrderLookup(readOrder);
  await ui.context.refreshGas(677);
  const failure=paymentHash=>ui.window.dispatchEvent(new CustomEvent('aegora:fee-failed',{
    detail:{payer:owner,chainId:56,hash:paymentHash,paymentHash:ethers.id('failed fee'),failure:'transfer_failed'}
  }));
  failure(ethers.id('other order'));
  assert.equal(ui.el('gas-fee').hidden,false);
  failure(hash);
  for(const name of ['gas-fee','gas-pay','gas-request','gas-next','gas-continue'])assert.equal(ui.el(name).hidden,true,name);
  assert.equal(ui.sent.length,0);
  assert.ok(ui.el('gas-terms').children.some(row=>row.textContent===ethers.id('failed fee')));
});
