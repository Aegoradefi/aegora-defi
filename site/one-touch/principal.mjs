// Read-only V2 projections. Never substitute these for V1 receipt verification.
import {readAmount} from './flow.mjs?v=2';

export function principal(paid){
  if(typeof paid!=='bigint'||paid<=0n)throw Error('amount');
  const budget=paid/10n,usdr=paid-budget,operating=usdr*70n/100n;
  return {budget,usdr,agr:paid*1000n,operating,reserve:usdr-operating};
}
export function proportionalBurn({usdr,agr},withdrawn,gross){
  if(withdrawn<0n||gross<0n||withdrawn+gross>usdr)throw Error('amount');
  return agr*(withdrawn+gross)/usdr-agr*withdrawn/usdr;
}
export function earnings(p,epochs,matching,available){
  if(epochs<0n||epochs>90n||matching<0n||matching>100n||available<0n)throw Error('input');
  const fixed=p.operating*3n*epochs/10000n,variable=fixed*matching/100n;
  return {fixed,variable,balance:available-fixed-variable};
}
function format(n,d=6){
  const unit=10n**BigInt(d),part=String(n%unit).padStart(d,'0').replace(/0+$/,'');
  return (n/unit).toLocaleString('en-US')+(part?'.'+part:'');
}
export function bindPlan(box){
  const get=k=>box.querySelector('[data-plan="'+k+'"]');
  const show=(key,v,symbol='USDC',d=6)=>{get(key).textContent=format(v,d)+' '+symbol;};
  function update(){
    get('figures').hidden=true;get('invalid').hidden=false;
    let paid;
    try{paid=readAmount(get('paid').value);}catch{return;}
    if(paid<100000000n||paid>50000000000n)return;
    const p=principal(paid);
    get('invalid').hidden=true;get('figures').hidden=false;
    show('principal',p.usdr,'USDR');show('agr',p.agr,'AGR',9);
    for(const k of ['budget','operating','reserve'])show(k,p[k]);
    const percent=BigInt(get('share').value),gross=p.usdr*percent/100n;
    const burn=proportionalBurn(p,0n,gross);
    get('ratio').textContent=percent+'%';
    show('gross',gross,'USDR');show('burn',burn,'AGR',9);
    show('remaining',p.agr-burn,'AGR',9);
    get('results').hidden=true;get('income-error').hidden=false;
    const raw=get('income').value.trim();
    let available;
    try{available=raw==='0'?0n:readAmount(raw);}catch{return;}
    const {fixed,variable,balance}=earnings(p,BigInt(get('epochs').value),BigInt(get('match').value),available);
    get('income-error').hidden=true;get('results').hidden=false;
    show('fixed',fixed,'USDR');show('variable',variable,'USDR');
    get('coverage').textContent=balance<0n?'부족액':'잔여액';
    show('balance',balance<0n?-balance:balance);
    get('balance').classList.toggle('negative',balance<0n);
    show('reinvest',(fixed+variable)*BigInt(get('reinvest-rate').value)/100n,'USDR');
  }
  box.addEventListener('input',update);
  box.addEventListener('change',update);
  update();
}

// Read-only model for one confirmed Polygon V2 snapshot. This is not an exit quote.
export function v2PositionView(snapshot){
  if(snapshot==null)return {status:'unavailable'};
  const {finalized,order,referralCredit}=snapshot;
  const isAmount=n=>typeof n==='bigint'&&n>=0n;
  if(typeof finalized!=='boolean'||!isAmount(referralCredit)||
      (order!==null&&(!order||![order.principal,order.redeemed,order.issued].every(isAmount)||
      order.principal===0n||order.issued===0n||order.redeemed>order.principal)))return {status:'unavailable'};
  const referral={pending:finalized?0n:referralCredit,claimable:finalized?referralCredit:0n};
  if(order===null)return {status:'no-position',referral};
  const {principal,redeemed,issued}=order;
  const remainingPrincipal=principal-redeemed;
  return {
    status:remainingPrincipal===0n?'settled':finalized?'finalized':'pending-finalization',
    principal,redeemed,remainingPrincipal,issued,remainingAgr:issued-issued*redeemed/principal,referral
  };
}

// Roll up one wallet at one confirmed block, only when order discovery is complete.
// The caller verifies chain/contract and completeness; this model issues no RPCs.
export function v2WalletPositionView(snapshot){
  const unavailable=()=>({status:'unavailable'});
  if(snapshot?.coverage!=='complete'||!Array.isArray(snapshot.orders))return unavailable();
  const {finalized,referralCredit,orders}=snapshot;
  const overall=v2PositionView({finalized,referralCredit,order:null});
  if(overall.status==='unavailable')return unavailable();
  const seen=new Set(),positions=[];
  let remainingPrincipal=0n,remainingAgr=0n;
  for(const row of orders){
    const id=row?.id;
    if(typeof id!=='string'||!/^0x[0-9a-f]{64}$/i.test(id)||/^0x0{64}$/i.test(id))return unavailable();
    const key=id.toLowerCase();
    if(seen.has(key))return unavailable();
    seen.add(key);
    const {referral,...position}=v2PositionView({finalized,order:row,referralCredit:0n});
    if(position.status==='unavailable')return unavailable();
    remainingPrincipal+=position.remainingPrincipal;
    remainingAgr+=position.remainingAgr;
    positions.push({id:key,...position});
  }
  return {status:positions.length?'available':'no-position',positions,remainingPrincipal,remainingAgr,
    referral:overall.referral,withdrawal:{status:'not-quoted'}};
}
