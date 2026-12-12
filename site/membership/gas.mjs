import {api,symbol,units,stageText} from './gas-api.mjs';
const get=id=>document.getElementById(id);
const account=window.AegoraAccount;
let order,invitation,serial=0,busy=false;
const report=t=>{get('gas-status').textContent=t;};
function button(id,show){get(id).hidden=!show;get(id).disabled=busy || !show;}
const isSource=()=>[56n,137n].includes(account?.chainId);
function paint(){
  const onSource=isSource(), stage=order?.stage, sameChain=order?.chainId===Number(account?.chainId);
  const refMatches=!!invitation && (!order || order.referrer===invitation.ref);
  get('gas-panel').hidden=!account?.address || (account.chainId!==56n && (!order || stage==='cancelled'));
  button('gas-request',account?.chainId===56n && !!invitation && (!order||stage==='cancelled'));
  if(stage==='checkout' && !get('gas-hash').value){
    try{get('gas-hash').value=localStorage.getItem('aegora.gas.payment.'+order.key)||'';}catch{}
  }
  const retry=stage==='checkout' && !get('gas-hash').value;
  button('gas-pay',sameChain && refMatches && (stage==='quoted'||retry) && Date.now()<Number(order.validUntil)*1000);
  get('gas-pay').textContent=retry?'같은 결제 다시 열기':'견적 금액 결제';
  get('gas-refresh').disabled=busy;
  button('gas-cancel',stage==='requested'||stage==='quoted'||(stage==='checkout'&&Date.now()>Number(order.validUntil)*1000));
  get('gas-evidence').hidden=stage!=='checkout';
  button('gas-confirm',stage==='checkout');
  button('gas-next',stage==='funded' && onSource);
  get('gas-continue').hidden=stage!=='funded' || account.chainId!==677n;
  if(stage==='funded'){
    const url=new URL('/membership/',location.origin);
    url.searchParams.set('chain','677');
    if(order.invitation==='issued')url.searchParams.set('ref',order.referrer);
    const next=new URL(location.href).searchParams.get('next');
    if(next)url.searchParams.set('next',next);
    get('gas-continue').href=url.href;
  }
  const rows=[];
  if(order){
    rows.push('결제 네트워크 · '+symbol(order.chainId),'가입 지갑 · '+order.payer,'추천인 · '+order.referrer);
    if(order.rate){
      const unit=symbol(order.chainId);
      rows.push('적용 환율 · 1 BOT = '+order.rate+' '+unit,'예상 BOT 가스비 지급량 · '+units(order.botWei)+' BOT',
        '환산 가입 가스비 · '+units(order.baseWei)+' '+unit,'수수료 5% · '+units(order.feeWei)+' '+unit,
        '총 결제액 · '+units(order.amountWei)+' '+unit,'수납 지갑 · '+order.collector,
        '견적 만료 · '+new Date(Number(order.validUntil)*1000).toLocaleString());
    }
    if(order.paymentHash)rows.push('결제 거래 · '+order.paymentHash);
    if(order.payoutHash)rows.push('BOT 지급 거래 · '+order.payoutHash);

  }
  get('gas-terms').replaceChildren(...rows.flatMap(line=>{
    const [label,value]=line.split(' · ');
    const term=document.createElement('dt'),detail=document.createElement('dd');
    term.textContent=label;detail.textContent=value;return [term,detail];
  }));
  report(stageText[stage] || (invitation?'유효한 추천인이 확인됐습니다. 가입비 견적을 요청할 수 있습니다.':'추천인 초대가 확인되면 가입비를 요청할 수 있습니다.'));
}
export async function refreshGas(invite=null){
  const tag=++serial; invitation=invite;order=null;
  get('gas-hash').value='';get('gas-panel').hidden=true;
  if(!account?.address || (!isSource() && account.chainId!==677n))return;
  try{
    const current=await api('order');
    if(tag!==serial)return;
    order=current;
    // A pending Polygon sponsorship predates direct registration and uses its original BOT referrer.
    if(account.chainId===137n && order?.chainId===137 && order.payer===account.address && order.stage!=='cancelled'){
      invitation={ref:order.referrer,kind:order.invitation};
    }
    paint();
    return current;
  }catch(e){if(tag===serial){get('gas-panel').hidden=account.chainId!==56n;report(e.message);}}
}
async function run(fn){
  if(busy)return;busy=true;const tag=serial;paint();
  try{await fn();}catch(e){if(tag===serial)report(e.shortMessage||e.message);}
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
get('gas-cancel').onclick=()=>run(()=>updateOrder('cancel',{key:order.key}));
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
}
get('gas-pay').onclick=()=>run(async()=>{
  const key=order.key,who=order.payer,id=order.chainId;
  const data=await api('checkout',{key,id:order.id});
  sameWallet(who,id);order=data.order;paint();
  const hash=await account.provider.request({method:'eth_sendTransaction',params:[data.tx]});
  try{localStorage.setItem('aegora.gas.payment.'+key,hash);}catch{}
  sameWallet(who,id);get('gas-hash').value=hash;paint();
  report('거래를 제출했습니다. 결제 확정을 확인하고 있습니다. 화면을 다시 열면 거래 해시로 확인할 수 있습니다.');
  void watchTransfer('payment',key,hash,next=>{if(order?.key===key){order=next;paint();}},report);
});
get('gas-confirm').onclick=()=>run(async()=>{
  await updateOrder('payment',{key:order.key,hash:get('gas-hash').value.trim()});
});
get('gas-next').onclick=()=>run(async()=>{await account.switchNetwork(677n);});
get('gas-hash').oninput=()=>{get('gas-pay').hidden=!!get('gas-hash').value || !order || Date.now()>=Number(order.validUntil)*1000 || order.chainId!==Number(account.chainId) || invitation?.ref!==order.referrer;};
export function setGasInvite(value,joined=false){
  invitation=value;paint();
  if(joined && !order)get('gas-panel').hidden=true;
}
