import {currentQuote,paid,paymentData,paused,pinned} from './checkout.mjs';

const now=()=>Math.floor(Date.now()/1000);
const changed='지갑이나 네트워크가 바뀌었습니다. 다시 확인해 주세요.';
const waiting='거래 결과를 확인 중입니다. 다시 결제하지 마세요. 같은 지갑으로 거래 상태를 확인하세요.';
const unsupported='이 지갑은 한 번에 결제할 수 없습니다. 합산 결제를 지원하는 지갑으로 연결하세요.';
const pending=new Set();
function save(k,v){
  if(v)localStorage.setItem(k,JSON.stringify(v));
  else localStorage.removeItem(k);
}
async function verifyWallet(send,from,chainId,current){
  const [net,addresses]=await Promise.all([send('eth_chainId',[]),send('eth_accounts',[])]);
  if(!current() || BigInt(net)!==BigInt(chainId) || !addresses?.length || ethers.getAddress(addresses[0])!==from)
    throw Error(changed);
}
// Recover the same EIP-5792 request across a reload. No automatic second
// signature, no wallet upgrade and no fallback to sequential transfers.
async function result(send,record,key){
  const {id,chainId,from,ref,feeWei,round,collector}=record;
  for(let i=0;i<24;i++){
    const r=await send('wallet_getCallsStatus',[id]).catch(()=>null);
    if(!r || r.id!==id || BigInt(r.chainId)!==BigInt(chainId))throw Error(waiting);
    if(r.status===100){await new Promise(resolve=>setTimeout(resolve,1250));continue;}
    if(r.status===400 || r.status===500){
      save(key,null);throw Error('합산 결제가 완료되지 않았습니다. 지갑에서 거래 내역을 확인하세요.');
    }
    const receipt=r.receipts?.[0];
    if(r.status!==200 || !r.atomic || r.receipts?.length!==1 || receipt.status!=='0x1' ||
       !ethers.isHexString(receipt.transactionHash,32) || collector!==pinned(ethers,chainId) ||
       !paid(ethers,receipt.logs,collector,from,ref,feeWei,0n,round))throw Error(waiting);
    save(key,null);
    return {hash:receipt.transactionHash,wait:async()=>({...receipt,status:1})};
  }
  throw Error(waiting);
}
async function sendCombined(provider,tx,current=()=>true,actionGasWei=0n,charge=null){
  const chainId=ethers.toQuantity(tx.chainId),from=ethers.getAddress(tx.from);
  const collector=pinned(ethers,chainId);
  if(charge && (Number(chainId)!==137 || charge.collector!==collector ||
    !ethers.isHexString(charge.id,32) || charge.id===ethers.ZeroHash))throw Error(changed);
  if(BigInt(tx.value??0)!==0n || !ethers.isAddress(tx.to) || !ethers.isHexString(tx.data,true))throw Error('Invalid action');
  const send=(method,params)=>provider.request({method,params});
  const key='aegora.checkout.v1.'+chainId+'.'+from;
  const intent=ethers.solidityPackedKeccak256(['uint256','address','address','bytes'],[chainId,from,tx.to,tx.data]);
  if(pending.has(key))throw Error(waiting);
  pending.add(key);
  try{
    await verifyWallet(send,from,chainId,current);
    const old=JSON.parse(localStorage.getItem(key)||'null');
    if(old){
      if(old.from!==from || old.chainId!==chainId)throw Error(waiting);
      const prior=await result(send,old,key);
      if(old.intent!==intent || (charge && old.ref!==charge.id))throw Error('이전 거래를 확인했습니다. 새 거래 내용을 다시 확인하세요.');
      return prior;
    }
    const caps=await send('wallet_getCapabilities',[from,[chainId]]).catch(()=>null);
    if(caps?.[chainId]?.atomic?.status!=='supported')throw Error(unsupported);
    const q=await currentQuote(ethers,send,chainId,now());
    const id=ethers.hexlify(ethers.randomBytes(32));
    const ref=charge?.id??ethers.keccak256(ethers.concat([intent,id]));
    const amount=ethers.toQuantity(BigInt(q.feeWei));
    const balance=await send('eth_getBalance',[from,'pending']);
    const unit=BigInt(chainId)===137n?'POL':'BNB';
    const minimum=BigInt(q.feeWei)+BigInt(actionGasWei);
    if(BigInt(balance)<=BigInt(q.feeWei) || BigInt(balance)<minimum)throw Error(unit+' 잔액이 부족합니다. 아고라 수수료와 예상 가스비를 확인하세요.');
    const calls=[{to:tx.to,data:tx.data,value:'0x0'},{to:q.collector,data:paymentData(ethers,{...q,id:ref,baseWei:'0'}),value:amount}];
    if(!current() || !window.confirm('아고라 수수료 $0.50 ('+ethers.formatEther(q.feeWei)+' '+unit+')와 네트워크 가스비를 한 번에 결제합니다. 최종 금액은 지갑에서 확인하세요.'))throw Error('결제를 취소했습니다.');
    await verifyWallet(send,from,chainId,current);
    if(now()+10>=Number(q.validUntil))throw Error('시세가 만료됐습니다. 다시 확인하세요.');
    const record={...q,id,chainId,from,intent,ref};
    save(key,record);
    let response;
    try{
      response=await send('wallet_sendCalls',[{version:'2.0.0',id,from,chainId,atomicRequired:true,calls}]);
    }catch(error){
      if(error.code==='INVALID_WALLET_PROOF'){save(key,null);throw Error(changed);}
      if([4001,4100,4200,5700,5710,5750,5760,-32601].includes(Number(error.code))){
        save(key,null);throw Error(Number(error.code)===4001?'결제를 취소했습니다.':unsupported);
      }
      throw Error(waiting);
    }
    if(response?.id!==id)throw Error(waiting);
    return await result(send,record,key);
  }finally{pending.delete(key);}
}
async function contract(provider,fn,args,from,chainId,current){
  if(Number(chainId)===677)throw Error(paused);
  const tx=await fn.populateTransaction(...args);
  return sendCombined(provider,{...tx,from,chainId},current);
}
window.AegoraCheckout={send:sendCombined,contract,paused:id=>Number(id)===677};
