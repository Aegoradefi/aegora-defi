'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const e=require('ethers');
const {reviewPolygonILO,verifyOpening,ledgerStatus}=require('../operator/review-polygon-ilo.cjs');
const {policy,networkIdentity}=require('../operator/review-network-ilo.cjs');
const {record}=require('../operator/polygon-ilo-receipt.cjs');
const {operator}=networkIdentity(137);
const start=1798583000n,ends=1801785600n;
const closed={startsAt:0n,totalRaised:0n,commonReserve:0n,outstandingPrincipal:0n,
  depositsPaused:false,finalized:false,subscriptionReady:false,cash:0n,usdrSupply:0n,agrSupply:0n};
const paid={...closed,startsAt:start,totalRaised:120000000n,commonReserve:12000000n,outstandingPrincipal:108000000n,
  subscriptionReady:true,cash:120000000n,usdrSupply:108000000n,agrSupply:20000000000n};

test('standalone Polygon review fails closed for a foreign chain or stale finalized head',async()=>{
  await assert.rejects(reviewPolygonILO(async()=> '0x38'),/expected Polygon/);
  const calls=[];
  await assert.rejects(reviewPolygonILO(async(method,params)=>{
    calls.push([method,...params]);
    return method==='eth_chainId'?'0x89':{number:record.blockNumber,hash:record.blockHash,timestamp:'0x1'};
  }),/stale/);
  assert.deepEqual(calls,[['eth_chainId'],['eth_getBlockByNumber','finalized',false]]);
});

test('unopened Polygon stays separate from opened receipts and later paid balances',()=>{
  assert.equal(ledgerStatus(closed,start),'closed');
  assert.equal(ledgerStatus({...closed,startsAt:start,subscriptionReady:true},start),'open');
  assert.equal(ledgerStatus(paid,start),'open');
  assert.equal(ledgerStatus({...paid,depositsPaused:true,subscriptionReady:false},start),'paused');
  assert.equal(ledgerStatus({...paid,subscriptionReady:false},ends),'ended');
  assert.equal(ledgerStatus({...paid,finalized:true,subscriptionReady:false,cash:12000000n,
    outstandingPrincipal:0n,usdrSupply:0n,agrSupply:0n},ends),'finalized');
  assert.throws(()=>ledgerStatus({...paid,startsAt:0n},start),/unopened/);
  assert.throws(()=>ledgerStatus(closed,ends),/unopened/);
});

test('non-zero balances must still respect the exact reserve, backing and supply rules',()=>{
  for(const change of [{commonReserve:1n},{cash:119999999n},{usdrSupply:110000000n},
    {outstandingPrincipal:0n},{agrSupply:19999999999n},{agrSupply:20000000001n},
    {subscriptionReady:false},{totalRaised:80001000000n},{depositsPaused:true},{finalized:true}])
    assert.throws(()=>ledgerStatus({...paid,...change},start),/inconsistent/);
});

function opening(){
  const hash=e.id('activation'),head={number:'0x5f4a1dd',timestamp:e.toQuantity(start+100n),hash:e.id('head')};
  const shared={from:operator,to:record.sale,blockHash:e.id('mined'),blockNumber:'0x5f4a1d0',transactionIndex:'0x0'};
  const tx={...shared,hash,value:'0x0',nonce:'0x5',chainId:'0x89',input:e.id('activate(bytes32)').slice(0,10)+policy.hash.slice(2)};
  const log={...shared,address:record.sale,transactionHash:hash,topics:[e.id('Opened(uint256,uint256,uint256)')],
    data:e.AbiCoder.defaultAbiCoder().encode(['uint256','uint256','uint256'],[start,ends,80000000000n])};
  const receipt={...shared,transactionHash:hash,status:'0x1',logs:[log]};
  const block={number:shared.blockNumber,hash:shared.blockHash,timestamp:e.toQuantity(start),transactions:[hash]};
  const read=async(method,params)=>{
    if(method==='eth_getBlockByNumber'){
      assert.deepEqual(params,[block.number,false]);return block;
    }
    assert.deepEqual(params,[hash]);
    if(method==='eth_getTransactionByHash')return tx;
    if(method==='eth_getTransactionReceipt')return receipt;
    assert.fail('unexpected RPC '+method);
  };
  return {tx,log,receipt,block,read,head,hash};
}

test('opening proof requires the exact Polygon activation transaction and matching Opened event',async()=>{
  const {read,head,hash,block}=opening();
  assert.deepEqual(await verifyOpening(read,head,hash,start),{txHash:hash,blockHash:block.hash,blockNumber:block.number});
  for(const bad of [undefined,e.ZeroHash,record.deploymentTx])
    await assert.rejects(verifyOpening(read,head,bad,start),/activation proof/);
  for(const change of [x=>x.tx.input='0x',x=>x.tx.nonce='0x4',x=>x.tx.from=record.agr,x=>x.tx.value='0x1',
    x=>x.receipt.status='0x0',x=>x.head.number=record.blockNumber,x=>x.block.transactions=[],
    x=>x.receipt.logs.push(x.log),x=>x.log.removed=true,x=>x.log.data='0x',x=>x.log.address=record.usdr]){
    const x=opening();change(x);
    await assert.rejects(verifyOpening(x.read,x.head,x.hash,start),/activation|Opened/);
  }
});
