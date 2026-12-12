import release from './release.mjs';
// Shared by the wallet, the verification service and the contract integration test.
// Only existing referral addresses or official invitation links are accepted.
export function referral(e,raw,origin,defaultChain){
  let code=raw.trim(),chainId=Number(defaultChain),signature;
  if(!/^0x[0-9a-f]{40}$/i.test(code)){
    const url=new URL(code,origin);
    if(![origin,'https://aegora-defi.com'].includes(url.origin) || url.username || url.password ||
        !/^\/(?:membership\/?|one-touch\/?)?$/.test(url.pathname))throw Error('invalid_ref');
    const q=url.searchParams;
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

export function readAmount(value){
  const match=/^(0|[1-9]\d{0,14})(?:\.(\d{1,6}))?$/.exec(String(value).trim());
  if(!match)throw Error('amount');
  const n=BigInt(match[1])*1000000n+BigInt((match[2]||'').padEnd(6,'0'));
  if(n<=0n)throw Error('amount');
  return n;
}
// Immediate BOT issuance. The referral budget is rounded down in payment units.
// This release has no Polygon ILO contract and no staking or regular purchase call.
export const legacyRoute=Object.freeze({
  chainId:677,registry:'0x34b7b11AD27DDb2d0d0913838B6CBC974Ef65DF2',
  gsAGR:'0xA64409E4921995bDD805586aE8c91C0c4Bf8FA8a',
  sale:'0x4E35c3aa6F0890CCF971eb99EF92a7D024C1c94F',
  stable:'0xaBabc7Ddc03e501d190C676BF3d92ef0e6e87a3C',
  settlement:'0xa102E3fdD64c88765A77F3a6B5DF20eef4a1512d',
  usdrToken:'0x1556f814b64832df71c2f0e1eC3AAc7218946Dad',
  agrToken:'0x2d7c45da760Cc128034b0600eEf54f1AEc5934A5'
});
export const route=release===null?legacyRoute:Object.freeze({...legacyRoute,...release});
export function outputs(amount,contract=route){
  if(amount<=0n)throw Error('amount');
  const asset=contract.receiptVersion===1?'gsAgr':'agr';
  return {usdr:String(amount-amount/10n),[asset]:String(amount*4000000000n/24000000n)};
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
    const count=(address,event,expected)=>logs.filter(log=>{
      if(log.removed || log.address.toLowerCase()!==address.toLowerCase() || log.topics[0]!==abi.getEvent(event).topicHash)return false;
      const args=abi.parseLog(log).args;
      return expected.every((v,i)=>v===null || args[i]===v);
    }).length;
    const has=(...args)=>count(...args)===1;
    const transfer=(token,from,to,n)=>has(token,'Transfer',[from,to,BigInt(n)]);
    if(step==='join')return has(registry,'MemberJoined',[null,p.owner,p.ref]);
    if(step==='subscribe'){
      const amount=BigInt(p.amount),id=orderId(p);
      if(!has(sale,'Subscribed',[p.owner,id,p.ref,amount]) ||
        !transfer(stable,p.owner,sale,p.amount) || !transfer(usdrToken,e.ZeroAddress,p.owner,q.usdr))return false;
      if(contract.receiptVersion===1){
        const gs=contract.gsAGR;
        return count(agrToken,'Transfer',[null,p.owner,null])===0 &&
          has(settlement,'ReceiptSubscriptionIssued',[p.owner,id,amount,BigInt(q.usdr),BigInt(q.gsAgr)]) &&
          transfer(agrToken,e.ZeroAddress,sale,q.gsAgr) && transfer(agrToken,sale,gs,q.gsAgr) &&
          transfer(gs,e.ZeroAddress,p.owner,q.gsAgr);
      }
      return has(settlement,'SubscriptionIssued',[p.owner,id,amount,BigInt(q.usdr),BigInt(q.agr)]) &&
        transfer(agrToken,e.ZeroAddress,p.owner,q.agr);
    }
    return (step==='approve'||step==='reset') && has(stable,'Approval',[p.owner,settlement,step==='reset'?0n:BigInt(p.amount)]);
  }
  return {transaction,verify,orderId};
}
