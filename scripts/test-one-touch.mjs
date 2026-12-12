import test from 'node:test';
import assert from 'node:assert/strict';
import e from '../public/evm/ethers.umd.min.js';
import {referral,outputs,readAmount,route,legacyRoute,orders} from '../site/one-touch/flow.mjs';
import {oneTouchRoute,saveIntent} from '../worker/one-touch.mjs';
import {rootReferrer as ref} from '../worker/referrals.mjs';

const origin='https://aegora-defi.com',owner=e.Wallet.createRandom().address,signature='0x1234';
const {orderId,transaction}=orders(e);
const receiptMode=route.receiptVersion===1;
const plan={owner,ref,signature,amount:'120000000',order:'0'};
test('BOT links, raw addresses and Polygon invitations remain distinct',()=>{
  assert.equal(referral(e,'/membership/?ref='+ref,origin,137).chainId,677);
  assert.equal(referral(e,ref,origin,137).chainId,137);
  assert.equal(referral(e,origin+'/membership/?chain=137&recommId='+ref,origin,677).chainId,137);
  for(const code of [e.ZeroAddress,'abc','https://unrelated.test/?ref='+ref,'/?ref='+ref+'&ref='+ref,'/?chain=56&ref='+ref])
    assert.throws(()=>referral(e,code,origin,677));
});
test('ILO issues wallet assets only and approvals have an exact upper bound',()=>{
  assert.deepEqual(outputs(readAmount('120'),legacyRoute),{usdr:'108000000',agr:'20000000000'});
  assert.deepEqual(outputs(readAmount('100.000001'),legacyRoute),{usdr:'90000001',agr:'16666666833'});
  assert.deepEqual(outputs(readAmount('120'),{receiptVersion:1}),{usdr:'108000000',gsAgr:'20000000000'});
  assert.deepEqual(outputs(readAmount('100.000001'),{receiptVersion:1}),{usdr:'90000001',gsAgr:'16666666833'});
  for(const bad of ['0','120.0000001','2e3','-1','1,002'])assert.throws(()=>readAmount(bad));
  const abi=new e.Interface(['function approve(address,uint256)']);
  for(const step of ['reset','approve']){
    const tx=transaction(plan,step);
    assert.equal(tx.to,route.stable);
    assert.deepEqual([...abi.decodeFunctionData('approve',tx.data)],[route.settlement,step==='approve'?120000000n:0n]);
  }
  for(const method of ['stake','buyRegular','withdraw'])assert.throws(()=>transaction(plan,method));
});

function fixture(){
  const state={level:0,pol:0,allowed:0,open:true,paid:true,nonce:0};
  const store=new Map();
  const db={get:k=>store.get(k),put:(k,v)=>store.set(k,v),transaction:f=>f(db)};
  const env={WALLET_ACCESS:{idFromName:id=>id,get:id=>({fetch:async(url,init)=>{
    if(url.endsWith('/one-touch'))return saveIntent(db,new Request(url,init));
    return Response.json(id.includes('ilo-referral:default:')?signature:null);
  }})}};
  const hash=e.id('block'),number='0x12',block={hash,number,timestamp:'0x64'};
  const query=pol=>async(method,params)=>{
    const it=state.last;
    if(method==='eth_chainId')return pol?'0x89':'0x2a5';
    if(method==='eth_getBlockByNumber')return {...block,transactions:it?[it.tx]:[]};
    if(method==='eth_getTransactionByHash')return it.tx;
    if(method==='eth_getTransactionReceipt')return it.receipt;
    if(method==='eth_getTransactionCount')return e.toQuantity(state.nonce+(state.pending&&params[1]==='pending'?1:0));
    if(method==='eth_estimateGas')return '0x12345';
    if(method==='eth_gasPrice')return '0x1';
    if(method==='eth_getBalance')return '0x12345678';
    if(method!=='eth_call')throw Error(method);
    const {data,to}=params[0],is=name=>data.startsWith(e.id(name).slice(0,10));
    const level=pol?state.pol:state.level;
    const word=n=>e.toBeHex(n,32);
    if(is('members(address)'))return e.concat([word(level),word(level?ref:0)]);
    if(is('validInvite(address,bytes)'))return word(1);
    if(is('usedOrder(address,bytes32)'))return word(0);
    if(is('contributed(address)'))return word(to===route.previousSale?state.previousPaid||0:0);
    if(is('allowance(address,address)'))return word(state.allowed);
    if(is('balanceOf(address)'))return word(120000000);
    const results={rootReferrer:ref,referralRegistry:route.registry,paymentToken:route.stable,settlement:route.settlement,
      subscriptionUSDR:route.usdrToken,agr:route.agrToken,usdr:route.usdrToken,sale:route.sale,
      receiptVersion:1,gsAGR:route.gsAGR,issuer:state.issuer||route.sale,previousSale:route.previousSale,
      decimals:to===route.agrToken||to===route.gsAGR?9:6,subscriptionReady:1,regularOpen:state.open?0:1,finalized:0,paused:0,
      gsAgrPerLot:4000000000,usdtPerLot:24000000,startsAt:1,endsAt:200,MIN_PER_CALL:100000000,
      MAX_PER_ADDRESS:50000000000,HARD_CAP:200000000000,totalRaised:to===route.previousSale?state.previousRaised||0:0};
    for(const [name,v] of Object.entries(results))if(is(name+'()'))return word(v);
    throw Error('unknown selector');
  };
  const events=new e.Interface([
    'event MemberJoined(uint256,address indexed,address indexed)',
    'event Approval(address indexed,address indexed,uint256)',
    'event Transfer(address indexed,address indexed,uint256)',
    'event Subscribed(address indexed,bytes32 indexed,address indexed,uint256,uint256,uint256)',
    'event ReceiptSubscriptionIssued(address indexed,bytes32 indexed,uint256,uint256,uint256)',
    'event SubscriptionIssued(address indexed,bytes32 indexed,uint256,uint256,uint256)'
  ]);
  function mine(step){
    const log=(address,name,...args)=>({address,...events.encodeEventLog(name,args)});
    const tx=transaction(plan,step),id=orderId(plan),n=state.nonce++;
    const logs=step==='join'?[log(route.registry,'MemberJoined',2,owner,ref)]:
      step==='approve'?[log(route.stable,'Approval',owner,route.settlement,plan.amount)]:[
        log(route.sale,'Subscribed',owner,id,ref,plan.amount,20000000000,0),
        log(route.settlement,receiptMode?'ReceiptSubscriptionIssued':'SubscriptionIssued',owner,id,plan.amount,108000000,20000000000),
        log(route.stable,'Transfer',owner,route.sale,plan.amount),
        ...(receiptMode?[
          log(route.agrToken,'Transfer',e.ZeroAddress,route.sale,20000000000),
          log(route.agrToken,'Transfer',route.sale,route.gsAGR,20000000000),
          log(route.gsAGR,'Transfer',e.ZeroAddress,owner,20000000000)
        ]:[log(route.agrToken,'Transfer',e.ZeroAddress,owner,20000000000)]),
        log(route.usdrToken,'Transfer',e.ZeroAddress,owner,108000000)];
    const common={blockHash:hash,blockNumber:number},txHash=e.id('tx'+n);
    state.last={tx:{...common,...tx,input:tx.data,hash:txHash,nonce:e.toQuantity(n)},
      receipt:{...common,status:'0x1',transactionHash:txHash,logs}};
    if(step==='join')state.level=2;
    if(step==='approve')state.allowed=120000000;
  }
  async function api(action='review',amount='120',more={}){
    const req=new Request(origin+'/api/one-touch',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},
      body:JSON.stringify({owner,ref,sale:route.sale,chainId:677,action,amount,...more})});
    const response=await oneTouchRoute(req,env,async()=>({address:owner,chainId:'677',ownerKey:true,oneTouchRef:ref,origin}),
      query(false),query(true),async()=>state.paid?'paid':'due');
    return response.json();
  }
  return {api,state,env,mine,store};
}
test('members on either chain, mismatched referrals, closed sales, limits and balance fail before signup',async()=>{
  const {api,state,env,store}=fixture();
  assert.equal((await api('review','120',{ref:owner})).error,'signin');
  assert.equal((await api('review','120',{sale:e.ZeroAddress})).error,'changed');
  if(receiptMode){
    assert.equal((await api('review','120',{sale:undefined})).error,'changed');
    state.issuer=legacyRoute.sale;assert.equal((await api()).error,'closed');delete state.issuer;
    state.previousPaid=49900000000;assert.equal((await api()).max,'100000000');
    state.previousPaid=0;state.previousRaised=199950000000;assert.equal((await api()).error,'closed');
    state.previousRaised=0;
  }
  assert.equal((await api('review','120',{signature:'0xffff'})).error,'invite');
  state.level=1;assert.equal((await api()).error,'member');
  state.level=0;state.pol=2;env.POLYGON_MEMBERSHIP=e.Wallet.createRandom().address;
  assert.equal((await api()).error,'member');
  state.pol=0;state.open=false;assert.equal((await api()).error,'closed');
  state.open=true;
  for(const amount of ['99.999999','120.000001','50001'])assert.equal((await api('next',amount)).error,'amount');
  assert.equal(store.size,0);
});
test('reload reconciles the reserved nonce, per-transaction fees and all delivery events exactly once',async()=>{
  const {api,state,mine}=fixture();
  assert.equal((await api()).balance,plan.amount);
  assert.equal((await api('next')).step,'join');
  state.pending=true;assert.equal((await api('next')).error,'pending');state.pending=false;
  mine('join');state.paid=false;
  assert.equal((await api('next')).fee,state.last.tx.hash);
  state.paid=true;
  assert.equal((await api()).joined,true);
  assert.equal((await api('next','100')).error,'changed');
  assert.equal((await api('next')).step,'approve');
  mine('approve');
  assert.equal((await api('next')).step,'subscribe');
  mine('subscribe');
  const missing=state.last.receipt.logs.pop();
  assert.equal((await api('next')).error,'evidence');
  state.last.receipt.logs.push(missing);
  assert.deepEqual(await api(),{completed:true,hash:state.last.tx.hash,amount:plan.amount,...(receiptMode?{sale:route.sale}:{}),...outputs(BigInt(plan.amount))});
  assert.equal((await api('next')).error,'member');
});
