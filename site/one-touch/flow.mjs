// Shared by the wallet, the verification service and the contract integration test.
// Never treat a visually similar or invisible field name as a missing referral.
export function plainFieldNames(names){
  for(const key of names)if(/[^\x21-\x7e]/.test(key))return false;
  return true;
}

// Only existing referral addresses or official invitation links are accepted.
export function referral(e,raw,origin,defaultChain){
  // Check the paste before trim/URL can remove invisible characters or map a
  // non-ASCII host to the official host. Leave translated query values alone.
  if(typeof raw!=='string' || /[\x00-\x1f\x7f]/.test(raw) ||
      /[^\x20-\x7e]|[%\\]/.test(raw.split(/[?#]/,1)[0]))throw Error('invalid_ref');
  let code=raw.replace(/^ +| +$/g,''),chainId=Number(defaultChain),signature;
  if(!/^0x[0-9a-f]{40}$/i.test(code)){
    const url=new URL(code,origin);
    if(![origin,'https://aegora-defi.com'].includes(url.origin) || url.username || url.password ||
        !/^\/(?:membership\/?|one-touch\/?)?$/.test(url.pathname))throw Error('invalid_ref');
    const q=url.searchParams;
    if(!plainFieldNames(q.keys()))throw Error('invalid_ref');
    const values=[...q.getAll('ref'),...q.getAll('recommId')];
    if(values.length!==1 || q.getAll('chain').length>1 || q.getAll('sig').length>1)throw Error('invalid_ref');
    code=values[0];signature=q.get('sig');
    if(signature!==null && (!e.isHexString(signature,true) || signature==='0x'))throw Error('invalid_ref');
    // Older BOT invitations intentionally omitted chain. A raw address uses the chosen tab.
    if(q.has('chain') && !['137','677'].includes(q.get('chain')))throw Error('invalid_ref');
    chainId=Number(q.get('chain')||677);
  }
  if(![137,677].includes(chainId) || !/^0x[0-9a-f]{40}$/i.test(code) || !e.isAddress(code) ||
    e.getAddress(code)===e.ZeroAddress)throw Error('invalid_ref');
  return {ref:e.getAddress(code),chainId,signature};
}

export const botHold='BOT 신규 납입 일시 중단';
// The deposit hold is independent of the fee oracle. Membership stays available.
export const botPaused=()=>true;

// Look up the signed wallet without binding it to a referral in the URL.
// A missing or stale response must never open registration.
export async function participationStatus(wallet,id,lookup=fetch){
  const owner=wallet.address;
  if(!owner || ![137,677,56].includes(id) || wallet.chainId!==BigInt(id))throw Error('signin');
  const options={method:'POST',credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json'},body:'{}'};
  let response,data;
  try{
    response=await lookup('/api/referrals/status',options);
    if(response.ok)data=await response.json();
  }catch{throw Error('unavailable');}
  if(response.status===401 || wallet.address!==owner || wallet.chainId!==BigInt(id))throw Error('signin');
  if(!response.ok || typeof data?.joined!=='boolean')throw Error('unavailable');
  if(data.address!==owner || data.chainId!==String(id))throw Error('signin');
  return data;
}

export function readAmount(value){
  const match=/^(0|[1-9]\d{0,14})(?:\.(\d{1,6}))?$/.exec(String(value).trim());
  if(!match)throw Error('amount');
  const n=BigInt(match[1])*1000000n+BigInt((match[2]||'').padEnd(6,'0'));
  if(n<=0n)throw Error('amount');
  return n;
}
// A one-use quote is a convenience, never authority to spend. Both pages
// use the pinned sale instead of taking a transaction or amount from a URL.
const draftKey='aegora.one-touch.member.v1';
export function saveQuote(owner,route,value){
  try{
    sessionStorage.removeItem(draftKey);
    if(!value)return;
    readAmount(value);
    sessionStorage.setItem(draftKey,JSON.stringify({owner,chainId:route.chainId,sale:route.sale,value,at:Date.now()}));
  }catch{} // Wallet browsers can disable storage.
}
export function takeQuote(owner,route){
  try{
    const raw=sessionStorage.getItem(draftKey);
    sessionStorage.removeItem(draftKey);
    const q=JSON.parse(raw);
    if(q && q.owner===owner && q.chainId===route.chainId && q.sale===route.sale &&
       Number.isSafeInteger(q.at) && q.at<=Date.now() && Date.now()-q.at<=120000 && typeof q.value==='string'){
      readAmount(q.value);
      return q.value;
    }
  }catch{}
  return '';
}
// Immediate BOT issuance. The referral budget is rounded down in payment units.
// Polygon receipts use a separate, explicitly activated sale.
export const route=Object.freeze({
  chainId:677,registry:'0x34b7b11AD27DDb2d0d0913838B6CBC974Ef65DF2',
  sale:'0x4E35c3aa6F0890CCF971eb99EF92a7D024C1c94F',
  stable:'0xaBabc7Ddc03e501d190C676BF3d92ef0e6e87a3C',
  settlement:'0xa102E3fdD64c88765A77F3a6B5DF20eef4a1512d',
  usdrToken:'0x1556f814b64832df71c2f0e1eC3AAc7218946Dad',
  agrToken:'0x2d7c45da760Cc128034b0600eEf54f1AEc5934A5'
});
export function outputs(amount,contract=route){
  if(amount<=0n)throw Error('amount');
  return {usdr:String(amount-amount/10n),[contract.chainId===137?'gsAgr':'agr']:String(amount*4000000000n/24000000n)};
}
export function orders(e,contract=route){
  const abi=new e.Interface([
    'function join(address,bytes)','function approve(address,uint256)','function subscribe(bytes32,uint256)',
    'event MemberJoined(uint256 level,address indexed member,address indexed referrer)',
    'event Transfer(address indexed from,address indexed to,uint256 value)',
    'event Approval(address indexed owner,address indexed spender,uint256 value)',
    'event Subscribed(address indexed buyer,bytes32 indexed orderId,address indexed referrer,uint256 paid,uint256 base,uint256 bonus)',
    'event ReceiptSubscriptionIssued(address indexed buyer,bytes32 indexed orderId,uint256 paid,uint256 usdrOut,uint256 gsAgrOut)',
    'event SubscriptionIssued(address indexed buyer,bytes32 indexed orderId,uint256 paid,uint256 usdrOut,uint256 agrOut)'
  ]);
  const {chainId,registry,sale,stable,settlement,agrToken,usdrToken}=contract;
  const orderId=p=>e.solidityPackedKeccak256(['uint256','address','address','uint256'],[chainId,sale,p.owner,p.order]);
  function transaction(p,step){
    const encode=(to,method,args)=>({from:p.owner,chainId:e.toQuantity(chainId),to,
      data:abi.encodeFunctionData(method,args),value:'0x0'});
    if(step==='join')return encode(registry,'join',[p.ref,p.signature]);
    if(step==='reset'||step==='approve')return encode(stable,'approve',[settlement,step==='reset'?0n:p.amount]);
    if(step==='subscribe')return encode(sale,'subscribe',[orderId(p),p.amount]);
    throw Error('step');
  }
  // Check both the sale record and actual delivery. Neither a successful
  // transaction nor a change in wallet balance alone identifies this order.
  function verify(p,step,logs){
    const q=outputs(BigInt(p.amount),contract);
    const has=(address,event,expected)=>logs.filter(log=>{
      if(log.removed || log.address.toLowerCase()!==address.toLowerCase() || log.topics[0]!==abi.getEvent(event).topicHash)return false;
      const args=abi.parseLog(log).args;
      return expected.every((v,i)=>v===null || args[i]===v);
    }).length===1;
    const transfer=(token,from,to,n)=>has(token,'Transfer',[from,to,BigInt(n)]);
    if(step==='join')return has(registry,'MemberJoined',[null,p.owner,p.ref]);
    if(step==='subscribe' && chainId===137){
      const amount=BigInt(p.amount),backing=BigInt(q.gsAgr),id=orderId(p);
      return has(sale,'Subscribed',[p.owner,id,p.ref,amount,backing,0n]) &&
        has(sale,'ReceiptSubscriptionIssued',[p.owner,id,amount,BigInt(q.usdr),backing]) &&
        transfer(stable,p.owner,sale,amount) && transfer(usdrToken,e.ZeroAddress,p.owner,q.usdr) &&
        transfer(agrToken,e.ZeroAddress,sale,backing) && transfer(agrToken,sale,contract.gsAGR,backing) &&
        transfer(contract.gsAGR,e.ZeroAddress,p.owner,backing);
    }
    if(step==='subscribe')return has(sale,'Subscribed',[p.owner,orderId(p),p.ref,BigInt(p.amount)]) &&
      has(settlement,'SubscriptionIssued',[p.owner,orderId(p),BigInt(p.amount),BigInt(q.usdr),BigInt(q.agr)]) &&
      transfer(stable,p.owner,sale,p.amount) && transfer(usdrToken,e.ZeroAddress,p.owner,q.usdr) &&
      transfer(agrToken,e.ZeroAddress,p.owner,q.agr);
    return (step==='approve'||step==='reset') && has(stable,'Approval',[p.owner,settlement,step==='reset'?0n:BigInt(p.amount)]);
  }
  return {transaction,verify,orderId};
}
