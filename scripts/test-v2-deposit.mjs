import test from 'node:test';
import assert from 'node:assert/strict';
import {mountDepositV2,v2Quote,v2Journal} from '../site/one-touch/deposit-v2.mjs';

const owner='0x'+'1'.repeat(40),sale='0x'+'2'.repeat(40);
const id='0x'+'a'.repeat(64),hash='0x'+'b'.repeat(64);
const open={
  member:true,ready:true,paused:false,finalized:false,min:100000000n,max:50000000000n,
  cap:200000000000n,raised:0n,contributed:0n,balance:50000000000n,allowance:0n
};
const closed={...open,ready:false,paused:true,finalized:true,usdrBalance:100000000n,agrBalance:100000000000n,
  position:{id,limit:1000000n,remaining:100000000n,feeCredit:0n}};
const approve=v2Quote(open,id,'100');
const subscribe=v2Quote({...open,allowance:100000000n},id,'100');

test('no release or invalid configuration hides checkout without RPC',()=>{
  const box={hidden:false};
  for(const release of [null,{sale}]){
    const cleanup=mountDepositV2({box,e:{},provider:{request:assert.fail},owner,release});
    assert.equal(box.hidden,true);cleanup();
  }
});

test('only exact USDC approval enables ordinary subscription, mismatched allowance must be reset',()=>{
  assert.equal(approve.step,'approve');assert.equal(subscribe.step,'subscribe');
  assert.equal(v2Quote(open,id,'100.000001').amount,100000001n);
  for(const allowance of [1n,99999999n,100000001n,2n**256n-1n]){
    const q=v2Quote({...open,allowance},id,'100');
    assert.equal(q.step,'reset');assert.equal(q.amount,0n);assert.equal(q.paid,100000000n);
  }
  for(const value of ['','-1','0','99.999999','1e2','100.0000001','50000.000001'])assert.throws(()=>v2Quote(open,id,value));
  for(const change of [{member:false},{paused:true},{ready:false},{finalized:true},{position:{id}},
    {balance:99999999n},{contributed:49900000001n},{raised:199900000001n}]){
    assert.throws(()=>v2Quote({...open,...change},id,'100'));
  }
  assert.throws(()=>v2Quote(open,'0x'+'0'.repeat(64),'100'));
});

test('withdrawal uses the order limit, fee credit, minimum net and proportional AGR burn after finalization',()=>{
  const q=v2Quote(closed,id,'1',true);
  assert.equal(q.fee,50000n);assert.equal(q.net,950000n);assert.equal(q.burn,1000000000n);
  assert.equal(v2Quote(closed,id,'0.000021',true).fee,2n);
  const withCredit={...closed,position:{...closed.position,feeCredit:500n}};
  assert.equal(v2Quote(withCredit,id,'0.000021',true).fee,1n);
  assert.throws(()=>v2Quote(closed,id,'1.000001',true));
  assert.throws(()=>v2Quote(closed,id,'0.000001',true));
  assert.throws(()=>v2Quote({...closed,position:{...closed.position,remaining:1000001n}},id,'1',true));
  for(const delta of [{usdrBalance:999999n},{agrBalance:999999999n},{finalized:false},{position:null}]){
    assert.throws(()=>v2Quote({...closed,...delta},id,'1',true));
  }
});

function fixture(){
  const records=new Map();
  const store={getItem:key=>records.get(key)??null,setItem:(key,value)=>records.set(key,value)};
  let locked=false;
  const locks={async request(key,opts,fn){
    assert.equal(opts.ifAvailable,true);
    if(locked)return fn(null);
    locked=true;
    try{return await fn({name:key});}finally{locked=false;}
  }};
  const f={network:'0x89',account:owner,sends:0,verified:[],receipt:true,send:()=>hash};
  const provider={async request({method,params}){
    if(method==='eth_chainId')return f.network;
    if(method==='eth_blockNumber')return '0xff';
    if(method==='eth_accounts')return [f.account];
    assert.equal(method,'eth_sendTransaction');assert.deepEqual(params,[{from:owner,to:sale}]);
    assert.equal(f.journal.read().pending.hash,null);
    f.sends++;return f.send();
  }};
  const chain={
    async prepare(q){return {...q,tx:{from:owner,to:sale}};},
    async verify(intent,txHash){
      f.verified.push({intent,txHash});
      if(f.receipt instanceof Error)throw f.receipt;
      return f.receipt;
    }
  };
  f.open=delta=>v2Journal({owner,sale,store,locks,provider,chain,...delta});
  return Object.assign(f,{store,chain,journal:f.open()});
}
const ok=()=>true;

test('concurrent tabs, stale view after verification and pending reload cannot send a second payment',async()=>{
  const f=fixture(),a=f.journal,b=f.open();
  const [first,next]=await Promise.allSettled([a.submit(subscribe,0,ok),b.submit(subscribe,0,ok)]);
  assert.equal(first.value,hash);assert.equal(next.reason.message,'pending');
  assert.equal(b.read().pending.hash,hash);
  await assert.rejects(b.submit(subscribe,0,ok),/pending/);
  await b.verify(hash);
  assert.deepEqual(a.read().orders,[id]);assert.equal(a.read().pending,undefined);
  await assert.rejects(a.submit(subscribe,0,ok),/stale/);
  assert.equal(f.sends,1);
});

test('approval confirmation retains the exact original order without auto-paying',async()=>{
  const f=fixture();
  await f.journal.submit(approve,0,ok);await f.journal.verify(hash);
  assert.deepEqual(f.open().read().draft,{id,paid:'100000000'});
  assert.equal(f.sends,1);
  assert.equal(f.open({owner:sale}).read().draft,undefined);
  assert.equal(f.open({sale:owner}).read().draft,undefined);
});

test('wallet timeout stays blocked across reload, manual hash recovery requires verified receipt after signing boundary',async()=>{
  const f=fixture();
  f.send=()=>{throw Error('timeout');};
  await assert.rejects(f.journal.submit(subscribe,0,ok),/pending/);
  const j=f.open();
  assert.equal(j.read().pending.hash,null);
  await assert.rejects(j.verify('0x1234'),/mismatch/);
  for(const receipt of [false,Error('mismatch'),Error('pending'),Error('network')]){
    f.receipt=receipt;
    await assert.rejects(j.verify(hash));await assert.rejects(j.submit(subscribe,j.read().rev,ok),/pending/);
  }
  f.receipt=true;await j.verify(hash);
  assert.deepEqual(f.verified.at(-1),{intent:{step:'subscribe',id,amount:100000000n,net:0n,after:255n},txHash:hash});
  assert.equal(f.sends,1);
});

test('confirmed matching revert or explicit wallet rejection permits a reviewed retry',async()=>{
  const f=fixture(),j=f.journal;
  f.send=()=>{throw Object.assign(Error(),{code:4001});};
  await assert.rejects(j.submit(approve,0,ok),/cancel/);
  assert.equal(j.read().pending,undefined);
  f.send=()=>hash;
  await j.submit(approve,j.read().rev,ok);
  f.receipt=Error('reverted');
  await assert.rejects(j.verify(hash),/reverted/);assert.ok(j.read().pending);
  f.receipt=Object.assign(Error('reverted'),{code:'reverted'});
  await assert.rejects(j.verify(id),/mismatch/);assert.ok(j.read().pending);
  await assert.rejects(j.verify(hash),/reverted/);assert.equal(j.read().pending,undefined);
});

test('wrapped wallet rejection preserves the order amount and allows a fresh review without a reload lock',async()=>{
  for(const error of [
    {code:'UNKNOWN_ERROR',error:{code:4001}},
    {info:{error:{code:'4001'}}},
    {data:{originalError:{code:'ACTION_REJECTED'}}}
  ]){
    const f=fixture(),j=f.journal;
    f.send=()=>{throw error;};
    await assert.rejects(j.submit(approve,0,ok),{message:'cancel'});
    assert.equal(f.sends,1);
    const restored=f.open(),record=restored.read();
    assert.equal(record.pending,undefined);
    assert.deepEqual(record.draft,{id,paid:'100000000'});
    f.send=()=>hash;
    assert.equal(await restored.submit(approve,record.rev,ok),hash);
    assert.equal(f.sends,2);
  }
});

test('explicit timeout remains pending even if an inner error resembles a rejection',async()=>{
  const f=fixture(),j=f.journal;
  f.send=()=>{throw {code:'TIMEOUT',error:{code:4001}};};
  await assert.rejects(j.submit(approve,0,ok),{message:'pending'});
  const restored=f.open(),record=restored.read();
  assert.equal(record.pending.hash,null);
  await assert.rejects(restored.submit(approve,record.rev,ok),{message:'pending'});
  assert.equal(f.sends,1);
});

test('no send after wallet, chain, consent or quoted minimum changes or without durable storage and tab locking',async()=>{
  const f=fixture(),j=f.journal;
  let checks=0;
  await assert.rejects(j.submit(approve,0,()=>++checks===1),/stale/);
  f.account=sale;await assert.rejects(j.submit(approve,0,ok),/wallet/);
  f.account=owner;f.network='0x1';await assert.rejects(j.submit(approve,0,ok),/wallet/);
  f.network='0x89';
  const q=v2Quote(closed,id,'1',true);
  f.chain.prepare=async()=>({...q,net:q.net-1n});
  await assert.rejects(j.submit(q,0,ok),/stale/);
  assert.throws(()=>f.open({locks:null}).submit(approve,0,ok),/storage/);
  f.store.setItem=()=>{throw Error('quota');};
  await assert.rejects(j.submit(approve,0,ok),/storage/);
  assert.equal(f.sends,0);
});

test('withdrawal recovery binds the original minimum net with no replay of the wallet request',async()=>{
  const f=fixture(),q=v2Quote(closed,id,'0.999999',true);
  await f.journal.submit(q,0,ok);
  await f.open().verify(hash);
  assert.deepEqual(f.verified[0].intent,{step:'withdraw',id,amount:999999n,net:949999n,after:255n});
  await assert.rejects(f.journal.verify(hash),/mismatch/);
  assert.equal(f.sends,1);
});

test('V2 fee review needs fresh consent and one verified receipt, never an extra wallet send',async()=>{
  const f=fixture(),bills=[];
  let consent=false;
  const j=f.open({fees:{consent:()=>consent,track:(...args)=>bills.push(args)}});
  await assert.rejects(j.submit(subscribe,0,ok),/cancel/);
  assert.equal(f.sends,0);
  consent=true;
  await j.submit(subscribe,0,ok);
  f.receipt=false;
  await assert.rejects(j.verify(hash),/pending/);
  assert.equal(bills.length,0);
  f.receipt=true;
  await j.verify(hash);
  await assert.rejects(j.verify(hash));
  assert.deepEqual(bills,[[hash,owner,137]]);
  assert.equal(f.sends,1);
});
