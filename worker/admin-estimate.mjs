// The authenticated owner can request an informational quote for the single
// pinned deployment. No URL, method, account or transaction comes from the client.
import ethers from '../public/evm/ethers.umd.min.js';
import {adminPlan,operator,reviewV2} from '../site/admin/polygon-v2-review.mjs';
import {polygon} from '../site/one-touch/polygon.mjs';

const nodes=['https://polygon-bor-rpc.publicnode.com','https://polygon.drpc.org'];
class NodeFailure extends Error {
  constructor(reason,retry=false){super(reason);this.retry=retry;}
}
const valid=ok=>{if(!ok)throw new NodeFailure('invalid');};

async function batch(endpoint,calls,ms){
  const body=calls.map(([method,params],i)=>({jsonrpc:'2.0',method,params,id:i+1}));
  let data;
  try{
    const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify(body),redirect:'manual',signal:AbortSignal.timeout(ms)});
    if(response.status===429)throw new NodeFailure('rate_limit',true);
    if(!response.ok)throw new NodeFailure('upstream',response.status>=500 || response.status===408);
    data=await response.json();
  }catch(error){
    if(error instanceof NodeFailure)throw error;
    if(error instanceof SyntaxError)throw new NodeFailure('invalid');
    throw new NodeFailure(error?.name==='TimeoutError'?'timeout':'transport',true);
  }
  valid(Array.isArray(data) && data.length===calls.length);
  const replies=new Map();
  for(const item of data){
    valid(item?.jsonrpc==='2.0' && Number.isInteger(item.id) && item.id>=1 && item.id<=calls.length &&
      !replies.has(item.id) && Object.hasOwn(item,'result')!==Object.hasOwn(item,'error'));
    replies.set(item.id,item);
  }
  return replies;
}

// Only the server batches requests. The shared verifier still consumes
// each result in its normal order, including a fresh final nonce check.
function group(method,params,head){
  switch(method){
    case 'eth_chainId':return [
      ['eth_chainId',[]],['eth_getTransactionCount',[operator,'pending']],['eth_getTransactionCount',[operator,'latest']]];
    case 'eth_getBlockByNumber':return [
      ['eth_getBlockByNumber',['finalized',false]],['eth_getCode',[adminPlan.sale,'latest']]];
    case 'eth_getCode':return [polygon.registry,polygon.stable].map(address=>['eth_getCode',[address,head]]);
    case 'eth_estimateGas':return [
      ['eth_estimateGas',params],['eth_gasPrice',[]],['eth_getBalance',[operator,'latest']],['eth_getBlockByNumber',[head,false]]];
    default:throw new NodeFailure('invalid');
  }
}
async function run(session,endpoint,deadline){
  const queue=[];
  let head,stage='wallet',failure;
  const provider={async request({method,params}){
    if(method==='eth_accounts')return [session.address];
    try{
      if(!queue.length){
        const ms=Math.min(10000,deadline-Date.now());
        if(ms<=0)throw new NodeFailure('timeout',true);
        const calls=group(method,params,head);
        const response=batch(endpoint,calls,ms);
        calls.forEach(([name,args],i)=>queue.push({name,args,id:i+1,response}));
      }
      const item=queue.shift();
      valid(method===item.name && JSON.stringify(params)===JSON.stringify(item.args));
      const reply=(await item.response).get(item.id);
      if(Object.hasOwn(reply,'error'))throw new NodeFailure('rpc');
      valid(reply.result!=null);
      if(method==='eth_getBlockByNumber' && params[0]==='finalized')head=reply.result.number;
      return reply.result;
    }catch(error){failure=error;throw error;}
  }};
  try{
    const {sale,hash,gasWei}=await reviewV2(ethers,provider,adminPlan,undefined,next=>{stage=next;});
    valid(!queue.length);
    return {status:200,body:{chainId:137,operator,sale,nonce:adminPlan.nonce,hash,gasWei:gasWei.toString(),checkedAt:Date.now()}};
  }catch{
    if(stage==='nonce')return {status:409,body:{error:'nonce'}};
    const issue=failure instanceof NodeFailure?failure:null;
    return {status:503,body:{error:'unavailable',stage,reason:issue?.message??'validation'},retry:issue?.retry};
  }
}
export async function estimateV2(session){
  if(adminPlan?.mode!=='custody-only'||adminPlan.action!=='deploy')
    return {status:503,body:{error:'unavailable',stage:'contract',reason:'validation'}};
  // Discard the entire attempt before switching nodes, even if only the
  // last read failed. A logical mismatch must never trigger failover.
  let result;
  for(const endpoint of nodes){
    if(session.expiry<=Date.now())return {status:403,body:null};
    result=await run(session,endpoint,Date.now()+28500);
    if(!result.retry)break;
  }
  return session.expiry<=Date.now()?{status:403,body:null}:result;
}
