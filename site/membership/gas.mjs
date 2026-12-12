const get=id=>document.getElementById(id);
const account=window.AegoraAccount;
const sponsor='0x4697F6d7f01E04D2Ae066C3f8183415cAFe10D0C';
const symbol=id=>Number(id)===56?'BNB':'POL';
const units=v=>ethers.formatEther(BigInt(v));
const stageText={requested:'운영 지갑에서 환율 견적을 준비하고 있습니다.',quoted:'견적 확인 후 결제할 수 있습니다.',
  checkout:'결제 거래 해시를 확인해 주세요.',paid:'원본 체인의 결제가 확정됐습니다. 운영 지갑의 BOT 지급을 기다리고 있습니다.',
  late:'결제가 견적 만료 후 블록에 포함돼 운영자가 환율과 지급을 확인하고 있습니다.',
  paying:'운영 지갑이 BOT 지급을 처리하고 있습니다.',funded:'BOT 가스비 지급이 확정됐습니다.',cancelled:'종료된 견적입니다.'};
let order,invitation,serial=0,busy=false,queueCursor=null;
const report=t=>{get('gas-status').textContent=t;};
async function api(action,data={}){
  const res=await fetch('/api/membership-gas/'+action,{method:'POST',credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(20000),headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const x=await res.json();
  if(!res.ok){
    const messages={
      'Quote expired or changed':'견적이 만료되거나 변경됐습니다. 상태를 확인하고 새 견적을 받아 주세요.',
      'Quote changed or BOT reserve unavailable':'견적이 변경됐거나 운영 지갑의 BOT 지급 가능 잔액이 부족합니다.',
      'Insufficient BOT reserve':'운영 지갑의 BOT 지급 가능 잔액이 부족합니다.',
      'Awaiting a successful finalized transaction':'성공한 거래가 확정되기를 기다리고 있습니다. 거래 해시와 상태를 확인해 주세요.',
      'Check the original payment hash before retrying':'지갑의 최근 거래에서 기존 결제 해시를 확인해 주세요.',
      'Source payment located':'기존 결제가 발견됐습니다. 아래 해시로 결제를 확인해 주세요.',
      'Gas estimate increased; request an updated quote':'가입 예상 가스비가 올랐습니다. 운영자에게 새 견적을 요청해 주세요.',
      'Transfer does not match the membership gas order':'거래의 주소, 금액 또는 주문 정보가 견적과 다릅니다.',
      'Invalid exchange rate':'1 BOT에 해당하는 BNB 또는 POL 금액을 입력해 주세요.'
    };
    const e=Error((messages[x?.error]||x?.error||'가입비 상태를 확인하지 못했습니다.')+(x?.hash?' · '+x.hash:''));
    e.awaiting=x?.error==='Awaiting a successful finalized transaction';
    throw e;
  }
  return x;
}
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
  get('gas-hash').value='';get('gas-panel').hidden=true;get('gas-orders').replaceChildren();get('gas-more').hidden=true;queueCursor=null;
  get('gas-admin').hidden=account?.address!==sponsor || account.chainId!==677n;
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
async function loadQueue(after){
  const tag=serial;
  const container=get('gas-orders');container.replaceChildren();
  get('gas-more').hidden=true;
  try{
    const list=await api('queue',after?{after}:{});
    if(tag!==serial)return;
    queueCursor=list.at(-1)?.key;get('gas-more').hidden=list.length<50;
    if(!list.length)container.textContent='처리할 주문이 없습니다.';
    for(const row of list){
      const box=document.createElement('section'), info=document.createElement('p');
      info.textContent=[symbol(row.chainId),row.payer,stageText[row.stage],row.botWei?units(row.botWei)+' BOT':''].filter(Boolean).join(' · ');
      box.append(info);container.append(box);
      const field=(hint)=>{const i=document.createElement('input');i.placeholder=hint;i.setAttribute('aria-label',hint);box.append(i);return i;};
      const action=(label,fn)=>{
        const b=document.createElement('button');b.type='button';b.textContent=label;box.append(b);
        b.onclick=async()=>{b.disabled=true;try{await fn();}catch(e){info.textContent=e.shortMessage||e.message;}finally{b.disabled=false;}};
      };
      if(['requested','quoted'].includes(row.stage)){
        const rate=field('1 BOT당 '+symbol(row.chainId)), unit=symbol(row.chainId);
        action('15분 견적 발행',async()=>{
          const x=await api('quote',{key:row.key,rate:rate.value.trim()});
          info.textContent='총 '+units(x.amountWei)+' '+unit+' · BOT 지급 '+units(x.botWei)+' BOT';
        });
      }
      if(row.stage==='checkout'){
        if(Date.now()>Number(row.validUntil)*1000)action('만료된 미결제 견적 종료',async()=>{await api('cancel',{key:row.key});await loadQueue();});
        const h=field('결제 거래 해시');
        action('결제 확정 확인',async()=>{await api('payment',{key:row.key,hash:h.value.trim()});get('gas-queue').click();});
      }
      if(row.stage==='late'){
        info.textContent+=' · '+units(row.amountWei)+' '+symbol(row.chainId)+' · '+row.paymentHash;
        action('만료 후 입금을 기존 견적으로 승인',async()=>{await api('accept-late',{key:row.key,hash:row.paymentHash});await loadQueue();});
      }
      if(['paid','paying'].includes(row.stage)){
        const h=field('BOT 지급 거래 해시');
        try{h.value=localStorage.getItem('aegora.gas.payout.'+row.key)||'';}catch{}
        action('BOT 지급 검토 및 서명',async()=>{
          const data=await api('prepare',{key:row.key});
          if(!data.tx){await loadQueue();return;}
          sameWallet(sponsor,677);
          h.value=await account.provider.request({method:'eth_sendTransaction',params:[data.tx]});
          try{localStorage.setItem('aegora.gas.payout.'+row.key,h.value);}catch{}
          info.textContent='지급 거래를 제출했습니다. BOT 확정을 확인하고 있습니다.';
          void watchTransfer('payout',row.key,h.value,()=>{void loadQueue();},message=>{info.textContent=message;});
        });
        action('지급 확인',async()=>{await api('payout',{key:row.key,hash:h.value.trim()});get('gas-queue').click();});
      }
    }
  }catch(e){if(tag===serial)container.textContent=e.message;}
}
get('gas-queue').onclick=()=>loadQueue();
get('gas-more').onclick=()=>loadQueue(queueCursor);

export function setGasInvite(value,joined=false){
  invitation=value;paint();
  if(joined && !order)get('gas-panel').hidden=true;
}
