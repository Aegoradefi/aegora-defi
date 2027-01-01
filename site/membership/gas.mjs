import {api as send,symbol,units,stageText,paymentWalletMessage} from './gas-api.mjs?v=fee-outcome-1';
const get=id=>document.getElementById(id);
const account=window.AegoraAccount;
let order,invitation,serial=0,busy=false,target=677;
const uncertainPayments=new Set();
const submittedPayments=new Map();
let hashOrderKey;
const api=(action,data)=>send(action,{...data,targetChainId:target});
const report=t=>{get('gas-status').textContent=t;};
function button(id,show){get(id).hidden=!show;get(id).disabled=busy || !show;}
const isSource=()=>[56n,137n].includes(account?.chainId);
const paymentKey=(kind,key)=>'aegora.gas.payment.'+(kind==='hash'?'':'uncertain.')+key;
function knownPaymentHash(key){
  if(!key)return '';
  const remembered=submittedPayments.get(key);
  try{return remembered||localStorage.getItem(paymentKey('hash',key))||'';}
  catch{return remembered||'';}
}
function savePaymentHash(key,hash){
  submittedPayments.set(key,hash);
  try{localStorage.setItem(paymentKey('hash',key),hash);}catch{}
}
function uncertainPayment(key){
  if(!key)return false;
  const storageKey=paymentKey('uncertain',key);
  try{return uncertainPayments.has(storageKey)||localStorage.getItem(storageKey)==='1';}
  catch{return uncertainPayments.has(storageKey);}
}
function saveUncertainPayment(key,value){
  if(!key)return;
  const storageKey=paymentKey('uncertain',key);
  if(value)uncertainPayments.add(storageKey);else uncertainPayments.delete(storageKey);
  try{if(value)localStorage.setItem(storageKey,'1');else localStorage.removeItem(storageKey);}catch{}
}
function paint(){
  const unitName=symbol(target);
  get('gas-title').textContent=unitName+' 가입 가스비 대행';
  get('gas-next').textContent=unitName+'로 전환하여 가입';
  get('gas-continue').textContent='같은 추천인으로 '+unitName+' 가입';
  const onSource=account?.chainId!==BigInt(target), stage=order?.stage, sameChain=order?.chainId===Number(account?.chainId);
  const refMatches=!!invitation && (!order || order.referrer===invitation.ref);
  const now=Date.now(), validUntil=Number(order?.validUntil)*1000;
  const expired=now>=validUntil;
  get('gas-panel').hidden=!account?.address || (account.chainId!==56n && (!order || stage==='cancelled'));
  button('gas-request',account?.chainId===56n && !!invitation && (!order||stage==='cancelled'));
  // Another tab can replace the active order while this form stays open.
  if(hashOrderKey!==order?.key){
    hashOrderKey=order?.key;
    get('gas-hash').value='';
  }
  const savedHash=knownPaymentHash(order?.key);
  if(stage==='checkout' && !get('gas-hash').value)get('gas-hash').value=savedHash;
  const retry=stage==='checkout' && !get('gas-hash').value;
  button('gas-pay',!savedHash && sameChain && refMatches && (stage==='quoted'||retry) && now<validUntil);
  get('gas-pay').textContent=retry && uncertainPayment(order?.key)?'결제 전송 여부 확인':retry?'같은 결제 다시 열기':order?.feeBps===5000?'환산 가스비 결제':'견적 금액 결제';
  get('gas-refresh').disabled=busy;
  button('gas-fee',sameChain && stage==='fee_due');
  button('gas-cancel',stage==='requested'||(stage==='quoted'&&!savedHash)||(stage==='checkout'&&expired));
  get('gas-evidence').hidden=stage!=='checkout';
  button('gas-confirm',stage==='checkout');
  button('gas-next',stage==='funded' && onSource);
  get('gas-continue').hidden=stage!=='funded' || account.chainId!==BigInt(target);
  if(stage==='funded'){
    const current=new URL(location.href);
    const url=new URL('/membership/',location.origin);
    url.searchParams.set('chain',String(target));
    if(order.invitation==='issued')url.searchParams.set('ref',order.referrer);
    const next=current.searchParams.get('next');
    const lang=current.searchParams.get('lang');
    if(next)url.searchParams.set('next',next);
    if(['ko','zh','ja','fr','ru'].includes(lang))url.searchParams.set('lang',lang);
    url.hash=current.hash;
    get('gas-continue').href=url.href;
  }
  const rows=[];
  if(order){
    rows.push('결제 네트워크 · '+symbol(order.chainId),'가입 지갑 · '+order.payer,'추천인 · '+order.referrer);
    if(order.rate){
      const unit=symbol(order.chainId);
      const pairedFee=order.feeBps===5000;
      const subtotal=pairedFee?'견적 소계 (결제 거래 수수료와 네트워크 가스비 별도)':'견적 합계 (전송 비용 별도)';
      rows.push('적용 환율 · 1 '+unitName+' = '+order.rate+' '+unit,'예상 가스비 지급량 · '+units(order.botWei)+' '+unitName,
        '환산 가입 가스비 · '+units(order.baseWei)+' '+unit,(pairedFee?'대행 수수료 50%':'기존 수수료 5%')+' · '+units(order.feeWei)+' '+unit,
        subtotal+' · '+units(order.amountWei)+' '+unit,'수납 지갑 · '+order.collector,
        '견적 만료 · '+new Date(Number(order.validUntil)*1000).toLocaleString());
    }
    if(order.feeFailureHash)rows.push('실패한 수수료 이체 · '+order.feeFailureHash);
    if(order.feeHash)rows.push('수수료 이체 · '+order.feeHash);
    if(order.paymentHash)rows.push('결제 거래 · '+order.paymentHash);
    if(order.payoutHash)rows.push(unitName+' 지급 거래 · '+order.payoutHash);

  }
  get('gas-terms').replaceChildren(...rows.flatMap(line=>{
    const [label,value]=line.split(' · ');
    const term=document.createElement('dt'),detail=document.createElement('dd');
    term.textContent=label;detail.textContent=value;return [term,detail];
  }));
  if(stage==='quoted' && savedHash){
    report('기존 결제 거래 해시가 저장되어 있습니다. 다시 결제하지 말고 상태 확인을 눌러 주세요.');
  }else if(expired && stage==='quoted'){
    report('결제 견적이 만료됐습니다. 이 견적을 취소한 뒤 BNB 네트워크에서 새 견적을 요청하세요.');
  }else if(expired && stage==='checkout'){
    report('결제 견적이 만료됐습니다. 이미 전송했다면 거래 해시로 확인하세요. 전송하지 않았다면 기존 견적을 취소할 수 있습니다.');
  }else if(stage==='checkout' && savedHash){
    report('거래가 제출됐습니다. 다시 결제하지 말고 이 거래 해시로 결제 확인을 눌러 주세요.');
  }else{
    report(stageText(target)[stage] || (invitation?'유효한 추천인이 확인됐습니다. 가입비 견적을 요청할 수 있습니다.':'추천인 초대가 확인되면 가입비를 요청할 수 있습니다.'));
  }
}
export async function refreshGas(destination){
  const tag=++serial; invitation=null;order=null;target=destination;
  get('gas-hash').value='';get('gas-panel').hidden=true;
  if(!account?.address || (!isSource() && account.chainId!==677n))return;
  try{
    let current=await api('order');
    // Older POL-funded BOT orders must still be retrievable on their payment network.
    if(tag===serial && account.chainId===137n && (!current || current.stage==='cancelled')){
      const legacy=await send('order',{targetChainId:677});
      if(tag===serial && legacy?.chainId===137 && legacy.stage!=='cancelled'){target=677;current=legacy;}
    }
    if(tag!==serial)return;
    if(current && ((current.targetChainId??677)!==target || current.payer!==account.address))throw Error('주문 정보가 일치하지 않습니다.');
    order=current;
    // A pending Polygon sponsorship predates direct registration and uses its original BOT referrer.
    if(account.chainId===137n && order?.chainId===137 && order.payer===account.address && order.stage!=='cancelled'){
      invitation={ref:order.referrer,kind:order.invitation};
    }
    paint();
    return target===destination?current:null;
  }catch(e){
    if(tag!==serial)return;
    order=null;invitation=null;
    paint();
    get('gas-panel').hidden=account.chainId!==56n;
    report(e.message);
  }
}
async function run(fn){
  if(busy)return;busy=true;const tag=serial;paint();
  try{await fn();}catch(e){if(tag===serial)report(paymentWalletMessage(e,order?.chainId ?? account?.chainId));}
  finally{busy=false;for(const b of get('gas-panel').querySelectorAll('button'))b.disabled=b.hidden;}
}
function sameWallet(who,id){
  if(account.address!==who || account.chainId!==BigInt(id))throw Error('지갑 또는 네트워크가 바뀌었습니다. 다시 연결해 주세요.');
}
export async function openGasSignup(){
  if(!invitation || !isSource())return;
  const panel=get('gas-panel');
  panel.hidden=false;
  panel.scrollIntoView({block:'nearest'});
  if(!get('gas-request').hidden) {
    await get('gas-request').onclick();
    return;
  }
  if(order && order.chainId!==Number(account.chainId) && order.stage!=='cancelled')
    report('진행 중인 '+symbol(order.chainId)+' 가입비 주문이 있습니다. 해당 네트워크에서 주문 상태를 확인해 주세요.');
  panel.querySelector('button:not([hidden]):not(:disabled)')?.focus({preventScroll:true});
}
get('gas-request').onclick=()=>run(async()=>{
  report('가입비 견적을 요청하고 있습니다.');
  const tag=serial, next=await api('request',{referrer:invitation.ref,invitation:invitation.kind});
  if(tag===serial){order=next;paint();}
});
async function updateOrder(action,data){
  const tag=serial, next=await api(action,data);
  if(tag===serial){order=next;paint();}
}
get('gas-refresh').onclick=()=>run(()=>updateOrder('order'));
get('gas-fee').onclick=()=>{
  if(order?.stage==='fee_due' && Number(account.chainId)===order.chainId && order.payer===account.address)
    window.AegoraGasFees.track(order.paymentHash,order.payer,order.chainId,order);
};
window.addEventListener('aegora:fee-failed',({detail})=>{
  if(order?.stage!=='fee_due' || detail.failure!=='transfer_failed' || order.payer!==detail.payer ||
     order.chainId!==detail.chainId || order.paymentHash!==detail.hash)return;
  order={...order,stage:'fee_failed',feeFailureHash:detail.paymentHash};
  paint();
});
window.addEventListener('aegora:fee-settled',()=>{if(order?.stage==='fee_due')get('gas-refresh').click();});
get('gas-cancel').onclick=()=>run(async()=>{
  if(order?.stage==='quoted' && knownPaymentHash(order.key)){paint();return;}
  await updateOrder('cancel',{key:order.key});
});
async function watchTransfer(action,key,hash,onSuccess,show){
  const tag=serial;
  for(let attempt=0;attempt<20 && tag===serial;attempt++){
    try{
      const next=await api(action,{key,hash});
      if(tag===serial)onSuccess(next);
      return;
    }catch(e){
      if(!e.awaiting){if(tag===serial)show(e.message);return;}
    }
    await new Promise(resolve=>setTimeout(resolve,6000));
  }
  if(tag===serial && order?.key===key && order.stage==='checkout'){
    show('자동 확인을 마쳤지만 결제 확정 여부를 확인하지 못했습니다. 다시 결제하지 말고 기존 거래 해시로 결제 확인을 눌러 주세요.');
  }
}
get('gas-pay').onclick=()=>run(async()=>{
  const key=order.key,who=order.payer,id=order.chainId,expected=order,tag=serial;
  // A stale tab or an edited hash field must not reopen a submitted payment.
  if(knownPaymentHash(key) || (order.stage==='checkout' && get('gas-hash').value)){paint();return;}
  if(uncertainPayment(key)){
    report('결제 거래의 전송 여부를 다시 확인하고 있습니다.');
    const current=await api('order');
    if(tag!==serial)return;
    order=current;paint();
    if(current?.stage!=='checkout' || get('gas-hash').value)return;
    if(!window.confirm('지갑에 이 결제의 대기 중인 승인 요청이 없고, 거래내역에도 제출된 결제가 없는 것을 확인했습니까? 둘 다 확인하기 전에는 같은 결제를 다시 전송하지 마세요.')){
      report('결제 거래 전송 여부가 미확정입니다. 다시 전송하지 말고 지갑 승인창과 거래내역을 확인하거나 거래 해시를 입력해 주세요.');
      return;
    }
    saveUncertainPayment(key,false);paint();
    report('지갑 거래내역에서 미전송을 확인했습니다. 결제를 다시 눌러 새 거래를 시작할 수 있습니다.');
    return;
  }
  if(order.feeBps===5000 && !window.AegoraGasFees)throw Error('수수료 화면을 불러오지 못했습니다. 새로고침해 주세요.');
  let data;
  try{data=await api('checkout',{key,id:order.id});}
  catch(error){
    // A pending nonce can change when another tab submits this order.
    // Restore its evidence even if checkout failed before returning a transaction.
    if(tag!==serial || order?.key!==key || account.address!==who ||
        account.chainId!==BigInt(id) || !knownPaymentHash(key))throw error;
    paint();
    return;
  }
  if(tag!==serial)return;
  try{sameWallet(who,id);}
  catch{throw Object.assign(Error('Wallet changed'),{code:'WALLET_NOT_READY'});}
  if(BigInt(data.tx.chainId)!==account.chainId || data.tx.from!==who || data.tx.to!==expected.collector ||
      data.tx.data!==expected.id || BigInt(data.tx.value)!==BigInt(expected.feeBps===5000?expected.baseWei:expected.amountWei))throw Error('결제 거래와 견적이 다릅니다.');
  order=data.order;paint();
  // Another tab can save its payment hash while this checkout request is waiting.
  if(knownPaymentHash(key) || get('gas-hash').value){paint();return;}
  saveUncertainPayment(key,true);
  let hash;
  try{hash=await account.provider.request({method:'eth_sendTransaction',params:[data.tx]});}
  catch(error){
    // A specific transport/pending error takes precedence over a nested rejection.
    // Only an unambiguous wallet rejection proves that this request did not send.
    const outer=error?.code;
    const nested=[error?.info?.error?.code,error?.error?.code,error?.data?.originalError?.code];
    const codes=(outer==null || outer==='UNKNOWN_ERROR' ? nested : [outer])
      .filter(code=>code!=null).map(code=>String(code));
    const rejected=code=>code==='4001'||code==='ACTION_REJECTED';
    if(codes.length && codes.every(rejected)){
      saveUncertainPayment(key,false);paint();
      throw Error('결제 요청을 취소했습니다. 거래는 전송되지 않았습니다.');
    }
    paint();
    if(codes.includes('-32002')){
      throw Error('지갑에 대기 중인 결제 요청이 있습니다. 기존 승인창과 거래내역을 확인해 주세요. 결제 거래의 전송 여부가 미확정입니다. 다시 결제하지 마세요.');
    }
    throw Error('결제 거래의 전송 여부가 미확정입니다. 다시 결제하지 말고 지갑 거래내역을 확인하거나 거래 해시를 입력해 주세요.');
  }
  if(!ethers.isHexString(hash,32)){
    paint();
    throw Error('결제 거래의 전송 여부가 미확정입니다. 다시 결제하지 말고 지갑 거래내역을 확인하거나 거래 해시를 입력해 주세요.');
  }
  savePaymentHash(key,hash);
  saveUncertainPayment(key,false);
  if(order?.key!==key)return;
  if(account.address!==who){
    if(tag===serial)sameWallet(who,id);
    return;
  }
  if(tag!==serial){
    if(account.chainId===BigInt(id) && order.stage==='checkout' && !get('gas-hash').value){
      get('gas-hash').value=hash;paint();
      report('거래가 제출됐습니다. 다시 결제하지 말고 이 거래 해시로 결제 확인을 눌러 주세요.');
    }
    return;
  }
  get('gas-hash').value=hash;paint();
  try{sameWallet(who,id);}
  catch{throw Error('결제 거래가 제출됐지만 지갑 또는 네트워크가 바뀌었습니다. 다시 연결한 뒤 이 거래 해시로 상태를 확인해 주세요. '+hash);}
  report('거래를 제출했습니다. 결제 확정을 확인하고 있습니다. 화면을 다시 열면 거래 해시로 확인할 수 있습니다.');
  void watchTransfer('payment',key,hash,next=>{if(order?.key===key){order=next;paint();if(order.stage==='fee_due')get('gas-fee').click();}},report);
});
get('gas-confirm').onclick=()=>run(async()=>{
  await updateOrder('payment',{key:order.key,hash:get('gas-hash').value.trim()});
});
get('gas-next').onclick=()=>run(async()=>{await account.switchNetwork(BigInt(target));});
get('gas-hash').oninput=()=>button('gas-pay',order?.stage==='checkout' && !knownPaymentHash(order.key) &&
  !get('gas-hash').value && Date.now()<Number(order.validUntil)*1000 &&
  order.chainId===Number(account.chainId) && invitation?.ref===order.referrer);
export function setGasInvite(value,joined=false){
  if(account.chainId!==137n || target===137)invitation=value;
  paint();
  if(joined && !order)get('gas-panel').hidden=true;
}
