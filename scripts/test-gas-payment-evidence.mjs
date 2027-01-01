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
const hash=ethers.id('mock membership gas payment');
const storedKey='aegora.gas.payment.order-1';
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function deferred(){
  let resolve,reject;
  const promise=new Promise((r,j)=>{resolve=r;reject=j;});
  return {promise,resolve,reject};
}
async function mount({shared=new Map(),stage='checkout',denied=false,lang='ko',chainId=56n}={}){
  const nodes=new Map(),calls=[],sent=[];
  const el=id=>{
    if(!nodes.has(id))nodes.set(id,{hidden:false,disabled:false,value:'',textContent:'',
      querySelectorAll:()=>[...nodes.values()].filter(n=>n.button),querySelector:()=>null,
      replaceChildren(){},scrollIntoView(){},focus(){},
      button:!['gas-panel','gas-status','gas-title','gas-terms','gas-hash','gas-evidence','gas-continue'].includes(id)});
    return nodes.get(id);
  };
  const quote={key:'order-1',id:'0x'+'11'.repeat(32),payer:owner,referrer,invitation:'issued',targetChainId:677,
    chainId:Number(chainId),stage:'quoted',validUntil:Math.floor(Date.now()/1000)+900,collector,
    feeBps:5000,baseWei:'100',feeWei:'50',amountWei:'150',botWei:'1',rate:'1'};
  let order={...quote,stage};
  let checkoutWait;
  const send=async(action,data)=>{
    calls.push({action,data});
    if(action==='order')return order;
    if(action==='checkout'){
      if(checkoutWait)await checkoutWait;
      order={...quote,stage:'checkout'};
      return {order,tx:{chainId:ethers.toQuantity(chainId),from:owner,to:collector,data:quote.id,value:'0x64'}};
    }
    if(action==='payment')throw Error('receipt not available');
    throw Error(action);
  };
  const account={address:owner,chainId,provider:{request:async request=>{
    assert.equal(request.method,'eth_sendTransaction');
    sent.push(request.params[0]);return hash;
  }}};
  const window=new EventTarget();
  Object.assign(window,{AegoraAccount:account,AegoraGasFees:{track(){}},confirm:()=>false});
  const storage={
    getItem:key=>{if(denied)throw Error('storage denied');return shared.get(key)??null;},
    setItem:(k,v)=>{if(denied)throw Error('storage denied');shared.set(k,String(v));},
    removeItem:key=>{if(denied)throw Error('storage denied');shared.delete(key);}
  };
  const context=vm.createContext({
    dependencies:{send,paymentWalletMessage,symbol:id=>({56:'BNB',137:'POL',677:'BOT'})[Number(id)],
      units:String,stageText},window,URL,
    document:{getElementById:el,createElement:()=>({textContent:''})},
    location:new URL('https://example.test/membership/?chain='+String(chainId)+'&lang='+lang),
    Date,BigInt,ethers,localStorage:storage,setTimeout:queueMicrotask
  });
  vm.runInContext(source,context);
  await context.refreshGas(677);
  context.setGasInvite({ref:referrer,kind:'issued'});
  return {el,calls,sent,shared,context,changeOrder:patch=>{order={...order,...patch};},waitCheckout:promise=>{checkoutWait=promise;}};
}

test('a stale checkout tab reuses a hash saved by another tab instead of requesting a second payment',async()=>{
  for(const chainId of [56n,137n]){
    const shared=new Map(),first=await mount({shared,chainId}),other=await mount({shared,chainId,lang:'ja'});
    assert.equal(other.el('gas-pay').disabled,false);
    await first.el('gas-pay').onclick();await tick();
    assert.equal(shared.get(storedKey),hash);assert.equal(first.sent.length,1);
    await other.el('gas-pay').onclick();
    assert.equal(other.sent.length,0);
    assert.equal(other.calls.filter(x=>x.action==='checkout').length,0);
    assert.equal(other.el('gas-hash').value,hash);
    assert.equal(other.el('gas-pay').hidden,true);
    assert.equal(other.el('gas-confirm').disabled,false);
    assert.match(other.el('gas-status').textContent,/다시 결제하지 말고.*결제 확인/);
    await other.el('gas-confirm').onclick();
    assert.equal(other.calls.at(-1).action,'payment');
    assert.equal(other.calls.at(-1).data.hash,hash);
    assert.equal(other.sent.length,0);
  }
});

test('a stale quoted view with saved payment evidence asks to refresh rather than opening checkout',async()=>{
  const shared=new Map(),m=await mount({shared,stage:'quoted',lang:'fr'});
  assert.equal(m.el('gas-pay').disabled,false);
  shared.set(storedKey,hash);
  await m.el('gas-cancel').onclick();
  assert.equal(m.calls.filter(x=>x.action==='cancel').length,0);
  assert.equal(m.el('gas-cancel').disabled,true);
  await m.el('gas-pay').onclick();
  assert.equal(m.sent.length,0);
  assert.equal(m.calls.filter(x=>x.action==='checkout').length,0);
  assert.equal(m.el('gas-pay').hidden,true);
  assert.match(m.el('gas-status').textContent,/다시 결제하지 말고.*상태 확인/);
  m.changeOrder({stage:'checkout'});
  await m.el('gas-refresh').onclick();
  assert.equal(m.el('gas-hash').value,hash);
  assert.equal(m.el('gas-confirm').disabled,false);
});

test('a hash arriving while checkout is pending stops the wallet call after checkout returns',async()=>{
  const shared=new Map(),m=await mount({shared,lang:'ru'});
  const gate=deferred();m.waitCheckout(gate.promise);
  const pending=m.el('gas-pay').onclick();
  await tick();assert.equal(m.calls.at(-1).action,'checkout');
  shared.set(storedKey,hash);gate.resolve();await pending;
  assert.equal(m.sent.length,0);
  assert.equal(m.el('gas-hash').value,hash);
  assert.equal(m.el('gas-pay').hidden,true);
  assert.match(m.el('gas-status').textContent,/다시 결제하지 말고.*결제 확인/);
});

test('a failed checkout restores evidence saved by another tab while the response was pending',async()=>{
  for(const chainId of [56n,137n]){
    for(const stage of ['quoted','checkout']){
      const m=await mount({chainId,stage});
      const gate=deferred();
      m.waitCheckout(gate.promise);
      const pending=m.el('gas-pay').onclick();
      await tick();
      assert.equal(m.calls.at(-1).action,'checkout');
      m.shared.set(storedKey,hash);
      gate.reject(Error('Check the original payment hash before retrying'));
      await pending;
      assert.equal(m.sent.length,0);
      assert.equal(m.el('gas-pay').hidden,true);
      assert.equal(m.el('gas-pay').disabled,true);
      if(stage==='quoted'){
        assert.match(m.el('gas-status').textContent,/다시 결제하지 말고.*상태 확인/);
        m.changeOrder({stage:'checkout'});
        await m.el('gas-refresh').onclick();
      }
      assert.equal(m.el('gas-hash').value,hash);
      assert.match(m.el('gas-status').textContent,/다시 결제하지 말고.*결제 확인/);
      await m.el('gas-confirm').onclick();
      assert.equal(m.calls.at(-1).action,'payment');
      assert.equal(m.calls.at(-1).data.hash,hash);
      assert.equal(m.sent.length,0);
    }
  }
});

test('a checkout error without evidence for this order still reports the original failure',async()=>{
  const m=await mount();
  const gate=deferred();
  m.waitCheckout(gate.promise);
  const pending=m.el('gas-pay').onclick();
  await tick();
  m.shared.set('aegora.gas.payment.other-order',hash);
  gate.reject(Error('Quote expired or changed'));
  await pending;
  assert.equal(m.el('gas-hash').value,'');
  assert.equal(m.el('gas-status').textContent,'Quote expired or changed');
  assert.equal(m.sent.length,0);
});

test('a locally returned hash still blocks a second payment when persistent storage is unavailable',async()=>{
  const m=await mount({denied:true,lang:'zh'});
  await m.el('gas-pay').onclick();await tick();
  assert.equal(m.sent.length,1);assert.equal(m.el('gas-hash').value,hash);
  m.el('gas-hash').value='';m.el('gas-hash').oninput();
  assert.equal(m.el('gas-pay').hidden,true);
  assert.equal(m.el('gas-pay').disabled,true);
  await m.el('gas-pay').onclick();
  assert.equal(m.sent.length,1);
  assert.equal(m.el('gas-hash').value,hash);
});

test('manual hash editing cannot enable repayment when the original evidence exists',async()=>{
  for(const lang of ['ko','en','zh','ja','fr','ru']){
    const m=await mount({shared:new Map([[storedKey,hash]]),lang});
    for(const typed of ['',hash+'\u200b',hash.replace('0x','０x'),ethers.id('different manually entered hash')]){
      m.el('gas-hash').value=typed;m.el('gas-hash').oninput();
      assert.equal(m.el('gas-pay').hidden,true);
      assert.equal(m.el('gas-pay').disabled,true);
    }
    await m.el('gas-pay').onclick();
    assert.equal(m.sent.length,0);
  }
});

test('an empty checkout without any recorded hash keeps its existing retry path',async()=>{
  const m=await mount();
  assert.equal(m.el('gas-pay').disabled,false);
  await m.el('gas-pay').onclick();await tick();
  assert.equal(m.sent.length,1);
  assert.equal(m.shared.get(storedKey),hash);
});

test('refreshing a replacement checkout uses its own saved hash for confirmation',async()=>{
  const nextHash=ethers.id('payment for order-2');
  const m=await mount({shared:new Map([[storedKey,hash]])});
  assert.equal(m.el('gas-hash').value,hash);
  m.shared.set('aegora.gas.payment.order-2',nextHash);
  m.changeOrder({key:'order-2',id:ethers.id('order-2')});
  await m.el('gas-refresh').onclick();
  assert.equal(m.el('gas-hash').value,nextHash);
  assert.equal(m.el('gas-pay').hidden,true);
  await m.el('gas-confirm').onclick();
  const confirmation=m.calls.at(-1);
  assert.equal(confirmation.action,'payment');
  assert.equal(confirmation.data.key,'order-2');
  assert.equal(confirmation.data.hash,nextHash);
  assert.equal(m.shared.get(storedKey),hash);
  assert.equal(m.sent.length,0);
});

test('a manually entered hash survives same-order refresh only',async()=>{
  const m=await mount();
  m.el('gas-hash').value=hash;
  m.el('gas-hash').oninput();
  await m.el('gas-refresh').onclick();
  assert.equal(m.el('gas-hash').value,hash);
  assert.equal(m.el('gas-pay').hidden,true);
  m.changeOrder({key:'order-2',id:ethers.id('order-2')});
  await m.el('gas-refresh').onclick();
  assert.equal(m.el('gas-hash').value,'');
  assert.equal(m.el('gas-pay').disabled,false);
  assert.ok(m.calls.every(call=>call.action==='order'));
  assert.equal(m.sent.length,0);
});
