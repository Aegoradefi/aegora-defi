// Read the deployed Polygon ILO only. A positive on-chain status does not
// change the independent web release, register a deployment or open a sale.
import ethers from '../public/evm/ethers.umd.min.js';
import {candidate,hashes} from '../site/one-touch/preflight.mjs';
import {saleEnd} from '../closed-beta/operator/transactions.mjs';
import {nodes,batch,valid,NodeFailure} from './polygon-batch.mjs';

const {sale}=candidate;
const codeKeys=['sale','usdrToken','agrToken','gsAGR'];
const addresses={paymentToken:candidate.stable,usdr:candidate.usdrToken,agr:candidate.agrToken,gsAGR:candidate.gsAGR};
const words=['subscriptionReady','finalized','startsAt','totalRaised','HARD_CAP','MIN_PER_CALL','endsAt'];
const quote=new ethers.Interface(['function quote(uint256) view returns(uint256,uint256)']);
const hex=value=>typeof value==='string' && /^0x(0|[1-9a-f][0-9a-f]*)$/i.test(value);

async function snapshot(endpoint){
  const read=async calls=>{
    const replies=await batch(endpoint,calls,8000);
    return calls.map((_,i)=>{
      const reply=replies.get(i+1);
      valid(reply.result!=null);
      return reply.result;
    });
  };
  const [chain,head]=await read([['eth_chainId',[]],['eth_getBlockByNumber',['finalized',false]]]);
  valid(chain==='0x89' && hex(head?.number) && hex(head.timestamp) && ethers.isHexString(head.hash,32));
  const at=head.number,stamp=BigInt(head.timestamp);
  const call=data=>['eth_call',[{to:sale,data},at]];
  const getter=name=>call(ethers.id(name+'()').slice(0,10));
  // Keep each batch below ten calls. Restart from a fresh head on transport
  // failure instead of combining partial responses across providers.
  const [identity,state]=await Promise.all([
    read([...codeKeys.map(key=>['eth_getCode',[candidate[key],at]]),...Object.keys(addresses).map(getter)]),
    read([['eth_getBlockByNumber',[at,false]],call(quote.encodeFunctionData('quote',[120000000n])),...words.map(getter)])
  ]);
  codeKeys.forEach((key,i)=>valid(ethers.keccak256(identity[i])===hashes[key]));
  Object.values(addresses).forEach((addr,i)=>{
    const value=identity[codeKeys.length+i];
    valid(ethers.isHexString(value,32) && BigInt(value)===BigInt(addr));
  });
  const [block,raw,...values]=state;
  const now=BigInt(Math.floor(Date.now()/1000));
  valid(block.number===at && block.hash===head.hash && block.timestamp===head.timestamp &&
    stamp>=now-180n && stamp<=now+30n);
  valid(ethers.isHexString(raw,64) && values.every(value=>ethers.isHexString(value,32)));
  const [usdr,gsAgr]=quote.decodeFunctionResult('quote',raw);
  const [ready,finalized,start,raised,cap,min,end]=values.map(BigInt);
  valid(usdr===108000000n && gsAgr===20000000000n && cap===BigInt(candidate.cap) &&
    min===100000000n && end===BigInt(saleEnd) && start<=stamp && start<end && raised<=cap &&
    (start!==0n || raised===0n) && (raised===0n || raised>=min) && ready<=1n && finalized<=1n);
  const canClose=stamp>=end || raised+min>cap;
  valid((!finalized || (start!==0n && canClose)) && Boolean(ready)===(start!==0n && !finalized && !canClose));
  return {chainId:137,sale,block:String(BigInt(at)),timestamp:String(stamp),ready:Boolean(ready),
    finalized:Boolean(finalized),startsAt:String(start),raised:String(raised),usdr:String(usdr),gsAgr:String(gsAgr)};
}

export async function reviewILO(){
  for(const endpoint of nodes){
    try{return await snapshot(endpoint);}
    catch(error){if(!(error instanceof NodeFailure && error.retry))throw error;}
  }
  throw Error('Polygon unavailable');
}
