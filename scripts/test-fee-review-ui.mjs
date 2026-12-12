import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';

const load=name=>readFile(new URL('../dist/membership/'+name,import.meta.url),'utf8');
const address=n=>ethers.getAddress(ethers.toBeHex(n,20));
const [payer,to,contract]=[4,6,7].map(address);
const runtime='0x6060';
const src=await load('checkout.mjs');
const checkout=await import('data:text/javascript;base64,'+Buffer.from(src
  .replace(/56:[^,}]+,137:[^}]+/,"56:'"+contract+"',137:'"+contract+"'")
  .replace(/const runtimeHash='[^']+'/,"const runtimeHash='"+ethers.keccak256(runtime)+"'")).toString('base64'));
const moduleText=(await load('fee-review.mjs')).replace(/^import .*?;/,'');
const abi=new ethers.Interface(checkout.abi);
const tx={chainId:'0x89',to,from:payer,data:'0xdeadbeef'};
function mount(change={}){
  const storage=new Map(),calls=[],window={confirm:()=>!change.cancel};
  const localStorage={setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k),removeItem:k=>storage.delete(k)};
  let batch;
  const provider={request:async({method,params})=>{
    calls.push(method);
    const chain=tx.chainId;
    if(method==='eth_accounts')return [change.switch && batch?to:payer];
    if(method==='eth_chainId')return chain;
    if(method==='wallet_getCapabilities')return {[chain]:{atomic:{status:change.cap||'supported'}}};
    if(method==='eth_getBalance')return change.balance||'0xffffffffffffffffff';
    if(method==='eth_getCode')return change.code||runtime;
    if(method==='eth_call')return abi.encodeFunctionResult('quote',[10,12500000,Math.floor(Date.now()/1000)+(change.age??200),change.fee||ethers.parseEther('4')]);
    if(method==='wallet_sendCalls'){
      batch=params[0];if(change.reject)throw Object.assign(Error(),{code:4001});
      return {id:batch.id};
    }
    if(method==='wallet_getCallsStatus'){
      const {referenceId,principal,round}=abi.decodeFunctionData('charge',batch.calls[1].data);
      const event=abi.encodeEventLog('Charged',[payer,referenceId,ethers.parseEther('4'),principal,round]);
      const receipt={status:'0x1',transactionHash:ethers.id('receipt'),logs:[{address:change.bad?to:contract,...event}]};
      return {chainId:chain,id:params[0],atomic:!change.split,status:200,receipts:[receipt]};
    }
    throw Error('unexpected '+method);
  }};
  const reload=()=>vm.runInNewContext(moduleText,{...checkout,window,ethers,localStorage,setTimeout});
  reload();
  return {calls,batch:()=>batch,storage,reload,send:(action=tx,charge)=>window.AegoraCheckout.send(provider,action,()=>true,5n,charge)};
}
test('one atomic request preserves caller and combines action with the USD 0.50 native charge',async()=>{
  const ui=mount();
  assert.equal((await ui.send()).hash,ethers.id('receipt'));
  assert.equal(ui.storage.size,0);
  const batch=ui.batch();
  assert.ok(batch.atomicRequired);assert.equal(batch.chainId,tx.chainId);
  assert.equal(batch.from,payer);assert.equal(batch.calls.length,2);
  assert.equal(batch.calls[0].to,tx.to);assert.equal(batch.calls[0].data,tx.data);
  assert.equal(batch.calls[1].to,contract);assert.equal(BigInt(batch.calls[1].value),ethers.parseEther('4'));
  assert.equal(ui.calls.filter(m=>m==='wallet_sendCalls').length,1);
  assert.ok(!ui.calls.includes('eth_sendTransaction'));
});
test('stale or inconsistent prices, invalid code, cancellation, upgrades and unsupported wallets fail before submission',async()=>{
  for(const cfg of [{balance:ethers.toQuantity(ethers.parseEther('4')+2n)},{age:-1},{fee:1n},{code:'0x42'},{cancel:true},{cap:'ready'},{cap:'unsupported'}]){
    const ui=mount(cfg);await assert.rejects(ui.send());
    assert.equal(ui.batch(),undefined);assert.equal(ui.storage.size,0);
  }
  const ui=mount();
  await assert.rejects(ui.send({...tx,chainId:'0x2a5'}),/BOT/);
  assert.equal(ui.calls.length,0);
});
test('unverified receipts never authorize a new payment after a reload',async()=>{
  for(const cfg of [{bad:true},{split:true}]){
    const ui=mount(cfg);
    await assert.rejects(ui.send());ui.reload();
    await assert.rejects(ui.send());
    assert.equal(ui.calls.filter(m=>m==='wallet_sendCalls').length,1);
    assert.equal(ui.storage.size,1);
  }
  const cancelled=mount({reject:true});await assert.rejects(cancelled.send());
  assert.equal(cancelled.storage.size,0);
});

test('BNB sponsorship validates the wallet quote and makes exactly one payment, with no follow-up transfer',async()=>{
  const source=(await load('gas.mjs')).replace(/^import [^;]+;/gm,'').replaceAll('export ','');
  for(const mode of ['valid','changed','wrongCode','tampered','BOT']){
    const nodes=new Map(),sent=[],requests=[],values=new Map();
    const get=id=>{
      if(!nodes.has(id))nodes.set(id,{value:'',querySelectorAll:()=>[],replaceChildren(){}});
      return nodes.get(id);
    };
    const doc={getElementById:get,createElement:()=>({})};
    const deadline=String(Math.floor(Date.now()/1000)+240);
    const order={version:3,stage:'quoted',chainId:56,targetChainId:mode==='BOT'?677:137,id:ethers.id('q'),
      key:ethers.id('key'),round:'1',rate:'0.5',feeWei:'1000000000000000',amountWei:'1000000000000050',baseWei:'50',
      botWei:'100',payer,referrer:to,collector:contract,priceE8:'50000000000',validUntil:deadline};
    const provider={request:async({method,params})=>{
      if(method==='eth_chainId')return '0x38';
      if(method==='eth_getCode')return mode==='wrongCode'?'0x':runtime;
      if(method==='eth_call')return abi.encodeFunctionResult('quote',[1,order.priceE8,deadline,order.feeWei]);
      if(method==='eth_accounts')return [mode==='changed'?to:payer];
      assert.equal(method,'eth_sendTransaction');sent.push(params[0]);return ethers.id('paid');
    }};
    const send=async action=>{
      requests.push(action);
      if(action==='order')return order;
      if(action==='payment')return {...order,stage:'paid'};
      assert.equal(action,'checkout');
      return {order:{...order,stage:'checkout',sourceNonce:'7'},tx:{from:payer,to:contract,chainId:'0x38',
        value:mode==='tampered'?'0x3':ethers.toQuantity(BigInt(order.amountWei)),nonce:'0x7',data:checkout.paymentData(ethers,order)}};
    };
    const window={AegoraAccount:{address:payer,chainId:56n,provider}};
    const ui=vm.runInNewContext(source+'\n;({refreshGas,setGasInvite})',{...checkout,ethers,window,document:doc,
      localStorage:{setItem:(k,v)=>values.set(k,v),getItem:k=>values.get(k)},send,stageText:()=>({}),symbol:String,units:String});
    await ui.refreshGas(order.targetChainId);ui.setGasInvite({ref:to});
    assert.equal(get('gas-pay').hidden,mode==='BOT');
    await get('gas-pay').onclick();
    assert.equal(sent.length,mode==='valid'?1:0);
    if(mode==='valid'){
      assert.equal(BigInt(sent[0].value),BigInt(order.amountWei));
      assert.deepEqual(requests,['order','checkout','payment']);
    }
    if(['wrongCode','BOT'].includes(mode))assert.deepEqual(requests,['order']);
  }
});

test('a one-touch fee uses the server reservation and rejects a different collector before sending',async()=>{
  const ui=mount(),id=ethers.id('slot');
  await assert.rejects(ui.send(tx,{id,collector:to}));
  assert.equal(ui.batch(),undefined);
  await ui.send(tx,{id,collector:contract});
  assert.equal(abi.decodeFunctionData('charge',ui.batch().calls[1].data).referenceId,id);
});
