import test from 'node:test';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import ethers from '../public/evm/ethers.umd.min.js';
import {isV2View,connectV2} from '../site/one-touch/connect-v2.mjs';
import {polygon} from '../site/one-touch/polygon.mjs';
import {reviewV2,operator} from '../site/admin/polygon-v2-review.mjs';

const url=s=>new URL('https://example.test/one-touch/?'+s);
const member='mode=member&chain=137';
const release={chainId:137,sale:'verified-sale'};
test('V2 needs an explicit release and a single POL member entry, and never overlaps V1',()=>{
  assert.ok(isV2View(url(member),release,null));
  for(const query of ['chain=137',member+'&chain=137',member+'&sig=',member+'&ref=123','mode=member&chain=677',member+'&mode=member'])
    assert.equal(isV2View(url(query),release,null),false);
  for(const [record,legacy] of [[null,null],[{chainId:137},null],[release,{}]])
    assert.equal(isV2View(url(member+'&sale=anything'),record,legacy),false);
});
test('V2 rebinds the member and clears stale order details on a chain switch or page exit',()=>{
  const nodes={},handlers={},mounted=[],cleared=[];
  const doc={getElementById:k=>nodes[k]??={replaceChildren(){}}};
  const a={chainId:137n,address:'Alice',provider:{request(){throw Error('no wallet prompts');}}};
  const win={location:url(member+'&sale=anything'),AegoraAccount:a,addEventListener:(k,fn)=>handlers[k]=fn};
  connectV2(win,doc,release,({owner,release,box})=>{
    box.hidden=false;mounted.push([owner,release.sale]);return ()=>cleared.push(owner);
  });
  a.address='Bob';handlers['aegora:account']();a.chainId=677n;handlers['aegora:account']();
  assert.equal(nodes['v2-deposit'].hidden,true);
  assert.equal(nodes['v2-connect'].hidden,false);
  a.chainId=137n;handlers.pageshow({persisted:true});handlers.pagehide();
  assert.deepEqual(mounted,[['Alice',release.sale],['Bob',release.sale],['Bob',release.sale]]);
  assert.deepEqual(cleared,['Alice','Bob','Bob']);
});

const e={...ethers,keccak256:c=>c==='0x11'?'0x7dbf0ee7d6d69b563891ceb7056cf0ff0fa09d21a48e5f812d89981c2ef95944':
  c==='0x22'?'0xe50bcdfc687268a61230b0adc7db730a1165b175b093b2c49dd8141bd02778e7':ethers.keccak256(c)};
const nonce='0x3',now=1798200000n;
const sale=e.getCreateAddress({from:operator,nonce}),token=n=>e.getCreateAddress({from:sale,nonce:n});
const addr=n=>e.getAddress(e.dataSlice(e.id(n),12));
const dao=addr('dao'),governor=addr('governor'),cap='200000000000';
const abi=e.AbiCoder.defaultAbiCoder();
const init=e.concat(['0x00',abi.encode(['uint256','address'],[cap,dao])]);
const hashes={sale:e.id('s'),agr:e.id('a'),usdr:e.id('u'),dao:e.keccak256('0x33'),governor:e.keccak256('0x44')};
const plan={mode:'dao',chainId:137,action:'deploy',init,cap,dao,governor,nonce,sale,usdr:token(1),agr:token(2),hashes,hash:e.keccak256(init)};
function review(changes={},overrides={}){
  const code={[polygon.stable]:'0x11',[polygon.registry]:'0x22',[dao]:'0x33',[governor]:'0x44',[sale]:'0x'};
  const provider={async request({method,params}){
    if(method in overrides)return typeof overrides[method]==='function'?overrides[method](params):overrides[method];
    switch(method){
    case 'eth_chainId':return '0x89';
    case 'eth_accounts':return [operator];
    case 'eth_getTransactionCount':return nonce;
    case 'eth_getBlockByNumber':return {number:'0x80',hash:e.id('block'),timestamp:e.toQuantity(now)};
    case 'eth_call':return abi.encode(['address'],[governor]);
    case 'eth_getCode':return code[params[0]];
    case 'eth_estimateGas':return '0x64';
    case 'eth_gasPrice':return '0x5';
    case 'eth_getBalance':return '0x1000';
    default:throw Error('unexpected '+method);
    }
  }};
  const chosen=changes.mode==='custody-only'?changes:{...plan,...changes};
  return reviewV2(e,provider,chosen,()=>now);
}
test('operator review never overlaps nonce or code requests, checks both nonce tags twice and pins every code',async()=>{
  const tags=[],codes=[],busy=new Set();
  const once=(method,load)=>async params=>{
    assert.ok(!busy.has(method),'overlapping '+method);
    busy.add(method);
    await new Promise(resolve=>setImmediate(resolve));
    busy.delete(method);
    return load(params);
  };
  const expected={[polygon.stable]:'0x11',[polygon.registry]:'0x22',[dao]:'0x33',[governor]:'0x44',[sale]:'0x'};
  const result=await review({},{
    eth_chainId:137,
    eth_getTransactionCount:once('nonce',([owner,tag])=>{
      assert.equal(owner,operator);tags.push(tag);return nonce;
    }),
    eth_getCode:once('code',([address,tag])=>{
      codes.push([address,tag]);return expected[address];
    })
  });
  assert.equal(result.tx.chainId,'0x89');
  assert.deepEqual(tags,['pending','latest','pending','latest']);
  assert.deepEqual(codes,[[sale,'latest'],...[polygon.registry,polygon.stable,dao,governor].map(address=>[address,'0x80'])]);
  for(const tag of ['latest','pending']){
    await assert.rejects(review({},{eth_getTransactionCount:([,which])=>which===tag?'0x4':nonce}));
    await assert.rejects(review({},{eth_getTransactionCount:([,which])=>{
      if(which===tag)throw Error('sensitive provider response');
      return nonce;
    }}),{message:'eth_getTransactionCount'});
  }
});
test('operator review returns only a bound, zero-value deployment and gas estimate',async()=>{
  const result=await review();
  assert.equal(result.gasWei,600n);
  assert.deepEqual(result.tx,{from:operator,value:'0x0',chainId:'0x89',nonce,data:init,gas:'0x78',gasPrice:'0x5'});
});
test('operator review refuses missing DAO, address changes, stale nonce, wrong chain or signer and insufficient gas',async()=>{
  for(const change of [{governor:null},{dao:operator},{nonce:'0x4'},{sale:token(3)},{agr:token(4)},
    {hash:e.ZeroHash},{init:'0x00',hash:e.keccak256('0x00')},{hashes:{...hashes,dao:e.id('other')}},{action:'stake'}])
    await assert.rejects(review(change));
  for(const rpc of [{eth_chainId:'0x38'},{eth_accounts:[dao]},{eth_getTransactionCount:'0x4'},
    {eth_call:abi.encode(['address'],[operator])},{eth_getBalance:'0x1'},{eth_getCode:'0x'}])
    await assert.rejects(review({},rpc));
});

test('service fees accept only the released Polygon sale and ordinary member actions',async()=>{
  const {ordinaryPayment}=await import('../worker/gas-fees.mjs');
  const sale=e.getAddress(plan.sale),stable=polygon.stable;
  const r={chainId:137,sale},id=e.id('order');
  const iface=new e.Interface(['function approve(address,uint256)','function subscribe(bytes32,uint256)',
    'function withdraw(bytes32,uint256,uint256)','function subscribeAndStake(bytes32,uint256,bytes32,bool)',
    'function activate()']);
  const tx=(to,name,...args)=>({to,input:iface.encodeFunctionData(name,args),value:'0x0'});
  for(const t of [tx(stable,'approve',sale,0),tx(stable,'approve',sale,100000000),tx(sale,'subscribe',id,100000000),
    tx(sale,'withdraw',id,1000000,950000)]){
    assert.ok(ordinaryPayment(137,t,r));
    assert.ok(!ordinaryPayment(137,t,null));
    assert.ok(!ordinaryPayment(677,t,r));
    assert.ok(!ordinaryPayment(137,{...t,input:t.input+'00'},r));
    assert.ok(!ordinaryPayment(137,{...t,value:'0x1'},r));
  }
  for(const t of [tx(sale,'activate'),tx(stable,'approve',dao,0),tx(sale,'subscribeAndStake',id,100,id,true)])
    assert.equal(ordinaryPayment(137,t,r),false);
});

test('custody deploy review uses only the one-argument constructor and no governance calls',async()=>{
  const {dao:unusedDao,governor:unusedGov,hashes:oldHashes,...common}=plan;
  const custodyInit=e.concat(['0x00',abi.encode(['uint256'],[cap])]);
  const {dao:unusedDH,governor:unusedGH,...custodyHashes}=oldHashes;
  const custody={...common,mode:'custody-only',init:custodyInit,hash:e.keccak256(custodyInit),hashes:custodyHashes};
  const r=await review(custody,{eth_call:undefined}); // provider must not make a governance eth_call
  assert.equal(r.mode,'custody-only');assert.equal(r.dao,undefined);assert.equal(r.governor,undefined);
  assert.equal(r.tx.data,custodyInit);
  await assert.rejects(review({...custody,dao:unusedDao}));
  await assert.rejects(review({...custody,governor:unusedGov}));
  await assert.rejects(review({...custody,init,hash:e.keccak256(init)}));
});

test('wallet concurrency stays within two and both nonce checks run in isolation',async()=>{
  let active=0,peak=0;
  const order=[];
  const limited=(method,value)=>async params=>{
    if(method==='nonce')assert.equal(active,0);
    active++;peak=Math.max(peak,active);
    order.push(method==='nonce'?params[1]:method);
    await new Promise(resolve=>setImmediate(resolve));
    active--;
    return value;
  };
  await review({},{
    eth_chainId:limited('chain','0x89'),eth_accounts:limited('accounts',[operator]),
    eth_getTransactionCount:limited('nonce',nonce),eth_estimateGas:limited('gas','0x64'),
    eth_gasPrice:limited('price','0x5'),eth_getBalance:limited('balance','0x1000'),
    eth_getBlockByNumber:limited('block',{number:'0x80',hash:e.id('block'),timestamp:e.toQuantity(now)})
  });
  assert.equal(peak,2);
  assert.deepEqual(order.slice(0,4),['chain','accounts','pending','latest']);
  assert.deepEqual(order.slice(-4),order.slice(0,4));
  const tags=[];
  await assert.rejects(review({},{eth_getTransactionCount:([,tag])=>{
    tags.push(tag);
    if(tag==='latest')throw Error('latest not supported');
    return '0x4';
  }}),/배포 정보/);
  assert.deepEqual(tags,['pending']);
});

test('new Polygon ILO is a different creation and requires canonical V2 proof and all five code identities',async()=>{
  // Only the old in-memory release exercises deployment. The real plan must reject it.
  const {adminPlan:v,iloPlan:closed}=await import('../site/admin/polygon-v2-review.mjs');
  const p=Object.freeze({...closed,action:'deploy'});
  const src=await readFile(new URL('../site/admin/polygon-v2-review.mjs',import.meta.url),'utf8');
  const body=src.replace(/from '(\.\.\/one-touch\/[^']+)'/g,(_,path)=>"from '"+new URL(path,new URL('../site/admin/',import.meta.url)).href+"'")
    .replace(/^import \* as plans .*$/m,'const plans='+JSON.stringify({adminPlan:v,iloPlan:p})+';');
  const historical=await import('data:text/javascript;base64,'+Buffer.from(body).toString('base64'));
  const f={number:'0x5f49d7a',hash:ethers.id('canonical'),timestamp:ethers.toQuantity(1798580900)};
  const clock=()=>Number(BigInt(f.timestamp));
  const receipt={blockNumber:v.blockNumber,blockHash:v.blockHash,transactionHash:v.deploymentTx,
    status:'0x1',to:null,from:operator,contractAddress:v.sale};
  const block={number:v.blockNumber,hash:v.blockHash,transactions:[v.deploymentTx]};
  const codes={[polygon.stable]:'0x11',[polygon.registry]:'0x22',[v.sale]:'0xaa',[v.usdr]:'0xbb',[v.agr]:'0xcc'};
  const expected={'0x11':'0x7dbf0ee7d6d69b563891ceb7056cf0ff0fa09d21a48e5f812d89981c2ef95944',
    '0x22':'0xe50bcdfc687268a61230b0adc7db730a1165b175b093b2c49dd8141bd02778e7',
    '0xaa':v.hashes.sale,'0xbb':v.hashes.usdr,'0xcc':v.hashes.agr};
  const library={...ethers,keccak256:bytes=>expected[bytes]??ethers.keccak256(bytes)};
  const run=async(changes={},plan=p)=>{
    const provider={async request({method,params:[a,tag]}){
      switch(method){
        case 'eth_accounts':return [operator];
        case 'eth_chainId':return '0x89';
        case 'eth_getTransactionCount':return a===operator?(changes[tag]??p.nonce):a===changes.occupied?'0x1':'0x0';
        case 'eth_getBlockByNumber':return a===v.blockNumber?{...block,...changes.block}:f;
        case 'eth_getTransactionReceipt':
          assert.equal(a,v.deploymentTx);return {...receipt,...changes.receipt};
        case 'eth_getCode':return a===changes.bad?'0x9999':codes[a]??'0x';
        case 'eth_gasPrice':return '0x5';
        case 'eth_getBalance':return '0x1000';
        case 'eth_estimateGas':
          assert.deepEqual(a,{from:operator,chainId:'0x89',value:'0x0',nonce:'0x4',data:p.init});
          return '0x64';
        default:assert.fail(method);
      }
    }};
    return historical.reviewV2(library,provider,plan===p?historical.iloPlan:plan,clock);
  };
  const result=await run();
  assert.equal(result.cap,'80000000000');
  assert.equal(result.gasWei,600n);
  assert.equal(result.tx.data,p.init);
  assert.notEqual(result.tx.data,v.init);
  assert.equal(p.max,'20000000000');
  for(const change of [{pending:'0x5'},{latest:'0x3'},{block:{transactions:[]}},{block:{hash:ethers.ZeroHash}},
    {receipt:{status:'0x0'}},{receipt:{from:p.sale}},{receipt:{transactionHash:ethers.ZeroHash}},
    {receipt:{contractAddress:p.sale}},{receipt:{blockHash:ethers.ZeroHash}}])await assert.rejects(run(change));
  for(const bad of [...Object.keys(codes),p.sale,p.agr,p.usdr])await assert.rejects(run({bad}));
  for(const occupied of [p.sale,p.agr,p.usdr])await assert.rejects(run({occupied}));
  for(const change of [{action:'activate'},{init:v.init},{nonce:'0x3'},{cap:v.cap}])
    await assert.rejects(run({},{...p,...change}));
});

test('the live ILO proof pins the recorded creation and rejects every replay before RPC',async()=>{
  const {iloPlan:p}=await import('../site/admin/polygon-v2-review.mjs');
  const record=JSON.parse(await readFile(new URL('../contracts/operator/polygon-ilo-receipt.json',import.meta.url)));
  assert.equal(p.action,'confirmed');
  for(const [k,v] of Object.entries(record))assert.deepEqual(p[k==='initHash'?'hash':k],v);
  assert.equal(ethers.keccak256(p.init),p.hash);
  assert.ok(Object.isFrozen(p.hashes));
  const calls=[];
  for(const plan of [p,{...p,action:'deploy'},{...p,action:'activate'}]){
    await assert.rejects(reviewV2(ethers,{request:x=>calls.push(x)},plan));
  }
  assert.equal(calls.length,0);
});
