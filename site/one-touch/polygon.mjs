// All addresses are scoped to Polygon PoS. A registry alone never enables payments.
export const polygon=Object.freeze({
  chainId:137,registry:'0xa102E3fdD64c88765A77F3a6B5DF20eef4a1512d',
  stable:'0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359',
  root:'0xfba46849FF30982b7cF1747780f4B13669f122Cb'
});

// No unconditional release. activeSale only resolves the operator-confirmed final transaction.
const release=null;
export function polygonSale(record){
  if(record===null)return null;
  const {sale,gsAGR,agrToken,usdrToken,cap}=record;
  const list=[sale,gsAGR,agrToken,usdrToken,polygon.stable,polygon.registry,polygon.root];
  if(list.some(x=>!/^0x[0-9a-f]{40}$/i.test(x)||/^0x0{40}$/i.test(x)) ||
      new Set(list.map(x=>x.toLowerCase())).size!==list.length ||
      !/^\d+$/.test(cap) || BigInt(cap)<100000000n || BigInt(cap)>200000000000n)
    throw Error('Invalid Polygon receipt release');
  return Object.freeze({...polygon,sale,settlement:sale,gsAGR,agrToken,usdrToken,cap:String(cap)});
}
export const polygonRoute=polygonSale(release);

export function preferredNetwork(url){
  const params=url.searchParams;
  if(params.get('chain')==='677')return 677;
  if(!params.has('chain') && (params.has('ref') || params.has('recommId')))return 677;
  return 137;
}

// Prior to activation, continue through the ordinary membership checks. No
// external URL, payment call or BOT signature may enter this handoff.
export async function polygonSignup(e,invite,lookup=fetch){
  if(invite.chainId!==137)throw Error('network');
  const basic=invite.ref===polygon.root;
  const query='/api/referrals/resolve?chain=137'+(basic?'':'&ref='+encodeURIComponent(invite.ref));
  const res=await lookup(query,{cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(20000)});
  if(!res.ok){
    const reason=await res.json().then(body=>body?.error).catch(()=>null);
    if(res.status===409 && ['polygon_unconfigured','root_setup'].includes(reason))throw Error('setup');
    if((res.status===409 && reason==='unissued') || (res.status===400 && reason==='invalid_ref'))throw Error('invite');
    throw Error('unavailable');
  }
  const value=await res.json();
  if(value.chainId!==137 || value.registry!==polygon.registry || value.ref!==invite.ref ||
     !e.isHexString(value.signature,true) || value.signature==='0x' ||
     (invite.signature && value.signature.toLowerCase()!==invite.signature.toLowerCase()))throw Error('invite');
  const q=new URLSearchParams({chain:'137',from:'one-touch',ref:value.ref,sig:value.signature});
  return '/membership/?'+q;
}
