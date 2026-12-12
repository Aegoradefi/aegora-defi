import {operator as sponsor} from '../bot.mjs';
import {api as send,symbol,units,stageText} from '../membership/gas-api.mjs?v=paired-1';
const get=id=>document.getElementById(id);
const account=window.AegoraAccount;
const target=Number(account.chainId),unitName=symbol(target);
const api=(action,data)=>send(action,{...data,targetChainId:target});
get('order-title').textContent=unitName+' 가스비 대행 주문';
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
  sameWallet(sponsor,target);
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
      if((row.targetChainId??677)!==target)throw Error('가입 네트워크를 다시 확인하세요.');
      const box=document.createElement('section'), info=document.createElement('p');
      info.textContent=[symbol(row.chainId),row.payer,stageText(target)[row.stage],row.botWei?units(row.botWei)+' '+unitName:''].filter(Boolean).join(' · ');
      box.append(info);container.append(box);
      const field=(hint)=>{const i=document.createElement('input');i.placeholder=hint;i.setAttribute('aria-label',hint);box.append(i);return i;};
      const action=(label,fn)=>{
        const b=document.createElement('button');b.type='button';b.textContent=label;box.append(b);
        b.onclick=async()=>{b.disabled=true;try{await fn();}catch(e){info.textContent=e.shortMessage||e.message;}finally{b.disabled=false;}};
      };
      if(row.amountWei)info.textContent+=' · '+(row.version===3?'아고라 $0.50':row.feeWaived?'면제':'이전 주문')+' · '+units(row.feeWei)+' '+symbol(row.chainId);
      if(target===137 && ['requested','quoted'].includes(row.stage)){
        const rate=field('1 '+unitName+'당 '+symbol(row.chainId)), unit=symbol(row.chainId);
        action('견적 발행',async()=>{
          const x=await api('quote',{key:row.key,rate:rate.value.trim()});
          info.textContent='총 '+units(x.amountWei)+' '+unit+' · 수수료 '+units(x.feeWei)+' '+unit+' · 지급 '+units(x.botWei)+' '+unitName;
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
        const h=field(unitName+' 지급 거래 해시');
        try{h.value=localStorage.getItem('aegora.gas.payout.'+row.key)||'';}catch{}
        action(unitName+' 지급 검토 및 서명',async()=>{
          if(h.value.trim())throw Error('기존 거래 해시로 먼저 지급 확인을 진행하세요.');
          const data=await api('prepare',{key:row.key});
          if(!data.tx){await loadQueue();return;}
          sameWallet(sponsor,target);
          if(BigInt(data.tx.chainId)!==account.chainId || data.tx.from!==sponsor || data.tx.to!==row.payer ||
            data.tx.data!==row.id || BigInt(data.tx.value)!==BigInt(row.botWei))throw Error('지급 거래와 주문이 다릅니다.');
          h.value=await account.provider.request({method:'eth_sendTransaction',params:[data.tx]});
          try{localStorage.setItem('aegora.gas.payout.'+row.key,h.value);}catch{}
          info.textContent='지급 거래를 제출했습니다. '+unitName+' 확정을 확인하고 있습니다.';
          void watchTransfer('payout',row.key,h.value,()=>{void loadQueue();},message=>{info.textContent=message;});
        });
        action('지급 확인',async()=>{await api('payout',{key:row.key,hash:h.value.trim()});get('gas-queue').click();});
      }
    }
  }catch(e){if(tag===serial)container.textContent=e.message;}
}
get('gas-queue').onclick=()=>loadQueue();
get('gas-more').onclick=()=>loadQueue(queueCursor);

get('fee-reload').onclick=async()=>{
  const balances=get('fee-balances'),rows=get('fee-transfers');
  get('fee-reload').disabled=true;
  balances.textContent='수수료 기록을 읽고 있습니다.';
  rows.replaceChildren();
  try{
    sameWallet(sponsor,target);
    const report=await api('fee-report',{});
    if(report.target!==target || report.revenueVault!==AegoraRevenueWallet)throw Error('납부 정보가 일치하지 않습니다. 네트워크와 설정을 확인하세요.');
    balances.replaceChildren();
    if(!report.waiversComplete){
      const progress=document.createElement('p');
      progress.textContent='이전 미납 면제 기록을 반영하고 있습니다. 새로고침으로 진행 상태를 확인하세요.';
      balances.append(progress);
    }
    for(const id of new Set([String(target),...Object.keys(report.totals),...Object.keys(report.due)])){
      const item=document.createElement('p');
      item.textContent=symbol(id)+' · 입금 확인 '+units(report.totals[id]||0);
      balances.append(item);
    }
    for(const entry of report.rows){
      const item=document.createElement('div'),link=document.createElement('a'),text=document.createElement('span');
      item.className='address-row';
      const explorer={677:'scan.botchain.ai',137:'polygonscan.com',56:'bscscan.com'}[entry.chainId];
      link.href='https://'+explorer+'/tx/'+entry.paymentHash;
      link.target='_blank';link.rel='noopener noreferrer';link.textContent='입금 ↗';
      text.textContent=entry.payer.slice(0,6)+'…'+entry.payer.slice(-4)+' · '+units(entry.feeWei)+' '+symbol(entry.chainId);
      text.title=entry.original;
      item.append(text,link);rows.append(item);
    }
  }catch(e){balances.textContent=e.message;}
  finally{get('fee-reload').disabled=false;}
};
