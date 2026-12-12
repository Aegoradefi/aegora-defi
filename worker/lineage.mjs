import ethers from '../public/evm/ethers.umd.min.js';
import {rootReferrer} from './polygon-launch.mjs';

// Compare only the authenticated wallet's path. Readers are anchored to one
// finalized block per chain. Never infer a parent's identity from depth alone.
export async function compareLineage(who,readLocal,readPeer,requested=null){
  const [[here,localRef],[there,peerRef]]=await Promise.all([readLocal(who),readPeer(who)]);
  const result={local:here>0n,peer:there>0n,ref:here?localRef:there?peerRef:null};
  const conflict={...result,state:'conflict',ref:null};
  if(who===rootReferrer){
    return here===1n && there===1n && localRef===ethers.ZeroAddress && peerRef===ethers.ZeroAddress
      ? {...result,state:'shared',ref:null} : conflict;
  }
  if(here && there && (here!==there || localRef!==peerRef))return conflict;
  if(requested && result.ref && requested!==result.ref)return conflict;

  const linking=!here && !!there;
  let cursor=result.ref || requested;
  let localDepth=here?here-1n:null,peerDepth=there?there-1n:null;
  const seen=new Set([who]);
  while(cursor){
    if(cursor===ethers.ZeroAddress || seen.has(cursor))return conflict;
    seen.add(cursor);
    const [[a,left],[b,right]]=await Promise.all([readLocal(cursor),readPeer(cursor)]);
    if((localDepth!==null && a!==localDepth) || (peerDepth!==null && b!==peerDepth))return conflict;
    if(!a)return {...result,state:'parent_missing'};
    if(b && (a!==b || left!==right))return conflict;
    if(cursor===rootReferrer){
      if(a!==1n || b!==1n || left!==ethers.ZeroAddress || right!==ethers.ZeroAddress)return conflict;
      break;
    }
    if(a<=1n || (b && b<=1n))return conflict;
    localDepth=a-1n;
    peerDepth=b?b-1n:null;
    cursor=left;
  }
  return {...result,state:linking?'link':here?(there?'shared':'local'):'new'};
}

// Two tabs must not receive concurrent quotes for different parents. This short
// lease covers wallet review only. It is never proof of a confirmed membership.
export async function holdParent(storage,ref,now=Date.now()){
  return storage.transaction(async tx=>{
    const current=await tx.get('parentReview');
    if(current && current.until>now && current.ref!==ref)return false;
    await tx.put('parentReview',{ref,until:now+120000});
    return true;
  });
}

export async function reserveParent(env,who,polygonRegistry,ref){
  const key='referral-review:'+polygonRegistry+':'+who;
  const store=env.WALLET_ACCESS.get(env.WALLET_ACCESS.idFromName(key));
  const r=await store.fetch('https://internal/referrals/review',{method:'POST',body:JSON.stringify({ref})});
  if(!r.ok)throw Error('Review unavailable');
  return (await r.json())===true;
}
