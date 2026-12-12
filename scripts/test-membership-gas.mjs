import test from 'node:test';
import assert from 'node:assert/strict';
import ethers from '../public/evm/ethers.umd.min.js';
import {feeOrder,paymentRequest,payoutSlot,preparePayout,verifyPayout,verifyJoin,verifyPayment,estimateJoin,registry} from '../contracts/operator/membership-gas.mjs';

import {abi as checkoutAbi} from '../site/membership/checkout.mjs';
const chargeABI=new ethers.Interface(checkoutAbi);
const charge=(address,...args)=>({address,...chargeABI.encodeEventLog('Charged',args)});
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
test('USD 0.50 is independent of gas and is rounded once to native wei',()=>{
  assert.deepEqual(quoteAmounts(ethers.parseEther('0.01'),ethers.parseEther('0.2'),50000000000n),{
    baseWei:'2000000000000000',feeWei:'1000000000000000',amountWei:'3000000000000000'});
  assert.deepEqual(quoteAmounts(1n,ethers.parseEther('1.1'),300000000n),{baseWei:'2',feeWei:'166666666666666667',amountWei:'166666666666666669'});
  assert.throws(()=>quoteAmounts(10n,0n,100n));
  assert.throws(()=>quoteAmounts(10n,10n,0n));
});
for(const [chainId,targetChainId] of [[56,137]]){
  test('membership gas desk settles one funded checkout on '+chainId+' for '+targetChainId,async()=>{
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
        },()=>clock,async()=>({priceE8:'50000000000',round:'1',feeWei:'1000000000000000',collector:address(81),validUntil:String(clock+900)}));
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
    assert.equal(priced.amountWei,'1000000000210000');
    assert.equal(priced.feeWei,'1000000000000000');
    assert.equal(priced.version,3);
    assert.equal(priced.targetChainId,targetChainId);
    assert.equal((await api('queue',{}, {...admin,chainId:targetChainId===137?'677':'137'}))[0],403);
    assert.equal(priced.botWei,'105000');
    assert.equal((await checkout(first.id))[0],409);
    bot.values.eth_getBalance='0x0';
    assert.equal((await checkout(priced.id))[0],409);
    bot.values.eth_getBalance='0x1000000';
    const [ok,accepted]=await checkout(priced.id);
    assert.equal(ok,200);
    assert.equal(BigInt(accepted.tx.value),1000000000210000n);
    assert.equal(accepted.tx.to,address(81));
    const iface=new ethers.Interface(['function charge(bytes32,uint80,uint256,uint256)']);
    assert.deepEqual([...iface.decodeFunctionData('charge',accepted.tx.data)],[priced.id,1n,210000n,BigInt(priced.validUntil)]);
    assert.deepEqual((await checkout(priced.id))[1].tx,accepted.tx);
    assert.equal((await api('prepare',{key},admin))[0],409);
    source.values.eth_getTransactionCount='0x1';
    assert.equal((await checkout(priced.id))[0],409);
    source.values.eth_getTransactionByHash={...source.values.eth_getTransactionByHash,...accepted.tx,input:accepted.tx.data};
    source.block.timestamp=ethers.toQuantity(clock+(chainId===56?950:500));
    source.values.eth_getTransactionReceipt.status='0x0';
    assert.equal((await api('payment',{key,hash:hash(42)}))[0],422);
    source.values.eth_getTransactionReceipt.status='0x1';
    const event=charge(accepted.tx.to,applicant.address,priced.id,priced.feeWei,priced.baseWei,priced.round);
    for(const logs of [[],[event,event],[{...event,address:address(99)}],
      [charge(accepted.tx.to,applicant.address,priced.id,priced.feeWei,0,priced.round)]]){
      source.values.eth_getTransactionReceipt.logs=logs;
      assert.equal((await api('payment',{key,hash:hash(42)}))[0],422);
    }
    source.values.eth_getTransactionReceipt.logs=[event];
    const pending=(await api('payment',{key,hash:hash(42)}))[1];
    assert.equal(pending.stage,'late');
    assert.equal((await api('fee-pending'))[1].length,0);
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
  test('legacy unpaid fees are waived without erasing paid receipts on '+target,async()=>{
    const db=memoryStore(),user={address:address(1),chainId:String(target),ownerKey:true};
    const paid={payer:user.address,chainId:target,target,stage:'paid',feeWei:'45',paymentHash:hash(10),revenueVault};
    const key='gas-fee:'+target+':';
    await db.put(key+hash(11),paid);
    await db.put('fee-event:1',paid);await db.put('fee-totals',{[target]:'45'});
    await db.put('fee-due',{[target]:'45'});
    await db.put(key+hash(12),{...paid,stage:'due',paymentHash:null});
    await db.put('fee-open:'+target+':'+user.address+':'+hash(12),{chainId:target,hash:hash(12)});
    const api=async(action,tx,session=user)=>gasDesk(db,{}, {action,input:{hash:tx,targetChainId:target},session});
    for(const action of ['fee-prepare','fee-review']){
      const data=await (await api(action,hash(12))).json();
      assert.equal(data.waived,true);assert.equal(data.tx,undefined);
      assert.deepEqual(await (await api(action,hash(11))).json(),paid);
    }
    assert.equal((await db.get(key+hash(12))).stage,'waived');
    assert.deepEqual(await (await api('fee-pending')).json(),[]);
    assert.equal((await api('fee-report')).status,403);
    const report=await (await api('fee-report',null,{...user,address:operator})).json();
    assert.deepEqual(report.totals,{[target]:'45'});assert.deepEqual(report.rows,[paid]);
    assert.deepEqual(report.due,{});assert.deepEqual((await db.get('fee-waiver-v3')).amounts,{[target]:'45'});
  });
}
test('a historical sponsored payment still requires its principal receipt and late review',async()=>{
  for(const targetChainId of [677,137])for(const late of [false,true]){
    const db=memoryStore(),session={address:order.payer,chainId:'56',ownerKey:true};
    const key=hash(60),item={key,targetChainId,chainId:56,payer:order.payer,feeBps:5000,revision:2,stage:'fee_due',late,paymentHash:hash(80)};
    await db.put('gas-order:'+key,item);
    const read=async()=>await (await gasDesk(db,{}, {session,action:'order',input:{key,targetChainId}})).json();
    const o=await read();
    assert.equal(o.stage,late?'late':'paid');assert.equal(o.feeWaived,true);assert.equal(o.feeHash,undefined);
    assert.deepEqual(await read(),o);
    await db.put('gas-order:'+key,{...item,paymentHash:null});
    assert.equal((await read()).stage,'fee_due');
  }
});
test('BOT orders stay paused before quoting or charging while the feed is unverified',async()=>{
  for(const chainId of ['137','56']){
    const session={address:order.payer,chainId,ownerKey:true};
    const res=await gasDesk(memoryStore(),{},{session,action:'request',input:{targetChainId:677}});
    assert.equal(res.status,409);assert.match((await res.json()).error,/BOT/);
  }
});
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
    const collector=address(81);
    const batch=async()=> (await joinReceipts(env,chainId,new URLSearchParams('chain='+chainId),chain.send,chain.send,collector)).rows;
    Object.assign(chain.values.eth_getTransactionByHash,{to:r.to,from:address(7),input:'0x01'});
    r.from=address(7);
    assert.equal((await batch()).length,0);
    const fee=charge(collector,member,hash(5),11,0,7);
    for(const bad of [charge(collector,address(7),hash(5),11,0,7),charge(collector,member,hash(5),11,1,7),
        {...fee,address:address(8)},{...fee,removed:true}]){
      r.logs=[log,bad];
      assert.equal((await batch()).length,0);
    }
    r.logs=[log,fee];
    const rows=await batch();
    assert.equal(rows.length,chainId===137?1:0);
    if(rows.length)assert.equal(rows[0].member,member);
  });
}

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

test('waiver is bounded and idempotent, with late proof of an already sent fee counted once',async()=>{
  const db=memoryStore(),user={address:order.payer,chainId:'137',ownerKey:true},admin={...user,address:operator};
  const fee={payer:user.address,chainId:137,target:137,stage:'due',feeWei:'7',revenueVault,nonce:'4'};
  for(let i=1;i<=41;i++){
    await db.put('gas-fee:137:'+hash(i),{...fee,original:hash(i),id:hash(i+60)});
    await db.put('fee-open:137:'+user.address+':'+hash(i),{chainId:137,hash:hash(i)});
  }
  await db.put('fee-due',{137:'287'});
  const rpc=ledger(137,{from:user.address,to:revenueVault,value:'0x7',nonce:'0x4',data:hash(61)});
  const submit=async(action,session)=>gasDesk(db,{}, {session,action,input:{hash:hash(1),paymentHash:hash(42),targetChainId:137}},()=>rpc);
  assert.equal((await (await submit('fee-report',admin)).json()).waiversComplete,false);
  assert.equal((await (await submit('fee-report',admin)).json()).waiversComplete,true);
  assert.equal((await db.get('gas-fee:137:'+hash(41))).stage,'waived');
  assert.deepEqual((await db.get('fee-waiver-v3')).amounts,{137:'287'});
  for(let attempt=0;attempt<2;attempt++){
    const response=await (await submit('fee-confirm',user)).json();
    assert.equal(response.stage,'paid');assert.equal(response.paymentHash,hash(42));
  }
  const report=await (await submit('fee-report',admin)).json();
  assert.deepEqual(report.totals,{137:'7'});assert.equal(report.rows.length,1);
});
