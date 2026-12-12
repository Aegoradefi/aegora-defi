import {operator as sponsor} from '../bot.mjs';
import {api,symbol,units,stageText} from '../membership/gas-api.mjs';
const get=id=>document.getElementById(id);
const account=window.AegoraAccount;
let serial=0,queueCursor=null;
function sameWallet(who,id){
  if(account.address!==who || account.chainId!==BigInt(id))throw Error('지갑 또는 네트워크가 바뀌었습니다. 다시 연결해 주세요.');
}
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
async function loadQueue(after){
  sameWallet(sponsor,677);
  const tag=++serial;
  const container=get('gas-orders');container.replaceChildren();container.textContent='주문 조회 중…';
  get('gas-more').hidden=true;
  try{
    const list=await api('queue',after?{after}:{});
    if(tag!==serial)return;
    container.replaceChildren();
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
          if(h.value.trim())throw Error('기존 거래 해시로 먼저 지급 확인을 진행하세요.');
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
