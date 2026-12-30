// Inspect the deployment slot and simulate the pinned creation. No signing or RPC writes.
import {ethers as e} from 'ethers';
import {pathToFileURL} from 'node:url';
import {adminPlan} from '../../site/admin/polygon-v2-plan.mjs';
import {route as bot} from '../../site/one-touch/flow.mjs';
import {candidate as polygon,collector} from '../../site/one-touch/preflight.mjs';
import review from './review-network-ilo.cjs';
import compiler from './compile-network-ilo.cjs';
import {reservedNonce,verifyPriorV2} from './polygon-ilo-order.mjs';

const legacySale=new e.Interface([
  'function subscriptionReady() view returns (bool)',
  'function totalRaised() view returns (uint256)'
]);
function check(ok,reason){if(!ok)throw Error(reason);}
function count(raw){
  check(typeof raw==='string' && /^0x(?:0|[1-9a-f][0-9a-f]*)$/i.test(raw),'invalid RPC quantity');
  return BigInt(raw);
}
function protectedAddresses(id){
  const existing=id===677?bot:id===137?polygon:null;
  const list=existing?[existing.registry,existing.sale,existing.stable,existing.settlement,
    existing.usdrToken,existing.agrToken,existing.gsAGR]:[];
  if(id===137){
    list.push(collector);
    if(adminPlan){
      check(adminPlan.chainId===137 && e.isAddress(adminPlan.sale),'invalid Polygon V2 plan');
      list.push(adminPlan.sale,adminPlan.usdr,adminPlan.agr);
    }
  }
  return list.filter(Boolean).map(a=>e.getAddress(a));
}

// A clean result only describes address separation at this block. It does not
// certify sufficient gas, an approved allocation, or permission to deploy.
export async function inspectSlot(chainId,read,v2TxHash){
  const {operator,asset,registry}=review.networkIdentity(chainId);
  const verifyChain=async()=>check(count(await read('eth_chainId',[]))===BigInt(chainId),'wrong chain');
  await verifyChain();
  const head=await read('eth_getBlockByNumber',['latest',false]);
  const height=count(head?.number);
  check(e.isHexString(head.hash,32),'invalid block');
  const tag=e.toQuantity(height);
  const nonce=async block=>count(await read('eth_getTransactionCount',[operator,block]));
  const [confirmed,pending,gas]=await Promise.all([
    nonce(tag),nonce('pending'),read('eth_getBalance',[operator,tag]).then(count)
  ]);
  const sale=e.getCreateAddress({from:operator,nonce:confirmed});
  const child=n=>e.getCreateAddress({from:sale,nonce:n});
  const addresses={sale,registry:registry||child(1),usdr:child(registry?1:2),agr:child(registry?2:3)};
  const created=[sale,addresses.usdr,addresses.agr];
  if (!registry) created.push(addresses.registry);
  const protectedList=[...protectedAddresses(chainId),asset,operator];
  const blockers=[];
  if (pending!==confirmed) blockers.push('pending-nonce');
  if (gas===0n) blockers.push('no-native-gas');
  let priorV2;
  if(chainId===137){
    // Slot diagnostics may still be needed for prior transactions. A free
    // subsequent nonce never authorizes another Polygon ILO.
    blockers.push('polygon-ilo-already-deployed');
    const creation=adminPlan?.action==='deploy'||adminPlan?.action==='confirmed';
    if(creation)check(count(adminPlan.nonce)===reservedNonce &&
      e.getCreateAddress({from:operator,nonce:reservedNonce})===adminPlan.sale,'inconsistent V2 plan');
    if(confirmed<=reservedNonce)blockers.push('polygon-v2-reserved');
    else if(!v2TxHash)blockers.push('reconcile-polygon-v2');
    else priorV2=await verifyPriorV2(read,v2TxHash,confirmed,height);
    if(adminPlan && !creation && count(adminPlan.nonce)===confirmed)
      blockers.push('polygon-v2-operation-reserved');
  }
  if (created.some(a=>protectedList.includes(a))) blockers.push('existing-or-reserved-address');
  const occupied=await Promise.all(created.map(async address=>{
    const [code,n]=await Promise.all([read('eth_getCode',[address,tag]),
      read('eth_getTransactionCount',[address,tag]).then(count)]);
    check(e.isHexString(code,true),'invalid code');
    return code!=='0x'||n!==0n;
  }));
  if(occupied.some(Boolean))blockers.push('occupied-address');

  // Existing subscriptions are reported separately, never paused or redirected.
  const previous=chainId===677?bot:chainId===137?polygon:null;
  let legacy=null;
  if(previous){
    const call=async name=>{
      const data=legacySale.encodeFunctionData(name);
      const value=await read('eth_call',[{to:previous.sale,data},tag]);
      check(e.isHexString(value,32),'invalid legacy response');
      return legacySale.decodeFunctionResult(name,value)[0];
    };
    const [ready,raised]=await Promise.all([call('subscriptionReady'),call('totalRaised')]);
    legacy={sale:previous.sale,subscriptionReady:ready,totalRaisedRaw:String(raised)};
  }
  const [again,latest,lastPending]=await Promise.all([
    read('eth_getBlockByNumber',[tag,false]),nonce('latest'),nonce('pending')
  ]);
  await verifyChain();
  check(again?.hash===head.hash && count(again.number)===height,'block changed');
  check(latest===confirmed && lastPending===pending,'nonce changed');
  return {chainId,operator,block:height.toString(),blockHash:head.hash,confirmed:String(confirmed),
    pending:String(pending),gasBalance:e.formatEther(gas),asset,addresses,legacy,blockers,
    ...(priorV2?{priorV2}:{})};
}

// These hashes cover the release bytecode AND the network and both quota arrays.
// A build change needs a new review before even producing a fee report.
const initHashes=new Map([
  [677,'0xd096d6629bea5a141e0d789b1f5a56de40118fd91d29536901f0b1fecb094037'],
  [56,'0x8c61228f79421e27cdd3789231b1170a81123fd9d4efa55b43d842758acea725']
]);
let compiled;
export async function inspectDeployment(chainId,read,v2TxHash){
  const {operator}=review.networkIdentity(chainId);
  if(chainId===137){
    const {record}=await import('./polygon-ilo-receipt.cjs');
    return {chainId,operator,record,blockers:['polygon-ilo-already-deployed']};
  }
  const {caps,walletCaps,hash}=review.policy;
  check(review.allocation(caps,walletCaps)===hash,'unapproved allocation');
  const build=compiled??=compiler.compileNetworkILO();
  const factory=new e.ContractFactory(build.abi,build.bytecode);
  const {data}=await factory.getDeployTransaction(chainId,caps,walletCaps);
  const initHash=e.keccak256(data);
  check(initHash===initHashes.get(chainId),'unreviewed creation');
  const report=await inspectSlot(chainId,read,v2TxHash);
  // A simulation may still provide cost information when the reserved address
  // or a zero gas balance prevents deployment. Never clear those blockers.
  const [gas,price]=await Promise.all([
    read('eth_estimateGas',[{from:operator,data}]).then(count),
    read('eth_gasPrice',[]).then(count)
  ]);
  check(gas>0n && price>0n,'invalid gas quote');
  const [network,confirmed,pending,balance,block]=await Promise.all([
    read('eth_chainId',[]),read('eth_getTransactionCount',[operator,'latest']),
    read('eth_getTransactionCount',[operator,'pending']),read('eth_getBalance',[operator,'latest']),
    read('eth_getBlockByNumber',[e.toQuantity(BigInt(report.block)),false])
  ]);
  check(count(network)===BigInt(chainId) && block?.hash===report.blockHash &&
    count(block?.number)===BigInt(report.block),'network or block changed');
  check(count(confirmed)===BigInt(report.confirmed) && count(pending)===BigInt(report.pending),
    'nonce changed during estimate');
  const current=count(balance);
  check(current===e.parseEther(report.gasBalance),'balance changed during estimate');
  const fee=gas*price, missing=fee>current?fee-current:0n;
  if(missing>0n && current>0n)report.blockers.push('insufficient-deployment-gas');
  return {...report,allocationHash:hash,initHash,
    estimate:{gasUnits:String(gas),gasPriceWei:String(price),deploymentOnly:e.formatEther(fee),
      shortfall:e.formatEther(missing)}};
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const chainId=Number(process.argv[2]);
  const endpoints=new Map([[677,'https://rpc.botchain.ai'],[56,'https://bsc-rpc.publicnode.com'],
    [137,'https://polygon-bor-rpc.publicnode.com']]);
  check(endpoints.has(chainId),'expected 677, 56 or 137');
  const provider=new e.JsonRpcProvider(endpoints.get(chainId),chainId,{staticNetwork:true});
  try {
    const report=await inspectDeployment(chainId,(method,params)=>provider.send(method,params),process.argv[3]);
    console.log(JSON.stringify(report,null,2));
    if(report.blockers.length)process.exitCode=2;
  } finally {provider.destroy();}
}
