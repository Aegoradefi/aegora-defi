import {pinned,paymentData,cents,currentQuote} from './checkout.mjs';
import {api as send,symbol,units,stageText} from './gas-api.mjs?v=paired-1';
const get=id=>document.getElementById(id);
const account=window.AegoraAccount;
let order,invitation,serial=0,busy=false,target=677;
const api=(action,data)=>send(action,{...data,targetChainId:target});
const report=t=>{get('gas-status').textContent=t;};
function button(id,show){get(id).hidden=!show;get(id).disabled=busy || !show;}
const isSource=()=>[56n,137n].includes(account?.chainId);
function paint(){
  const unitName=symbol(target);
  get('gas-title').textContent=unitName+' 가입 가스비 대행';
  get('gas-next').textContent=unitName+'로 전환하여 가입';
  get('gas-continue').textContent='같은 추천인으로 '+unitName+' 가입';
  const onSource=account?.chainId!==BigInt(target), stage=order?.stage, sameChain=order?.chainId===Number(account?.chainId);
  const refMatches=!!invitation && (!order || order.referrer===invitation.ref);
  get('gas-panel').hidden=!account?.address || (account.chainId!==56n && (!order || stage==='cancelled'));
  button('gas-request',target===137 && account?.chainId===56n && !!invitation && (!order||stage==='cancelled'));
  if(stage==='checkout' && !get('gas-hash').value){
    try{get('gas-hash').value=localStorage.getItem('aegora.gas.payment.'+order.key)||'';}catch{}
  }
  const retry=stage==='checkout' && !get('gas-hash').value;
  button('gas-pay',target===137 && order?.version===3 && sameChain && refMatches && (stage==='quoted'||retry) && Date.now()<Number(order.validUntil)*1000);
  get('gas-pay').textContent=retry?'같은 결제 다시 열기':'한 번에 결제';
  get('gas-refresh').disabled=busy;
  button('gas-cancel',stage==='requested'||stage==='quoted'||(stage==='checkout'&&Date.now()>Number(order.validUntil)*1000));
  get('gas-evidence').hidden=stage!=='checkout';
  button('gas-confirm',stage==='checkout');
  button('gas-next',stage==='funded' && onSource);
  get('gas-continue').hidden=stage!=='funded' || account.chainId!==BigInt(target);
  if(stage==='funded'){
    const url=new URL('/membership/',location.origin);
    url.searchParams.set('chain',String(target));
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
      rows.push('적용 환율 · 1 '+unitName+' = '+order.rate+' '+unit,'예상 가스비 지급량 · '+units(order.botWei)+' '+unitName,
        '환산 가입 가스비 · '+units(order.baseWei)+' '+unit,(order.version===3?'아고라 수수료 $0.50':'기존 견적 수수료')+' · '+units(order.feeWei)+' '+unit,
        '결제액 (네트워크 가스비 별도) · '+units(order.amountWei)+' '+unit,
        '견적 만료 · '+new Date(Number(order.validUntil)*1000).toLocaleString());
    }
    if(order.feeHash)rows.push('수수료 이체 · '+order.feeHash);
    if(order.paymentHash)rows.push('결제 거래 · '+order.paymentHash);
    if(order.payoutHash)rows.push(unitName+' 지급 거래 · '+order.payoutHash);

  }
  get('gas-terms').replaceChildren(...rows.flatMap(line=>{
    const [label,value]=line.split(' · ');
    const term=document.createElement('dt'),detail=document.createElement('dd');
    term.textContent=label;detail.textContent=value;return [term,detail];
  }));
  if(target===677 && (!order || ['cancelled','requested','quoted'].includes(stage))){report('BOT 공식 달러 시세 확인 전까지 신규 주문을 받지 않습니다.');return;}
  if(stage==='quoted' && order.version!==3){report('이전 견적은 사용할 수 없습니다. 취소한 뒤 새 견적을 요청하세요.');return;}
  report(stageText(target)[stage] || (invitation?'유효한 추천인이 확인됐습니다. 가입비 견적을 요청할 수 있습니다.':'추천인 초대가 확인되면 가입비를 요청할 수 있습니다.'));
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
  const key=order.key,who=order.payer,id=order.chainId,expected=order,tag=serial;
  if(target!==137 || order.version!==3 || order.collector!==pinned(ethers,id))throw Error('신규 견적을 확인하세요.');
  const provider=account.provider;
  const fresh=await currentQuote(ethers,(method,params)=>provider.request({method,params}),id,
    Math.floor(Date.now()/1000),expected.round);
  if(tag!==serial || account.provider!==provider || fresh.feeWei!==expected.feeWei ||
      fresh.priceE8!==expected.priceE8 || BigInt(fresh.validUntil)<BigInt(expected.validUntil))throw Error('시세와 견적을 다시 확인하세요.');
  const data=await api('checkout',{key,id:expected.id});
  if(tag!==serial)return;
  sameWallet(who,id);
  if(data.order.stage!=='checkout' || BigInt(data.tx.nonce)!==BigInt(data.order.sourceNonce) ||
      BigInt(data.tx.chainId)!==account.chainId || data.tx.from!==who || data.tx.to!==expected.collector ||
      data.tx.data!==paymentData(ethers,expected) || data.order.id!==expected.id || BigInt(data.tx.value)!==BigInt(expected.amountWei) ||
      BigInt(expected.feeWei)!==cents(expected.priceE8) || BigInt(expected.baseWei)+BigInt(expected.feeWei)!==BigInt(expected.amountWei) ||
      Object.keys(data.tx).some(k=>!['from','to','value','nonce','chainId','data'].includes(k)))throw Error('결제 거래와 견적이 다릅니다.');
  order=data.order;paint();
  const [chain,addresses]=await Promise.all([provider.request({method:'eth_chainId'}),provider.request({method:'eth_accounts'})]);
  if(tag!==serial || account.provider!==provider || BigInt(chain)!==BigInt(id) || !addresses?.length ||
    ethers.getAddress(addresses[0])!==who || Date.now()>=Number(expected.validUntil)*1000)throw Error('지갑과 견적을 다시 확인하세요.');
  sameWallet(who,id);
  const hash=await provider.request({method:'eth_sendTransaction',params:[data.tx]});
  try{localStorage.setItem('aegora.gas.payment.'+key,hash);}catch{}
  sameWallet(who,id);get('gas-hash').value=hash;paint();
  report('거래를 제출했습니다. 결제 확정을 확인하고 있습니다. 화면을 다시 열면 거래 해시로 확인할 수 있습니다.');
  void watchTransfer('payment',key,hash,next=>{if(order?.key===key){order=next;paint();}},report);
});
get('gas-confirm').onclick=()=>run(async()=>{
  await updateOrder('payment',{key:order.key,hash:get('gas-hash').value.trim()});
});
get('gas-next').onclick=()=>run(async()=>{await account.switchNetwork(BigInt(target));});
get('gas-hash').oninput=()=>{get('gas-pay').hidden=target!==137 || order?.version!==3 || order.stage!=='checkout' || !!get('gas-hash').value || Date.now()>=Number(order.validUntil)*1000 || order.chainId!==Number(account.chainId) || invitation?.ref!==order.referrer;};
export function setGasInvite(value,joined=false){
  if(account.chainId!==137n || target===137)invitation=value;
  paint();
  if(joined && !order)get('gas-panel').hidden=true;
}
