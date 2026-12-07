import test from 'node:test';
import assert from 'node:assert/strict';
import ethers from '../public/evm/ethers.umd.min.js';
import {feeOrder,paymentRequest,payoutSlot,preparePayout,verifyPayout,verifyJoin,verifyPayment,estimateJoin,registry} from '../contracts/operator/membership-gas.mjs';

const address=n=>ethers.getAddress(ethers.toBeHex(n,20));
const hash=n=>ethers.toBeHex(n,32);
const abi=new ethers.Interface(['function join(address,bytes)','function members(address) view returns(uint256,address)','function validInvite(address,bytes) view returns(bool)']);
const order={chainId:56,payer:address(1),referrer:address(2),collector:address(3),sponsor:address(4),
  orderNonce:hash(11),botNonce:'8',amountWei:'4242',botWei:'1234',validFrom:'70',validUntil:'110'};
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
test('fee uses the quoted native exchange rate and adds five percent once',()=>{
  assert.deepEqual(quoteAmounts(ethers.parseEther('0.01'),ethers.parseEther('0.2')),{
    baseWei:'2000000000000000',feeWei:'100000000000000',amountWei:'2100000000000000'});
  assert.deepEqual(quoteAmounts(1n,ethers.parseEther('1.1')),{baseWei:'2',feeWei:'0',amountWei:'2'});
  assert.throws(()=>quoteAmounts(10n,0n));
});
for(const chainId of [56,137]){
  test('membership gas desk settles one funded checkout on '+chainId,async()=>{
    const applicant={address:order.payer,chainId:String(chainId)}, admin={address:operator,chainId:'677'};
    const sample=paymentRequest({...order,chainId});
    const source=ledger(chainId,sample),bot=ledger(677,sample);
    Object.assign(source.values,{eth_getCode:'0x',eth_getTransactionCount:'0x0'});
    Object.assign(bot.values,{eth_getCode:'0x',eth_getBalance:'0x1000000'});
    const storage=memoryStore();
    let clock=98, signature=null;
    const api=async(action,input={},session=applicant)=>{
      const r=await gasDesk(storage,{}, {action,input,session},id=>id===677?bot:source,async()=>signature,()=>clock);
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
    assert.equal(priced.amountWei,'220500');
    assert.equal(priced.botWei,'105000');
    assert.equal((await checkout(first.id))[0],409);
    bot.values.eth_getBalance='0x0';
    assert.equal((await checkout(priced.id))[0],409);
    bot.values.eth_getBalance='0x1000000';
    const [ok,accepted]=await checkout(priced.id);
    assert.equal(ok,200);
    assert.deepEqual((await checkout(priced.id))[1].tx,accepted.tx);
    assert.equal((await api('prepare',{key},admin))[0],409);
    source.values.eth_getTransactionCount='0x1';
    assert.equal((await checkout(priced.id))[0],409);
    source.values.eth_getTransactionByHash={...source.values.eth_getTransactionByHash,...accepted.tx,input:accepted.tx.data};
    source.block.timestamp=ethers.toQuantity(clock+(chainId===56?950:500));
    source.values.eth_getTransactionReceipt.status='0x0';
    assert.equal((await api('payment',{key,hash:hash(42)}))[0],422);
    source.values.eth_getTransactionReceipt.status='0x1';
    const received=(await api('payment',{key,hash:hash(42)}))[1];
    if(chainId===56){
      assert.equal(received.stage,'late');
      assert.equal((await api('prepare',{key},admin))[0],409);
      assert.equal((await api('accept-late',{key,hash:hash(42)}))[0],403);
      assert.equal((await api('accept-late',{key,hash:hash(42)},admin))[1].stage,'paid');
    }else assert.equal(received.stage,'paid');
    assert.equal((await api('payment',{key,hash:hash(42)}))[1].stage,'paid');
    const [,payout]=await api('prepare',{key},admin);
    assert.equal(payout.order.stage,'paying');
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
