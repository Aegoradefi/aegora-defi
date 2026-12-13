import test from 'node:test';
import assert from 'node:assert/strict';
import e from '../public/evm/ethers.umd.min.js';
import {referral,outputs,readAmount,route,orders} from '../site/one-touch/flow.mjs';
import {preferredNetwork,polygonSale,polygonSignup,polygon} from '../site/one-touch/polygon.mjs';
import {oneTouchRoute,saveIntent} from '../worker/one-touch.mjs';
import {rootReferrer as ref} from '../worker/referrals.mjs';

const bot=route;
const origin='https://aegora-defi.com',owner=e.Wallet.createRandom().address,signature='0x1234';
const {orderId,transaction}=orders(e);
const plan={owner,ref,signature,amount:'120000000',order:'0'};
test('BOT links, raw addresses and Polygon invitations remain distinct',()=>{
  assert.equal(referral(e,'/membership/?ref='+ref,origin,137).chainId,677);
  assert.equal(referral(e,ref,origin,137).chainId,137);
  assert.equal(referral(e,origin+'/membership/?chain=137&recommId='+ref,origin,677).chainId,137);
  for(const code of [e.ZeroAddress,'abc','https://unrelated.test/?ref='+ref,'/?ref='+ref+'&ref='+ref,'/?chain=56&ref='+ref])
    assert.throws(()=>referral(e,code,origin,677));
});
test('ILO issues wallet assets only and approvals have an exact upper bound',()=>{
  assert.deepEqual(outputs(readAmount('120')),{usdr:'108000000',agr:'20000000000'});
  assert.deepEqual(outputs(readAmount('100.000001')),{usdr:'90000001',agr:'16666666833'});
  for(const bad of ['0','120.0000001','2e3','-1','1,002'])assert.throws(()=>readAmount(bad));
  const abi=new e.Interface(['function approve(address,uint256)']);
  for(const step of ['reset','approve']){
    const tx=transaction(plan,step);
    assert.equal(tx.to,route.stable);
    assert.deepEqual([...abi.decodeFunctionData('approve',tx.data)],[route.settlement,step==='approve'?120000000n:0n]);
  }
  for(const method of ['stake','buyRegular','withdraw'])assert.throws(()=>transaction(plan,method));
});

function fixture(routeOverride){
  const active=routeOverride??bot;
  const {transaction,orderId}=orders(e,active);
  const polMode=active.chainId===137;
  const route=active;
  const state={level:0,pol:0,allowed:0,open:true,enabled:true,nonce:0};
  const store=new Map();
  const db={get:k=>store.get(k),put:(k,v)=>store.set(k,v),transaction:f=>f(db)};
  const env={WALLET_ACCESS:{idFromName:id=>id,get:id=>({fetch:async(url,init)=>{
    if(url.endsWith('/referrals/review'))return Response.json(true);
    if(url.endsWith('/one-touch'))return saveIntent(db,new Request(url,init));
    return Response.json(id.includes('ilo-referral:default:')?signature:null);
  }})}};
  if(polMode)env.POLYGON_MEMBERSHIP=route.registry;
  const hash=e.id('block'),number='0x12',block={hash,number,timestamp:'0x64'};
  const query=pol=>async(method,params)=>{
    const it=state.last;
    if(method==='eth_getCode')return state.code || '0x1234';
    if(method==='eth_getLogs')return it?.receipt.logs.filter(log=>log.address===params[0].address &&
      params[0].topics.every((t,i)=>log.topics[i]===t)).map(log=>({...log,transactionHash:it.tx.hash})) || [];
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
    if(is('members(address)') && data.endsWith(ref.slice(2).toLowerCase()))return e.concat([word(1),word(0)]);
    if(is('members(address)'))return e.concat([word(level),word(level?ref:0)]);
    if(is('validInvite(address,bytes)'))return word(1);
    if(is('used(address,bytes32)'))return word(state.inFlight?1:0);
    if(is('usedOrder(address,bytes32)') || is('contributed(address)'))return word(0);
    if(is('allowance(address,address)'))return word(state.allowed);
    if(is('balanceOf(address)'))return word(120000000);
    const results={rootReferrer:ref,referralRegistry:route.registry,paymentToken:route.stable,settlement:route.settlement,
      subscriptionUSDR:route.usdrToken,agr:route.agrToken,usdr:route.usdrToken,sale:route.sale,
      issuer:state.issuer??route.sale,gsAGR:route.gsAGR,receiptVersion:1,usdcPerLot:24000000,
      decimals:to===route.agrToken||to===route.gsAGR?9:6,subscriptionReady:state.open?1:0,regularOpen:state.open?0:1,finalized:0,paused:0,
      gsAgrPerLot:4000000000,usdtPerLot:24000000,startsAt:1,endsAt:200,MIN_PER_CALL:100000000,
      MAX_PER_ADDRESS:50000000000,HARD_CAP:200000000000,totalRaised:0};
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
        log(route.settlement,polMode?'ReceiptSubscriptionIssued':'SubscriptionIssued',owner,id,plan.amount,108000000,20000000000),
        log(route.stable,'Transfer',owner,route.sale,plan.amount),
        ...(polMode?[
          log(route.agrToken,'Transfer',e.ZeroAddress,route.sale,20000000000),
          log(route.agrToken,'Transfer',route.sale,route.gsAGR,20000000000),
          log(route.gsAGR,'Transfer',e.ZeroAddress,owner,20000000000)
        ]:[log(route.agrToken,'Transfer',e.ZeroAddress,owner,20000000000)]),
        log(route.usdrToken,'Transfer',e.ZeroAddress,owner,108000000)];
    const common={blockHash:hash,blockNumber:number},txHash=e.id('tx'+n);
    state.last={tx:{...common,...tx,input:tx.data,hash:txHash,nonce:e.toQuantity(n)},
      receipt:{...common,status:'0x1',transactionHash:txHash,logs}};
    if(step==='join')state[polMode?'pol':'level']=2;
    if(step==='approve')state.allowed=120000000;
  }
  async function api(action='review',amount='120',more={}){
    const req=new Request(origin+'/api/one-touch',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},
      body:JSON.stringify({owner,ref,chainId:route.chainId,sale:route.sale,action,amount,...more})});
    const response=await oneTouchRoute(req,env,async()=>({address:owner,chainId:String(route.chainId),ownerKey:true,oneTouchRef:ref,origin}),
      query(false),query(true),()=>state.enabled,state.offline?null:routeOverride,state.collector);
    return response.json();
  }
  return {api,state,env,mine,store};
}
test('members on either chain, mismatched referrals, closed sales, limits and balance fail before signup',async()=>{
  const {api,state,env,store}=fixture();
  assert.equal((await api('review','120',{ref:owner})).error,'signin');
  assert.equal((await api('review','120',{signature:'0xffff'})).error,'invite');
  state.level=1;assert.equal((await api()).error,'member');
  state.level=0;state.pol=2;env.POLYGON_MEMBERSHIP=e.Wallet.createRandom().address;
  assert.equal((await api()).error,'member');
  state.pol=0;state.open=false;assert.equal((await api()).error,'closed');
  state.open=true;
  for(const amount of ['99.999999','120.000001','50001'])assert.equal((await api('next',amount)).error,'amount');
  assert.equal(store.size,0);
});
test('reload reconciles the reserved nonce, legacy waivers and all delivery events exactly once',async()=>{
  const {api,state,mine}=fixture();
  assert.equal((await api()).balance,plan.amount);
  assert.equal((await api('next')).step,'join');
  state.pending=true;assert.equal((await api('next')).error,'pending');state.pending=false;
  mine('join');state.enabled=false;
  assert.equal((await api('next')).error,'paused');
  state.enabled=true;
  assert.equal((await api()).joined,true);
  assert.equal((await api('next','100')).error,'changed');
  assert.equal((await api('next')).step,'approve');
  mine('approve');
  assert.equal((await api('next')).step,'subscribe');
  mine('subscribe');
  const missing=state.last.receipt.logs.pop();
  assert.equal((await api('next')).error,'evidence');
  state.last.receipt.logs.push(missing);
  assert.deepEqual(await api(),{completed:true,hash:state.last.tx.hash,amount:plan.amount,usdr:'108000000',agr:'20000000000'});
  assert.equal((await api('next')).error,'member');
});

const example=polygonSale({sale:'0x'+'1'.repeat(40),agrToken:'0x'+'2'.repeat(40),
  gsAGR:'0x'+'3'.repeat(40),usdrToken:'0x'+'4'.repeat(40),cap:'200000000000'});
test('POL is first for a new visitor, preserving explicit and historical BOT invitations',async()=>{
  const url=q=>new URL('/one-touch/'+q,origin);
  assert.equal(preferredNetwork(url('')),137);
  assert.equal(preferredNetwork(url('?chain=677')),677);
  assert.equal(preferredNetwork(url('?recommId='+ref)),677);
  assert.equal(preferredNetwork(url('?ref='+ref+'&chain=137')),137);
  assert.throws(()=>polygonSale({...example,sale:polygon.registry}));
  assert.throws(()=>polygonSale({...example,cap:0}));
  assert.deepEqual(outputs(readAmount('120'),example),{usdr:'108000000',gsAgr:'20000000000'});
  assert.notEqual(orders(e,example).orderId(plan),orders(e,bot).orderId(plan));
  for(const who of [ref,owner]){
    const invite=referral(e,who,origin,137);
    const lookup=async path=>{
      assert.equal(path,'/api/referrals/resolve?chain=137'+(who===ref?'':'&ref='+who));
      return Response.json({ref:who,chainId:137,registry:polygon.registry,signature});
    };
    const dest=new URL(await polygonSignup(e,invite,lookup),origin);
    assert.equal(dest.pathname,'/membership/');
    assert.deepEqual(Object.fromEntries(dest.searchParams),{chain:'137',from:'one-touch',ref:who,sig:signature});
    await assert.rejects(polygonSignup(e,{...invite,signature:'0xffff'},lookup),/invite/);
    await assert.rejects(polygonSignup(e,{...invite,chainId:677},lookup),/network/);
    await assert.rejects(polygonSignup(e,invite,async()=>Response.json({ref:who,chainId:677,registry:bot.registry,signature})),/invite/);
  }
});
test('Missing Polygon setup does not invalidate a referral or allow a signup redirect',async()=>{
  const invite=referral(e,ref,origin,137);
  for(const [status,error,expected] of [[409,'polygon_unconfigured',/setup/],[409,'root_setup',/setup/],
    [409,'unissued',/invite/],[400,'invalid_ref',/invite/],[503,'unissued',/unavailable/],[409,'unknown',/unavailable/]]){
    await assert.rejects(polygonSignup(e,invite,async()=>Response.json({error},{status})),expected);
  }
  await assert.rejects(polygonSignup(e,invite,async()=>new Response('Error',{status:502})),/unavailable/);
});
test('Polygon stale, unconnected and mixed-network requests cannot start a payment',async()=>{
  const {api,state,env,store}=fixture(example);
  state.offline=true;assert.equal((await api()).error,'polygon');state.offline=false;
  assert.equal((await api('review','120',{sale:bot.sale})).error,'changed');
  state.level=1;assert.equal((await api()).error,'member');state.level=0;
  state.issuer=bot.sale;assert.equal((await api()).error,'closed');delete state.issuer;
  state.open=false;assert.equal((await api()).error,'closed');state.open=true;
  env.POLYGON_MEMBERSHIP=bot.registry;assert.equal((await api()).error,'closed');
  assert.equal(store.size,0);
});
test('POL one-touch verifies the native USDC order, backing and both buyer receipts before completion',async()=>{
  const {api,state,mine}=fixture(example);
  assert.equal((await api()).balance,plan.amount);
  assert.equal((await api('next')).step,'join');
  mine('join');state.enabled=false;
  assert.equal((await api('next')).error,'paused');
  state.enabled=true;
  assert.equal((await api('next')).step,'approve');mine('approve');
  assert.equal(state.last.tx.to,polygon.stable);
  assert.equal((await api('next')).step,'subscribe');mine('subscribe');
  const receipt=state.last.receipt,full=receipt.logs;
  receipt.logs=full.filter(l=>l.address!==example.gsAGR);
  assert.equal((await api('next')).error,'evidence');
  receipt.logs=full;
  assert.deepEqual(await api(),{completed:true,sale:example.sale,hash:state.last.tx.hash,amount:plan.amount,usdr:'108000000',gsAgr:'20000000000'});
  assert.equal((await api('next')).error,'member');
});

test('POL recovers a bundled call by its charge and action logs even when a bundler sends the transaction',async()=>{
  const {api,state,mine}=fixture(example);
  const collector={address:e.Wallet.createRandom().address,hash:e.keccak256('0x1234')};
  state.collector=collector;
  const fees=new e.Interface(['event Charged(address indexed payer,bytes32 indexed referenceId,uint256 fee,uint256 principal,uint80 round)']);
  let next=await api('next');
  for(const step of ['join','approve','subscribe']){
    assert.equal(next.step,step);
    assert.equal(next.charge.collector,collector.address);
    const {id}=next.charge;
    state.inFlight=true;
    assert.equal((await api('next')).error,'pending');
    state.inFlight=false;
    assert.equal((await api('next')).charge.id,id);
    mine(step);
    const {receipt,tx}=state.last;
    tx.from=ref;tx.nonce='0xff';tx.to=owner;tx.input='0xdeadbeef';tx.value='0xa';
    const proof={id,hash:tx.hash};
    const event=(payer=owner,principal=0n,slot=id)=>({address:collector.address,
      ...fees.encodeEventLog('Charged',[payer,slot,10n,principal,3n])});
    const logs=receipt.logs;
    for(const extra of [[],[event(ref)],[event(owner,1n)],[event(owner,0n,e.ZeroHash)],[event(),event()]]){
      receipt.logs=[...logs,...extra];
      assert.equal((await api('next','120',{proof})).error,'evidence');
    }
    receipt.logs=[event()];
    assert.equal((await api('next','120',{proof})).error,'evidence');
    receipt.logs=[...logs,event()];
    state.code='0x1245';
    assert.equal((await api('next','120',{proof})).error,'evidence');
    delete state.code;
    next=await api('next','120',step==='approve'?{}:{proof});
  }
  assert.equal(next.completed,true);
  assert.equal(next.gsAgr,'20000000000');
});

test('Polygon signup reconciles the original charge after a pending amount edit',async()=>{
  const {api,state,mine}=fixture(example);
  state.collector={address:e.Wallet.createRandom().address,hash:e.keccak256('0x1234')};
  const original=await api('next','120');
  const edited=await api('next','110');
  assert.equal(edited.step,'join');
  assert.equal(edited.amount,'110000000');

  mine('join');
  const fees=new e.Interface(['event Charged(address indexed payer,bytes32 indexed referenceId,uint256 fee,uint256 principal,uint80 round)']);
  state.last.receipt.logs.push({address:original.charge.collector,
    ...fees.encodeEventLog('Charged',[owner,original.charge.id,10n,0n,3n])});
  const resumed=await api('review');
  assert.equal(resumed.error,undefined);
  assert.equal(resumed.joined,true);
  assert.deepEqual(edited.charge,original.charge);
  assert.equal(resumed.amount,edited.amount);
  assert.equal((await api('next','120')).error,'changed');
  const approval=await api('next','110');
  assert.equal(approval.step,'approve');
  assert.notEqual(approval.charge.id,original.charge.id);
});
