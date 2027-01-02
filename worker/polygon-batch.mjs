// Shared Polygon transport. Correlate every reply before using a batch.
export const nodes=['https://polygon-bor-rpc.publicnode.com','https://polygon.drpc.org'];
export class NodeFailure extends Error {
  constructor(reason,retry=false){super(reason);this.retry=retry;}
}
export const valid=ok=>{if(!ok)throw new NodeFailure('invalid');};

export async function batch(endpoint,calls,ms){
  const body=calls.map(([method,params],i)=>({jsonrpc:'2.0',method,params,id:i+1}));
  let data;
  try{
    const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify(body),redirect:'manual',signal:AbortSignal.timeout(ms)});
    if(response.status===429)throw Object.assign(new NodeFailure('rate_limit',true),{status:429});
    if(!response.ok)throw Object.assign(new NodeFailure('upstream',response.status>=500 || response.status===408),{status:response.status});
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
