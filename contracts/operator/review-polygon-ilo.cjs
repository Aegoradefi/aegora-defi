'use strict';
// Polygon-only, read-only. No approval, activation, signing or publishing.
// Usage: node contracts/operator/review-polygon-ilo.cjs [activation-transaction-hash]
const e=require('ethers');
const {compileNetworkILO}=require('./compile-network-ilo.cjs');
const {allocation,policy,networkIdentity}=require('./review-network-ilo.cjs');
const {record,verifyPolygonReceipt}=require('./polygon-ilo-receipt.cjs');
const priorHash=require('./v2-policy.json').deploymentTx;
const {operator,asset,registry}=networkIdentity(137);
const {sale,usdr,agr}=record;
const root='0xfba46849FF30982b7cF1747780f4B13669f122Cb';
const revenue='0x524b999661CA6b83d39c03c79Cb279aB634f9598';
const registryHash='0xe50bcdfc687268a61230b0adc7db730a1165b175b093b2c49dd8141bd02778e7';
const stableHash='0x7dbf0ee7d6d69b563891ceb7056cf0ff0fa09d21a48e5f812d89981c2ef95944';
const unit=1000000n,min=100n*unit,max=20000n*unit,cap=80000n*unit,ends=1801785600n;
const allocationHash=allocation(policy.caps,policy.walletCaps);
const check=(ok,why)=>{if(!ok)throw Error(why);};
const same=(x,y)=>typeof x==='string' && typeof y==='string' && x.toLowerCase()===y.toLowerCase();
const valid=x=>e.isHexString(x,32) && !same(x,e.ZeroHash);
function quantity(x){
  check(typeof x==='string' && /^0x(0|[1-9a-f][0-9a-f]*)$/i.test(x),'invalid RPC quantity');
  return BigInt(x);
}
function fresh(head){
  const stamp=quantity(head.timestamp),now=BigInt(Math.floor(Date.now()/1000));
  check(stamp>=now-180n && stamp<=now+30n,'stale Polygon head');
}

// After opening, do not require zero raised or zero supply. Prove the original
// activation, even if the sale has since paused, ended or reached settlement.
async function verifyOpening(read,head,hash,startsAt){
  check(valid(hash) && !same(hash,record.deploymentTx) && !same(hash,priorHash),'activation proof required');
  const [tx,r]=await Promise.all([read('eth_getTransactionByHash',[hash]),read('eth_getTransactionReceipt',[hash])]);
  const calldata=e.id('activate(bytes32)').slice(0,10)+allocationHash.slice(2);
  check(tx?.chainId==='0x89' && same(tx.hash,hash) && same(r?.transactionHash,hash) &&
    r.status==='0x1' && [tx,r].every(x=>same(x.from,operator) && same(x.to,sale)) &&
    tx.value==='0x0' && same(tx.input,calldata) && quantity(tx.nonce)>quantity(record.nonce) &&
    tx.blockNumber===r.blockNumber && valid(r.blockHash) && same(tx.blockHash,r.blockHash) &&
    tx.transactionIndex===r.transactionIndex && quantity(r.blockNumber)>quantity(record.blockNumber) &&
    quantity(r.blockNumber)<=quantity(head.number),'invalid Polygon ILO activation');
  const block=await read('eth_getBlockByNumber',[r.blockNumber,false]);
  check(block?.number===r.blockNumber && same(block.hash,r.blockHash) &&
    same(block.transactions?.[quantity(r.transactionIndex)],hash) &&
    (block.number!==head.number || same(block.hash,head.hash)) &&
    startsAt===quantity(block.timestamp) && startsAt>=1796428800n && startsAt<ends &&
    startsAt<=quantity(head.timestamp),'noncanonical Polygon ILO activation');
  const logs=r.logs.filter(l=>same(l.address,sale));
  const event=logs[0];
  check(logs.length===1 && !event.removed && event.blockNumber===r.blockNumber && same(event.blockHash,r.blockHash) &&
    same(event.transactionHash,hash) && event.transactionIndex===r.transactionIndex &&
    event.topics?.length===1 && same(event.topics[0],e.id('Opened(uint256,uint256,uint256)')) &&
    same(event.data,e.AbiCoder.defaultAbiCoder().encode(['uint256','uint256','uint256'],[startsAt,ends,cap])),
    'wrong Polygon ILO Opened event');
  return {txHash:hash,blockNumber:r.blockNumber,blockHash:r.blockHash};
}

function ledgerStatus(values,timestamp){
  const {startsAt,totalRaised,commonReserve,outstandingPrincipal,depositsPaused,finalized,
    subscriptionReady,cash,usdrSupply,agrSupply}=values;
  const ended=timestamp>=ends || totalRaised+min>cap;
  check(totalRaised<=cap && totalRaised%unit===0n && (!totalRaised || totalRaised>=min) &&
    commonReserve===totalRaised/10n && usdrSupply===outstandingPrincipal &&
    cash>=commonReserve+outstandingPrincipal,'inconsistent Polygon ILO backing');
  const original=totalRaised-commonReserve;
  const agrLimit=totalRaised*20000000000n/(120n*unit);
  // Per-order integer division can lose less than one AGR base unit per order.
  check(agrSupply<=agrLimit && (outstandingPrincipal===0n)===(agrSupply===0n) &&
    (finalized?ended && outstandingPrincipal<=original:
      outstandingPrincipal===original && (!totalRaised || agrLimit-agrSupply<totalRaised/min)),
    'inconsistent Polygon ILO supply');
  if(!startsAt){
    check(!subscriptionReady && !finalized && !totalRaised && !depositsPaused && timestamp<ends,
      'expected unopened Polygon ILO');
    return 'closed';
  }
  check(subscriptionReady===(!depositsPaused && !finalized && !ended),'inconsistent Polygon ILO availability');
  return finalized?'finalized':ended?'ended':depositsPaused?'paused':'open';
}

let build;
async function reviewPolygonILO(read,{activationTx}={}){
  const {verifyPriorV2}=await import('./polygon-ilo-order.mjs');
  check(await read('eth_chainId',[])==='0x89','expected Polygon PoS');
  const head=await read('eth_getBlockByNumber',['finalized',false]);
  check(valid(head?.hash) && quantity(head.number)>=quantity(record.blockNumber),'invalid Polygon head');
  fresh(head);
  // Both receipt verifiers use the same finalized snapshot as all state reads.
  const pinned=(method,params)=>method==='eth_getBlockByNumber' && params[0]==='finalized'
    ?Promise.resolve(head):read(method,params);
  build??=compileNetworkILO();
  const at=head.number;
  const ledger=new e.Interface(build.abi),member=new e.Interface(build.membershipABI),token=new e.Interface(build.assetABI);
  async function call(to,name,...args){
    const abi=to===sale?ledger:to===registry?member:token;
    const data=abi.encodeFunctionData(name,args);
    const raw=await read('eth_call',[{to,data},at]);
    const result=abi.decodeFunctionResult(name,raw);
    check(same(raw,abi.encodeFunctionResult(name,result)),'invalid response '+name);
    return result.length===1?result[0]:result;
  }
  const terms={receiptVersion:4n,custodyOnly:true,EXTERNAL_BPS:0n,allocationHash,paymentScale:1n,
    paymentToken:asset,membershipRegistry:registry,operator,revenueVault:revenue,usdr,agr,
    HARD_CAP:cap,MIN_PER_CALL:min,MAX_PER_ADDRESS:max,endsAt:ends};
  const expected=[...Object.entries(terms).map(([key,value])=>[sale,key,value]),
    [asset,'decimals',6n],[registry,'rootReferrer',root],
    [usdr,'issuer',sale],[usdr,'decimals',6n],[usdr,'restricted',false],
    [agr,'issuer',sale],[agr,'decimals',9n],[agr,'restricted',true]];
  const state={};
  const [priorV2]=await Promise.all([
    verifyPriorV2(pinned,priorHash,record.nonce,record.blockNumber),
    verifyPolygonReceipt(pinned,record.deploymentTx,build),
    ...[[asset,stableHash],[registry,registryHash]].map(async([to,hash])=>
      check(e.keccak256(await read('eth_getCode',[to,at]))===hash,'wrong dependency code '+to)),
    ...expected.map(async([to,key,value])=>check(await call(to,key)===value,'unexpected '+to+' '+key)),
    ...['startsAt','subscriptionReady','depositsPaused','finalized','totalRaised','commonReserve','outstandingPrincipal']
      .map(async key=>{state[key]=await call(sale,key);}),
    ...[[asset,'cash'],[usdr,'usdrSupply'],[agr,'agrSupply']].map(async([to,key])=>{
      state[key]=to===asset?await call(to,'balanceOf',sale):await call(to,'totalSupply');
    }),
    call(registry,'members',root).then(([level,parent])=>check(level===1n && parent===e.ZeroAddress,'wrong root member')),
    ...[min,120n*unit,max].map(async paid=>{
      const [stable,units]=await call(sale,'quote',paid);
      check(stable===paid-paid/10n && units===paid*20000000000n/(120n*unit),'wrong Polygon ILO quote');
    })
  ]);
  const status=ledgerStatus(state,quantity(head.timestamp));
  if(status==='closed')check(activationTx===undefined,'activation is not finalized');
  const activation=status==='closed'?null:await verifyOpening(read,head,activationTx,state.startsAt);
  const [again,chain]=await Promise.all([read('eth_getBlockByNumber',[at,false]),read('eth_chainId',[])]);
  check(chain==='0x89' && again?.number===at && same(again.hash,head.hash) &&
    again.timestamp===head.timestamp,'Polygon chain or head changed');
  fresh(head);
  return {scope:'polygon-only',chainId:137,unverifiedChains:[677,56],status,
    blockNumber:at,blockHash:head.hash,timestamp:head.timestamp,priorV2,deployment:record,activation,
    asset,registry,root,registryHash,stableHash,terms,state,quote120:{usdr:'108',agr:'20'},
    allocation:{order:[677,56,137],caps:policy.caps,walletCaps:policy.walletCaps,hash:allocationHash}};
}
module.exports={reviewPolygonILO,verifyOpening,ledgerStatus};
if(require.main===module)(async()=>{
  check(process.argv.length<=3,'expected an optional activation transaction hash');
  const provider=new e.JsonRpcProvider('https://polygon-bor-rpc.publicnode.com',137,{staticNetwork:true,batchMaxCount:10});
  try{
    const result=await reviewPolygonILO((method,params)=>provider.send(method,params),{activationTx:process.argv[2]});
    console.log(JSON.stringify(result,(_,value)=>typeof value==='bigint'?value.toString():value,2));
  }finally{provider.destroy();}
})().catch(error=>{console.error(error.message);process.exitCode=1;});
