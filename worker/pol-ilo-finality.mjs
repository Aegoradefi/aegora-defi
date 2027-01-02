import {batch,nodes,valid} from './polygon-batch.mjs';

// Fixed public reads only. No wallet or request data goes to either node.
export async function commonFinalized(query=batch,now=()=>Math.floor(Date.now()/1000)){
  async function read(node,tag){
    const calls=[['eth_chainId',[]],['eth_getBlockByNumber',[tag,false]]];
    let replies;
    try{replies=await query(node,calls,7000);}
    catch(err){
      // One bounded retry for a temporary transport failure, never for invalid evidence.
      if(!err?.retry || !['transport','timeout','upstream'].includes(err.message))throw err;
      replies=await query(node,calls,4000);
    }
    valid(replies.get(1)?.result==='0x89');
    const block=replies.get(2)?.result;
    const quantity=x=>typeof x==='string' && /^0x[1-9a-f][0-9a-f]*$/i.test(x);
    valid(quantity(block?.number) && quantity(block.timestamp) && typeof block.hash==='string' &&
      /^0x[0-9a-f]{64}$/i.test(block.hash) && BigInt(block.hash)>0n);
    const time=BigInt(now()),stamp=BigInt(block.timestamp);
    valid(stamp>=time-180n && stamp<=time+30n);
    return {number:block.number,hash:block.hash,timestamp:block.timestamp};
  }
  const heads=await Promise.all(nodes.map(node=>read(node,'finalized')));
  valid(heads.length===2);
  const low=BigInt(heads[0].number)<=BigInt(heads[1].number)?0:1;
  const a=heads[low],higher=heads[1-low];
  const b=a.number===higher.number?higher:await read(nodes[1-low],a.number);
  valid(a.number===b.number && a.hash===b.hash && a.timestamp===b.timestamp);
  return a;
}
