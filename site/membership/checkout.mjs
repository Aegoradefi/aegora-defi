// The same release pins are used by the browser and the Worker. Never accept
// a destination from URL parameters, a rate API or the user's wallet.
export const contracts=Object.freeze({56:null,137:null});
export const runtimeHash='0x002216a8b7f393bba86d870048a367acc09607861d2164c9ef01197e284945c0';
export const abi=[
  'function quote(uint80) view returns(uint80 round,uint256 price,uint256 validUntil,uint256 fee)',
  'function charge(bytes32 referenceId,uint80 round,uint256 principal,uint256 deadline) payable',
  'event Charged(address indexed payer,bytes32 indexed referenceId,uint256 fee,uint256 principal,uint80 round)'
];
export const paused='BOT 공식 달러 시세 확인 전까지 새 결제는 중단됩니다.';
export function pinned(e,id){
  if(Number(id)===677)throw Error(paused);
  const to=contracts[Number(id)];
  if(!to || !e.isAddress(to) || to===e.ZeroAddress)throw Error('합산 결제 계약 연결 전입니다. 거래를 전송하지 않았습니다.');
  return e.getAddress(to);
}
export function cents(eightDecimals){
  const price=BigInt(eightDecimals);
  if(price<=0n || price>50000000n*10n**18n)throw Error('Invalid USD rate');
  return (50000000n*10n**18n+price-1n)/price;
}
export function currentQuote(e,send,chain,now,round=0n){
  return verifyQuote(e,send,chain,now,round,pinned(e,chain));
}
// Also used by the offline release checker before pinning a deployment.
export async function verifyQuote(e,send,chain,now,round,to){
  const iface=new e.Interface(abi);
  const [id,code,result]=await Promise.all([send('eth_chainId',[]),send('eth_getCode',[to,'latest']),
    send('eth_call',[{to,data:iface.encodeFunctionData('quote',[round])},'latest'])]);
  if(BigInt(id)!==BigInt(chain) || e.keccak256(code)!==runtimeHash)throw Error('결제 체인 또는 계약을 확인할 수 없습니다.');
  const [r,price,until,fee]=iface.decodeFunctionResult('quote',result);
  if(!r || (BigInt(round) && BigInt(round)!==r) || fee!==cents(price) || until<=BigInt(now)+30n ||
     until>BigInt(now)+930n)throw Error('유효한 달러 시세를 확인하지 못했습니다.');
  return {collector:to,feeWei:String(fee),priceE8:String(price),round:String(r),validUntil:String(until)};
}
export function paymentData(e,order){
  return new e.Interface(abi).encodeFunctionData('charge',[order.id,order.round,order.baseWei,order.validUntil]);
}
export function paid(e,logs,to,payer,ref,fee,principal=0n,round){
  const iface=new e.Interface(abi);
  const matched=logs.filter(x=>!x.removed && x.address?.toLowerCase()===to.toLowerCase() && x.topics?.[0]===iface.getEvent('Charged').topicHash);
  if(matched.length!==1)return false;
  const args=iface.parseLog(matched[0]).args;
  return args.payer===payer && args.referenceId===ref && args.principal===BigInt(principal) &&
    args.fee===BigInt(fee) && args.round===BigInt(round);
}
