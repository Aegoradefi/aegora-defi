import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';

const code=(await readFile(new URL('../dist/membership/fee-review.mjs',import.meta.url),'utf8')).replace(/^import [^;]+;/,'');
const payer=ethers.getAddress(ethers.toBeHex(1,20));
const revenueVault=ethers.getAddress(ethers.toBeHex(2,20));
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const record=(chainId,target=chainId)=>({chainId,target,payer,hash:ethers.id(chainId+'-'+target)});
async function mount({local=[],remote=[],reply,provider,deferClose=false}={}){
  const calls=[],window=new EventTarget(),body=new Set(),walletLinks=new Set(),closeEvents=[];
  const wallet={address:payer,chainId:137n,provider};
  window.AegoraAccount=wallet;
  const localStorage={getItem(key){return this[key];},setItem(key,value){this[key]=value;},removeItem(key){delete this[key];}};
  for(const entry of local)localStorage['aegora.fee.v1.'+entry.chainId+'.'+payer+'.'+entry.hash]=JSON.stringify(entry);
  const details={after:el=>walletLinks.add(el),close(){}};
  const element=tag=>{
    const nodes=new Map();
    return {tag,open:false,closest:()=>details,append(){},replaceChildren(){},focus(){},
      get isConnected(){return body.has(this)||walletLinks.has(this);},
      remove(){body.delete(this);walletLinks.delete(this);},
      showModal(){this.open=true;},close(){
        this.open=false;
        if(deferClose)closeEvents.push(()=>this.onclose?.());
        else this.onclose?.();
      },
      querySelector(selector){
        if(!nodes.has(selector))nodes.set(selector,element('field'));
        return nodes.get(selector);
      }};
  };
  const document={createElement:element,body:{append:(...els)=>els.forEach(el=>body.add(el))},
    querySelector:s=>s==='.tp-dialog [data-tp-detail]'?details:null};
  const api=async(action,data)=>{
    if(action==='fee-pending')return typeof remote==='function'?remote(data,{address:wallet.address,chainId:Number(wallet.chainId)}):remote.filter(x=>x.target===data.targetChainId);
    calls.push([action,data.hash]);
    if(reply)return reply(action,data);
    throw Error('pending');
  };
  vm.runInNewContext(code,{document,window,localStorage,ethers,api,CustomEvent,crypto,AegoraRevenueWallet:revenueVault,
    symbol:id=>({56:'BNB',677:'BOT',137:'POL'})[id],units:String});
  await tick();
  return {window,calls,dialog:[...body].find(el=>el.id==='fee-review'),walletLinks,storage:localStorage,
    floating:()=>[...body].find(el=>el.id==='fee-open'),
    flushClose:()=>{for(const dispatch of closeEvents.splice(0))dispatch();},
    change:async(id,address=payer)=>{wallet.chainId=BigInt(id);wallet.address=address;window.dispatchEvent(new Event('aegora:account'));await tick();}};
}

test('restoring Polygon fees never adds a floating control or sends a transaction',async()=>{
  const a=record(137),b=record(137,677);
  for(const options of [{local:[a]},{remote:[a]},{remote:[b]}]){
    const ui=await mount(options);
    assert.equal(ui.floating(),undefined);
    assert.equal(ui.dialog.open,false);
    assert.deepEqual(ui.calls,[]);
    const [link]=ui.walletLinks;
    assert.equal(link.tag,'a');
    await link.onclick({preventDefault(){}});
    assert.equal(ui.dialog.open,true);
    assert.deepEqual(ui.calls,[['fee-review',(options.local||options.remote)[0].hash]]);
    ui.dialog.close();
    assert.equal(ui.floating(),undefined);
    assert.equal(ui.walletLinks.size,1);
    await ui.change(137,ethers.ZeroAddress);
    assert.equal(ui.walletLinks.size,0);
  }
});

test('only BOT and BNB keep their existing floating control when switching chains',async()=>{
  const ui=await mount({local:[record(137),record(677),record(56,137)]});
  for(const [chain,name] of [[677,'BOT'],[56,'BNB']]){
    await ui.change(chain);
    assert.equal(ui.floating().textContent,name+' · 건별 수수료 확인');
    assert.equal(ui.walletLinks.size,0);
    await ui.change(137);
    assert.equal(ui.floating(),undefined);
    assert.equal(ui.walletLinks.size,1);
  }
  assert.deepEqual(ui.calls,[]);
});

for(const [chainId,target] of [[137,137],[137,677],[677,677],[56,137],[56,677]]){
  test('a late pending snapshot cannot restore a fee already confirmed on '+chainId+'→'+target,async()=>{
    const item=record(chainId,target),paymentHash=ethers.id('already received');
    const other={...item,hash:ethers.id('another pending fee')};
    const anotherWallet=ethers.getAddress(ethers.toBeHex(3,20));
    let resolveOld;
    const pendingReply=({targetChainId},session)=>{
      if(targetChainId===target && session.chainId===chainId && session.address===payer && !resolveOld)
        return new Promise(resolve=>{resolveOld=resolve;});
      return [];
    };
    const reply=(action,data)=>{
      if(action==='fee-confirm' && data.hash===item.hash)return {stage:'paid',paymentHash};
      throw Error('still pending');
    };
    const ui=await mount({local:[{...item,paymentHash}],remote:pendingReply,reply});
    if(chainId!==137)await ui.change(chainId);
    assert.equal(typeof resolveOld,'function');
    const open=async()=>{
      if(chainId===137)await [...ui.walletLinks][0].onclick({preventDefault(){}});
      else await ui.floating().onclick();
      await tick();
    };
    const itemKey='aegora.fee.v1.'+chainId+'.'+payer+'.'+item.hash;
    const otherKey='aegora.fee.v1.'+chainId+'.'+payer+'.'+other.hash;
    await open();
    assert.match(ui.dialog.querySelector('[data-info]').textContent,/수수료 납부가 확인됐습니다/);
    assert.equal(ui.storage[itemKey],undefined);
    ui.dialog.close();
    assert.equal(ui.walletLinks.size,0);
    assert.equal(ui.floating(),undefined);

    // The server read was taken before confirmation, but comes back after a wallet context change.
    if(chainId===137 && target===677 || chainId===677)await ui.change(chainId===677?137:677);
    else await ui.change(chainId,anotherWallet);
    resolveOld([item,other]);
    await tick();
    assert.equal(ui.walletLinks.size,0,'no fee entry for the other account');
    assert.equal(ui.floating(),undefined);
    assert.equal(ui.storage[itemKey],undefined,'confirmed fee must not return to local pending storage');
    assert.deepEqual(JSON.parse(ui.storage[otherKey]),other,'unrelated pending record is preserved');
    await ui.change(chainId);
    await open();
    assert.deepEqual(ui.calls,[['fee-confirm',item.hash],['fee-review',other.hash]]);
  });
}

test('overlapping delayed lists leave no fee entry after the only fee was confirmed',async()=>{
  const item=record(137),paymentHash=ethers.id('only confirmed fee');
  const old=[];
  const pendingReply=({targetChainId})=>targetChainId===137?new Promise(resolve=>old.push(resolve)):[];
  const ui=await mount({local:[{...item,paymentHash}],remote:pendingReply,
    reply:action=>{assert.equal(action,'fee-confirm');return {stage:'paid',paymentHash};}});
  await ui.change(137);
  assert.equal(old.length,2);
  await [...ui.walletLinks][0].onclick({preventDefault(){}});await tick();
  ui.dialog.close();
  // Same account refreshes may overlap, and the oldest request can finish last.
  old[1]([item]);await tick();
  old[0]([item]);await tick();
  assert.equal(ui.walletLinks.size,0);
  assert.equal(ui.floating(),undefined);
  assert.equal(ui.storage['aegora.fee.v1.137.'+payer+'.'+item.hash],undefined);
  assert.deepEqual(ui.calls,[['fee-confirm',item.hash]]);
});

test('explicit rejection before signing preserves the original and closes the wallet prompt',async()=>{
  for(const rejection of [4001,'ACTION_REJECTED']){
    const item=record(137),id=ethers.id('fee'),methods=[];
    const provider={request:async({method})=>{
      methods.push(method);
      if(method==='eth_estimateGas')return '0x5208';
      if(method==='eth_gasPrice')return '0x1';
      if(method==='eth_sendTransaction')throw Object.assign(Error('User rejected the request'),{code:rejection});
      throw Error('unexpected '+method);
    }};
    const reply=async action=>{
      if(action==='fee-review')return {stage:'fee_due',original:item.hash,chainId:137,target:137,payer,
        revenueVault,feeBps:5000,gasWei:'10',orderFeeWei:'0',feeWei:'5',id};
      if(action==='fee-prepare')return {stage:'fee_due',tx:{from:payer,to:revenueVault,value:'0x5',data:id,nonce:'0x1',chainId:'0x89'}};
      throw Error('unexpected '+action);
    };
    const ui=await mount({local:[item],provider,reply});
    const [link]=ui.walletLinks;
    await link.onclick({preventDefault(){}});await tick();
    const pay=ui.dialog.querySelector('[data-pay]'),info=ui.dialog.querySelector('[data-info]');
    assert.equal(pay.hidden,false);
    await pay.onclick();
    assert.match(info.textContent,/수수료 이체를 취소/);
    assert.match(info.textContent,/원거래는 유지/);
    assert.doesNotMatch(info.textContent,/재시도|다시 시도/);
    assert.equal(pay.hidden,true);
    await pay.onclick();
    assert.equal(pay.disabled,false);
    assert.equal(JSON.parse(ui.storage['aegora.fee.v1.137.'+payer+'.'+item.hash]).paymentUncertain,undefined);
    assert.deepEqual(methods,['eth_estimateGas','eth_gasPrice','eth_sendTransaction']);
    assert.deepEqual(ui.calls,[['fee-review',item.hash],['fee-prepare',item.hash]]);
  }
});

test('a valid fee transfer hash replaces the uncertain marker before confirmation',async()=>{
  const item=record(137),id=ethers.id('fee-valid-hash'),paymentHash=ethers.id('payment');
  const provider={request:async({method})=>{
    if(method==='eth_estimateGas')return '0x5208';
    if(method==='eth_gasPrice')return '0x1';
    if(method==='eth_sendTransaction')return paymentHash;
    throw Error('unexpected '+method);
  }};
  const bill={stage:'fee_due',original:item.hash,chainId:137,target:137,payer,
    revenueVault,feeBps:5000,gasWei:'10',orderFeeWei:'0',feeWei:'5',id};
  const reply=async action=>{
    if(action==='fee-review')return bill;
    if(action==='fee-prepare')return {...bill,tx:{from:payer,to:revenueVault,value:'0x5',data:id,nonce:'0x1',chainId:'0x89'}};
    if(action==='fee-confirm')return new Promise(()=>{});
    throw Error('unexpected '+action);
  };
  const ui=await mount({local:[item],provider,reply});
  const [link]=ui.walletLinks;
  await link.onclick({preventDefault(){}});await tick();
  await ui.dialog.querySelector('[data-pay]').onclick();await tick();
  const saved=JSON.parse(ui.storage['aegora.fee.v1.137.'+payer+'.'+item.hash]);
  assert.equal(saved.paymentUncertain,undefined);
  assert.equal(saved.paymentHash,paymentHash);
});

test('an uncertain fee transfer stays check-only even if a lookup returns a payable quote',async()=>{
  const item=record(137),id=ethers.id('fee-uncertain'),methods=[];
  let prepared=0;
  const provider={request:async({method})=>{
    methods.push(method);
    if(method==='eth_estimateGas')return '0x5208';
    if(method==='eth_gasPrice')return '0x1';
    if(method==='eth_sendTransaction')throw Error('network connection lost');
    throw Error('unexpected '+method);
  }};
  const bill={stage:'fee_due',original:item.hash,chainId:137,target:137,payer,
    revenueVault,feeBps:5000,gasWei:'10',orderFeeWei:'0',feeWei:'5',id};
  const tx={from:payer,to:revenueVault,value:'0x5',data:id,nonce:'0x1',chainId:'0x89'};
  const reply=async action=>{
    if(action==='fee-review')return bill;
    if(action==='fee-prepare'){prepared++;return {...bill,tx};}
    throw Error('unexpected '+action);
  };
  const ui=await mount({local:[item],provider,reply});
  const [link]=ui.walletLinks;
  await link.onclick({preventDefault(){}});await tick();
  const pay=ui.dialog.querySelector('[data-pay]'),retry=ui.dialog.querySelector('[data-check]');
  const info=ui.dialog.querySelector('[data-info]');
  await pay.onclick();
  assert.match(info.textContent,/결과를 확인할 수 없습니다/);
  assert.match(info.textContent,/다시 제출하지 말고/);
  assert.match(info.textContent,/거래 상태 확인/);
  assert.equal(pay.hidden,true);
  assert.equal(retry.hidden,false);
  assert.equal(prepared,1);
  assert.deepEqual(methods,['eth_estimateGas','eth_gasPrice','eth_sendTransaction']);
  const storageKey='aegora.fee.v1.137.'+payer+'.'+item.hash;
  const saved=JSON.parse(ui.storage[storageKey]);
  assert.equal(saved.paymentUncertain,true);
  await retry.onclick();await tick();
  assert.equal(prepared,1);
  assert.match(info.textContent,/지갑의 최근 거래/);
  assert.match(info.textContent,/기존 거래 상태만 조회/);
  assert.equal(pay.hidden,true);
  await pay.onclick();
  assert.deepEqual(methods,['eth_estimateGas','eth_gasPrice','eth_sendTransaction']);
  assert.equal(JSON.parse(ui.storage[storageKey]).paymentUncertain,true);
  ui.dialog.close();
  const [reopen]=ui.walletLinks;
  await reopen.onclick({preventDefault(){}});await tick();
  assert.equal(prepared,1);
  assert.equal(JSON.parse(ui.storage[storageKey]).paymentUncertain,true);
  const resumed=await mount({local:[saved],provider,reply});
  const [resumedLink]=resumed.walletLinks;
  await resumedLink.onclick({preventDefault(){}});await tick();
  assert.equal(prepared,1);
  assert.deepEqual(resumed.calls,[['fee-review',item.hash]]);
  assert.match(resumed.dialog.querySelector('[data-info]').textContent,/지갑의 최근 거래/);
  assert.equal(resumed.dialog.querySelector('[data-pay]').hidden,true);
});

test('the uncertain marker is saved before the wallet responds and survives closing the dialog',async()=>{
  const item=record(137),id=ethers.id('fee-interrupted');
  let rejectSend;
  const provider={request:async({method})=>{
    if(method==='eth_estimateGas')return '0x5208';
    if(method==='eth_gasPrice')return '0x1';
    if(method==='eth_sendTransaction')return new Promise((resolve,reject)=>{rejectSend=reject;});
    throw Error('unexpected '+method);
  }};
  const bill={stage:'fee_due',original:item.hash,chainId:137,target:137,payer,
    revenueVault,feeBps:5000,gasWei:'10',orderFeeWei:'0',feeWei:'5',id};
  const tx={from:payer,to:revenueVault,value:'0x5',data:id,nonce:'0x1',chainId:'0x89'};
  const reply=async action=>{
    if(action==='fee-review')return bill;
    if(action==='fee-prepare')return {...bill,tx};
    throw Error('unexpected '+action);
  };
  const ui=await mount({local:[item],provider,reply});
  const [link]=ui.walletLinks;
  await link.onclick({preventDefault(){}});await tick();
  const pending=ui.dialog.querySelector('[data-pay]').onclick();
  await tick();
  const storageKey='aegora.fee.v1.137.'+payer+'.'+item.hash;
  assert.equal(JSON.parse(ui.storage[storageKey]).paymentUncertain,true);
  ui.dialog.close();
  rejectSend(Error('network connection lost'));
  await pending;
  assert.equal(JSON.parse(ui.storage[storageKey]).paymentUncertain,true);
  const resumed=await mount({local:[JSON.parse(ui.storage[storageKey])],provider,reply});
  const [resumedLink]=resumed.walletLinks;
  await resumedLink.onclick({preventDefault(){}});await tick();
  assert.deepEqual(resumed.calls,[['fee-review',item.hash]]);
  assert.match(resumed.dialog.querySelector('[data-info]').textContent,/지갑의 최근 거래/);
});

async function feeErrorFixture(chainId,target,failure,{prepareFails=false}={}){
  const item=record(chainId,target),id=ethers.id('fee-error-'+chainId+'-'+target),methods=[];
  const provider={request:async({method})=>{
    methods.push(method);
    if(method==='eth_estimateGas')return '0x5208';
    if(method==='eth_gasPrice')return '0x1';
    if(method==='eth_sendTransaction')throw failure;
    throw Error('unexpected '+method);
  }};
  const bill={stage:'fee_due',original:item.hash,chainId,target,payer,
    revenueVault,feeBps:5000,gasWei:'10',orderFeeWei:'0',feeWei:'5',id};
  const reply=async action=>{
    if(action==='fee-review')return bill;
    if(action==='fee-prepare'){
      if(prepareFails)throw failure;
      return {...bill,tx:{from:payer,to:revenueVault,value:'0x5',data:id,nonce:'0x1',chainId:ethers.toQuantity(chainId)}};
    }
    throw Error('unexpected '+action);
  };
  const open=async ui=>{
    if(chainId===137){
      const [link]=ui.walletLinks;await link.onclick({preventDefault(){}});
    }else{
      await ui.change(chainId);await ui.floating().onclick();
    }
    await tick();
  };
  const ui=await mount({local:[item],provider,reply});
  await open(ui);
  const pay=ui.dialog.querySelector('[data-pay]'),retry=ui.dialog.querySelector('[data-check]');
  const info=ui.dialog.querySelector('[data-info]');
  const saved=()=>JSON.parse(ui.storage['aegora.fee.v1.'+chainId+'.'+payer+'.'+item.hash]);
  assert.equal(pay.hidden,false);
  return {ui,item,methods,provider,reply,open,pay,retry,info,saved};
}

test('conflicting fee wallet responses preserve uncertainty across chains and block an immediate second request',async()=>{
  const failures=[
    {code:4001,info:{error:{code:'WALLET_TIMEOUT'}}},
    {code:'ACTION_REJECTED',error:{code:'NETWORK_ERROR'}},
    {code:'WALLET_TIMEOUT',data:{originalError:{code:4001}}},
    {code:4001,name:'TimeoutError'},
    {code:'UNKNOWN_ERROR',info:{error:{code:4001}},error:{code:-32002}},
    {code:4001,data:{originalError:{name:'AbortError'}}},
    {code:4001,transactionHash:ethers.id('submitted fee')},
    {code:'ACTION_REJECTED',info:{error:{hash:ethers.id('nested submitted fee')}}},
    {code:4001,error:{transaction:{hash:ethers.id('wallet transaction')}}},
    {code:'UNKNOWN_ERROR',data:{originalError:{code:4001,receipt:{status:0}}}},
    null
  ];
  for(const [chainId,target] of [[137,137],[137,677],[677,677],[56,137],[56,677]]){
    for(const failure of failures){
      const {ui,item,methods,provider,reply,open,pay,retry,info,saved}=await feeErrorFixture(chainId,target,failure);
      await pay.onclick();
      const context=chainId+'->'+target+' '+JSON.stringify(failure);
      assert.equal(saved().paymentUncertain,true,context);
      assert.equal(pay.hidden,true,context);
      assert.equal(retry.hidden,false,context);
      assert.match(info.textContent,/결과를 확인할 수 없습니다.*다시 제출하지 말고/,context);
      await pay.onclick(); // stale tap must not request another transfer
      assert.equal(methods.filter(x=>x==='eth_sendTransaction').length,1,context);
      const resumed=await mount({local:[saved()],provider,reply});
      await open(resumed);
      assert.deepEqual(resumed.calls,[['fee-review',item.hash]],context);
      assert.equal(methods.filter(x=>x==='eth_sendTransaction').length,1,context);
    }
  }
});

test('consistent nested fee rejection ends the unsigned request without prompting a transfer',async()=>{
  for(const failure of [
    {code:'UNKNOWN_ERROR',info:{error:{code:4001}},data:{originalError:{code:'ACTION_REJECTED'}}},
    {error:{code:'4001'}},
    {code:4001,error:{code:'ACTION_REJECTED'}},
    {code:4001,transactionHash:ethers.ZeroHash}
  ]){
    const {ui,item,methods,pay,info,saved}=await feeErrorFixture(137,137,failure);
    await pay.onclick();
    assert.equal(saved().paymentUncertain,undefined);
    assert.equal(pay.hidden,true);
    assert.match(info.textContent,/수수료 이체를 취소.*원거래는 유지/);
    assert.doesNotMatch(info.textContent,/재시도|다시 시도/);
    assert.equal(methods.filter(x=>x==='eth_sendTransaction').length,1);
    assert.deepEqual(ui.calls,[['fee-review',item.hash],['fee-prepare',item.hash]]);
  }
});

test('a prepare failure is not a wallet cancellation before any send request',async()=>{
  const {pay,info,methods,saved}=await feeErrorFixture(137,137,
    Object.assign(Error('fee preparation failed'),{code:4001}),{prepareFails:true});
  await pay.onclick();
  assert.equal(info.textContent,'fee preparation failed');
  assert.equal(saved().paymentUncertain,undefined);
  assert.equal(methods.includes('eth_sendTransaction'),false);
});

for(const [chainId,target] of [[137,137],[137,677],[677,677],[56,137],[56,677]]){
  test('closing fee review before preparation returns prevents a late wallet request '+chainId+'→'+target,async()=>{
    const item=record(chainId,target),id=ethers.id('fee-close-before-prepare'),methods=[];
    const provider={request:async({method})=>{
      methods.push(method);
      if(method==='eth_estimateGas')return '0x5208';
      if(method==='eth_gasPrice')return '0x1';
      if(method==='eth_sendTransaction')throw Object.assign(Error('User rejected'),{code:4001});
      throw Error('unexpected '+method);
    }};
    const bill={stage:'fee_due',original:item.hash,chainId,target,payer,
      revenueVault,feeBps:5000,gasWei:'10',orderFeeWei:'0',feeWei:'5',id};
    const tx={from:payer,to:revenueVault,value:'0x5',data:id,nonce:'0x1',chainId:ethers.toQuantity(chainId)};
    let resolvePreparation;
    const reply=async action=>{
      if(action==='fee-review')return bill;
      if(action==='fee-prepare')return new Promise(resolve=>{resolvePreparation=resolve;});
      throw Error('unexpected '+action);
    };
    const ui=await mount({local:[item],provider,reply,deferClose:true});
    await ui.change(chainId);
    const open=async()=>{
      if(chainId===137)await [...ui.walletLinks][0].onclick({preventDefault(){}});
      else await ui.floating().onclick();
      await tick();
    };
    await open();
    const pay=ui.dialog.querySelector('[data-pay]');
    assert.equal(pay.hidden,false);
    const payment=pay.onclick();
    await tick();
    assert.equal(typeof resolvePreparation,'function');
    // A native dialog loses its open state immediately; the close event is queued.
    ui.dialog.querySelector('[data-close]').onclick();
    assert.equal(ui.dialog.open,false);
    resolvePreparation({...bill,tx,attempt:1});
    await payment;
    assert.deepEqual(methods,['eth_estimateGas','eth_gasPrice'], 'no wallet request after close');
    const storageKey='aegora.fee.v1.'+chainId+'.'+payer+'.'+item.hash;
    assert.deepEqual(JSON.parse(ui.storage[storageKey]),{...item,unsignedAttempt:1});
    ui.flushClose();
    // The original fee stays pending, and reopening is a fresh explicit review.
    await open();
    assert.equal(ui.dialog.open,true);
    assert.equal(pay.hidden,false);
    assert.equal(pay.disabled,false);
    assert.deepEqual(ui.calls,[['fee-review',item.hash],['fee-prepare',item.hash],['fee-review',item.hash]]);
    assert(!methods.includes('eth_sendTransaction'));
  });
}

for(const [chainId,target] of [[137,137],[137,677],[677,677],[56,137],[56,677]]){
  test('failed original or separate fee never settles or reopens payment on '+chainId+'→'+target,async()=>{
    const item=record(chainId,target),paymentHash=ethers.id('failed fee'),id=ethers.id('fee');
    const storageKey='aegora.fee.v1.'+chainId+'.'+payer+'.'+item.hash;
    for(const failure of ['reverted','transfer_failed']){
      const methods=[],events=[];
      const provider={request:async({method})=>{
        methods.push(method);
        if(method==='eth_sendTransaction')return paymentHash;
        return '0x1';
      }};
      const reply=(action,data)=>{
        if(action==='fee-review')return failure==='reverted'?{stage:failure}:
          {...item,stage:'due',original:item.hash,revenueVault,feeBps:5000,gasWei:'10',orderFeeWei:'0',feeWei:'5',id};
        if(action==='fee-prepare')return {stage:'due',attempt:1,tx:{from:payer,to:revenueVault,value:'0x5',
          data:id,nonce:'0x1',chainId:ethers.toQuantity(chainId)}};
        assert.equal(action,'fee-confirm');
        assert.equal(data.paymentHash,paymentHash);
        return {stage:failure,paymentHash};
      };
      const open=async ui=>{
        ui.window.addEventListener('aegora:fee-settled',()=>events.push('settled'));
        ui.window.addEventListener('aegora:fee-failed',e=>events.push(e.detail.failure));
        if(chainId===137)await [...ui.walletLinks][0].onclick({preventDefault(){}});
        else{await ui.change(chainId);await ui.floating().onclick();}
        await tick();
      };
      const ui=await mount({local:[item],provider,reply});
      await open(ui);
      const pay=ui.dialog.querySelector('[data-pay]');
      if(failure==='transfer_failed'){await pay.onclick();await tick();}
      assert.equal(pay.hidden,true);
      assert.equal(ui.dialog.querySelector('[data-check]').hidden,true);
      assert.doesNotMatch(ui.dialog.querySelector('[data-info]').textContent,/다시 시도|재시도/);
      await pay.onclick();
      assert.deepEqual(events,[failure]);
      assert.equal(ui.dialog.querySelector('h2').textContent,failure==='reverted'?'원거래 실패':'수수료 이체 실패');
      if(failure==='reverted'){
        assert.equal(ui.storage[storageKey],undefined);
        assert.deepEqual(methods,[]);
      }else{
        assert.equal(ui.storage[storageKey],undefined);
        ui.dialog.close();
        assert.equal(ui.walletLinks.size,0);
        assert.equal(ui.floating(),undefined);
        // A stale copy from another tab may still have the original transfer hash.
        const next=await mount({local:[{...item,paymentHash}],provider,reply});
        await open(next);
        assert.equal(next.dialog.querySelector('[data-pay]').hidden,true);
        assert.deepEqual(next.calls,[['fee-confirm',item.hash]]);
        assert.deepEqual(methods,['eth_estimateGas','eth_gasPrice','eth_sendTransaction']);
        assert.deepEqual(events,[failure,failure]);
      }
    }
  });
}
test('server reservation and failed preparation after a stale quote never prompt the wallet',async()=>{
  const item=record(137);
  for(const stage of ['transfer_pending','transfer_unverified','transfer_failed','reverted']){
    const calls=[];
    const provider={request:async({method})=>{calls.push(method);return '0x1';}};
    const ui=await mount({local:[item],provider,reply:action=>action==='fee-review'?
      {...item,stage:'due',original:item.hash,revenueVault,feeBps:5000,gasWei:'10',orderFeeWei:'0',feeWei:'5',id:ethers.id('fee')}:
      {stage}});
    await [...ui.walletLinks][0].onclick({preventDefault(){}});await tick();
    const pay=ui.dialog.querySelector('[data-pay]');
    await pay.onclick();await pay.onclick();
    assert.deepEqual(calls,['eth_estimateGas','eth_gasPrice']);
    assert.equal(pay.hidden,true);
    assert.equal(ui.dialog.querySelector('[data-check]').hidden,['reverted','transfer_failed'].includes(stage));
  }
});

test('losing a preparation reply before the wallet opens preserves only that unsigned request',async()=>{
  const item=record(137),methods=[];
  const provider={request:async({method})=>{methods.push(method);return '0x1';}};
  let request;
  const reply=(action,data)=>{
    if(action==='fee-prepare'){request=data.attempt;throw Error('lost preparation');}
    if(request)assert.equal(data.unsignedAttempt,request);
    return {...item,stage:'due',original:item.hash,revenueVault,feeBps:5000,gasWei:'10',orderFeeWei:'0',feeWei:'5',id:ethers.id('fee')};
  };
  const ui=await mount({local:[item],provider,reply});
  await [...ui.walletLinks][0].onclick({preventDefault(){}});await tick();
  const pay=ui.dialog.querySelector('[data-pay]');
  await pay.onclick();
  assert.equal(pay.hidden,true);
  assert.match(request,/^[0-9a-f-]{36}$/);
  await ui.dialog.querySelector('[data-check]').onclick();await tick();
  assert.equal(pay.hidden,false);
  assert.equal(methods.includes('eth_sendTransaction'),false);
});

test('BOT one-touch stops on a failed original or fee and resumes only on a matching settlement',async()=>{
  const entry=await readFile(new URL('../dist/one-touch/entry.mjs',import.meta.url),'utf8');
  const window=new EventTarget(),dialog=new EventTarget(),item=record(677);
  const settle=vm.runInNewContext(entry.slice(entry.indexOf('function settle('),entry.indexOf('async function run('))+'\nsettle',
    {window,$:()=>dialog,check(){},showHash(){}});
  const request={owner:payer,chainId:677};
  for(const failure of ['reverted','transfer_failed',null,undefined]){
    window.AegoraGasFees={track(){
      window.dispatchEvent(new CustomEvent('aegora:fee-settled',{detail:{...item,hash:ethers.id('unrelated')}}));
      if(failure!==undefined)window.dispatchEvent(new CustomEvent(failure?'aegora:fee-failed':'aegora:fee-settled',
        {detail:{...item,failure}}));
      dialog.dispatchEvent(new Event('close'));
    }};
    const result=settle(request,item.hash);
    if(failure)await assert.rejects(result,{message:failure});
    else assert.equal(await result,failure===null);
  }
});
