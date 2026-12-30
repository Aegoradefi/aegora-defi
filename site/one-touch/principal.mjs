// Read-only V2 projections. Never substitute these for V1 receipt verification.
import {readAmount} from './flow.mjs?v=2';

export function principal(paid){
  if(typeof paid!=='bigint'||paid<=0n)throw Error('amount');
  const operating=paid*70n/100n;
  return {initial:paid,usdr:paid,agr:paid*1000n,operating,reserve:paid-operating};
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
// Manual preview deposits use whole USDC; accounting and verified snapshots
// retain their original precision.
function readPlanPaid(value){
  const raw=String(value).trim();
  if(!/^[1-9]\d*$/.test(raw))throw Error('amount');
  const paid=readAmount(raw);
  if(paid<100000000n||paid>50000000000n)throw Error('amount');
  return paid;
}
export function bindPlan(box){
  const get=k=>box.querySelector('[data-plan="'+k+'"]');
  const show=(key,v,symbol='USDC',d=6)=>{get(key).textContent=format(v,d)+' '+symbol;};
  const checkbox=get('consent'),review=get('review'),receipt=get('receipt');
  let accepted=null;
  function clear(){
    accepted=null;checkbox.checked=false;review.disabled=true;
    receipt.hidden=true;receipt.textContent='';
  }
  function update(ev){
    if(!ev || ev.target===get('paid'))clear();
    if(ev?.target===checkbox){
      const enabled=checkbox.checked;
      clear();
      checkbox.checked=enabled;
    }
    get('figures').hidden=true;get('invalid').hidden=false;
    let paid;
    try{paid=readPlanPaid(get('paid').value);}catch{
      get('paid').setAttribute('aria-invalid','true');
      clear();return;
    }
    get('paid').setAttribute('aria-invalid','false');
    if(accepted!==null && accepted!==paid)clear();
    const p=principal(paid);
    if(ev?.target===checkbox && checkbox.checked){
      accepted=paid;review.disabled=false;
    }
    get('invalid').hidden=true;get('figures').hidden=false;
    show('principal',p.usdr,'USDR');show('agr',p.agr,'AGR',9);
    for(const k of ['initial','operating','reserve'])show(k,p[k]);
    const percent=BigInt(get('share').value),gross=p.usdr*percent/100n;
    const burn=proportionalBurn(p,0n,gross);
    get('ratio').textContent=percent+'%';
    show('gross',gross,'USDR');show('burn',burn,'AGR',9);
    show('remaining',p.agr-burn,'AGR',9);
    get('results').hidden=true;get('income-error').hidden=false;
    const raw=get('income').value.trim();
    let available;
    try{available=/^0(?:\.0{1,6})?$/.test(raw)?0n:readAmount(raw);}catch{return;}
    const {fixed,variable,balance}=earnings(p,BigInt(get('epochs').value),BigInt(get('match').value),available);
    get('income-error').hidden=true;get('results').hidden=false;
    show('fixed',fixed,'USDR');show('variable',variable,'USDR');
    get('coverage').textContent=balance<0n?'부족액':'잔여액';
    show('balance',balance<0n?-balance:balance);
    get('balance').classList.toggle('negative',balance<0n);
    show('reinvest',(fixed+variable)*BigInt(get('reinvest-rate').value)/100n,'USDR');
  }
  review.onclick=()=>{
    if(!checkbox.checked || accepted===null || get('figures').hidden)return clear();
    try{if(readPlanPaid(get('paid').value)!==accepted)return update();}catch{return update();}
    const q=principal(accepted);
    receipt.textContent='체험 결과 · '+format(accepted)+' USDC 납입 시 '+format(q.agr,9)+' AGR 자동 스테이킹. 모집 정산·DAO 안건 실행 후 금고 '+format(q.reserve)+' USDC, 외부 운용 '+format(q.operating)+' USDC. 실제 거래는 발생하지 않았습니다.';
    receipt.hidden=false;
  };
  window.addEventListener('aegora:account',clear);
  window.addEventListener('pageshow',clear);
  box.addEventListener('input',update);
  box.addEventListener('change',update);
  update();
  return clear;
}

// V2 only. The release must independently verify the DAO, contract and signed
// session before supplying a live snapshot. The calculator never calls this.
export function bindStakeOrder(e,form,snapshot){
  const terms=form.querySelector('[data-stake-terms]');
  const control=form.querySelector('[data-stake-consent]');
  const summary=form.querySelector('[data-stake-summary]');
  const button=form.querySelector('[data-stake-prepare]');
  const abi=new e.Interface(['function subscribeAndStake(bytes32,uint256,bytes32,bool)']);
  let accepted='';
  function current(){
    const q=snapshot();
    if(!q || q.chainId!==137 || q.version!==2 || typeof q.paid!=='bigint' ||
        q.paid<100000000n || q.paid>50000000000n ||
        typeof q.cap!=='bigint' || q.cap<principal(q.paid).operating ||
        !Number.isSafeInteger(q.deadline) || q.deadline<=Date.now()/1000 ||
        ![q.sale,q.owner,q.target].every(a=>e.isAddress(a)&&a.toLowerCase()!==e.ZeroAddress) ||
        q.target.toLowerCase()===q.sale.toLowerCase() ||
        !e.isHexString(q.id,32) || q.id===e.ZeroHash ||
        typeof q.terms!=='string'||!q.terms.trim())throw Error('proposal');
    const digest=e.keccak256(e.AbiCoder.defaultAbiCoder().encode(
      ['uint256','address','address','uint256','address','bytes32','uint256','uint256'],
      [137,q.sale,'0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359',7000,q.target,e.id(q.terms),q.cap,q.deadline]));
    if(digest!==q.proposal)throw Error('proposal');
    const data=abi.encodeFunctionData('subscribeAndStake',[q.id,q.paid,digest,true]);
    const key=[q.owner,q.sale,data].join('/');
    return {q,key,data};
  }
  function clear(){
    accepted='';control.checked=false;button.disabled=true;
  }
  let displayed='';
  function refresh(){
    clear();terms.checked=false;displayed='';control.disabled=true;summary.textContent='운용 안건과 지갑을 다시 확인하세요.';
    try{
      const {q,key}=current(),p=principal(q.paid);
      displayed=key;
      summary.textContent=[
        '납입 '+format(q.paid)+' USDC · 자동 스테이킹 '+format(p.agr,9)+' AGR',
        '모집 정산·DAO 안건 실행 후 금고 '+format(p.reserve)+' USDC · 외부 '+format(p.operating)+' USDC',
        '운용처 '+q.target, '안건 한도 '+format(q.cap)+' USDC · 집행 기한 '+new Date(q.deadline*1000).toISOString(),q.terms
      ].join('\n');
      control.disabled=false;
    }catch{clear();}
  }
  terms.onchange=()=>{button.disabled=!terms.checked || !accepted || !control.checked;};
  control.onchange=()=>{
    if(!control.checked || control.disabled)return clear();
    try{
      const {key}=current();
      if(key!==displayed)return refresh();
      accepted=key;button.disabled=!terms.checked;
    }catch{refresh();}
  };
  function prepare(){
    try{
      const {q,key,data}=current();
      if(!terms.checked || !control.checked || control.disabled || !accepted || accepted!==key)throw Error('consent');
      return {from:q.owner,to:q.sale,data,value:'0x0'};
    }finally{refresh();}
  }
  refresh();
  return {refresh,prepare};
}

// Attach only to the V2 form with a verified snapshot provider. Submission
// hands the exact call to the release's transaction reviewer, never to V1.
export function mountStakeOrder(e,form,snapshot,review){
  const gate=bindStakeOrder(e,form,snapshot);
  const events=form.ownerDocument.defaultView;
  for(const name of ['aegora:account','pageshow'])events.addEventListener(name,gate.refresh);
  form.onsubmit=event=>{
    event.preventDefault();
    let tx;
    try{tx=gate.prepare();}catch{return;}
    review(tx);
  };
  form.hidden=false;
  return {refresh:gate.refresh,close(){
    for(const name of ['aegora:account','pageshow'])events.removeEventListener(name,gate.refresh);
    form.onsubmit=null;form.hidden=true;gate.refresh();
  }};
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
