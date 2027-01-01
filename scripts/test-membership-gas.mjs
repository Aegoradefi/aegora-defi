import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';
import {feeOrder,paymentRequest,payoutSlot,preparePayout,verifyPayout,verifyJoin,verifyPayment,estimateJoin,registry} from '../contracts/operator/membership-gas.mjs';
import {paymentWalletMessage,symbol,units,stageText} from '../site/membership/gas-api.mjs';

const address=n=>ethers.getAddress(ethers.toBeHex(n,20));
const hash=n=>ethers.toBeHex(n,32);
const abi=new ethers.Interface(['function join(address,bytes)','function members(address) view returns(uint256,address)','function validInvite(address,bytes) view returns(bool)']);
const order={chainId:56,payer:address(1),referrer:address(2),collector:address(3),sponsor:address(4),
  orderNonce:hash(11),botNonce:'8',amountWei:'4242',botWei:'1234',validFrom:'70',validUntil:'110'};

test('membership payment explains a pre-send chain change and keeps the checkout retryable',()=>{
  for(const error of [
    Object.assign(Error('Wallet changed'),{code:'WALLET_NOT_READY'}),
    Object.assign(Error('Unrecognized chain ID'),{code:4902}),
    {info:{error:{code:4901,message:'Chain disconnected'}}}
  ]){
    const message=paymentWalletMessage(error,56);
    assert.match(message,/BNB.*거래는 전송되지 않았습니다/);
    assert.match(message,/다시 연결.*같은 결제를 다시 열어/);
  }
  assert.match(paymentWalletMessage(Object.assign(Error('declined'),{code:4001}),137),/취소.*전송되지 않았습니다/);
  assert.match(paymentWalletMessage(Object.assign(Error('pending'),{code:-32002}),137),/기존 승인창/);
});

test('membership payment screen retains the checkout after the wallet chain changes',async()=>{
  const source=(await readFile(new URL('../site/membership/gas.mjs',import.meta.url),'utf8'))
    .replace(/^import[^\n]+\n/,'').replaceAll('export ','');
  const payer=address(101),referrer=address(102),collector=address(103),nodes=new Map(),calls=[];
  const node=id=>{
    if(!nodes.has(id))nodes.set(id,{hidden:false,disabled:false,value:'',textContent:'',
      querySelectorAll:()=>[],querySelector:()=>null,replaceChildren(){},scrollIntoView(){}});
    return nodes.get(id);
  };
  const order={key:'retryable',id:hash(7),stage:'quoted',chainId:56,targetChainId:677,payer,referrer,collector,
    feeBps:5000,baseWei:'10',amountWei:'15',validUntil:String(Math.floor(Date.now()/1000)+300)};
  let walletAttempts=0,walletMode='pre-send-switch',onWalletResponse=async()=>{},currentOrder=order,context;
  const account={address:payer,chainId:56n,provider:{request:async()=>{
    walletAttempts++;
    if(walletMode==='submitted')account.chainId=137n;
    else await onWalletResponse();
    return walletMode==='submitted'?hash(9):hash(10);
  }}};
  const send=async action=>{
    calls.push(action);
    if(action==='order')return currentOrder;
    assert.equal(action,'checkout');
    const selected=currentOrder;
    if(walletMode==='pre-send-switch')account.chainId=137n;
    return {tx:{chainId:'0x38',from:payer,to:collector,data:selected.id,value:'0xa'},order:{...selected,stage:'checkout'}};
  };
  const window=new EventTarget();
  Object.assign(window,{AegoraAccount:account,AegoraGasFees:{}});
  const saved=new Map(),localStorage={getItem:key=>saved.get(key)??null,setItem:(key,value)=>saved.set(key,value),removeItem:key=>saved.delete(key)};
  context=vm.createContext({window,document:{getElementById:node,createElement:()=>({})},localStorage,
    location:{origin:'https://example.test',href:'https://example.test/membership/'},URL,BigInt,Date,setTimeout,
    send,symbol,units,stageText,paymentWalletMessage,ethers});
  vm.runInContext(source+'\nglobalThis.bridge={refreshGas,setGasInvite};',context);
  await context.bridge.refreshGas(677);
  context.bridge.setGasInvite({ref:referrer,kind:'issued'});
  assert.equal(node('gas-pay').hidden,false);
  await node('gas-pay').onclick();
  assert.deepEqual(calls,['order','checkout']);
  assert.equal(walletAttempts,0);
  assert.equal(node('gas-hash').value,'');
  assert.match(node('gas-status').textContent,/BNB.*거래는 전송되지 않았습니다/);
  walletMode='submitted';account.chainId=56n;
  context.bridge.setGasInvite({ref:referrer,kind:'issued'});
  assert.equal(node('gas-pay').hidden,false);
  await node('gas-pay').onclick();
  assert.deepEqual(calls,['order','checkout','checkout']);
  assert.equal(walletAttempts,1);
  assert.equal(node('gas-hash').value,hash(9));
  assert.equal(node('gas-pay').hidden,true);
  assert.match(node('gas-status').textContent,/제출됐지만.*이 거래 해시로 상태를 확인/);

  const replaced={...order,key:'old-order',id:hash(8)},active={...order,key:'active-order',id:hash(11),stage:'checkout'};
  account.chainId=56n;walletMode='replaced';currentOrder=replaced;
  await context.bridge.refreshGas(677);
  context.bridge.setGasInvite({ref:referrer,kind:'issued'});
  onWalletResponse=async()=>{currentOrder=active;await context.bridge.refreshGas(677);};
  await node('gas-pay').onclick();
  assert.equal(saved.get('aegora.gas.payment.old-order'),hash(10));
  assert.equal(node('gas-hash').value,'');
  assert.doesNotMatch(node('gas-status').textContent,new RegExp(hash(10)));
  assert.deepEqual(calls,['order','checkout','checkout','order','checkout','order']);

  currentOrder={...order,key:'restored-order',id:hash(12)};
  await context.bridge.refreshGas(677);
  context.bridge.setGasInvite({ref:referrer,kind:'issued'});
  onWalletResponse=async()=>{
    account.address=referrer;
    const original=currentOrder;
    currentOrder={...active,payer:referrer};
    await context.bridge.refreshGas(677);
    assert.equal(node('gas-hash').value,'');
    account.address=payer;
    currentOrder={...original,stage:'checkout'};
    await context.bridge.refreshGas(677);
    context.bridge.setGasInvite({ref:referrer,kind:'issued'});
  };
  await node('gas-pay').onclick();
  assert.equal(saved.get('aegora.gas.payment.restored-order'),hash(10));
  assert.equal(node('gas-hash').value,hash(10));
  assert.equal(node('gas-pay').hidden,true);
  assert.match(node('gas-status').textContent,/다시 결제하지 말고.*결제 확인/);
  assert.equal(walletAttempts,3);
  assert.ok(!calls.includes('payment'));
});
function ledger(chainId,req,extra={}){
  const block={number:'0x9',hash:hash(9),timestamp:'0x64'};
  const tx={from:req.from,to:req.to,input:req.data,value:req.value,nonce:req.nonce||'0x0',chainId:ethers.toQuantity(chainId),hash:hash(42),blockHash:block.hash,blockNumber:block.number};
  const receipt={status:'0x1',transactionHash:tx.hash,blockNumber:block.number,blockHash:block.hash};
  const values={eth_chainId:tx.chainId,eth_getTransactionByHash:tx,eth_getTransactionReceipt:receipt,
    eth_getTransactionCount:'0x8',eth_estimateGas:'0x5208',eth_gasPrice:'0x5',...extra};
  return {values,block,send:async(method,args)=>{
    if(method==='eth_getBlockByNumber')return args[0]==='finalized' ? (values.head||block) : block;
    if(method==='eth_call'){
      const call=abi.parseTransaction({data:args[0].data});
      return abi.encodeFunctionResult(call.name,call.name==='validInvite'?[true]:(values.member||[0n,ethers.ZeroAddress]));
    }
    return values[method];
  }};
}
for(const chainId of [56,137]){
  test('native membership payment and BOT fulfillment on source '+chainId,async()=>{
    const o={...feeOrder({...order,chainId}),botNonce:order.botNonce};
    const request=paymentRequest(o),src=ledger(chainId,request),bot=ledger(677,request);
    const payout=await preparePayout(src,bot,o,hash(42));
    assert.equal(payout.from,o.sponsor);
    assert.equal(payout.to,o.payer);
    assert.equal(payout.nonce,'0x8');
    assert.equal(payout.value,ethers.toQuantity(BigInt(o.botWei)));
    assert.equal((await verifyPayout(ledger(677,payout),o,hash(42))).hash,hash(9));
    assert.equal((await estimateJoin(bot,o,'0x1234')).estimatedWei,105000n);
    const join={from:o.payer,to:registry,data:abi.encodeFunctionData('join',[o.referrer,'0x1234']),value:'0x0'};
    const confirmed=ledger(677,join,{member:[2n,o.referrer]});
    assert.equal((await verifyJoin(confirmed,o,hash(42))).address,o.payer);
    confirmed.values.member=[2n,address(7)];
    await assert.rejects(verifyJoin(confirmed,o,hash(42)),/referrer/);
    bot.values.eth_getTransactionCount='0x9';
    await assert.rejects(preparePayout(src,bot,o,hash(42)),/nonce/);
  });
}
test('quotes bind both native legs and reject mismatching or unfinalized payments',async()=>{
  const request=paymentRequest(order);
  for(const mod of [{chainId:137},{collector:address(7)},{sponsor:address(6)},{referrer:address(6)},{amountWei:'1'},{botWei:'1'},{orderNonce:hash(12)}])
    assert.notEqual(feeOrder(order).id,feeOrder({...order,...mod}).id);
  for(const mod of [{value:'0x1'},{data:hash(2)},{to:address(7)},{from:address(8)}])
    await assert.rejects(verifyPayment(ledger(56,{...request,...mod}),order,hash(42)));
  await assert.rejects(verifyPayment(ledger(137,request),order,hash(42)));
  const src=ledger(56,request);
  src.values.head={...src.block,number:'0x8'};
  await assert.rejects(verifyPayment(src,order,hash(42)));
  delete src.values.head;
  src.block.timestamp='0x80';
  await assert.rejects(verifyPayment(src,order,hash(42)),/window/);
  src.block.timestamp='0x64';
  src.values.eth_getTransactionReceipt.blockHash=hash(8);
  await assert.rejects(verifyPayment(src,order,hash(42)));
  assert.throws(()=>feeOrder({...order,amountWei:'0'}));
  assert.throws(()=>feeOrder({...order,payer:order.referrer}));
});

import {gasDesk,gasRoute,quoteAmounts} from '../worker/membership-gas.mjs';
import {revenueVault} from '../worker/ai-deployment.mjs';
import {operator} from '../closed-beta/bot.mjs';

function memoryStore(){
  const values=new Map();
  return {
    get:async key=>Array.isArray(key)?new Map(key.map(k=>[k,values.get(k)])):values.get(key),
    put:async(key,value)=>values.set(key,value),
    delete:async key=>values.delete(key),
    list:async({prefix,limit,startAfter})=>new Map([...values].filter(([key])=>key.startsWith(prefix)&&(!startAfter||key>startAfter)).sort().slice(0,limit)),
    transaction:async function(fn){return fn(this);}
  };
}
test('fee uses the quoted native exchange rate and adds 50 percent once, rounding only in wei',()=>{
  assert.deepEqual(quoteAmounts(ethers.parseEther('0.01'),ethers.parseEther('0.2')),{
    baseWei:'2000000000000000',feeWei:'1000000000000000',amountWei:'3000000000000000'});
  assert.deepEqual(quoteAmounts(1n,ethers.parseEther('1.1')),{baseWei:'2',feeWei:'1',amountWei:'3'});
  assert.throws(()=>quoteAmounts(10n,0n));
});
for(const [chainId,targetChainId] of [[56,677],[137,677],[56,137]]){
  for(const failFee of [false,true])test('membership gas desk '+(failFee?'holds a failed fee':'settles one funded checkout')+' on '+chainId+' for '+targetChainId,async()=>{
    const applicant={address:order.payer,chainId:String(chainId),ownerKey:true}, admin={address:operator,chainId:String(targetChainId),ownerKey:true};
    const sample=paymentRequest({...order,chainId});
    const source=ledger(chainId,sample),bot=ledger(targetChainId,sample);
    Object.assign(source.values,{eth_getCode:'0x',eth_getTransactionCount:'0x0'});
    Object.assign(bot.values,{eth_getCode:'0x',eth_getBalance:'0x1000000'});
    const storage=memoryStore();
    let clock=98, signature=null;
    const api=async(action,input={},session=applicant)=>{
      const r=await gasDesk(storage,{POLYGON_MEMBERSHIP:address(77)}, {action,input:{...input,targetChainId},session},
        id=>id===targetChainId?bot:source,async(_env,_ref,_kind,selected)=>{
          assert.equal(selected.registry,targetChainId===137?address(77):registry);return signature;
        },()=>clock);
      return [r.status,await r.json()];
    };
    const joinRequest={referrer:order.referrer,invitation:'issued'};
    assert.equal((await api('request',joinRequest))[0],409);
    signature='0x1234';
    const [status,row]=await api('request',joinRequest);
    assert.equal(status,200);
    const key=row.key;
    assert.equal((await api('request',joinRequest))[1].key,key);
    assert.equal((await api('queue',{},admin))[1].length,1);
    for(const action of ['queue','quote','prepare','payout']) assert.equal((await api(action,{key}))[0],403);
    assert.equal((await api('order',{key},{address:order.sponsor,chainId:String(chainId)}))[0],403);
    const quote=async()=>api('quote',{key,rate:'2'},admin);
    bot.values.eth_getBalance='0x0';
    assert.equal((await quote())[0],409);
    bot.values.eth_getBalance='0x1000000';
    const [,first]=await quote();
    const checkout=async id=>api('checkout',{key,id});
    clock=1000;
    assert.equal((await checkout(first.id))[0],409);
    const [,priced]=await quote();
    assert.equal(priced.amountWei,'315000');
    assert.equal(priced.feeWei,'105000');
    assert.equal(priced.feeBps,5000);
    assert.equal(priced.targetChainId,targetChainId);
    assert.equal((await api('queue',{}, {...admin,chainId:targetChainId===137?'677':'137'}))[0],403);
    assert.equal(priced.botWei,'105000');
    assert.equal((await checkout(first.id))[0],409);
    bot.values.eth_getBalance='0x0';
    assert.equal((await checkout(priced.id))[0],409);
    bot.values.eth_getBalance='0x1000000';
    const [ok,accepted]=await checkout(priced.id);
    assert.equal(ok,200);
    assert.equal(BigInt(accepted.tx.value),210000n);
    assert.deepEqual((await checkout(priced.id))[1].tx,accepted.tx);
    assert.equal((await api('prepare',{key},admin))[0],409);
    source.values.eth_getTransactionCount='0x1';
    assert.equal((await checkout(priced.id))[0],409);
    source.values.eth_getTransactionByHash={...source.values.eth_getTransactionByHash,...accepted.tx,input:accepted.tx.data};
    source.block.timestamp=ethers.toQuantity(clock+(chainId===56?950:500));
    source.values.eth_getTransactionReceipt.status='0x0';
    assert.equal((await api('payment',{key,hash:hash(42)}))[0],422);
    source.values.eth_getTransactionReceipt.status='0x1';
    const mixedCaseHash='0x'+hash(42).slice(2).toUpperCase();
    const pending=(await api('payment',{key,hash:mixedCaseHash}))[1];
    assert.equal(pending.stage,'fee_due');
    assert.equal((await api('payment',{key,hash:mixedCaseHash}))[1].stage,'fee_due');
    assert.equal((await api('prepare',{key},admin))[0],409);
    const bill={key,hash:hash(42)};
    const baseTx=source.values.eth_getTransactionByHash,baseReceipt=source.values.eth_getTransactionReceipt;
    Object.assign(baseReceipt,{effectiveGasPrice:'0x3',gasUsed:'0x5'});
    const quoteFee=(await api('fee-prepare',bill))[1];
    assert.equal(quoteFee.feeWei,'105008');
    assert.equal(quoteFee.tx.to,revenueVault);
    assert.equal(quoteFee.tx.chainId,ethers.toQuantity(chainId));
    const feeTx={...baseTx,...quoteFee.tx,input:quoteFee.tx.data,hash:hash(43)};
    const read=source.send;
    source.send=async(method,params)=>{
      if(params[0]===hash(43) && method==='eth_getTransactionByHash')return feeTx;
      if(params[0]===hash(43) && method==='eth_getTransactionReceipt')return {...baseReceipt,transactionHash:hash(43),status:failFee?'0x0':'0x1'};
      return read(method,params);
    };
    const confirm=()=>api('fee-confirm',{...bill,paymentHash:hash(43)});
    if(failFee){
      assert.equal((await confirm())[1].stage,'transfer_failed');
      assert.equal((await api('fee-prepare',bill))[1].tx,undefined);
      const failed=(await api('order'))[1];
      assert.equal(failed.stage,'fee_failed');
      assert.equal(failed.paymentHash,hash(42));
      assert.equal(failed.feeFailureHash,hash(43));
      assert.equal(failed.feeHash,undefined);
      assert.equal((await api('prepare',{key},admin))[0],409);
      assert.equal((await api('queue',{},admin))[1][0].stage,'fee_failed');
      const report=(await api('fee-report',{},admin))[1];
      assert.equal(report.totals[chainId],undefined);
      assert.equal(report.due[chainId],'105008');
      assert.equal(report.rows.length,0);
      assert.equal(report.failures[0].paymentHash,hash(43));
      assert.equal(report.failures[0].original,hash(42));
      assert.deepEqual((await api('fee-pending'))[1],[]);
      return;
    }
    assert.equal((await confirm())[1].stage,'paid');
    assert.equal((await confirm())[1].stage,'paid');
    const fees=(await api('fee-report',{},admin))[1];
    assert.equal(fees.totals[chainId],'105008');
    assert.equal(fees.due[chainId],'0');
    const received=(await api('order'))[1];
    if(chainId===56){
      assert.equal(received.stage,'late');
      assert.equal((await api('prepare',{key},admin))[0],409);
      assert.equal((await api('accept-late',{key,hash:hash(42)}))[0],403);
      assert.equal((await api('accept-late',{key,hash:hash(42)},admin))[1].stage,'paid');
    }else assert.equal(received.stage,'paid');
    assert.equal((await api('payment',{key,hash:hash(42)}))[1].stage,'paid');
    const [,payout]=await api('prepare',{key},admin);
    assert.equal(payout.order.stage,'paying');
    assert.equal(payout.tx.chainId,ethers.toQuantity(targetChainId));
    assert.equal(payout.tx.from,operator);
    assert.equal(payout.tx.to,applicant.address);
    const funded=await api('payout',{key,hash:hash(42)},admin);
    assert.equal(funded[0],422);
    bot.values.eth_getTransactionByHash={...bot.values.eth_getTransactionByHash,...payout.tx,input:payout.tx.data};
    assert.equal((await api('payout',{key,hash:hash(42)},admin))[1].stage,'funded');
    assert.equal((await api('payout',{key,hash:hash(42)},admin))[1].stage,'funded');
    assert.equal((await api('prepare',{key},admin))[0],409);
    assert.equal(await storage.get('gas-reserved'),'0');
    assert.deepEqual((await api('queue',{},admin))[1],[]);
    assert.equal((await api('order',{}, {...applicant,chainId:'677'}))[1].referrer,order.referrer);
  });
}
test('sponsor and payer routes require a signed session and matching origin',async()=>{
  const url='https://aegora-defi.com/api/membership-gas/';
  const request=(action,origin)=>new Request(url+action,{method:'POST',headers:{'Content-Type':'application/json',Origin:origin},body:'{}'});
  const same='https://aegora-defi.com';
  const user=async()=>({address:order.payer,chainId:'56',ownerKey:true});
  assert.equal((await gasRoute(request('order','https://another.example'),{},user)).status,403);
  assert.equal((await gasRoute(request('quote',same),{},user)).status,403);
  assert.equal((await gasRoute(request('order',same),{},async()=>null)).status,403);
  const forwarded=[];
  const env={WALLET_ACCESS:{idFromName:n=>n,get:()=>({fetch:async(u,o)=>{forwarded.push(JSON.parse(o.body));return Response.json(null);}})}};
  for(const id of ['56','137','677']){
    assert.equal((await gasRoute(request('order',same),env,async()=>({address:order.payer,chainId:id,ownerKey:true}))).status,200);
    assert.equal(forwarded.at(-1).session.chainId,id);
  }
});

test('BOT payout recovery returns the confirmed hash or renews a definitively consumed nonce',async()=>{
  const o={...feeOrder(order),botNonce:'8',botBlock:'0x9'};
  const payout={from:o.sponsor,to:o.payer,data:o.id,value:ethers.toQuantity(BigInt(o.botWei)),nonce:'0x8'};
  const bot=ledger(677,payout,{eth_getTransactionCount:'0x9'});
  bot.block.transactions=[bot.values.eth_getTransactionByHash];
  assert.deepEqual(await payoutSlot(bot,o),{hash:hash(42)});
  bot.values.eth_getTransactionReceipt.status='0x0';
  assert.deepEqual(await payoutSlot(bot,o),{botBlock:'0x9',botNonce:'9'});
  bot.values.eth_getTransactionReceipt.status='0x1';
  bot.block.transactions[0].to=order.referrer;
  assert.deepEqual(await payoutSlot(bot,o),{botBlock:'0x9',botNonce:'9'});
  bot.values.eth_getTransactionCount='0x8';
  assert.deepEqual(await payoutSlot(bot,o),{botBlock:'0x9',botNonce:'8'});
});

for(const target of [677,137]){
  test('direct fee on '+target+' validates the actual gas, recipient and receipt and never charges a fee transfer',async()=>{
    const from=order.payer,to=target===677?registry:address(77);
    const storage=memoryStore(),user={address:from,chainId:String(target),ownerKey:true};
    const admin={address:operator,chainId:String(target),ownerKey:true};
    const chain=ledger(target,{from,to,value:'0x0',data:abi.encodeFunctionData('join',[order.referrer,'0x1234'])},{eth_getCode:'0x'});
    const tx=chain.values.eth_getTransactionByHash,receipt=chain.values.eth_getTransactionReceipt;
    Object.assign(receipt,{gasUsed:'0x5208',effectiveGasPrice:'0x9'});
    Object.assign(tx,{gasPrice:'0x12345',type:'0x2'});
    const api=async(action,more={},session=user)=>{
      const r=await gasDesk(storage,{POLYGON_MEMBERSHIP:address(77)},{action,session,input:{targetChainId:target,hash:hash(42),...more}},()=>chain);
      return [r.status,await r.json()];
    };
    receipt.status='0x0';
    assert.equal((await api('fee-review'))[1].stage,'reverted');
    receipt.status='0x1';
    assert.equal((await api('fee-review',{},{...user,address:address(99)}))[0],409);
    const [,bill]=await api('fee-review');
    assert.equal((await api('fee-pending'))[1].length,1);
    assert.equal((await api('fee-pending',{},{...user,address:address(8)}))[1].length,0);
    assert.equal(bill.gasWei,'189000');
    assert.equal(bill.feeWei,'94500');
    assert.equal((await api('fee-report'))[0],403);
    assert.equal((await api('fee-report',{},admin))[1].due[target],'94500');
    const [,draft]=await api('fee-prepare');
    assert.equal(draft.tx.to,revenueVault);
    assert.equal((await api('fee-prepare'))[1].stage,'transfer_pending');
    const confirm=()=>api('fee-confirm',{paymentHash:hash(43)});
    Object.assign(tx,draft.tx,{hash:hash(43),input:draft.tx.data});
    receipt.transactionHash=hash(43);
    for(const change of [{from:address(4)},{to:address(6)},{value:'0x1'},{nonce:'0x1'},{input:hash(5)},{chainId:'0x38'}]){
      const before={...tx};Object.assign(tx,change);
      assert.notEqual((await confirm())[0],200);Object.assign(tx,before);
    }
    assert.equal((await api('fee-review',{hash:hash(43)}))[0],409);
    chain.values.eth_getTransactionCount='0x9';
    chain.block.transactions=[tx];
    const replaced=(await api('fee-confirm',{paymentHash:hash(44)}))[1];
    assert.equal(replaced.stage,'paid');
    assert.equal(replaced.paymentHash,hash(43));
    assert.equal((await confirm())[1].stage,'paid');
    assert.equal((await api('fee-prepare'))[1].tx,undefined);
    const report=(await api('fee-report',{},admin))[1];
    assert.equal(report.totals[target],'94500');assert.equal(report.due[target],'0');
    assert.equal(report.rows.length,1);
    assert.deepEqual((await api('fee-pending'))[1],[]);
  });
}
test('the old BOT desk remains intact and only the signed Polygon operator enters its isolated desk',async()=>{
  const desks=[];
  const env={WALLET_ACCESS:{idFromName:n=>n,get:n=>({fetch:async()=>{desks.push(n);return Response.json([]);}})}};
  const check=async(chainId,targetChainId,ownerKey=true)=>{
    const origin='https://aegora-defi.com';
    const req=new Request(origin+'/api/membership-gas/queue',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({targetChainId})});
    return (await gasRoute(req,env,async()=>({chainId:String(chainId),address:operator,ownerKey}))).status;
  };
  assert.equal(await check(677,137),403);assert.equal(await check(137,677),403);
  assert.equal(await check(137,137,false),403);
  assert.equal(await check(137,56),400);assert.equal(await check(677,undefined),200);
  assert.equal(await check(137,137),200);
  assert.deepEqual(desks,['membership-gas-desk-v1','membership-gas-desk:137:v1']);
});

import {joinReceipts} from '../worker/join-receipts.mjs';
for(const chainId of [677,137]){
  test('admin join receipts match the canonical registration, not setup or a reverted call on '+chainId,async()=>{
    const member=address(9),ref=address(10),target=chainId===677?registry:address(77);
    const env={POLYGON_MEMBERSHIP:address(77)};
    const iface=new ethers.Interface(['event MemberJoined(uint256 level,address indexed member,address indexed referrer)']);
    const event=(level,who,parent)=>({address:target,transactionHash:hash(42),...iface.encodeEventLog('MemberJoined',[level,who,parent])});
    const log=event(2,member,ref);
    const chain=ledger(chainId,{from:member,to:target,data:abi.encodeFunctionData('join',[ref,'0x1234']),value:'0x0'},
      {eth_getLogs:[event(1,ref,ethers.ZeroAddress),log,log]});
    const r=chain.values.eth_getTransactionReceipt;
    Object.assign(r,{from:member,to:target,effectiveGasPrice:'0x3',gasUsed:'0x5208',logs:[log]});
    const report=(extra='')=>joinReceipts(env,chainId,new URLSearchParams('chain='+chainId+extra),chain.send,chain.send);
    assert.equal((await report()).rows.length,1);
    assert.equal((await report('&tx='+hash(42))).rows[0].gasWei,'63000');
    assert.equal((await report('&chain=137')).error,'wrong_network');
    assert.equal((await report('&tx=0x22')).error,'bad_hash');
    r.status='0x0';
    assert.equal((await report()).incomplete,true);
    r.status='0x1';r.logs=[event(2,member,address(98))];
    assert.equal((await report('&tx='+hash(42))).error,'unconfirmed');
    r.logs=[log];r.to=address(2);
    assert.equal((await report()).rows.length,0);
  });
}

test('a paid sponsorship covers its matching join, but not an unrelated paid member transaction',async()=>{
  const user={address:order.payer,chainId:'677',ownerKey:true};
  const storage=memoryStore(),key=hash(11);
  await storage.put('gas-active:'+user.address,key);
  await storage.put('gas-order:'+key,{...order,targetRegistry:registry,stage:'funded'});
  const chain=ledger(677,{from:user.address,to:registry,data:abi.encodeFunctionData('join',[order.referrer,'0xaaff']),value:'0x0'});
  const review=async()=>gasDesk(storage,{}, {action:'fee-review',input:{hash:hash(42)},session:user},()=>chain);
  assert.equal((await (await review()).json()).stage,'included');
  const tx=chain.values.eth_getTransactionByHash;
  tx.to=address(33);tx.input='0x12341234';
  assert.equal((await review()).status,409);
  tx.to='0x4E35c3aa6F0890CCF971eb99EF92a7D024C1c94F';
  Object.assign(chain.values.eth_getTransactionReceipt,{gasUsed:'0x1',effectiveGasPrice:'0x1'});
  assert.equal((await (await review()).json()).feeWei,'1');
});

test('pre-upgrade gas quotes keep their previous v1 digest and full transfer amount',()=>{
  const v1=ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(
    ['string','uint256','uint256','address','address','address','address','address','uint256','uint256','bytes32','uint256','uint256'],
    ['Aegora membership gas v1',order.chainId,677,registry,order.payer,order.referrer,order.collector,order.sponsor,
      order.amountWei,order.botWei,order.orderNonce,order.validFrom,order.validUntil]));
  const old=paymentRequest({...order,baseWei:'4040',feeWei:'202'});
  assert.equal(old.data,v1);assert.equal(BigInt(old.value),4242n);
  assert.notEqual(feeOrder({...order,targetChainId:137,targetRegistry:address(77)}).id,v1);
  assert.throws(()=>feeOrder({...order,chainId:137,targetChainId:137,targetRegistry:address(77)}));
  assert.throws(()=>feeOrder({...order,feeBps:5000,baseWei:'4121'}));
});

function feeFixture(target=137){
  const storage=memoryStore(),session={address:order.payer,chainId:String(target),ownerKey:true};
  const chain=ledger(target,{from:order.payer,to:target===137?address(77):registry,value:'0x0',
    data:abi.encodeFunctionData('join',[order.referrer,'0x1234'])},{eth_getCode:'0x'});
  const tx=chain.values.eth_getTransactionByHash,receipt=chain.values.eth_getTransactionReceipt;
  Object.assign(receipt,{gasUsed:'0x5208',effectiveGasPrice:'0x9'});
  const api=async(action,more={})=>{
    const res=await gasDesk(storage,{POLYGON_MEMBERSHIP:address(77)},
      {action,session,input:{targetChainId:target,hash:hash(42),...more}},()=>chain);
    return res.json();
  };
  function mine(draft,status){
    Object.assign(tx,draft.tx,{hash:hash(43),input:draft.tx.data});
    Object.assign(receipt,{transactionHash:hash(43),status});
    chain.values.eth_getTransactionCount='0x9';
    chain.block.transactions=[tx];
  }
  return {storage,chain,tx,receipt,api,mine};
}

for(const target of [137,677]){
  test('reverted original on '+target+' ends without a fee, reservation or debt',async()=>{
    const {api,storage,receipt}=feeFixture(target);
    receipt.status='0x0';
    for(const action of ['fee-review','fee-prepare','fee-confirm']){
      assert.equal((await api(action,{paymentHash:hash(43)})).stage,'reverted');
    }
    assert.deepEqual(await api('fee-pending'),[]);
    assert.equal(await storage.get('fee-due'),undefined);
    assert.equal(await storage.get('gas-fee:'+target+':'+hash(42)),undefined);
  });
  for(const first of ['fee-confirm','fee-review','fee-prepare','replacement']){
    test('finalized fee failure on '+target+' via '+first+' cannot issue a second transfer or settle',async()=>{
      const {api,storage,mine}=feeFixture(target);
      const draft=await api('fee-prepare');
      mine(draft,'0x0');
      const failed=first==='replacement'?await api('fee-confirm',{paymentHash:hash(44)}):
        await api(first,first==='fee-confirm'?{paymentHash:hash(43)}:{});
      assert.equal(failed.stage,'transfer_failed');
      assert.equal(failed.paymentHash,hash(43));
      for(const action of ['fee-review','fee-confirm','fee-prepare']){
        const result=await api(action,{paymentHash:hash(44),unsignedAttempt:draft.attempt});
        assert.equal(result.stage,'transfer_failed');
        assert.equal(result.paymentHash,hash(43));
        assert.equal(result.tx,undefined);
      }
      assert.deepEqual(await api('fee-pending'),[]);
      const failures=await storage.list({prefix:'fee-failure:',limit:10});
      assert.equal(failures.size,1);
      assert.equal([...failures.values()][0].paymentHash,hash(43));
      assert.equal((await storage.get('fee-due'))[target],draft.feeWei);
      assert.equal(await storage.get('fee-totals'),undefined);
      assert.equal((await storage.get('gas-fee:'+target+':'+hash(42))).nonce,draft.nonce);
    });
  }
}
test('unrelated, malformed or unfinalized evidence never closes a fee or creates a fresh transfer',async()=>{
  const {api,mine,storage,tx,receipt,chain}=feeFixture();
  const draft=await api('fee-prepare');
  mine(draft,'0x0');
  const confirm=()=>api('fee-confirm',{paymentHash:hash(43)});
  for(const change of [{from:address(4)},{to:address(6)},{value:'0x1'},{nonce:'0x1'},{input:hash(5)},{chainId:'0x38'}]){
    const before={...tx};Object.assign(tx,change);
    assert.notEqual((await confirm()).stage,'transfer_failed');
    assert.equal((await api('fee-prepare')).tx,undefined);
    Object.assign(tx,before);
  }
  for(const status of [null,'0x2','',undefined]){
    receipt.status=status;
    assert.notEqual((await confirm()).stage,'transfer_failed');
    assert.equal((await api('fee-prepare')).tx,undefined);
  }
  receipt.status='0x0';
  chain.values.head={number:'0x8',hash:hash(8)};
  assert.notEqual((await confirm()).stage,'transfer_failed');
  assert.equal((await storage.get('gas-fee:137:'+hash(42))).stage,'due');
  chain.values.head=chain.block;
  receipt.status='0x1';
  assert.equal((await api('fee-review')).stage,'paid');
  assert.equal((await storage.get('fee-totals'))[137],draft.feeWei);
});
test('an existing fee reservation is check-only, except for a known unsigned wallet request',async()=>{
  const {api,chain}=feeFixture();
  const first=await api('fee-prepare');
  assert.equal((await api('fee-review')).stage,'transfer_pending');
  assert.equal((await api('fee-prepare')).tx,undefined);
  const unsigned={unsignedAttempt:first.attempt};
  const next=await api('fee-prepare',unsigned);
  assert.deepEqual(next.tx,first.tx);
  assert.notEqual(next.attempt,first.attempt);
  assert.equal((await api('fee-prepare',unsigned)).tx,undefined);
  chain.values.eth_getTransactionCount='0x9';
  assert.equal((await api('fee-prepare',{unsignedAttempt:next.attempt})).tx,undefined);
});
test('a lost fee preparation can be matched before signature, but not against a pending wallet send',async()=>{
  const {api,chain}=feeFixture();
  const attempt=crypto.randomUUID();
  await api('fee-prepare',{attempt});
  const unsigned={unsignedAttempt:attempt};
  assert.equal((await api('fee-review',unsigned)).stage,'due');
  const rpc=chain.send;
  chain.send=(method,params)=>method==='eth_getTransactionCount' && params[1]==='pending'?'0x9':rpc(method,params);
  for(const action of ['fee-review','fee-prepare']){
    const body=await api(action,unsigned);
    assert.equal(body.stage,'transfer_pending');
    assert.equal(body.tx,undefined);
  }
});
