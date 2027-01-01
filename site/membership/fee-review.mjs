import {api,symbol,units} from './gas-api.mjs?v=fee-outcome-1';

// The original transaction and the service charge always need separate, explicit wallet decisions.
const button=document.createElement('button'),dialog=document.createElement('dialog');
button.id='fee-open';button.type='button';
const pendingLink=document.createElement('a');
pendingLink.href='#fee-review';
pendingLink.textContent='미정산 거래 보기';
dialog.id='fee-review';
dialog.innerHTML=`<div><h2>가스비 수수료 정산</h2><button type="button" data-close aria-label="닫기">×</button></div>
<p data-info role="status"></p><dl></dl><button type="button" data-pay hidden>지갑에서 수수료 이체 검토</button>
<button type="button" data-check>거래 상태 확인</button><p data-cost hidden>수수료 이체에도 네트워크 가스비가 듭니다. 이체 자체에는 추가 수수료가 없습니다.</p>`;
document.body.append(dialog);
const pay=dialog.querySelector('[data-pay]'),retry=dialog.querySelector('[data-check]'),info=dialog.querySelector('[data-info]');
const heading=dialog.querySelector('h2'),details=dialog.querySelector('dl'),costNote=dialog.querySelector('[data-cost]');
const prefix='aegora.fee.v1.';
const items=new Map();
const pendingReads=new Set();
let active,version=0,draft,sending=false;
const wallet=()=>window.AegoraAccount;
const live=item=>item && wallet()?.address===item.payer && wallet().chainId===BigInt(item.chainId);
const key=item=>prefix+item.chainId+'.'+item.payer+'.'+item.hash;
// close() clears open immediately; its close event may run after an API response.
const current=(item,tag)=>dialog.open && active===item && live(item) && tag===version;
const stage=(item,action,attempt)=>api(action,{targetChainId:item.target,hash:item.hash,key:item.orderKey,
  paymentHash:item.paymentHash,unsignedAttempt:item.unsignedAttempt,attempt});
// A wallet wrapper can report a rejection alongside a transport or pending error.
// Only consistent, explicit rejection evidence permits forgetting an uncertain send.
function explicitWalletRejection(error){
  const nested=[error?.info?.error,error?.error,error?.data?.originalError];
  const errors=[error,...nested];
  if(errors.some(e=>e?.name==='TimeoutError' || e?.name==='AbortError' || e?.receipt ||
     [e?.hash,e?.transactionHash,e?.transaction?.hash].some(hash=>
       ethers.isHexString(hash,32) && hash.toLowerCase()!==ethers.ZeroHash)))return false;
  const outer=error?.code;
  const codes=[...(outer==null || outer==='UNKNOWN_ERROR'?[]:[outer]),...nested.map(e=>e?.code)]
    .filter(code=>code!=null);
  return codes.length>0 && codes.every(code=>code===4001 || code==='4001' || code==='ACTION_REJECTED');
}
function save(item){
  items.set(key(item),item);
  try{localStorage.setItem(key(item),JSON.stringify(item));}catch{}
}
function clearEntry(){
  button.remove();
  pendingLink.remove();
}
function restore(){
  if(!live(active)){
    version++;draft=active=null;
    if(dialog.open)dialog.close();
  }
  const next=[...items.values()].find(live);
  if(!next || dialog.open)clearEntry();
  else if(wallet().chainId===137n){
    // Polygon resumes from wallet details, including older POL-funded BOT orders.
    button.remove();
    if(!pendingLink.isConnected)document.querySelector('.tp-dialog [data-tp-detail]')?.after(pendingLink);
  }else{
    pendingLink.remove();
    button.textContent=symbol(next.chainId)+' · 건별 수수료 확인';
    if(!button.isConnected)document.body.append(button);
  }
  return next;
}
function finish(item,message,failure){
  const id=key(item);
  // A delayed pending snapshot cannot reopen a completed or failed request.
  for(const completed of pendingReads)completed.add(id);
  items.delete(id);
  try{localStorage.removeItem(id);}catch{}
  info.textContent=message;
  pay.hidden=retry.hidden=costNote.hidden=true;
  draft=null;version++;
  clearEntry();
  const detail={payer:item.payer,chainId:item.chainId,hash:item.hash,paymentHash:item.paymentHash,failure};
  window.dispatchEvent(new CustomEvent(failure?'aegora:fee-failed':'aegora:fee-settled',{detail}));
  if(dialog.open)dialog.querySelector('[data-close]').focus();
}
function handleStatus(item,bill){
  if(bill.stage==='reverted'){
    heading.textContent='원거래 실패';
    finish(item,'거래가 종료됐습니다. 이 거래의 서비스 수수료는 없습니다.',bill.stage);
  }else if(bill.stage==='transfer_failed'){
    if(bill.paymentHash && bill.paymentHash!==item.paymentHash){
      item.paymentHash=bill.paymentHash;
      row('실패한 이체',item.paymentHash);
    }
    heading.textContent='수수료 이체 실패';
    finish(item,'원거래는 완료됐습니다. 추가 이체는 필요 없습니다. 운영자가 거래 내역을 확인해야 합니다.',bill.stage);
  }else if(bill.stage==='paid'){
    finish(item,'수수료 납부가 확인됐습니다. '+bill.paymentHash);
  }else if(bill.stage==='included' || bill.stage==='free'){
    finish(item,bill.stage==='free'?'납부할 수수료가 없습니다.':'대행 주문에 포함된 가입 수수료입니다.');
  }else if(bill.stage==='transfer_pending' || bill.stage==='transfer_unverified' || item.paymentUncertain || item.paymentHash){
    draft=null;pay.hidden=costNote.hidden=true;retry.hidden=false;
    info.textContent=bill.stage==='transfer_unverified'?
      '기존 이체 정보가 일치하지 않습니다. 추가 이체 없이 운영자에게 확인을 요청하세요.':
      '수수료 이체 결과가 아직 확인되지 않았습니다. 지갑의 최근 거래를 확인하세요. 기존 거래 상태만 조회할 수 있습니다. 계속 미확정이면 운영자에게 원거래 해시를 알려 주세요.';
  }else return false;
  return true;
}
function row(label,value){
  const dt=document.createElement('dt'),dd=document.createElement('dd');
  dt.textContent=label;dd.textContent=value;details.append(dt,dd);
}
async function review(item,attempt=0){
  if(!live(item) || sending)return;
  const tag=++version,uncertain=item.paymentUncertain===true;
  active=item;draft=null;
  pay.hidden=retry.hidden=costNote.hidden=true;
  heading.textContent='거래 상태 확인';
  details.replaceChildren();
  row('원거래',item.hash);
  if(item.paymentHash)row('이체 거래',item.paymentHash);
  info.textContent=item.paymentHash?'수수료 납부를 확인하고 있습니다.':uncertain?
    '수수료 이체 결과를 확인하고 있습니다.':'원거래 확정을 기다리고 있습니다.';
  if(!dialog.open)dialog.showModal();
  clearEntry();
  try{
    const bill=await stage(item,item.paymentHash?'fee-confirm':'fee-review');
    if(!current(item,tag) || handleStatus(item,bill))return;
    const unit=' '+symbol(item.chainId);
    const amount=BigInt(bill.feeWei),gas=BigInt(bill.gasWei),orderFee=BigInt(bill.orderFeeWei);
    if(bill.original!==item.hash || bill.chainId!==item.chainId || bill.target!==item.target ||
       bill.payer!==item.payer || bill.revenueVault!==AegoraRevenueWallet || bill.feeBps!==5000 ||
       amount!==(gas+1n)/2n+orderFee || orderFee!==BigInt(item.orderFeeWei||0))throw Error('수수료 정보가 일치하지 않습니다.');
    row('실제 네트워크 가스비',units(gas)+unit);
    row('가스비의 50%',units((gas+1n)/2n)+unit);
    if(orderFee)row('가입 대행 수수료 50%',units(orderFee)+unit);
    row('이번 이체액',units(amount)+unit);
    info.textContent='이체에 필요한 네트워크 가스비를 조회하고 있습니다.';
    const provider=wallet().provider;
    const request={from:item.payer,to:bill.revenueVault,value:ethers.toQuantity(amount),data:bill.id};
    const [limit,price]=await Promise.all([provider.request({method:'eth_estimateGas',params:[request]}),provider.request({method:'eth_gasPrice',params:[]})]);
    if(!current(item,tag))return;
    const cost=BigInt(limit)*BigInt(price);
    row('이체 예상 가스비',units(cost)+unit);
    row('지갑에서 나갈 예상 합계',units(cost+amount)+unit);
    heading.textContent='가스비 수수료 정산';
    info.textContent='원거래가 확정됐습니다. 수수료와 예상 합계를 확인하세요.';
    draft=bill;pay.hidden=costNote.hidden=false;
  }catch(e){
    if(!current(item,tag))return;
    info.textContent=e?.shortMessage||e?.message||'거래 상태를 확인하지 못했습니다.';
    if(e?.awaiting && attempt<20){
      setTimeout(()=>{if(current(item,tag) && dialog.open)void review(item,attempt+1);},4000);
      return;
    }
  }
  if(current(item,tag))retry.hidden=false;
}
pay.onclick=async()=>{
  if(!dialog.open || sending || !draft || !live(active) || active.paymentHash || active.paymentUncertain)return;
  const item=active,tag=version,quote=draft;
  let requested=false,prepared;
  sending=pay.disabled=retry.disabled=true;
  try{
    prepared=globalThis.crypto?.randomUUID?.();
    const data=await stage(item,'fee-prepare',prepared);
    if(!current(item,tag)){
      // The dialog closed before the wallet was called.
      if(data.tx && data.attempt){item.unsignedAttempt=data.attempt;save(item);}
      return;
    }
    if(handleStatus(item,data))return;
    const tx=data.tx;
    prepared=data.attempt;
    if(!tx || Object.keys(tx).some(k=>!['from','to','value','data','nonce','chainId'].includes(k)) || tx.from!==item.payer || tx.to!==AegoraRevenueWallet || BigInt(tx.chainId)!==BigInt(item.chainId) ||
       tx.data!==quote.id || BigInt(tx.value)!==BigInt(quote.feeWei) || tx.nonce==null)throw Error('수수료 이체 정보가 다릅니다.');
    info.textContent='지갑에서 받는 주소와 금액을 확인하세요.';
    delete item.unsignedAttempt;
    item.paymentUncertain=true;save(item);
    requested=true;
    const hash=await wallet().provider.request({method:'eth_sendTransaction',params:[tx]});
    if(!ethers.isHexString(hash,32) || hash.toLowerCase()===ethers.ZeroHash)throw Error('지갑 거래 내역을 먼저 확인하세요.');
    delete item.paymentUncertain;
    item.paymentHash=hash;
    save(item);
  }catch(e){
    const cancelled=requested && explicitWalletRejection(e);
    if(cancelled || (!requested && prepared)){
      delete item.paymentUncertain;
      item.unsignedAttempt=prepared;
      save(item);
    }else if(requested){item.paymentUncertain=true;save(item);}
    if(current(item,tag)){
      if(cancelled){
        draft=null;pay.hidden=costNote.hidden=true;
        info.textContent='수수료 이체를 취소했습니다. 원거래는 유지됩니다. 지갑에서 서명하지 않았습니다.';
      }else if(requested){
        draft=null;pay.hidden=costNote.hidden=true;retry.hidden=false;
        info.textContent='지갑 요청 결과를 확인할 수 없습니다. 원거래와 수수료 이체를 다시 제출하지 말고, 지갑의 기존 승인창과 최근 거래를 확인한 뒤 거래 상태 확인을 누르세요.';
      }else{
        draft=null;pay.hidden=costNote.hidden=true;retry.hidden=false;
        info.textContent=e?.shortMessage||e?.message||'수수료 상태를 확인해 주세요.';
      }
    }
    return;
  }finally{sending=pay.disabled=retry.disabled=false;}
  if(current(item,tag))void review(item);
};
dialog.querySelector('[data-close]').onclick=()=>dialog.close();
dialog.onclose=()=>{version++;active=draft=null;restore();};
button.onclick=()=>void review(restore());
pendingLink.onclick=event=>{
  event.preventDefault();
  const item=restore();
  if(!item || wallet().chainId!==137n || sending)return;
  pendingLink.closest('dialog')?.close();
  void review(item);
};
retry.onclick=()=>void review(active);
async function pending(){
  restore();
  const payer=wallet()?.address,chainId=Number(wallet()?.chainId);
  if(!payer || ![677,137,56].includes(chainId))return;
  const targets=chainId===56?[677,137]:chainId===137?[137,677]:[677];
  const completed=new Set();
  pendingReads.add(completed);
  try{
    await Promise.allSettled(targets.map(async targetChainId=>{
      const records=await api('fee-pending',{targetChainId});
      for(const item of records){
        const id=key(item);
        if(item.payer===payer && item.chainId===chainId && item.target===targetChainId && !items.has(id) && !completed.has(id))save(item);
      }
    }));
  }finally{pendingReads.delete(completed);}
  restore();
}
window.addEventListener('aegora:account',pending);
try{
  for(const name of Object.keys(localStorage).filter(x=>x.startsWith(prefix))){
    const item=JSON.parse(localStorage.getItem(name));
    if(name===key(item) && [56,137,677].includes(item.chainId) && ethers.isHexString(item.hash,32))items.set(name,item);
  }
}catch{}
void pending();
window.AegoraGasFees={
  consent:()=>{
    const open=restore();
    if(open){void review(open);return false;}
    return window.confirm('거래가 성공하면 실제 가스비의 50%를 수수료로 납부합니다. 이체 가스비는 별도입니다. 계속하시겠습니까?');
  },
  track(hash,payer,chainId,order){
    const item={hash:hash.toLowerCase(),payer,chainId:Number(chainId),target:order?.targetChainId??Number(chainId),
      orderKey:order?.key,orderFeeWei:order?.feeWei};
    const existing=items.get(key(item));
    if(!existing)save(item);
    restore();
    if(live(item) && !dialog.open)void review(existing||item);
  }
};
