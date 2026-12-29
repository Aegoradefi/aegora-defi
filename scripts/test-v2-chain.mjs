import test from 'node:test';
import assert from 'node:assert/strict';
import ethers from '../public/evm/ethers.umd.min.js';
import {polygon} from '../site/one-touch/polygon.mjs';
import {createV2Chain,v2Abi,exitQuote} from '../site/one-touch/v2-chain.mjs';
import {mountDepositV2,v2Quote,v2Journal} from '../site/one-touch/deposit-v2.mjs';

const {stable,registry,root}=polygon;
const {ZeroAddress:zero,ZeroHash:empty,toQuantity:hex}=ethers;
const operator='0x4697F6d7f01E04D2Ae066C3f8183415cAFe10D0C';
const revenue='0x524b999661CA6b83d39c03c79Cb279aB634f9598';
const abi=new ethers.Interface(v2Abi);
const id=ethers.id('current order'),hash=ethers.id('transaction');
const paid=100000000n,cap=200000000000n,max=50000000000n,after=80n;
const subscribe={step:'subscribe',amount:paid,id,after};
const approve={...subscribe,step:'approve'};
const reset={...subscribe,step:'reset',amount:0n,paid};
const withdraw={...subscribe,step:'withdraw',amount:1000000n,net:950000n};
const address=label=>ethers.getAddress(ethers.dataSlice(ethers.id('mock '+label),12));
const owner=address('member'),sale=address('principal'),agr=address('AGR'),usdr=address('USDR');
const dao=address('adapter'),governor=address('governor');
const codes=Object.fromEntries([registry,stable,sale,agr,usdr,dao,governor].map(a=>[a,ethers.id('mock code '+a)]));
const release={chainId:137,cap:String(cap),sale,agr,usdr,dao,governor,hashes:{}};
for(const key of ['sale','agr','usdr','dao','governor']){
  release.hashes[key]=ethers.keccak256(codes[release[key]]);
}
// Substitute only the two pinned deployment hashes for these local test bytes.
const e={...ethers,keccak256:bytes=>bytes===codes[registry]?
  '0xe50bcdfc687268a61230b0adc7db730a1165b175b093b2c49dd8141bd02778e7':bytes===codes[stable]?
  '0x7dbf0ee7d6d69b563891ceb7056cf0ff0fa09d21a48e5f812d89981c2ef95944':ethers.keccak256(bytes)};
const event=(address,name,...args)=>({address,...abi.encodeEventLog(abi.getEvent(name),args)});

function fixture(){
  const now=1798200000n;
  const block={number:hex(100),timestamp:hex(now),hash:ethers.id('current block')};
  const prior={number:hex(90),timestamp:hex(now-20n),hash:ethers.id('transaction block')};
  const ledger={
    receiptVersion:2n,operator,revenueVault:revenue,dao,EXTERNAL_BPS:7000n,paymentToken:stable,
    membershipRegistry:registry,agr,usdr,quote:[paid,paid*1000n],HARD_CAP:cap,MAX_PER_ADDRESS:max,
    MIN_PER_CALL:paid,startsAt:now-100n,endsAt:1801785600n,subscriptionReady:true,depositsPaused:false,
    finalized:false,contributed:0n,totalRaised:0n,usedOrder:false,positions:[paid,paid*1000n,0n,0n,0n,0n,now-1n],
    allocations:[empty,0n,0n],vaultBalance:paid,orderGrossLimit:0n
  };
  const state={
    [sale]:ledger,[registry]:{members:[2n,root],rootReferrer:root},[dao]:{governor},
    [stable]:{decimals:6n,balanceOf:max,allowance:paid},
    [agr]:{decimals:9n,balanceOf:paid*1000n,issuer:sale,restricted:true},
    [usdr]:{decimals:6n,balanceOf:paid,issuer:sale,restricted:false}
  };
  const f={now,block,prior,ledger,state,codes:{...codes},account:owner,chainId:'0x89',calls:[],approved:true,hash};
  const provider={async request({method,params}){
    f.calls.push(method);
    if(method===f.fail)throw Error('reverted');
    const [first,at]=params;
    switch(method){
    case 'eth_chainId':return f.chainId;
    case 'eth_accounts':return [f.account];
    case 'eth_getBlockByNumber':
      if(first==='finalized')return f.block;
      if(first===prior.number)return f.prior;
      assert.equal(first,block.number);
      return f.reorg?{...block,hash:ethers.id('replacement')}:block;
    case 'eth_getTransactionByHash':assert.equal(first,f.hash);return f.tx;
    case 'eth_getTransactionReceipt':assert.equal(first,f.hash);return f.receipt;
    case 'eth_getCode':assert.equal(at,block.number);return f.codes[first];
    case 'eth_call':{
      assert.equal(at,block.number);
      const {to,data}=first;
      const {name,args}=abi.parseTransaction({data});
      if(first.from){
        assert.equal(first.from,owner);
        f.simulation=first;
        return name==='approve'?abi.encodeFunctionResult(name,[f.approved]):'0x';
      }
      if(name==='members' && args[0]===root)return abi.encodeFunctionResult(name,[1n,zero]);
      if(args.length && name!=='quote')assert.equal(args[0],owner);
      let source=state[to];
      if(args.length===2){
        if(name==='allowance')assert.equal(args[1],sale);
        else if(f.orders){
          assert.ok(f.orders.has(args[1]),'Unknown mock order');
          source=f.orders.get(args[1]);
        }else assert.equal(args[1],id);
      }
      const value=source[name];
      assert.notEqual(value,undefined,name);
      return abi.encodeFunctionResult(name,Array.isArray(value)?value:[value]);
    }
    default:throw Error('unexpected RPC '+method);
    }
  }};
  f.provider=provider;
  f.make=(record=release)=>createV2Chain(e,provider,record,owner,()=>f.now);
  f.api=f.make();
  f.settle=()=>{
    Object.assign(ledger,{subscriptionReady:false,finalized:true,depositsPaused:true,usedOrder:true,
      totalRaised:cap,contributed:paid,orderGrossLimit:paid/100n});
  };
  f.include=(tx,logs)=>{
    const common={from:owner,to:tx.to,blockNumber:prior.number,blockHash:prior.hash};
    f.receipt={...common,transactionHash:f.hash,status:'0x1',logs};
    f.tx={...common,hash:f.hash,value:'0x0',chainId:'0x89',input:tx.data};
  };
  return Object.assign(f,{provider});
}

const code=code=>({code});
test('V2 manual recovery keeps the typed hash until the pending order changes or confirms',async t=>{
  const f=fixture();
  t.mock.method(Date,'now',()=>Number(f.now)*1000);
  const tx=(await f.api.prepare(subscribe)).tx;
  const pending={id,step:'subscribe',amount:String(paid),net:'0',after:String(after),hash:null};
  const key='aegora.v2.137.'+sale.toLowerCase()+'.'+owner.toLowerCase();
  const records=new Map([[key,JSON.stringify({rev:1,orders:[],pending})]]);
  const fees=[];
  const window=Object.assign(new EventTarget(),{
    localStorage:{getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v)},
    AegoraGasFees:{consent:assert.fail,track:(...args)=>fees.push(args)}
  });
  const navigator={locks:{request:async (_key,_opts,fn)=>fn({})}};
  const nodes=new Map();
  const get=k=>{
    if(!nodes.has(k))nodes.set(k,{value:'',setAttribute(){},replaceChildren(){}});
    return nodes.get(k);
  };
  const box={querySelector:s=>get(s.split('"')[1]),querySelectorAll:()=>[],replaceChildren(){}};
  for(const [name,value] of Object.entries({window,navigator,Option:class {}})){
    const previous=Object.getOwnPropertyDescriptor(globalThis,name);
    Object.defineProperty(globalThis,name,{value,configurable:true});
    t.after(()=>{if(previous)Object.defineProperty(globalThis,name,previous);else delete globalThis[name];});
  }
  t.after(mountDepositV2({box,e,provider:f.provider,owner,release}));
  await new Promise(resolve=>setImmediate(resolve));
  const input=get('hash');
  assert.equal(input.readOnly,false);
  input.value=hash;
  await get('verify').onclick();
  assert.equal(get('pending').hidden,false);
  assert.equal(input.value,hash);
  assert.deepEqual(fees,[]);

  records.set(key,JSON.stringify({rev:2,orders:[],pending:{...pending,id:ethers.id('different order')}}));
  await get('refresh').onclick();
  assert.equal(input.value,'');
  records.set(key,JSON.stringify({rev:3,orders:[],pending}));
  await get('refresh').onclick();
  input.value=hash;
  f.include(tx,[event(stable,'Transfer',owner,sale,paid),event(usdr,'Transfer',zero,owner,paid),
    event(agr,'Transfer',zero,owner,paid*1000n),event(sale,'PrincipalIssued',owner,id,paid,paid,paid*1000n)]);
  Object.assign(f.ledger,{usedOrder:true,contributed:paid,totalRaised:paid});
  await get('verify').onclick();
  assert.equal(get('pending').hidden,true);
  assert.equal(input.value,'');
  assert.match(get('status').textContent,/일반 납입 완료 · 100 USDC/);
  assert.equal(get('order').value,id);
  assert.deepEqual(fees,[[hash,owner,137]]);
  assert.equal(f.calls.includes('eth_sendTransaction'),false);
});

test('V2 stays closed without distinct reviewed contracts, cap and governance',()=>{
  const f=fixture();
  for(const record of [null,{...release,chainId:677},{...release,cap:'1'},{...release,dao:zero},
    {...release,governor:undefined},{...release,mode:'custody-only'},{...release,agr:usdr},
    {...release,sale:stable},{...release,hashes:{...release.hashes,dao:empty}}]){
    assert.throws(()=>f.make(record),code('release'));
  }
  assert.deepEqual(f.calls,[]);
});
test('V2 pins the wallet, Polygon, fresh finalized block and its canonical hash',async ()=>{
  for(const [key,value,error] of [['account',root,'wallet'],['chainId','0x2a5','network'],
    ['now',1798200181n,'stale'],['now',1798199969n,'stale'],['reorg',true,'stale'],['block',null,'network']]){
    const f=fixture();
    f[key]=value;
    await assert.rejects(f.api.snapshot(),code(error));
  }
});
test('V2 pins each bytecode, DAO adapter, issuer, precision, pricing, cap, root and deadline',async ()=>{
  for(const addr of Object.keys(codes)){
    const f=fixture();
    f.codes[addr]='0x01';
    await assert.rejects(f.api.snapshot(),code('contract'));
  }
  for(const [addr,key,value] of [[dao,'governor',root],[sale,'dao',owner],[agr,'issuer',dao],
    [agr,'restricted',false],[usdr,'decimals',9n],[stable,'decimals',18n],[registry,'rootReferrer',owner],
    [sale,'quote',[paid-1n,paid*1000n]],[sale,'HARD_CAP',cap-1n],[sale,'endsAt',1801785601n],
    [sale,'receiptVersion',1n],[sale,'paymentToken',usdr],[sale,'revenueVault',operator]]){
    const f=fixture();
    f.state[addr][key]=value;
    await assert.rejects(f.api.snapshot(),code('contract'));
  }
});
test('V2 distinguishes an unused order from token balances, prevents duplicates and stale approvals',async ()=>{
  const f=fixture();
  const s=await f.api.snapshot(id);
  assert.equal(s.ready,true);
  assert.equal(s.position,null);
  assert.equal(s.usdrBalance,paid);
  assert.equal(s.agrBalance,paid*1000n);
  assert.equal(s.contributed,0n);
  for(const bad of [empty,'0x1234',undefined])await assert.rejects(f.api.prepare({...approve,id:bad}),code('order'));
  await assert.rejects(f.api.prepare(approve),code('allowance'));
  await assert.rejects(f.api.prepare(reset),code('allowance'));
  f.state[stable].allowance=paid+1n;
  await assert.rejects(f.api.prepare(subscribe),code('allowance'));
  Object.assign(f.ledger,{usedOrder:true,contributed:paid,totalRaised:paid});
  for(const intent of [approve,reset,subscribe])await assert.rejects(f.api.prepare(intent),code('order'));
});
test('V2 snapshot identifies the verified reason for a closed campaign without changing readiness',async ()=>{
  const deadline=1801785600n;
  const cases=[
    ['not-started',f=>Object.assign(f.ledger,{startsAt:0n,subscriptionReady:false})],
    ['paused',f=>Object.assign(f.ledger,{depositsPaused:true,subscriptionReady:false})],
    ['capacity',f=>Object.assign(f.ledger,{totalRaised:cap-paid+1n,subscriptionReady:false})],
    ['deadline',f=>{f.now=deadline;f.block.timestamp=hex(deadline);f.ledger.subscriptionReady=false;}],
    // The browser must block a deposit across the boundary even if the last finalized block was still open.
    ['deadline',f=>{f.now=deadline;f.block.timestamp=hex(deadline-1n);}],
    ['not-started-expired',f=>{
      f.now=deadline;f.block.timestamp=hex(deadline);Object.assign(f.ledger,{startsAt:0n,subscriptionReady:false});
    }],
    ['finalized',f=>Object.assign(f.ledger,{finalized:true,depositsPaused:true,totalRaised:cap,subscriptionReady:false})],
    [null,f=>{f.ledger.totalRaised=cap-paid;}]
  ];
  for(const [reason,configure] of cases){
    const f=fixture();
    configure(f);
    const s=await f.api.snapshot();
    assert.equal(s.ready,reason===null);
    assert.equal(s.closedReason,reason);
    assert.ok(!f.calls.includes('eth_sendTransaction'));
  }
});
test('V2 rejects nonmembers, pauses, limits, insufficient funds and simulation failures',async ()=>{
  const f=fixture();
  f.state[registry].members=[0n,zero];
  await assert.rejects(f.api.prepare(subscribe),code('member'));
  f.state[registry].members=[2n,root];
  Object.assign(f.ledger,{subscriptionReady:false,depositsPaused:true});
  f.state[stable].allowance=paid+1n;
  for(const intent of [reset,approve,subscribe])await assert.rejects(f.api.prepare(intent),code('closed'));
  Object.assign(f.ledger,{subscriptionReady:true,depositsPaused:false});
  await assert.rejects(f.api.prepare({...subscribe,amount:paid-1n}),code('amount'));
  Object.assign(f.ledger,{totalRaised:max,contributed:max});
  await assert.rejects(f.api.prepare(subscribe),code('amount'));
  Object.assign(f.ledger,{totalRaised:cap-paid,contributed:0n});
  await assert.rejects(f.api.prepare({...subscribe,amount:paid+1n}),code('amount'));
  f.state[stable].balanceOf=0n;
  await assert.rejects(f.api.prepare(subscribe),code('balance'));
  f.state[stable].balanceOf=paid;
  f.state[stable].allowance=0n;
  f.approved=false;
  await assert.rejects(f.api.prepare(approve),code('contract'));
  await assert.rejects(f.api.prepare({...subscribe,step:'subscribeAndStake'}),code('order'));
});
test('V2 checkout shows the campaign limit and settlement threshold as the last order becomes unavailable',async t=>{
  const f=fixture(),elements=new Map();
  f.ledger.totalRaised=cap-paid;
  const box={set innerHTML(html){
    for(const [,key] of html.matchAll(/data-v="([^"]+)"/g))elements.set(key,{
      value:'',setAttribute(){},replaceChildren(){}
    });
  },querySelector(selector){return elements.get(selector.split('"')[1]);},querySelectorAll(){return elements.values();},replaceChildren(){}};
  t.mock.method(Date,'now',()=>Number(f.now)*1000);
  const globals={
    window:Object.assign(new EventTarget(),{
      localStorage:{getItem:()=>null,setItem:assert.fail},
      AegoraGasFees:{consent:assert.fail,track:assert.fail}
    }),
    navigator:{locks:{request:assert.fail}},
    Option:class {}
  };
  for(const [key,value] of Object.entries(globals)){
    const previous=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{configurable:true,value});
    t.after(()=>{if(previous)Object.defineProperty(globalThis,key,previous);else delete globalThis[key];});
  }
  const cleanup=mountDepositV2({box,e:{...e,randomBytes:()=>ethers.getBytes(id)},provider:f.provider,owner,release});
  t.after(cleanup);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(elements.get('entry').hidden,false);
  assert.match(elements.get('campaign')?.textContent??'',/200,000 USDC.*잔여 100 USDC/);
  assert.match(elements.get('settlement-rule').textContent,/2027-02-05 00:00 UTC.*잔여 100 USDC 미만.*정산 완료/);
  Object.assign(f.ledger,{totalRaised:cap-paid+1n,subscriptionReady:false});
  await elements.get('refresh').onclick();
  assert.equal(elements.get('entry').hidden,true);
  assert.match(elements.get('campaign').textContent,/잔여 99\.999999 USDC/);
  assert.match(elements.get('limits').textContent,/모집 잔여 한도가 최소 납입액보다 적어.*정산 완료 전/);

  const limits=elements.get('limits'),entry=elements.get('entry'),refresh=elements.get('refresh');
  Object.assign(f.ledger,{totalRaised:0n,depositsPaused:true});
  await refresh.onclick();
  assert.equal(entry.hidden,true);
  assert.match(limits.textContent,/일시 중지.*재개 후 새로고침/);

  Object.assign(f.ledger,{startsAt:0n,depositsPaused:false});
  await refresh.onclick();
  assert.equal(entry.hidden,true);
  assert.match(limits.textContent,/아직 시작되지.*개시 후 새로고침/);

  Object.assign(f.ledger,{startsAt:f.now-100n,subscriptionReady:true,totalRaised:max,contributed:max});
  await refresh.onclick();
  assert.equal(entry.hidden,true);
  assert.match(limits.textContent,/지갑별 남은 한도가 최소 납입액보다 적습니다/);

  Object.assign(f.ledger,{totalRaised:0n,contributed:0n});
  await refresh.onclick();
  assert.equal(entry.hidden,false);
  assert.match(limits.textContent,/이번 주문 100~50000 USDC/);
  elements.get('amount').value='120';
  elements.get('amount').oninput();
  assert.equal(elements.get('quote').hidden,false);
  assert.equal(elements.get('confirmation').hidden,false);
  elements.get('accept').checked=true;
  elements.get('accept').onchange();
  assert.equal(elements.get('send').disabled,false);

  f.now=f.ledger.endsAt;f.block.timestamp=hex(f.now);f.ledger.subscriptionReady=false;
  await refresh.onclick();
  assert.equal(entry.hidden,true);
  assert.match(limits.textContent,/종료 시각.*정산 완료 전/);
  assert.equal(elements.get('quote').hidden,true);
  assert.equal(elements.get('send').disabled,true);
  assert.equal(elements.get('accept').checked,false);
  assert.equal(elements.get('confirmation').hidden,true);

  f.ledger.finalized=true;
  await refresh.onclick();
  assert.equal(entry.hidden,true);
  assert.match(limits.textContent,/정산이 완료.*주문 조회/);
  f.ledger.finalized=false;f.ledger.startsAt=0n;
  await refresh.onclick();
  assert.equal(entry.hidden,true);
  assert.match(limits.textContent,/시작되지 않은 채 종료 시각/);
  assert.ok(!f.calls.includes('eth_sendTransaction'));
});
test('V2 reset and exact approval require the native USDC event, owner, spender and amount',async ()=>{
  for(const intent of [reset,approve]){
    const f=fixture();
    f.state[stable].allowance=intent===reset?paid+1n:0n;
    const {tx}=await f.api.prepare(intent);
    assert.deepEqual(tx,f.simulation);
    assert.equal(tx.to,stable);
    assert.equal(tx.data,abi.encodeFunctionData('approve',[sale,intent.amount]));
    f.include(tx,[event(stable,'Approval',owner,sale,intent.amount)]);
    assert.equal(await f.api.verify(intent,hash),true);
    f.receipt.logs=[event(stable,'Approval',owner,dao,intent.amount)];
    await assert.rejects(f.api.verify(intent,hash),code('mismatch'));
  }
});
async function included(){
  const f=fixture();
  const {tx}=await f.api.prepare(subscribe);
  assert.deepEqual(tx,f.simulation);
  assert.equal(tx.to,sale);
  assert.equal(tx.data,abi.encodeFunctionData('subscribe',[id,paid]));
  f.include(tx,[event(stable,'Approval',owner,sale,0n),event(stable,'Transfer',owner,sale,paid),
    event(usdr,'Transfer',zero,owner,paid),event(agr,'Transfer',zero,owner,paid*1000n),
    event(sale,'PrincipalIssued',owner,id,paid,paid,paid*1000n)]);
  return f;
}
test('V2 ordinary receipt requires exactly one full deposit and both mints without stake',async ()=>{
  const f=await included();
  assert.equal(await f.api.verify(subscribe,hash),true);
  const logs=f.receipt.logs;
  for(const altered of [logs.slice(0,-1),logs.slice(2),[...logs,logs[1]],
    [...logs,event(sale,'OptedIn',owner,id,id,paid)],
    logs.map((log,i)=>i===2?event(usdr,'Transfer',zero,owner,paid-1n):log),
    logs.map((log,i)=>i===3?event(agr,'Transfer',zero,owner,paid):log)]){
    f.receipt.logs=altered;
    await assert.rejects(f.api.verify(subscribe,hash),code('mismatch'));
  }
});
test('V2 retry unlock requires the same canonical and finalized intent after wallet request',async ()=>{
  const f=await included();
  for(const status of ['0x0','0x1']){
    f.receipt.status=status;
    await assert.rejects(f.api.verify({...subscribe,after:90n},hash),code('mismatch'));
    await assert.rejects(f.api.verify({...subscribe,after:undefined},hash),code('mismatch'));
    await assert.rejects(f.api.verify({...subscribe,id:hash},hash),code('mismatch'));
    for(const [key,value] of [['from',root],['to',dao],['chainId','0x1'],['value','0x1'],['hash',id],['blockHash',id]]){
      const prior=f.tx[key];
      f.tx[key]=value;
      await assert.rejects(f.api.verify(subscribe,hash),code('mismatch'));
      f.tx[key]=prior;
    }
    f.reorg=true;
    await assert.rejects(f.api.verify(subscribe,hash),code('stale'));
    f.reorg=false;
  }
  f.receipt.status='0x0';
  await assert.rejects(f.api.verify(subscribe,hash),code('mismatch'));
  f.receipt.logs=[];
  await assert.rejects(f.api.verify(subscribe,hash),code('reverted'));
  f.receipt.blockNumber=hex(101);
  await assert.rejects(f.api.verify(subscribe,hash),code('pending'));
  f.receipt=null;
  await assert.rejects(f.api.verify(subscribe,hash),code('pending'));
  f.fail='eth_getTransactionReceipt';
  await assert.rejects(f.api.verify(subscribe,hash),code('network'));
});
test('V2 settled withdrawals remain available during pause, verifying both burns, net, and revenue',async ()=>{
  const f=fixture();
  await assert.rejects(f.api.prepare(withdraw),code('closed'));
  f.settle();
  const {tx,gross,burn,fee,net}=await f.api.prepare(withdraw);
  assert.deepEqual([gross,burn,fee,net],[1000000n,1000000000n,50000n,950000n]);
  assert.equal(tx.data,abi.encodeFunctionData('withdraw',[id,gross,net]));
  const logs=[event(usdr,'Transfer',owner,zero,gross),event(agr,'Transfer',owner,zero,burn),
    event(stable,'Transfer',sale,owner,net),event(stable,'Transfer',sale,revenue,fee),
    event(sale,'PrincipalExited',owner,id,gross,burn,fee,net)];
  f.include(tx,logs);
  assert.equal(await f.api.verify(withdraw,hash),true);
  await assert.rejects(f.api.verify({...withdraw,net:net-1n},hash),code('mismatch'));
  for(let i=0;i<logs.length;i++){
    f.receipt.logs=logs.filter((log,index)=>index!==i);
    await assert.rejects(f.api.verify(withdraw,hash),code('mismatch'));
  }
  await assert.rejects(f.api.prepare({...withdraw,amount:gross+1n}),code('limit'));
  f.state[agr].balanceOf=burn-1n;
  await assert.rejects(f.api.prepare(withdraw),code('balance'));
});
test('V2 order limit reflects available USDR, cumulative fee credits, locks and one-unit dust',async ()=>{
  const f=fixture();
  f.settle();
  Object.assign(f.ledger,{allocations:[id,paid,70000000n],vaultBalance:30000000n});
  f.state[usdr].balanceOf=777n;
  const {position}=await f.api.snapshot(id);
  assert.equal(position.vault,30000000n);
  assert.equal(position.grossLimit,paid/100n);
  assert.equal(position.limit,777n);
  assert.equal(position.locked,paid);
  assert.equal(position.outstanding,70000000n);
  assert.equal(exitQuote(position,1n),null);
  assert.equal(exitQuote({...position,feeCredit:500n},1n).fee,0n);
  // 21 left, taking 20 would leave a one-unit payment fully consumed by its fee.
  const principal=paid+1n;
  Object.assign(f.ledger,{allocations:[empty,0n,0n],contributed:principal,
    positions:[principal,principal*1000n,principal-21n,0n,0n,0n,1n],
    vaultBalance:21n,orderGrossLimit:21n});
  f.state[usdr].balanceOf=20n;
  const dust=(await f.api.snapshot(id)).position;
  assert.equal(dust.grossLimit,21n);assert.equal(dust.limit,19n);
  await assert.rejects(f.api.prepare({...withdraw,amount:20n}),code('limit'));
  assert.equal((await f.api.prepare({...withdraw,amount:19n})).net,18n);
});
test('custody V2 withdrawal shows the contract gross limit separately from the USDR-limited quote',async t=>{
  const f=fixture(),elements=new Map(),principal=120000000n,gross=1200000n;
  const record={chainId:137,mode:'custody-only',cap:String(cap),sale,agr,usdr,
    hashes:{sale:release.hashes.sale,agr:release.hashes.agr,usdr:release.hashes.usdr}};
  f.settle();
  Object.assign(f.ledger,{custodyOnly:true,EXTERNAL_BPS:0n,contributed:principal,
    positions:[principal,principal*1000n,0n,0n,0n,0n,1n],vaultBalance:principal,orderGrossLimit:gross});
  f.state[usdr].balanceOf=principal;f.state[agr].balanceOf=principal*1000n;
  const box={set innerHTML(html){
    for(const [,key] of html.matchAll(/data-v="([^"]+)"/g))elements.set(key,{
      value:'',setAttribute(){},replaceChildren(){}
    });
  },querySelector(selector){return elements.get(selector.split('"')[1]);},querySelectorAll(){return elements.values();},replaceChildren(){}};
  t.mock.method(Date,'now',()=>Number(f.now)*1000);
  const window=Object.assign(new EventTarget(),{
    localStorage:{getItem:()=>null,setItem:assert.fail},
    AegoraGasFees:{consent:assert.fail,track:assert.fail}
  });
  for(const [key,value] of Object.entries({window,navigator:{locks:{request:assert.fail}},Option:class {}})){
    const previous=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{configurable:true,value});
    t.after(()=>{if(previous)Object.defineProperty(globalThis,key,previous);else delete globalThis[key];});
  }
  t.after(mountDepositV2({box,e:{...e,randomBytes:()=>ethers.getBytes(id)},provider:f.provider,owner,release:record}));
  await new Promise(resolve=>setImmediate(resolve));
  await elements.get('exit').onclick();
  elements.get('order').value=id;
  await elements.get('find').onclick();
  const el=k=>elements.get(k),text=()=>el('holdings').textContent;
  const refresh=()=>el('refresh').onclick();
  const input=value=>{el('amount').value=value;el('amount').oninput();};
  assert.match(text(),/계약 기준 오늘 주문 한도 1\.2 USDR/);
  assert.match(text(),/현재 USDR 기준 최대 출금 수량 1\.2 USDR/);
  input('1.2');
  assert.equal(el('x').textContent,'0.06 USDC');
  assert.equal(el('y').textContent,'1.14 USDC');
  assert.match(el('cost').textContent,/1\.2 USDR와 1\.2 AGR/);

  // USDR can be transferred, but the order and its contract limit do not transfer.
  f.state[usdr].balanceOf=400000n;
  await refresh();
  assert.match(text(),/계약 기준 오늘 주문 한도 1\.2 USDR/);
  assert.match(text(),/현재 USDR 기준 최대 출금 수량 0\.4 USDR/);
  assert.match(text(),/USDR 잔액으로 출금 수량이 제한/);
  assert.equal(el('quote').hidden,true);
  input('0.4');assert.equal(el('y').textContent,'0.38 USDC');

  f.state[usdr].balanceOf=0n;
  await refresh();
  assert.match(text(),/현재 USDR 기준 최대 출금 수량 0 USDR/);
  assert.match(text(),/지갑에 USDR가 없어/);
  assert.equal(el('entry').hidden,true);assert.equal(el('send').disabled,true);

  f.state[usdr].balanceOf=1n;
  await refresh();
  assert.match(text(),/최소 단위와 수수료/);
  assert.equal(el('entry').hidden,true);

  f.state[usdr].balanceOf=principal;
  await refresh();
  assert.equal(el('entry').hidden,false);
  input('1.2');assert.equal(el('y').textContent,'1.14 USDC');
  el('accept').checked=true;el('accept').onchange();assert.equal(el('send').disabled,false);

  Object.assign(f.ledger,{positions:[principal,principal*1000n,gross,f.now/86400n,gross,0n,1n],
    vaultBalance:principal-gross,orderGrossLimit:0n});
  f.state[usdr].balanceOf=principal-gross;f.state[agr].balanceOf=(principal-gross)*1000n;
  await refresh();
  assert.match(text(),/계약 기준 오늘 주문 한도 0 USDR/);
  assert.match(text(),/한도 갱신 후/);
  assert.equal(el('entry').hidden,true);assert.equal(el('quote').hidden,true);
  assert.equal(el('accept').checked,false);assert.equal(el('send').disabled,true);

  Object.assign(f.ledger,{positions:[principal,principal*1000n,principal,0n,0n,0n,1n],vaultBalance:0n});
  f.state[usdr].balanceOf=0n;f.state[agr].balanceOf=0n;
  await refresh();
  assert.match(text(),/이 주문의 원금 출금이 완료/);
  assert.doesNotMatch(text(),/한도 갱신 후/);
  assert.ok(!f.calls.includes('eth_sendTransaction'));
});
test('V2 journal + chain: reset, approve, subscribe and withdraw across page reloads',async ()=>{
  const f=fixture(),records=new Map();
  const store={getItem:key=>records.get(key)??null,setItem:(k,v)=>records.set(k,v)};
  const locks={request(key,opts,fn){return fn({name:key});}};
  let sends=0;
  const provider={async request({method,params}){
    if(method==='eth_accounts')return [owner];
    if(method==='eth_chainId')return '0x89';
    if(method==='eth_blockNumber')return f.block.number;
    assert.equal(method,'eth_sendTransaction'); // local wallet stub only
    assert.deepEqual(params,[f.simulation]);
    sends++;
    return f.hash;
  }};
  const reload=()=>v2Journal({owner,sale,store,locks,provider,chain:f.make()});
  f.state[stable].allowance=paid+1n;
  const steps=[
    ['reset',[event(stable,'Approval',owner,sale,0n)]],
    ['approve',[event(stable,'Approval',owner,sale,paid)]],
    ['subscribe',[event(stable,'Transfer',owner,sale,paid),event(usdr,'Transfer',zero,owner,paid),
      event(agr,'Transfer',zero,owner,paid*1000n),event(sale,'PrincipalIssued',owner,id,paid,paid,paid*1000n)]],
    ['withdraw',[event(usdr,'Transfer',owner,zero,1000000n),event(agr,'Transfer',owner,zero,1000000000n),
      event(stable,'Transfer',sale,owner,950000n),event(stable,'Transfer',sale,revenue,50000n),
      event(sale,'PrincipalExited',owner,id,1000000n,1000000000n,50000n,950000n)]]
  ];
  for(const [step,logs] of steps){
    const exit=step==='withdraw';
    const q=v2Quote(await f.api.snapshot(id),id,exit?'1':'100',exit);
    assert.equal(q.step,step);
    f.receipt=null;
    f.hash=ethers.id('mock transaction '+step);
    const j=reload();
    await j.submit(q,j.read().rev,()=>true);
    const resumed=reload();
    await assert.rejects(resumed.verify(f.hash),code('pending'));
    await assert.rejects(resumed.submit(q,resumed.read().rev,()=>true),/pending/);
    const before=BigInt(f.block.number);
    Object.assign(f.prior,{number:hex(before+1n),hash:ethers.id('included '+step)});
    Object.assign(f.block,{number:hex(before+2n),hash:ethers.id('finalized '+step)});
    f.include(f.simulation,logs);
    await resumed.verify(f.hash);
    assert.equal(reload().read().pending,undefined);
    f.state[stable].allowance=step==='approve'?paid:0n;
    if(step==='subscribe')f.settle();
  }
  assert.deepEqual(reload().read().orders,[id]);
  assert.equal(sends,4);
});

test('custody V2 refreshes the second order if a different tab confirms a withdrawal during its lookup',async t=>{
  const f=fixture(),second=ethers.id('second order'),elements=new Map();
  const record={chainId:137,mode:'custody-only',cap:String(cap),sale,agr,usdr,
    hashes:{sale:release.hashes.sale,agr:release.hashes.agr,usdr:release.hashes.usdr}};
  f.settle();
  Object.assign(f.ledger,{custodyOnly:true,EXTERNAL_BPS:0n,contributed:2n*paid});
  const order={usedOrder:true,positions:[paid,paid*1000n,0n,0n,0n,0n,1n],vaultBalance:paid,orderGrossLimit:paid/100n};
  f.orders=new Map([[id,{...order}],[second,{...order}]]);
  f.state[usdr].balanceOf=1500000n;
  f.state[agr].balanceOf=2n*paid*1000n;
  const box={set innerHTML(html){
    for(const [,key] of html.matchAll(/data-v="([^"]+)"/g))elements.set(key,{
      value:'',setAttribute(){},replaceChildren(){}
    });
  },querySelector(selector){return elements.get(selector.split('"')[1]);},querySelectorAll(){return elements.values();},replaceChildren(){}};
  const get=key=>elements.get(key);
  const key='aegora.v2.137.'+sale.toLowerCase()+'.'+owner.toLowerCase();
  const records=new Map([[key,JSON.stringify({rev:1,orders:[id,second]})]]);
  const fees=[],window=Object.assign(new EventTarget(),{AegoraGasFees:{consent:assert.fail,track:(...args)=>fees.push(args)}});
  const store={getItem:k=>records.get(k)??null,setItem:(k,v)=>{
    records.set(k,v);
    // localStorage changes from another tab reach this tab via StorageEvent.
    window.dispatchEvent(Object.assign(new Event('storage'),{key:k}));
  }};
  window.localStorage=store;
  const locks={request:async (_key,_opts,fn)=>fn({})};
  t.mock.method(Date,'now',()=>Number(f.now)*1000);
  for(const [name,value] of Object.entries({window,navigator:{locks},Option:class {}})){
    const previous=Object.getOwnPropertyDescriptor(globalThis,name);
    Object.defineProperty(globalThis,name,{configurable:true,value});
    t.after(()=>{if(previous)Object.defineProperty(globalThis,name,previous);else delete globalThis[name];});
  }

  let pause=false,entered,releaseLookup;
  const lookupStarted=new Promise(resolve=>{entered=resolve;});
  const resumeLookup=new Promise(resolve=>{releaseLookup=resolve;});
  t.after(releaseLookup);
  const provider={async request(args){
    const result=await f.provider.request(args);
    // Hold only the last canonical lookup, after every old balance/order read.
    if(pause && args.method==='eth_getBlockByNumber' && args.params[0]===f.block.number){
      pause=false;
      const oldBlock={...result};
      entered();
      await resumeLookup;
      return oldBlock;
    }
    return result;
  }};
  t.after(mountDepositV2({box,e:{...e,randomBytes:()=>ethers.getBytes(id)},provider,owner,release:record}));
  await new Promise(resolve=>setImmediate(resolve));
  await get('exit').onclick();
  get('orders').value=second;
  await get('orders').onchange();
  assert.match(get('holdings').textContent,/내 USDR 잔액 1\.5/);
  get('amount').value='0.9';
  get('amount').oninput();
  get('accept').checked=true;get('accept').onchange();
  assert.equal(get('send').disabled,false);

  // Start a refresh of order B, then complete the pending withdrawal of order A
  // in another tab before B's old finalized snapshot has returned.
  pause=true;
  const refreshing=get('refresh').onclick();
  await lookupStarted;
  const otherJournal=v2Journal({owner,sale,store,locks,provider:f.provider,chain:f.make(record),fees:window.AegoraGasFees});
  const {tx,gross,burn,fee,net}=await f.make(record).prepare(withdraw);
  store.setItem(key,JSON.stringify({rev:2,orders:[id,second],pending:{...withdraw,
    amount:String(gross),after:'80',net:String(net),hash}}));
  Object.assign(f.prior,{number:hex(101),hash:ethers.id('withdrawal block')});
  Object.assign(f.block,{number:hex(102),hash:ethers.id('new finalized block')});
  f.include(tx,[event(usdr,'Transfer',owner,zero,gross),event(agr,'Transfer',owner,zero,burn),
    event(stable,'Transfer',sale,owner,net),event(stable,'Transfer',sale,revenue,fee),
    event(sale,'PrincipalExited',owner,id,gross,burn,fee,net)]);
  f.orders.set(id,{...order,positions:[paid,paid*1000n,gross,0n,0n,0n,1n],vaultBalance:paid-gross,orderGrossLimit:0n});
  f.state[usdr].balanceOf-=gross;
  f.state[agr].balanceOf-=burn;
  await otherJournal.verify(hash);
  assert.equal(get('send').disabled,true);
  assert.equal(get('orders').disabled,true);
  let finalizedReads=0;
  const request=provider.request;
  provider.request=async args=>{
    if(args.method==='eth_getBlockByNumber' && args.params[0]==='finalized')finalizedReads++;
    return request(args);
  };
  releaseLookup();
  await refreshing;

  // Two storage events during one lookup should not launch overlapping reads.
  assert.equal(finalizedReads,1);
  assert.equal(get('order').value,second);
  assert.match(get('holdings').textContent,/내 USDR 잔액 0\.5/);
  assert.match(get('holdings').textContent,/(?:오늘 출금 가능|현재 USDR 기준 최대 출금 수량) 0\.5 USDR/);
  assert.equal(get('accept').checked,false);
  assert.equal(get('send').disabled,true);
  assert.equal(get('quote').hidden,true);
  assert.match(get('problem').textContent,/출금 가능한 수량/);
  assert.equal(get('confirmation').hidden,true);
  assert.match(get('proof').textContent,new RegExp(hash));
  get('amount').value='0.5';get('amount').oninput();
  assert.equal(get('x').textContent,'0.025 USDC');
  assert.equal(get('y').textContent,'0.475 USDC');

  // Normal order switching must retain distinct positions and the shared balance.
  get('orders').value=id;await get('orders').onchange();
  assert.match(get('holdings').textContent,/남은 원금 99 USDC/);
  assert.equal(get('entry').hidden,true);
  get('orders').value=second;await get('orders').onchange();
  assert.match(get('holdings').textContent,/남은 원금 100 USDC/);
  assert.match(get('holdings').textContent,/(?:오늘 출금 가능|현재 USDR 기준 최대 출금 수량) 0\.5 USDR/);
  assert.equal(get('amount').value,'');
  assert.deepEqual(fees,[[hash,owner,137]]);
  assert.ok(!f.calls.includes('eth_sendTransaction'));
});

test('V2 read-only order lookup keeps specific search feedback visible',async t=>{
  const f=fixture(),elements=new Map();
  const box={set innerHTML(html){
    for(const [,key] of html.matchAll(/data-v="([^"]+)"/g))elements.set(key,{
      value:'',setAttribute(){},replaceChildren(){}
    });
  },querySelector(selector){return elements.get(selector.split('"')[1]);},querySelectorAll(){return elements.values();},replaceChildren(){}};
  t.mock.method(Date,'now',()=>Number(f.now)*1000);
  const window=Object.assign(new EventTarget(),{
    localStorage:{getItem:()=>null,setItem:()=>assert.fail('Read-only lookup wrote to storage')},
    AegoraGasFees:{consent:()=>assert.fail('Unexpected fee review'),track:()=>assert.fail('Unexpected billing')}
  });
  for(const [key,value] of Object.entries({window,navigator:{},Option:class {}})){
    const previous=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{configurable:true,value});
    t.after(()=>{if(previous)Object.defineProperty(globalThis,key,previous);else delete globalThis[key];});
  }
  const cleanup=mountDepositV2({box,e:{...e,randomBytes:()=>ethers.getBytes(id)},provider:f.provider,owner,release});
  t.after(cleanup);
  await new Promise(resolve=>setImmediate(resolve));
  await elements.get('exit').onclick();
  const order=elements.get('order'),status=elements.get('status');
  for(const invalid of ['', '0x1234', id]){
    order.value=invalid;
    order.oninput();
    await elements.get('find').onclick();
    assert.match(status.textContent,/납입 주문 ID를 확인/);
    assert.equal(elements.get('position').hidden,true);
    assert.match(elements.get('read-only').textContent,/조회만 가능/);
  }
  Object.assign(f.ledger,{usedOrder:true,totalRaised:paid,contributed:paid});
  await elements.get('find').onclick();
  assert.equal(status.hidden,true);
  assert.match(elements.get('holdings').textContent,/모집 정산 전에는 출금할 수 없습니다/);
  assert.equal(elements.get('entry').hidden,true);
  f.settle();
  await elements.get('refresh').onclick();
  elements.get('amount').value='1';
  elements.get('amount').oninput();
  assert.equal(elements.get('read-only').hidden,false);
  assert.equal(elements.get('quote').hidden,false);
  assert.equal(elements.get('confirmation').hidden,true);
  assert.ok(!f.calls.includes('eth_sendTransaction'));
});

test('custody-only release deliberately omits governance and pins custodyOnly plus zero external allocation',async()=>{
  const f=fixture(),record={chainId:137,mode:'custody-only',cap:String(cap),sale,agr,usdr,
    hashes:{sale:release.hashes.sale,agr:release.hashes.agr,usdr:release.hashes.usdr}};
  Object.assign(f.ledger,{custodyOnly:true,EXTERNAL_BPS:0n});
  const chain=f.make(record);
  const s=await chain.snapshot(id);
  assert.equal(s.custody,true);assert.equal(s.ready,true);assert.equal(s.closedReason,null);
  assert.equal(s.dao,undefined);assert.equal(s.position,null);
  await assert.rejects(chain.prepare({...subscribe,amount:paid+1n}),code('amount'));
  await assert.rejects(chain.prepare({...approve,amount:paid+1n}),code('amount'));
  assert.equal((await chain.prepare(subscribe)).tx.to,sale);
  f.settle();
  delete f.ledger.allocations; // custody contract deliberately has no external allocation interface
  const settled=await chain.snapshot(id);
  assert.equal(settled.closedReason,'finalized');
  assert.equal(settled.position.locked,0n);assert.equal(settled.position.outstanding,0n);
  assert.equal(settled.position.vault,paid);assert.equal(settled.position.limit,paid/100n);
  assert.ok((await chain.prepare(withdraw)).tx);
  for(const val of [false,undefined]){
    f.ledger.custodyOnly=val;
    await assert.rejects(chain.snapshot());
  }
  f.ledger.custodyOnly=true;f.ledger.EXTERNAL_BPS=7000n;
  await assert.rejects(chain.snapshot(),code('contract'));
  for(const bad of [{...record,dao:zero},{...record,governor:zero},{...record,hashes:{...record.hashes,dao:empty}}])
    assert.throws(()=>f.make(bad),code('release'));
});

test('custody V2 refreshes external wallet balance on mobile return before allowing a new quote',async t=>{
  const f=fixture(),elements=new Map();
  const record={chainId:137,mode:'custody-only',cap:String(cap),sale,agr,usdr,
    hashes:{sale:release.hashes.sale,agr:release.hashes.agr,usdr:release.hashes.usdr}};
  f.settle();
  Object.assign(f.ledger,{custodyOnly:true,EXTERNAL_BPS:0n});
  f.state[usdr].balanceOf=1500000n;
  const doc=Object.assign(new EventTarget(),{visibilityState:'visible'});
  const box={ownerDocument:doc,set innerHTML(html){
    for(const [,key] of html.matchAll(/data-v="([^"]+)"/g))elements.set(key,{
      value:'',setAttribute(){},replaceChildren(){}
    });
  },querySelector(selector){return elements.get(selector.split('"')[1]);},querySelectorAll(){return elements.values();},replaceChildren(){}};
  const get=key=>elements.get(key);
  const key='aegora.v2.137.'+sale.toLowerCase()+'.'+owner.toLowerCase();
  const records=new Map([[key,JSON.stringify({rev:1,orders:[id]})]]);
  const window=Object.assign(new EventTarget(),{
    localStorage:{getItem:k=>records.get(k)??null,setItem:()=>assert.fail('Unexpected write')},
    AegoraGasFees:{consent:assert.fail,track:assert.fail}
  });
  const locks={request:()=>assert.fail('Unexpected transaction lock')};
  t.mock.method(Date,'now',()=>Number(f.now)*1000);
  for(const [name,value] of Object.entries({window,navigator:{locks},Option:class {}})){
    const previous=Object.getOwnPropertyDescriptor(globalThis,name);
    Object.defineProperty(globalThis,name,{configurable:true,value});
    t.after(()=>{if(previous)Object.defineProperty(globalThis,name,previous);else delete globalThis[name];});
  }
  let pause=false,entered,releaseLookup;
  const started=new Promise(resolve=>{entered=resolve;});
  const resumeLookup=new Promise(resolve=>{releaseLookup=resolve;});
  t.after(releaseLookup);
  const provider={async request(args){
    const result=await f.provider.request(args);
    if(pause && args.method==='eth_getBlockByNumber' && args.params[0]===f.block.number){
      pause=false;
      const old={...result};
      entered();
      await resumeLookup;
      return old;
    }
    return result;
  }};
  const cleanup=mountDepositV2({box,e:{...e,randomBytes:()=>ethers.getBytes(id)},provider,owner,release:record});
  t.after(cleanup);
  const tick=()=>new Promise(resolve=>setImmediate(resolve));
  const visibility=value=>{
    doc.visibilityState=value;
    doc.dispatchEvent(new Event('visibilitychange'));
  };
  const balance=value=>{
    f.state[usdr].balanceOf=value;
    Object.assign(f.block,{number:hex(BigInt(f.block.number)+1n),hash:ethers.id('balance '+value)});
  };
  await tick();
  await get('exit').onclick();
  assert.match(get('holdings').textContent,/내 USDR 잔액 1\.5/);
  get('amount').value='0.9';get('amount').oninput();
  get('accept').checked=true;get('accept').onchange();
  assert.equal(get('send').disabled,false);

  // Native wallet app changes the shared balance without a storage/account event.
  visibility('hidden');
  balance(500000n);
  visibility('visible');
  await tick();
  assert.match(get('holdings').textContent,/내 USDR 잔액 0\.5/);
  assert.match(get('holdings').textContent,/(?:오늘 출금 가능|현재 USDR 기준 최대 출금 수량) 0\.5 USDR/);
  assert.equal(get('order').value,id);
  assert.equal(get('amount').value,'0.9');
  assert.equal(get('accept').checked,false);
  assert.equal(get('quote').hidden,true);
  assert.equal(get('send').disabled,true);
  get('amount').value='0.5';get('amount').oninput();
  assert.equal(get('y').textContent,'0.475 USDC');
  get('accept').checked=true;get('accept').onchange();
  assert.equal(get('send').disabled,false);

  // A return while an earlier lookup is in flight must not render that stale result.
  pause=true;
  const refreshing=get('refresh').onclick();
  await started;
  visibility('hidden');
  balance(300000n);
  visibility('visible');
  assert.equal(get('send').disabled,true);
  assert.equal(get('amount').disabled,true);
  releaseLookup();
  await refreshing;
  assert.match(get('holdings').textContent,/내 USDR 잔액 0\.3/);
  assert.equal(get('send').disabled,true);
  assert.equal(get('quote').hidden,true);
  assert.match(get('problem').textContent,/출금 가능한 수량/);

  // A failed refresh must not expose the outdated quote; a later return can recover.
  f.fail='eth_getBlockByNumber';
  visibility('hidden');visibility('visible');
  await tick();
  assert.equal(get('normal').hidden,true);
  assert.equal(get('send').disabled,true);
  f.fail=null;
  balance(1000000n);
  window.dispatchEvent(new Event('pageshow'));
  await tick();
  assert.equal(get('normal').hidden,false);
  assert.match(get('holdings').textContent,/내 USDR 잔액 1(?: |·)/);
  assert.equal(get('quote').hidden,false);
  assert.equal(get('send').disabled,true);
  assert.equal(get('accept').checked,false);

  // A durable, unverified wallet intent and a typed recovery hash survive return.
  records.set(key,JSON.stringify({rev:2,orders:[id],pending:{id,step:'withdraw',amount:'500000',net:'475000',after:'80',hash:null}}));
  await get('refresh').onclick();
  get('hash').value=hash;
  const calls=f.calls.length;
  visibility('hidden');visibility('visible');
  await tick();
  assert.equal(get('pending').hidden,false);
  assert.equal(get('normal').hidden,true);
  assert.equal(get('hash').value,hash);
  assert.ok(!f.calls.slice(calls).includes('eth_getTransactionReceipt'));
  assert.ok(!f.calls.includes('eth_sendTransaction'));
  assert.ok(!f.calls.includes('personal_sign'));
  cleanup();
  const cleaned=f.calls.length;
  visibility('visible');
  window.dispatchEvent(new Event('pageshow'));
  await tick();
  assert.equal(f.calls.length,cleaned);
});
