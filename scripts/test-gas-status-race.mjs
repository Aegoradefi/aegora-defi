import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';
import {paymentWalletMessage,stageText} from '../site/membership/gas-api.mjs';

const source=(await readFile(new URL('../dist/membership/gas.mjs',import.meta.url),'utf8'))
  .replace(/^import [^;]+;/,'const {send,symbol,units,stageText,paymentWalletMessage}=globalThis.dependencies;')
  .replace(/export /g,'');
const [owner,collector,referrer]=[41,42,43].map(n=>ethers.getAddress(ethers.toBeHex(n,20)));
const hash=ethers.id('mock gas status race');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function deferred(){
  let resolve,reject;
  const promise=new Promise((r,j)=>{resolve=r;reject=j;});
  return {promise,resolve,reject};
}
async function mount({chainId=56n,lang='ko'}={}){
  const nodes=new Map(),calls=[],sent=[],tracked=[],storage=new Map();
  const el=id=>{
    if(!nodes.has(id))nodes.set(id,{hidden:false,disabled:false,value:'',textContent:'',href:'',
      querySelectorAll:()=>[...nodes.values()].filter(n=>n.button),querySelector:()=>null,
      replaceChildren(){},scrollIntoView(){},focus(){},
      click(){if(!this.disabled)this.onclick?.();},
      button:!['gas-panel','gas-status','gas-title','gas-terms','gas-hash','gas-evidence','gas-continue'].includes(id)});
    return nodes.get(id);
  };
  const quote={key:'order-1',id:'0x'+'11'.repeat(32),payer:owner,referrer,invitation:'issued',targetChainId:677,
    chainId:Number(chainId),stage:'quoted',validUntil:Math.floor(Date.now()/1000)+900,collector,
    feeBps:5000,baseWei:'100',feeWei:'50',amountWei:'150',botWei:'1',rate:'1',revision:1};
  let order=quote,firstPayment=true;
  const auto=deferred();
  let lookup=()=>order,manual=()=>({...order,stage:'paid',revision:3,paymentHash:hash});
  const send=async(action,data)=>{
    calls.push({action,data});
    if(action==='order')return lookup();
    if(action==='checkout'){
      order={...quote,stage:'checkout',revision:2};
      return {order,tx:{chainId:ethers.toQuantity(chainId),from:owner,to:collector,data:quote.id,value:'0x64'}};
    }
    if(action==='payment'){
      if(firstPayment){firstPayment=false;return auto.promise;}
      return manual(data);
    }
    throw Error(action);
  };
  const account={address:owner,chainId,provider:{request:async request=>{
    assert.equal(request.method,'eth_sendTransaction');
    sent.push(request.params[0]);return hash;
  }},switchNetwork:async()=>{}};
  const window=new EventTarget();
  Object.assign(window,{AegoraAccount:account,AegoraGasFees:{track(...args){tracked.push(args);}}});
  const next='/ilo/?asset=bot-usdt#position';
  const page=new URL('https://example.test/membership/?chain='+String(chainId)+'&lang='+lang+'#dashboard');
  page.searchParams.set('next',next);
  const context=vm.createContext({
    dependencies:{send,paymentWalletMessage,symbol:id=>({56:'BNB',137:'POL',677:'BOT'})[Number(id)],units:String,stageText},
    window,document:{getElementById:el,createElement:()=>({textContent:''})},location:page,URL,Date,BigInt,ethers,
    localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)},
    setTimeout:queueMicrotask
  });
  vm.runInContext(source,context);
  await context.refreshGas(677);
  context.setGasInvite({ref:referrer,kind:'issued'});
  await el('gas-pay').onclick();
  assert.equal(sent.length,1);assert.equal(el('gas-hash').value,hash);
  assert.equal(calls.at(-1).action,'payment');
  return {el,auto,calls,sent,tracked,account,context,storage,next,
    status:()=>el('gas-status').textContent,
    value:patch=>({...order,paymentHash:hash,...patch}),
    lookup:fn=>{lookup=fn;},manual:fn=>{manual=fn;}};
}

test('late automatic Order changed error cannot replace successful manual payment confirmation',async()=>{
  const m=await mount();
  await m.el('gas-confirm').onclick();
  assert.equal(m.status(),stageText(677).paid);
  m.auto.reject(Error('Order changed'));await tick();
  assert.equal(m.status(),stageText(677).paid);
  assert.equal(m.el('gas-confirm').hidden,true);
  assert.equal(m.sent.length,1);
});

test('a delayed fee_due response cannot reopen the fee screen after a funded status refresh',async()=>{
  for(const [chainId,lang] of [[56n,'ja'],[137n,'fr']]){
    const m=await mount({chainId,lang});
    m.lookup(()=>m.value({stage:'funded',revision:5}));
    await m.el('gas-refresh').onclick();
    assert.equal(m.status(),stageText(677).funded);
    m.auto.resolve(m.value({stage:'fee_due',revision:3}));await tick();
    assert.equal(m.status(),stageText(677).funded);
    assert.equal(m.el('gas-next').hidden,false);
    assert.equal(m.el('gas-fee').hidden,true);
    assert.equal(m.tracked.length,0);assert.equal(m.sent.length,1);
    const url=new URL(m.el('gas-continue').href);
    assert.equal(url.searchParams.get('lang'),lang);
    assert.equal(url.searchParams.get('next'),m.next);
    assert.equal(url.searchParams.get('ref'),referrer);
    assert.equal(url.hash,'#dashboard');
  }
});

test('automatic pending receipt stops retrying when a manual status request is in flight',async()=>{
  const m=await mount();
  const status=deferred();
  m.lookup(()=>status.promise);
  const refresh=m.el('gas-refresh').onclick();
  m.auto.reject(Object.assign(Error('receipt pending'),{awaiting:true}));await tick();
  assert.equal(m.calls.filter(c=>c.action==='payment').length,1);
  status.resolve(m.value({stage:'checkout',revision:2}));await refresh;
  assert.equal(m.el('gas-confirm').disabled,false);
  assert.equal(m.el('gas-hash').value,hash);
  assert.equal(m.sent.length,1);
});

test('an automatic fee response cannot paint or open a fee screen during a manual refresh',async()=>{
  const m=await mount();
  const status=deferred();
  m.lookup(()=>status.promise);
  const refresh=m.el('gas-refresh').onclick();
  m.auto.resolve(m.value({stage:'fee_due',revision:3}));await tick();
  assert.equal(m.el('gas-fee').hidden,true);
  assert.equal(m.tracked.length,0);
  status.resolve(m.value({stage:'funded',revision:5}));await refresh;
  assert.equal(m.status(),stageText(677).funded);
  assert.equal(m.sent.length,1);
});

test('failed manual lookups retain their notice and can be retried without a new wallet request',async()=>{
  const m=await mount();
  m.lookup(()=>{throw Error('status unavailable');});
  await m.el('gas-refresh').onclick();
  assert.equal(m.status(),'status unavailable');
  m.auto.resolve(m.value({stage:'fee_due',revision:3}));await tick();
  assert.equal(m.status(),'status unavailable');
  assert.equal(m.el('gas-confirm').disabled,false);
  assert.equal(m.tracked.length,0);
  await m.el('gas-confirm').onclick();
  assert.equal(m.status(),stageText(677).paid);
  assert.equal(m.sent.length,1);
});

test('manual invalid evidence is not silently rewritten and old polling cannot mask its rejection',async()=>{
  for(const lang of ['ko','en','zh','ja','fr','ru']){
    const m=await mount({lang});
    const invalid=lang==='ko'||lang==='zh'||lang==='fr'?hash+'\u200b':hash.replace('0x','０x');
    const rejection='거래의 주소, 금액 또는 주문 정보가 견적과 다릅니다.';
    m.manual(data=>{
      if(!ethers.isHexString(data.hash,32))throw Error(rejection);
      return m.value({stage:'paid',revision:3});
    });
    m.el('gas-hash').value=invalid;
    await m.el('gas-confirm').onclick();
    assert.equal(m.calls.at(-1).data.hash,invalid);
    assert.equal(m.status(),rejection);
    m.auto.resolve(m.value({stage:'fee_due',revision:3}));await tick();
    assert.equal(m.status(),rejection);
    assert.equal(m.el('gas-confirm').disabled,false);
    m.el('gas-hash').value=hash;
    await m.el('gas-confirm').onclick();
    assert.equal(m.calls.at(-1).data.hash,hash);
    assert.equal(m.status(),stageText(677).paid);
    assert.equal(m.sent.length,1);
    assert.equal(m.tracked.length,0);
  }
});

test('normal automatic verification still shows the fee step once or the paid state',async()=>{
  for(const stage of ['fee_due','paid']){
    const m=await mount();
    m.auto.resolve(m.value({stage,revision:3}));await tick();
    assert.equal(m.status(),stageText(677)[stage]);
    assert.equal(m.tracked.length,stage==='fee_due'?1:0);
    assert.equal(m.sent.length,1);
  }
});

test('old automatic response cannot update a refreshed wallet view',async()=>{
  const m=await mount();
  m.account.address=collector;
  m.lookup(()=>m.value({stage:'requested',key:'order-2',payer:collector,revision:1}));
  await m.context.refreshGas(677);
  m.auto.resolve(m.value({stage:'fee_due',revision:3}));await tick();
  assert.equal(m.status(),stageText(677).requested);
  assert.equal(m.tracked.length,0);assert.equal(m.sent.length,1);
});

const failedTransfer=ethers.id('failed service charge');
function failFee(m,overrides={}){
  m.context.window.dispatchEvent(new CustomEvent('aegora:fee-failed',{detail:{
    failure:'transfer_failed',payer:owner,chainId:Number(m.account.chainId),hash,
    paymentHash:failedTransfer,...overrides
  }}));
}
function assertFailedFee(m){
  assert.equal(m.status(),stageText(677).fee_failed);
  assert.equal(m.el('gas-fee').hidden,true);
  assert.equal(m.el('gas-refresh').disabled,false);
  assert.equal(m.tracked.length,0);
  assert.equal(m.sent.length,1);
}

for(const outcome of ['stale fee_due','lookup error']){
  test('confirmed fee failure survives a manual order refresh returning '+outcome,async()=>{
    const m=await mount();
    const due=m.value({stage:'fee_due',revision:3});
    m.lookup(()=>due);
    await m.el('gas-refresh').onclick();
    assert.equal(m.el('gas-fee').hidden,false);
    const read=deferred();
    m.lookup(()=>read.promise);
    const refresh=m.el('gas-refresh').onclick();
    failFee(m);
    assert.equal(m.status(),stageText(677).fee_failed);
    if(outcome==='lookup error')read.reject(Error('stale lookup'));
    else read.resolve(due);
    await refresh;
    assertFailedFee(m);
    m.lookup(()=>m.value({stage:'fee_failed',revision:4,feeFailureHash:failedTransfer}));
    await m.el('gas-refresh').onclick();
    assertFailedFee(m);
  });
}

test('fee failure can arrive before the order loads, scoped to payer, chain and original payment',async()=>{
  for(const chainId of [56n,137n]){
    for(const change of [null,{payer:collector},{chainId:1},{hash:ethers.id('other')},{failure:'reverted'}]){
      const m=await mount({chainId});
      const read=deferred();
      m.lookup(()=>read.promise);
      const loading=m.context.refreshGas(677);
      failFee(m,change);
      read.resolve(m.value({stage:'fee_due',revision:3}));
      await loading;
      if(!change)assertFailedFee(m);
      else{
        assert.equal(m.status(),stageText(677).fee_due);
        assert.equal(m.el('gas-fee').hidden,false);
      }
    }
  }
});

test('a delayed automatic fee_due cannot reopen a charge that already failed',async()=>{
  const m=await mount();
  failFee(m);
  m.auto.resolve(m.value({stage:'fee_due',revision:3}));
  await tick();
  assertFailedFee(m);
});
