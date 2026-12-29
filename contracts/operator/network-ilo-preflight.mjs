// Inspect the next deployment slot only. No init code, signing or RPC writes.
import {ethers as e} from 'ethers';
import {pathToFileURL} from 'node:url';
import {adminPlan} from '../../site/admin/polygon-v2-plan.mjs';
import {route as bot} from '../../site/one-touch/flow.mjs';
import {candidate as polygon,collector} from '../../site/one-touch/preflight.mjs';
import review from './review-network-ilo.cjs';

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
export async function inspectSlot(chainId,read){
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
  if (chainId===137 && adminPlan?.action==='deploy'){
    const planned=count(adminPlan.nonce);
    check(e.getCreateAddress({from:operator,nonce:planned})===adminPlan.sale,'inconsistent V2 plan');
    if (confirmed===planned) blockers.push('polygon-v2-reserved');
    if (confirmed>planned) blockers.push('reconcile-polygon-v2');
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
    pending:String(pending),gasBalance:e.formatEther(gas),asset,addresses,legacy,blockers};
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const chainId=Number(process.argv[2]);
  const endpoints=new Map([[677,'https://rpc.botchain.ai'],[56,'https://bsc-rpc.publicnode.com'],
    [137,'https://polygon-bor-rpc.publicnode.com']]);
  check(endpoints.has(chainId),'expected 677, 56 or 137');
  const provider=new e.JsonRpcProvider(endpoints.get(chainId),chainId,{staticNetwork:true});
  try {
    const report=await inspectSlot(chainId,(method,params)=>provider.send(method,params));
    console.log(JSON.stringify(report,null,2));
    if(report.blockers.length)process.exitCode=2;
  } finally {provider.destroy();}
}
