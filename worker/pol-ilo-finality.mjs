import {batch,nodes,NodeFailure} from './polygon-batch.mjs';

// Fixed, coarse categories only. No RPC URLs, block values, wallet identifiers,
// request bodies or raw exceptions enter the server diagnostic event.
const transportReasons=new Set(['transport','timeout','upstream','rate_limit','invalid']);
const lastNotice=new Map();
class FinalityFailure extends Error {
  constructor(kind){super('finality unavailable');this.kind=kind;}
}
function requireEvidence(ok,kind){if(!ok)throw new FinalityFailure(kind);}
function reportUnavailable(kind,diagnostic,ms){
  const time=Date.now();
  if(lastNotice.has(diagnostic) && time-lastNotice.get(diagnostic)<60000)return;
  lastNotice.set(diagnostic,time);
  console.warn('aegora:ilo-finality-unavailable',kind,diagnostic,ms);
}
function failureKind(error){
  if(error instanceof FinalityFailure)return error.kind;
  if(error instanceof NodeFailure && transportReasons.has(error.message))
    return error.message==='invalid'?'rpc_response':error.message;
  return 'unexpected';
}

// Fixed public reads only. No wallet or request data goes to either node.
export async function commonFinalized(query=batch,now=()=>Math.floor(Date.now()/1000),report=reportUnavailable){
  function failed(error,start,source){
    const kind=failureKind(error);
    const status=error instanceof NodeFailure && Number.isInteger(error.status) &&
      error.status>=100 && error.status<=599?error.status:kind;
    const diagnostic=source?source+'-'+status:'disagreement';
    try{report(kind,diagnostic,Math.max(0,Date.now()-start));}catch{}
    return Object.assign(Error('finality unavailable'),{diagnostic});
  }
  async function read(node,tag){
    const start=Date.now();
    try{return await checked(node,tag);}
    catch(error){
      const source=(node===nodes[0]?'P':'D')+(tag==='finalized'?'-head':'-common');
      throw failed(error,start,source);
    }
  }
  async function checked(node,tag){
    const calls=[['eth_chainId',[]],['eth_getBlockByNumber',[tag,false]]];
    let replies;
    try{replies=await query(node,calls,7000);}
    catch(err){
      // One bounded retry for a temporary transport failure, never for invalid evidence.
      if(!err?.retry || !['transport','timeout','upstream'].includes(err.message))throw err;
      replies=await query(node,calls,4000);
    }
    requireEvidence(replies.get(1)?.result==='0x89','network');
    const block=replies.get(2)?.result;
    const quantity=x=>typeof x==='string' && /^0x[1-9a-f][0-9a-f]*$/i.test(x);
    requireEvidence(quantity(block?.number) && quantity(block.timestamp) && typeof block.hash==='string' &&
      /^0x[0-9a-f]{64}$/i.test(block.hash) && BigInt(block.hash)>0n,'block_response');
    const time=BigInt(now()),stamp=BigInt(block.timestamp);
    requireEvidence(stamp>=time-180n && stamp<=time+30n,'freshness');
    return {number:block.number,hash:block.hash,timestamp:block.timestamp};
  }
  const start=Date.now();
  try{
    const heads=await Promise.all(nodes.map(node=>read(node,'finalized')));
    requireEvidence(heads.length===2,'agreement');
    const low=BigInt(heads[0].number)<=BigInt(heads[1].number)?0:1;
    const a=heads[low],higher=heads[1-low];
    const b=a.number===higher.number?higher:await read(nodes[1-low],a.number);
    requireEvidence(a.number===b.number && a.hash===b.hash && a.timestamp===b.timestamp,'agreement');
    return a;
  }catch(error){
    // Diagnostics must never change the outcome of verification or expose
    // the underlying exception to a log sink.
    if(error instanceof FinalityFailure)throw failed(error,start);
    throw error;
  }
}
