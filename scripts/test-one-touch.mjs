import test from 'node:test';
import assert from 'node:assert/strict';
import e from '../public/evm/ethers.umd.min.js';
import {referral,outputs,readAmount,route,orders} from '../site/one-touch/flow.mjs';
import {preferredNetwork,polygonSale,polygonSignup,polygon} from '../site/one-touch/polygon.mjs';
import {candidate,collector,revenue,feeAbi,hashes,stepsFor,capabilities,checkQuote} from '../site/one-touch/preflight.mjs';
import {checkedBatch,sendStep,walletFailure} from '../site/one-touch/bundle.mjs';
import release from '../contracts/operator/polygon-release.json' with {type:'json'};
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

function fixture(routeOverride,legacyBotPurchases=true){
  const active=routeOverride??bot;
  const {transaction,orderId}=orders(e,active);
  const polMode=active.chainId===137;
  const route=active;
  const state={level:0,pol:0,allowed:0,open:true,paid:true,nonce:0};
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
    if(method==='eth_getCode' && params[0]===collector)return state.code??checkoutRuntime;
    if(method==='eth_getLogs'){
      if(state.notFinal)return [];
      return it.receipt.logs.filter(l=>l.address===collector && params[0].topics.every((v,i)=>l.topics[i]===v))
        .map(l=>({...l,transactionHash:it.tx.hash}));
    }
    if(method==='eth_chainId')return pol?'0x89':'0x2a5';
    if(method==='eth_getBlockByNumber')return {...block,timestamp:state.stamp??block.timestamp,transactions:it?[it.tx]:[]};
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
    if(is('members(address)'))return e.concat([word(level),word(level?(state.parent??ref):0)]);
    if(is('validInvite(address,bytes)'))return word(1);
    if(is('used(address,bytes32)'))return word(state.charged?1:0);
    if(is('usedOrder(address,bytes32)'))return word(state.used?1:0);
    if(is('contributed(address)'))return word(state.prior??0);
    if(is('allowance(address,address)'))return word(state.allowed);
    if(is('balanceOf(address)'))return word(120000000);
    const results={rootReferrer:ref,referralRegistry:route.registry,paymentToken:route.stable,settlement:route.settlement,
      subscriptionUSDR:route.usdrToken,agr:route.agrToken,usdr:route.usdrToken,sale:route.sale,
      issuer:state.issuer??route.sale,gsAGR:route.gsAGR,receiptVersion:1,usdcPerLot:24000000,
      decimals:to===route.agrToken||to===route.gsAGR?9:6,subscriptionReady:state.open?1:0,regularOpen:state.open?0:1,finalized:0,paused:0,
      gsAgrPerLot:4000000000,usdtPerLot:24000000,startsAt:1,endsAt:state.end??200,MIN_PER_CALL:100000000,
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
  function mine(step,amount=plan.amount){
    const log=(address,name,...args)=>({address,...events.encodeEventLog(name,args)});
    const current={...plan,amount,order:String(state.prior??0)};
    const q=outputs(BigInt(amount),route),reward=q.gsAgr??q.agr;
    const tx=transaction(current,step),id=orderId(current),n=state.nonce++;
    const logs=step==='join'?[log(route.registry,'MemberJoined',2,owner,ref)]:
      step==='approve'?[log(route.stable,'Approval',owner,route.settlement,amount)]:[
        log(route.sale,'Subscribed',owner,id,ref,amount,reward,0),
        log(route.settlement,polMode?'ReceiptSubscriptionIssued':'SubscriptionIssued',owner,id,amount,q.usdr,reward),
        log(route.stable,'Transfer',owner,route.sale,amount),
        ...(polMode?[
          log(route.agrToken,'Transfer',e.ZeroAddress,route.sale,reward),
          log(route.agrToken,'Transfer',route.sale,route.gsAGR,reward),
          log(route.gsAGR,'Transfer',e.ZeroAddress,owner,reward)
        ]:[log(route.agrToken,'Transfer',e.ZeroAddress,owner,reward)]),
        log(route.usdrToken,'Transfer',e.ZeroAddress,owner,q.usdr)];
    const common={blockHash:hash,blockNumber:number},txHash=e.id('tx'+n);
    state.last={tx:{...common,...tx,input:tx.data,hash:txHash,nonce:e.toQuantity(n)},
      receipt:{...common,status:'0x1',transactionHash:txHash,logs}};
    if(step==='join')state[polMode?'pol':'level']=2;
    if(step==='approve')state.allowed=Number(amount);
    if(step==='subscribe'){state.prior=(state.prior??0)+Number(amount);state.allowed=0;}
  }
  async function api(action='review',amount='120',more={}){
    const req=new Request(origin+'/api/one-touch',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},
      body:JSON.stringify({owner,ref,chainId:route.chainId,sale:route.sale,action,amount,...more})});
    const response=await oneTouchRoute(req,env,async()=>({address:owner,chainId:String(route.chainId),ownerKey:true,oneTouchRef:ref,origin}),
      query(false),query(true),async()=>state.paid?'paid':'due',state.offline?null:routeOverride,legacyBotPurchases?false:undefined);
    return response.json();
  }
  async function member(action='review',more={},session={}){
    const req=new Request(origin+'/api/one-touch',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},
      body:JSON.stringify({owner,mode:'member',chainId:route.chainId,sale:route.sale,action,amount:'120',...more})});
    const response=await oneTouchRoute(req,env,async()=>({address:owner,chainId:String(route.chainId),ownerKey:true,origin,...session}),
      query(false),query(true),async()=>state.paid?'paid':'due',state.offline?null:routeOverride,legacyBotPurchases?false:undefined);
    return response.json();
  }
  return {api,member,state,env,mine,store,holdDeposits(){legacyBotPurchases=false;}};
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
  mine('join');state.paid=false;
  assert.equal((await api('next')).fee,state.last.tx.hash);
  state.paid=true;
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

test('member review never converts a peer-only wallet, a foreign session or an invitation into a registration',async()=>{
  const {member,state,store}=fixture(example);
  assert.equal((await member()).error,'local');
  state.level=2;
  assert.equal((await member()).error,'local');
  state.pol=2;
  for(const patch of [{ref},{signature},{chainId:677},{owner:ref},{mode:'other'}])
    assert.equal((await member('review',patch)).error,'signin');
  for(const session of [{ownerKey:false},{address:ref},{chainId:'677'}])
    assert.equal((await member('review',{},session)).error,'signin');
  state.parent=owner;
  assert.equal((await member()).error,'evidence');
  state.parent=e.Wallet.createRandom().address;
  assert.equal((await member()).error,'evidence');
  assert.equal(store.size,0);
});

test('POL member orders start at the current contribution, retain the parent and never issue join',async()=>{
  const {member,api,state,mine,store}=fixture(example);
  state.level=2;state.pol=2;state.prior=110000000;
  const order=String(state.prior);
  const view=await member('review',{}, {oneTouchRef:owner});
  assert.equal(view.ref,ref);
  assert.equal(view.order,order);
  assert.equal(view.joined,true);
  assert.equal(view.member,true);
  assert.equal(view.signature,undefined);
  assert.equal(view.max,String(50000000000-state.prior));
  assert.equal((await member('next')).error,'changed');
  assert.equal((await member('next',{order:'0'})).error,'changed');
  assert.equal((await member('next',{order,amount:'99'})).error,'amount');
  assert.equal(store.size,0);
  const approval=await member('next',{order});
  assert.equal(approval.step,'approve');assert.equal(approval.signature,undefined);
  assert.equal((await api()).error,'member');
  assert.equal((await member('next',{order,amount:'100'})).error,'changed');
  state.pending=true;
  assert.equal((await member('next',{order})).error,'pending');
  state.pending=false;
  mine('approve');state.paid=false;
  assert.equal((await member()).fee,state.last.tx.hash);
  state.paid=true;
  assert.equal((await member()).amount,plan.amount);
  assert.equal((await member('next',{order})).step,'subscribe');mine('subscribe');
  const receipt=state.last.receipt;
  const log=receipt.logs.pop();
  assert.equal((await member()).error,'evidence');
  receipt.logs.push(log);
  const completed=await member('next',{order});
  assert.equal(completed.completed,true);
  assert.equal(completed.gsAgr,'20000000000');
  assert.equal(completed.usdr,'108000000');
  assert.equal(completed.ref,ref);
  assert.equal((await member('next',{order})).error,'changed');
  const next=await member();
  assert.equal(next.order,'230000000');
  assert.equal(next.amount,undefined);
  assert.equal((await member('next',{order:next.order})).step,'approve');
});

test('a pending new signup can be resumed after registration with no second join',async()=>{
  const {api,member,mine}=fixture(example);
  assert.equal((await api('next')).step,'join');
  mine('join');
  const current=await member();
  assert.equal(current.joined,true);
  assert.equal(current.ref,ref);
  assert.equal(current.signature,undefined);
  assert.equal((await member('next',{order:current.order})).step,'approve');
});

test('payment availability and wallet caps remain independent of existing membership',async()=>{
  const {state,member,store}=fixture(example);
  state.pol=2;state.offline=true;
  assert.equal((await member()).error,'polygon');state.offline=false;
  state.open=false;assert.equal((await member()).error,'closed');state.open=true;
  state.used=true;assert.equal((await member()).error,'closed');state.used=false;
  state.prior=49999000000;assert.equal((await member()).error,'closed');
  assert.equal(store.size,0);
  const botMember=fixture();botMember.state.level=2;
  assert.equal((await botMember.member()).error,'paused');
  assert.equal((await botMember.member('next',{order:'0'})).error,'paused');
  assert.equal(botMember.store.size,0);
});

test('the existing root member has no referrer and does not need a self-invitation',async()=>{
  const {member}=fixture(example);
  const view=await member('review',{owner:ref},{address:ref});
  assert.equal(view.joined,true);
  assert.equal(view.ref,e.ZeroAddress);
  const next=await member('next',{owner:ref,order:view.order},{address:ref});
  assert.equal(next.step,'approve');
  assert.equal(next.signature,undefined);
  assert.equal(next.ref,e.ZeroAddress);
});

const checkoutRuntime='0x'+release.checkout.bytecode.split('f3fe')[1];
test('POL checkout count follows remaining actions, clean approval, reset and signup',async()=>{
  assert.deepEqual(stepsFor(100n,0n,true),['approve','subscribe']);
  assert.deepEqual(stepsFor(100n,1n,true),['reset','approve','subscribe']);
  assert.deepEqual(stepsFor(100n,100n,true),['subscribe']);
  assert.deepEqual(stepsFor(100n,0n,false),['join','approve','subscribe']);
  for(const status of ['ready','supported','unsupported']){
    assert.equal(await capabilities(async(m,p)=>{
      assert.equal(m,'wallet_getCapabilities');assert.deepEqual(p,[owner,['0x89']]);
      return {'0x89':{atomic:{status}}};
    },owner),status);
  }
  assert.equal(await capabilities(async()=>{throw Error()},owner),'unknown');
  assert.equal(await capabilities(async()=>({'0x38':{atomic:{status:'supported'}}}),owner),'unknown');
  const q=[3n,6240229n,990n,8012526463371776902n];
  assert.equal(checkQuote(q,100n).fee,q[3]);
  for(const change of [{0:0n},{1:0n},{2:101n},{2:1090n},{3:q[3]-1n},{3:q[3]+1n}]){
    assert.throws(()=>checkQuote(Object.assign(q.slice(),change),100n));
  }
});
test('POL transport remains off, rejects changed network, account, amount and checkout',()=>{
  const a=orders(e,candidate).transaction(plan,'approve');
  const end=Math.floor(Date.now()/1000)+300;
  const charge=n=>new e.Interface(feeAbi).encodeFunctionData('charge',[e.id('ref'),1,n,end]);
  const fee={to:collector,data:charge(0),value:'0x1'};
  const batch={from:owner,version:'2.0.0',id:e.id('batch'),chainId:'0x89',atomicRequired:true,calls:[a,fee]};
  assert.throws(()=>checkedBatch(e,batch,owner));
  assert.equal(checkedBatch(e,batch,owner,candidate).calls.length,2);
  for(const patch of [{from:ref},{chainId:'0x38'},{atomicRequired:false},{calls:[a]},
    {calls:[{...a,to:ref},fee]},{calls:[a,{...fee,to:ref}]},{calls:[a,{...fee,data:charge(1)}]},
    {calls:[orders(e,candidate).transaction({...plan,amount:e.MaxUint256},'approve'),fee]},
    {calls:[orders(e,example).transaction(plan,'approve'),fee]}])
    assert.throws(()=>checkedBatch(e,{...batch,...patch},owner,candidate));
});
test('POL transport stops as sign-in failure when the wallet identity is temporarily missing',async()=>{
  const charge={collector,id:e.id('wallet identity'),deadline:String(Math.floor(Date.now()/1000)+800)};
  for(const [chain,accounts] of [['0x89',[]],['invalid',[owner]],['0x89',['not-an-address']]]){
    const calls=[];
    const provider={request:async({method})=>{
      calls.push(method);
      if(method==='eth_chainId')return chain;
      if(method==='eth_accounts')return accounts;
      assert.fail('wallet transaction must not be prepared');
    }};
    await assert.rejects(sendStep(e,provider,plan,'approve',charge,()=>true,()=>true,candidate),/^Error: signin$/);
    assert.deepEqual(new Set(calls),new Set(['eth_chainId','eth_accounts']));
  }
});
test('nested wallet rejection discards the unsent batch while an unknown interruption keeps recovery proof',()=>{
  let discarded=0;
  for(const error of [{code:'UNKNOWN_ERROR',error:{code:4001}},{info:{error:{code:4001}}},{data:{originalError:{code:'ACTION_REJECTED'}}}]){
    assert.throws(()=>walletFailure(error,()=>discarded++),/cancel/);
  }
  assert.equal(discarded,3);
  assert.throws(()=>walletFailure({error:{code:4200}},()=>discarded++),/unsupported/);
  assert.throws(()=>walletFailure({error:{code:'INVALID_WALLET_PROOF'}},()=>discarded++),/signin/);
  assert.equal(discarded,5);
  assert.throws(()=>walletFailure(Error('transport lost'),()=>discarded++),/interrupted/);
  assert.equal(discarded,5);
});
// The mocked provider never contacts a wallet or an RPC endpoint. Fake runtime
// bytes are mapped to their expected pins only in this local test double;
// the release, ABI, amounts, batch construction and recovery are real code.
test('POL batch keeps its recovery ID when transport and rejection codes conflict',async t=>{
  const fixed=1800000000;
  t.mock.method(Date,'now',()=>fixed*1000);
  const methods=new Map();
  const stored=new Map();
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:k=>stored.get(k)??null,setItem:(k,v)=>stored.set(k,v),removeItem:k=>stored.delete(k)
  }});
  t.after(()=>{if(previous)Object.defineProperty(globalThis,'localStorage',previous);else delete globalThis.localStorage;});
  const key='aegora.pol.ilo.v1.'+owner;
  const runtime=new Map(Object.entries(hashes).map(([name,hash],i)=>[name,{code:e.toBeHex(i+1,1),hash}]));
  const mockEthers={...e,keccak256:code=>{
    const expected=[...runtime.values()].find(v=>v.code===code);
    assert.ok(expected,'Unexpected runtime bytes');
    return expected.hash;
  }};
  const price=50000000n,deadline=String(fixed+600);
  const fee=10n**18n;
  const readAbi=new e.Interface([...feeAbi,
    'function revenue() view returns(address)','function members(address) view returns(uint256,address)',
    'function balanceOf(address) view returns(uint256)','function allowance(address,address) view returns(uint256)',
    'function contributed(address) view returns(uint256)','function subscriptionReady() view returns(bool)',
    ...['startsAt','endsAt','HARD_CAP','totalRaised','MAX_PER_ADDRESS','MIN_PER_CALL','decimals'].map(
      name=>'function '+name+'() view returns(uint256)')
  ]);
  const values={quote:[1,price,deadline,fee],revenue:[revenue],members:[2,ref],
    balanceOf:[plan.amount],allowance:[0],contributed:[0],totalRaised:[0],HARD_CAP:[candidate.cap],
    MAX_PER_ADDRESS:[50000000000n],MIN_PER_CALL:[100000000n],startsAt:[fixed-600],endsAt:[1801785600],
    subscriptionReady:[true],decimals:[6]};
  let providerError,reviewCount=0,submitted=[],recovered=[];
  const provider={request:async({method,params})=>{
    methods.set(method,(methods.get(method)??0)+1);
    if(method==='eth_chainId')return '0x89';
    if(method==='eth_accounts')return [owner];
    if(method==='eth_getBlockByNumber')return {hash:e.id('mock finalized block'),number:'0x12',timestamp:e.toQuantity(fixed)};
    if(method==='eth_getCode'){
      const match=Object.keys(hashes).find(name=>(name==='collector'?collector:candidate[name])===params[0]);
      assert.ok(match);return runtime.get(match).code;
    }
    if(method==='eth_call'){
      const {data}=params[0];
      const fragment=readAbi.getFunction(data.slice(0,10));
      return readAbi.encodeFunctionResult(fragment,values[fragment.name]);
    }
    if(method==='eth_getBalance')return e.toQuantity(100n*10n**18n);
    if(method==='wallet_getCapabilities')return {'0x89':{atomic:{status:'supported'}}};
    if(method==='eth_estimateGas')return '0x5208';
    if(method==='eth_gasPrice')return '0x1';
    if(method==='wallet_sendCalls'){submitted.push(params[0].id);throw providerError;}
    if(method==='wallet_getCallsStatus'){recovered.push(params[0]);return null;}
    assert.fail('Unexpected mock RPC '+method);
  }};
  const charge={collector,id:e.id('mock approve fee'),deadline,steps:['approve','subscribe'],
    ids:[e.id('mock approve fee'),e.id('mock subscribe fee')]};
  const confirm=()=>{reviewCount++;return true;};
  const attempt=()=>sendStep(mockEthers,provider,plan,'approve',charge,()=>true,confirm,candidate);
  const unknown=[
    {code:'WALLET_TIMEOUT',error:{code:4001}},
    {code:'NETWORK_ERROR',info:{error:{code:'ACTION_REJECTED'}}},
    {code:'UNKNOWN_ERROR',info:{error:{code:4001}},error:{code:'TIMEOUT'}},
    {name:'TimeoutError',data:{originalError:{code:4001}}},
    {name:'AbortError',code:4001},
    {name:'NetworkError',error:{code:4001}},
    {code:'WALLET_TIMEOUT',error:{code:'INVALID_WALLET_PROOF'}},
    {code:-32002,error:{code:4001}},
    {code:'UNKNOWN_ERROR',info:{error:{code:'-32002'}}},
    {code:'UNKNOWN_ERROR',data:{originalError:{code:-32002}},error:{code:4200}}
  ];
  for(const error of unknown){
    stored.clear();submitted=[];recovered=[];reviewCount=0;
    providerError=error;
    const first=await attempt().catch(error=>error);
    assert.equal(submitted.length,1);
    const record=stored.get(key);
    // The next user attempt looks up exactly the original batch; even an
    // unavailable status may not create another batch or open confirmation.
    const second=await attempt().catch(error=>error);
    assert.equal(submitted.length,1,'Ambiguous wallet response must not start a second batch');
    assert.ok(record,'Ambiguous submission must retain its recovery record');
    assert.equal(JSON.parse(record).id,submitted[0]);
    assert.equal(first.message,error.code===-32002 || error.info?.error?.code==='-32002'?'walletPending':'interrupted');
    assert.equal(second.message,'interrupted');
    assert.deepEqual(recovered,submitted);
    assert.equal(reviewCount,1);
    assert.equal(stored.get(key),record);
  }
  for(const error of [{code:4001},{code:'UNKNOWN_ERROR',info:{error:{code:'ACTION_REJECTED'}}}]){
    stored.clear();submitted=[];recovered=[];reviewCount=0;providerError=error;
    await assert.rejects(attempt(),/^Error: cancel$/);
    assert.equal(stored.has(key),false);
    await assert.rejects(attempt(),/^Error: cancel$/);
    assert.equal(submitted.length,2);
    assert.notEqual(submitted[0],submitted[1]);
    assert.equal(reviewCount,2);
    assert.deepEqual(recovered,[]);
  }
  assert.ok(methods.has('wallet_sendCalls'));
});

for(const registered of [true,false])test('POL verifies same-receipt charge and exact delivery, member='+registered,async()=>{
  assert.equal(e.keccak256(checkoutRuntime),hashes.collector);
  const {member,api,mine,state}=fixture(candidate);
  if(registered)state.pol=2;
  state.paid=false; // legacy fee endpoint cannot be used on this route
  const next=proof=>registered?member('next',{order:'0',proof}):api('next','120',{proof});
  const fees=new e.Interface(feeAbi);
  let current=await next();
  for(const step of registered?['approve','subscribe']:['join','approve','subscribe']){
    assert.equal(current.step,step);
    assert.equal(current.charge.collector,collector);
    const {id}=current.charge;
    state.charged=false;
    assert.equal((await next()).charge.id,id);
    mine(step);
    const {receipt,tx}=state.last;
    tx.from=ref;tx.nonce='0xff';tx.to=owner;tx.input='0xdeadbeef';tx.value='0xa';
    const proof={id,hash:tx.hash},logs=receipt.logs;
    const event=(payer=owner,principal=0n,slot=id)=>({address:collector,
      ...fees.encodeEventLog('Charged',[payer,slot,10n,principal,3n])});
    for(const extra of [[],[event(ref)],[event(owner,1n)],[event(owner,0n,e.ZeroHash)],[event(),event()]]){
      receipt.logs=[...logs,...extra];
      assert.equal((await next(proof)).error,'evidence');
    }
    receipt.logs=[event()];
    assert.equal((await next(proof)).error,'evidence');
    receipt.logs=[...logs,event()];
    state.code='0x1245';
    assert.equal((await next(proof)).error,'evidence');
    delete state.code;
    state.charged=true;state.notFinal=true;
    assert.equal((await next()).error,'pending');
    state.notFinal=false;
    current=await next(step==='approve'?undefined:proof);
  }
  assert.equal(current.completed,true);
  assert.equal(current.usdr,'108000000');
  assert.equal(current.gsAgr,'20000000000');
});
test('unspent POL reservations expire before a changed amount can receive a fresh checkout ID',async()=>{
  const {member,state}=fixture(candidate);
  state.pol=2;state.end=2100;
  const request=amount=>member('next',{amount,order:'0'});
  const first=await request('120');
  assert.equal((await request('100')).error,'changed');
  state.stamp=e.toQuantity(1001);
  const retry=await request('100');
  assert.equal(retry.amount,'100000000');
  assert.notEqual(retry.charge.id,first.charge.id);
});

for(const [registered,reset] of [[false,false],[true,false],[true,true]])test('atomic POL order needs every action and fee in one receipt, member='+registered+' reset='+reset,async()=>{
  const {api,member,state,mine}=fixture(candidate);
  if(registered)state.pol=2;
  if(reset)state.allowed=1;
  const request=(amount='120')=>registered?member('next',{order:'0',amount,atomic:true}):api('next',amount,{atomic:true});
  const {charge}=await request();
  assert.deepEqual(charge.steps,reset?['reset','approve','subscribe']:registered?['approve','subscribe']:['join','approve','subscribe']);
  assert.deepEqual((await request()).charge,charge);
  assert.equal((await request('110')).error,'changed');
  const fees=new e.Interface(feeAbi),logs=[];
  for(const [i,step] of charge.steps.entries()){
    const zero={address:candidate.stable,...new e.Interface(['event Approval(address indexed,address indexed,uint256)'])
      .encodeEventLog('Approval',[owner,candidate.sale,0n])};
    if(step!=='reset')mine(step);
    if(reset && step==='subscribe')logs.push(zero);
    logs.push(...(step==='reset'?[zero]:state.last.receipt.logs),{address:collector,
      ...fees.encodeEventLog('Charged',[owner,charge.ids[i],10n,0n,3n])});
  }
  state.charged=true;
  const review=()=>registered?member('review'):api('review');
  for(const bad of [logs.slice(1),logs.slice(0,-1),[...logs,logs.at(-1)]]){
    state.last.receipt.logs=bad;
    assert.equal((await review()).error,'evidence');
  }
  state.last.receipt.logs=logs;
  assert.equal((await review()).completed,true);
});

test('production BOT hold preserves registration but does not prepare the next deposit step',async()=>{
  const {api,member,mine}=fixture(undefined,false);
  assert.equal((await api('next')).step,'join');
  mine('join');
  assert.equal((await api('next')).error,'paused');
  assert.equal((await member('next')).error,'paused');
});

test('BOT pause reconciles a broadcast purchase but never advances a pending approval',async()=>{
  for(const sent of [false,true]){
    const {api,mine,state,holdDeposits}=fixture();
    assert.equal((await api('next')).step,'join');mine('join');
    assert.equal((await api('next')).step,'approve');mine('approve');
    if(sent){
      assert.equal((await api('next')).step,'subscribe');mine('subscribe');
    }
    holdDeposits();
    if(sent){
      const result=await api();
      assert.equal(result.completed,true);
      assert.equal(result.hash,state.last.tx.hash);
    }else{
      assert.equal((await api('next')).error,'paused');
    }
  }
});


test('new V1 server reservations reject fractional inputs in all routes before creating any intent',async()=>{
  for(const [release,registered] of [[undefined,false],[example,false],[example,true],[candidate,false],[candidate,true]]){
    const {api,member,state,store}=fixture(release);
    if(registered)state.pol=2;
    const request=amount=>registered?member('next',{order:'0',amount,atomic:true}):api('next',amount,{atomic:true});
    for(const amount of ['100.5','100.0','100.000001',100.5]){
      assert.equal((await request(amount)).error,'amount');
      assert.equal(store.size,0);
    }
    const next=await request('100');
    assert.equal(next.amount,'100000000');
    assert.equal(next.step,registered?'approve':'join');
  }
});

test('previous fractional legacy reservation survives join, approval and receipt recovery exactly',async()=>{
  for(const routeOverride of [undefined,example]){
    const {api,state,mine,store}=fixture(routeOverride);
    assert.equal((await api('next')).step,'join');
    // Seed a reservation created under the previous input behavior.
    const paid='100500000';
    store.set('intent',{...store.get('intent'),amount:paid});
    const previous=structuredClone(store.get('intent'));
    assert.equal((await api('next','101.5')).error,'amount');
    assert.deepEqual(store.get('intent'),previous);
    const resumed=await api('next','100.5');
    assert.equal(resumed.amount,paid);
    assert.equal(resumed.nonce,previous.slot.nonce);
    mine('join',paid);
    state.paid=false;
    assert.equal((await api()).fee,state.last.tx.hash);
    state.paid=true;
    assert.equal((await api()).amount,paid);
    assert.equal((await api('next','101')).error,'changed');
    assert.equal((await api('next','100.5')).step,'approve');
    mine('approve',paid);
    assert.equal((await api('next','100.5')).step,'subscribe');
    mine('subscribe',paid);
    const completed=await api();
    assert.equal(completed.completed,true);
    assert.equal(completed.amount,paid);
    const q=outputs(BigInt(paid),routeOverride??bot);
    assert.equal(completed.usdr,q.usdr);
    assert.equal(completed.gsAgr??completed.agr,q.gsAgr??q.agr);
    assert.equal(completed.hash,state.last.tx.hash);
  }
});

test('a live combined fractional reservation can resume, but cannot be recreated after expiry',async()=>{
  const {member,state,store}=fixture(candidate);
  state.pol=2;state.end=2100;
  const request=amount=>member('next',{order:'0',amount,atomic:true});
  const first=await request('120');
  const paid='100500000';
  store.set('intent',{...store.get('intent'),amount:paid});
  assert.equal((await member()).amount,paid);
  const resumed=await request('100.5');
  assert.equal(resumed.amount,paid);
  assert.deepEqual(resumed.charge,first.charge);
  state.stamp=e.toQuantity(1001);
  assert.equal((await request('100.5')).error,'amount');
  assert.equal(store.get('intent').slot,null);
  assert.equal(store.get('intent').amount,undefined);
  const fresh=await request('100');
  assert.equal(fresh.amount,'100000000');
  assert.notEqual(fresh.charge.id,first.charge.id);
});

test('a completed member fraction is not an exception for a fresh order',async()=>{
  const {member,state,store,mine}=fixture(example);
  state.pol=2;
  const request=(amount,order='0')=>member('next',{order,amount});
  assert.equal((await request('120')).step,'approve');
  const paid='100500000';
  store.set('intent',{...store.get('intent'),amount:paid});
  assert.equal((await request('100.5')).amount,paid);
  mine('approve',paid);
  assert.equal((await request('100.5')).step,'subscribe');
  mine('subscribe',paid);
  const result=await member();
  assert.equal(result.completed,true);
  assert.equal(result.amount,paid);
  const subsequent=await member();
  assert.equal(subsequent.order,paid);
  assert.equal(subsequent.amount,undefined);
  const priorRecord=structuredClone(store.get('intent'));
  assert.equal((await request('100.5',subsequent.order)).error,'amount');
  assert.deepEqual(store.get('intent'),priorRecord);
  const fresh=await request('100',subsequent.order);
  assert.equal(fresh.amount,'100000000');
  assert.equal(fresh.order,paid);
});
