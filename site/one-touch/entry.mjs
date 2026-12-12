import {route,orders,outputs,readAmount,referral} from './flow.mjs';

const $=id=>document.getElementById(id);
const wallet=window.AegoraAccount;
const receipts=route.receiptVersion===1;
if(receipts){
  $('reward-label').textContent='gsAGR';
  $('reward-terms').textContent='USDT 승인 후 ILO 납입이 확정되면 USDR과 gsAGR이 함께 지급됩니다. gsAGR은 양도할 수 없으며 AGR로 교환할 때 5%가 소각됩니다. 신규 토큰은 기존 토큰과 주소가 다릅니다. USDR의 USDT 자동 상환은 지원하지 않습니다.';
}
const {transaction}=orders(ethers);
const fmt=(v,d=6)=>ethers.formatUnits(v,d).replace(/\.0$/,'');
const labels={join:'추천 가입',reset:'기존 USDT 승인 초기화',approve:'참여 금액만큼 USDT 승인',subscribe:'ILO 참여'};
const messages={
  invalid_ref:'추천인의 지갑 주소 또는 아고라 초대 링크를 확인해 주세요.',
  invite:'등록된 추천 코드가 아닙니다. 추천인에게 새 링크를 요청하세요.',
  polygon:'POL 초대 링크는 BOT에서 사용할 수 없습니다. POL ILO는 준비 중입니다.',
  signin:'서명한 지갑과 네트워크를 확인하고 다시 연결하세요.',
  original:'기존 추천인 코드로 다시 연결하세요. 가입 전 요청을 취소한 경우 2분 후 추천인을 변경할 수 있습니다.',
  parent:'추천 계보와 가입비 주문을 확인하지 못했습니다. 기존 추천인과 가입 진행 상태를 확인해 주세요.',
  gas:'가입에 필요한 BOT 가스비가 부족합니다. 지갑 잔액을 확인하세요.',
  closed:'현재 ILO에 참여할 수 없습니다. 모집 기간과 참여 한도를 확인하세요.',
  amount:'참여 한도와 USDT 잔액을 확인하세요.',changed:'진행 내역이 변경됐습니다. 같은 추천인 코드로 다시 확인하세요.',
  interrupted:'원거래를 다시 보내지 마세요. 이어가기를 누르면 기존 거래와 건별 수수료를 먼저 확인합니다.',
  pending:'지갑에 처리 중인 거래가 있습니다. 확정된 뒤 다시 확인하세요.',
  recheck:'이전 거래가 취소되거나 실패했습니다. 지갑 거래 내역을 먼저 확인해 주세요.',
  evidence:'거래와 지급 내역을 대조하지 못했습니다. 다시 보내지 말고 지갑 거래 내역을 확인하세요.',
  unavailable:'계약 조회가 지연되고 있습니다. 잠시 뒤 같은 지갑으로 다시 확인하세요.'
};
let selected=677,current,busy=false,receipt;
function status(message='',problem=false){
  $('status').hidden=!message;$('status').textContent=message;$('status').classList.toggle('problem',problem);
}
function showHash(hash){
  $('hash').hidden=!hash;$('hash').textContent=hash?'거래 해시 '+hash:'';
}
function progress(n){
  [...$('steps').children].forEach((li,i)=>{
    li.classList.toggle('done',i<n-1);
    if(i===n-1)li.setAttribute('aria-current','step');else li.removeAttribute('aria-current');
  });
}
function tabs(staking){
  if(busy)return;
  for(const panel of ['ilo','staking']){
    const active=(panel==='staking')===staking,tab=$('tab-'+panel);
    tab.tabIndex=active?0:-1;tab.setAttribute('aria-selected',String(active));$(panel).hidden=!active;
  }
}
$('tab-ilo').onclick=$('return').onclick=()=>tabs(false);
$('tab-staking').onclick=()=>tabs(true);
document.querySelector('.tabs').onkeydown=ev=>{
  if(!busy && ['ArrowLeft','ArrowRight'].includes(ev.key)){
    ev.preventDefault();tabs($('staking').hidden);
    document.querySelector('.tabs [aria-selected=true]').focus();
  }
};
function network(chain){
  selected=chain;
  $('bot').setAttribute('aria-pressed',String(chain===677));$('pol').setAttribute('aria-pressed',String(chain===137));
  $('sign').disabled=busy || chain!==677;$('sign').textContent=chain===677?'확인하고 지갑 서명':'POL ILO 준비 중';
  $('pol-note').hidden=chain!==137;$('sign-note').hidden=chain===137;
}
$('bot').onclick=()=>network(677);$('pol').onclick=()=>network(137);
function reset(){
  current=null;receipt=null;
  $('signup').hidden=false;
  for(const id of ['participate','existing','back','dashboard'])$(id).hidden=true;
  $('agree').checked=false;$('amount').value='';$('delivery').textContent='지갑으로 받을 예상 수량';
  $('confirm').hidden=false;showHash();status();progress(1);
}
$('back').onclick=()=>{reset();wallet.forgetConnection();};
$('paste').onclick=async()=>{
  try{$('ref').value=await navigator.clipboard.readText();$('ref').dispatchEvent(new Event('input'));}
  catch{$('ref').focus();status('입력칸을 길게 눌러 붙여넣어 주세요.');}
};
$('ref').oninput=()=>{
  status();receipt=null;
  try{network(referral(ethers,$('ref').value,location.origin,selected).chainId);}catch{}
};
const url=new URL(location.href);
network(url.searchParams.get('chain')==='137'?137:677);
if(url.searchParams.has('ref')||url.searchParams.has('recommId')){
  try{
    receipt=referral(ethers,url.href,location.origin,selected);
    $('ref').value=receipt.ref;network(receipt.chainId);
  }catch{status(messages.invalid_ref,true);}
}
function showOutputs(n){
  const q=n && outputs(n);
  $('usdr').textContent=q?fmt(q.usdr):'—';$('agr').textContent=q?fmt(q.gsAgr??q.agr,9):'—';
}
function quote(){
  if(!current?.view || current.complete)return;
  const v=current.view;
  let amount,warning='';
  try{amount=readAmount($('amount').value);}catch{if($('amount').value)warning='소수점 여섯 자리 이내로 금액을 입력하세요.';}
  if(amount && (amount<BigInt(v.min)||amount>BigInt(v.max)))warning='참여 가능한 범위 안에서 선택하세요.';
  else if(amount && amount>BigInt(v.balance))warning='지갑의 USDT 잔액이 부족합니다.';
  showOutputs(amount);
  $('go').disabled=busy || !amount || !!warning || !$('agree').checked;
  $('go').textContent=v.amount?'진행 상태 확인 후 이어가기':'금액 확인 후 ILO 참여';
  for(const btn of $('choices').children){
    btn.setAttribute('aria-pressed',String($('amount').value===btn.textContent));
    btn.disabled=busy || !!v.amount || readAmount(btn.textContent)>BigInt(v.max);
  }
  $('amount').readOnly=busy || !!v.amount;
  $('choices').hidden=!!v.amount;
  if(!busy)status(warning,!!warning);
}
$('amount').oninput=$('agree').onchange=quote;
for(const btn of $('choices').children)btn.onclick=()=>{$('amount').value=btn.textContent;quote();};
function lock(on){
  busy=on;
  for(const id of ['bot','pol','back','paste','ref','tab-ilo','tab-staking','agree'])$(id).disabled=on;
  network(selected);quote();
}
function live(s){return current===s && wallet.address===s?.owner && wallet.chainId===677n;}
function check(s){if(!live(s))throw Error('signin');}
window.addEventListener('aegora:account',()=>{if(current && !live(current)){reset();status(messages.signin,true);}});
async function api(s,action){
  check(s);
  const res=await fetch('/api/one-touch',{method:'POST',credentials:'same-origin',cache:'no-store',
    headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(45000),
    body:JSON.stringify({action,sale:route.sale,chainId:677,owner:s.owner,ref:s.ref,signature:s.signature,amount:s.amount})});
  const data=await res.json();
  check(s);
  if(!res.ok)throw Error(data.error);
  if((receipts || data.sale) && data.sale!==route.sale)throw Error('changed');
  return data;
}
function display(s,v){
  $('signup').hidden=true;$('participate').hidden=false;
  $('wallet').textContent='BOT · '+s.owner.slice(0,6)+'…'+s.owner.slice(-4);
  $('details').textContent='추천인 '+s.ref;
  if(v.completed){
    const q=outputs(BigInt(v.amount));
    if(q.usdr!==v.usdr || q.agr!==v.agr || q.gsAgr!==v.gsAgr)throw Error('evidence');
    s.complete=true;progress(3);
    $('choices').hidden=$('confirm').hidden=$('back').hidden=true;
    $('dashboard').hidden=false;$('amount').value=fmt(v.amount);$('amount').readOnly=true;
    $('limits').textContent='참여가 완료되었습니다.';$('delivery').textContent='지갑 지급 확인';
    showOutputs(BigInt(v.amount));showHash(v.hash);status();return;
  }
  s.view=v;s.signature=v.signature;progress(2);
  $('back').hidden=false;
  $('limits').textContent='한도 '+fmt(v.min)+' – '+fmt(v.max)+' USDT · 보유 '+fmt(v.balance)+' USDT';
  $('amount').value=v.amount?fmt(v.amount):'';
}
// Resume only the matching transaction. Closing an unpaid dialog never
// authorizes another wallet request. The server independently checks the fee.
function settle(s,hash){
  check(s);showHash(hash);
  const dialog=$('fee-review');
  if(!dialog || dialog.open)throw Error('pending');
  return new Promise(resolve=>{
    let settled=false;
    function onFee(ev){
      const d=ev.detail;
      if(d?.payer===s.owner && d.chainId===677 && d.hash===hash.toLowerCase())settled=true;
    }
    window.addEventListener('aegora:fee-settled',onFee);
    dialog.addEventListener('close',()=>{
      window.removeEventListener('aegora:fee-settled',onFee);
      resolve(settled);
    },{once:true});
    window.AegoraGasFees.track(hash,s.owner,677);
  });
}
async function run(s,action){
  while(live(s)){
    status('가입 상태와 ILO 계약을 확인하고 있습니다.');
    const data=await api(s,action);
    if(data.completed)return display(s,data);
    if(data.fee){
      if(!await settle(s,data.fee))throw Error('pending');
      continue;
    }
    if(action==='review')return display(s,data);
    if(data.amount!==String(readAmount(s.amount)) || data.signature!==s.signature || data.order!=='0' ||
       !Object.hasOwn(labels,data.step))throw Error('changed');
    const tx=transaction({...s,order:data.order,amount:data.amount},data.step);
    tx.nonce=ethers.toQuantity(BigInt(data.nonce));
    if(data.step!=='join')s.view.amount=data.amount;
    const provider=wallet.provider;
    status(labels[data.step]+' · 지갑에서 거래를 확인해 주세요.');
    await provider.request({method:'eth_estimateGas',params:[tx]});
    check(s);
    const hash=await provider.request({method:'eth_sendTransaction',params:[tx]});
    if(!ethers.isHexString(hash,32))throw Error('pending');
    s.view.amount=data.amount;
    check(s);
    status(labels[data.step]+' 거래 확정과 수수료 정산을 기다리고 있습니다.');
    if(!await settle(s,hash)){
      throw Error('interrupted');
    }
  }
}
function handle(error){
  if(error.message==='member'){
    $('signup').hidden=$('participate').hidden=true;
    $('dashboard').hidden=$('existing').hidden=$('back').hidden=false;
    status();return;
  }
  if(error.message==='signin'){reset();wallet.forgetConnection();}
  const cancelled=Number(error.code)===4001 || error.code==='ACTION_REJECTED';
  status(messages[error.message] || (cancelled?'지갑 요청을 취소했습니다. 완료된 거래는 유지됩니다.':
    '진행을 멈췄습니다. 지갑의 거래 내역과 BOT 가스비 잔액을 확인한 뒤 다시 시도하세요.'),true);
}
$('signup').onsubmit=async ev=>{
  ev.preventDefault();if(busy || selected!==677)return;
  lock(true);let failure;
  try{
    let invite;
    try{invite=receipt || referral(ethers,$('ref').value,location.origin,selected);}catch{throw Error('invalid_ref');}
    if(invite.chainId!==677)throw Error('polygon');
    if(!window.AegoraGasFees)throw Error('unavailable');
    status('TokenPocket에서 추천인과 연결 지갑을 확인하고 서명하세요.');
    await wallet.switchNetwork(677n,invite.ref,invite.signature);
    if(!wallet.address || wallet.chainId!==677n)throw Error('signin');
    current={...invite,owner:wallet.address};
    await run(current,'review');
  }catch(e){failure=e;}
  finally{lock(false);if(failure)handle(failure);}
};
$('participate').onsubmit=async ev=>{
  ev.preventDefault();
  if(busy || $('go').disabled || !$('agree').checked || !current?.view || current.complete)return;
  current.amount=$('amount').value;lock(true);
  let failure;
  try{await run(current,'next');}
  catch(e){failure=e;}
  finally{lock(false);if(failure)handle(failure);}
};
