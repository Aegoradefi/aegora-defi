import {bindIloPreview} from './ilo-preview.mjs';
import {bindPlan} from './principal.mjs?v=2';
import {sendStep,savedProof,clearProof} from './bundle.mjs';
import {polygon,polygonRoute,preferredNetwork,polygonSignup} from './polygon.mjs';
import {botHold,botPaused,orders,outputs,participationStatus,readAmount,referral,route,takeQuote} from './flow.mjs?v=status-recovery-2';

const $=id=>document.getElementById(id);
const wallet=window.AegoraAccount;
const url=new URL(location.href);
const language=['ko','zh','ja','fr','ru'].includes(url.searchParams.get('lang'))?url.searchParams.get('lang'):null;
const localPath=(path,hash)=>{
  const next=new URL(path,location.origin);
  if(language)next.searchParams.set('lang',language);
  if(hash)next.hash=hash;
  return next.pathname+next.search+next.hash;
};
const dashboardRoute=localPath('/dashboard/','one-touch');
const member=url.searchParams.get('mode')==='member';
const paymentNetwork=id=>id===137?polygonRoute:route;
const token=()=>selected===137?'USDC':'USDT';
const gasName=()=>selected===137?'POL':'BOT';
const fmt=(v,d=6)=>ethers.formatUnits(v,d).replace(/\.0$/,'');
const labels={join:'추천 가입',reset:'기존 USDT 승인 초기화',approve:'참여 금액만큼 USDT 승인',subscribe:'ILO 참여'};
const messages={
  budget:'남은 거래 수수료와 현재 예상 가스비를 낼 POL이 부족합니다. 대시보드에서 사전 점검을 다시 실행하세요.',
  rate:'POL 환산 시세가 만료됐습니다. 다시 확인하세요.',
  unsupported:'지갑의 Polygon 합산 결제 지원을 확인할 수 없습니다. 거래를 중단했습니다.',
  cancel:'결제를 취소했습니다. 이미 완료된 거래는 유지됩니다.',
  local:'이 네트워크에서 회원 등록을 확인하지 못했습니다. 가입한 네트워크를 선택해 주세요.',
  paused:botHold,
  invalid_ref:'추천인의 지갑 주소 또는 아고라 초대 링크를 확인해 주세요.',
  setup:'이 환경에서는 아직 POL 가입 설정이 완료되지 않았습니다. 운영자에게 설정 확인을 요청하세요.',
  invite:'등록된 추천 코드가 아닙니다. 추천인에게 새 링크를 요청하세요.',
  network:'초대 링크에 지정된 네트워크를 선택해 주세요.',
  polygon:'POL ILO 계약 상태가 변경됐습니다. 새로고침 후 다시 확인하세요.',
  signin:'서명한 지갑과 네트워크를 확인하고 다시 연결하세요.',
  original:member?'원래 참여한 지갑과 네트워크를 확인하세요.':'기존 추천인 코드로 다시 연결하세요. 가입 전 요청을 취소한 경우 이전 결제 요청이 만료된 후 추천인을 변경할 수 있습니다.',
  parent:'추천 계보와 가입비 주문을 확인하지 못했습니다. 기존 추천인과 가입 진행 상태를 확인해 주세요.',
  get gas(){return '가입에 필요한 '+gasName()+' 가스비가 부족합니다. 지갑 잔액을 확인하세요.';},
  closed:'현재 ILO에 참여할 수 없습니다. 모집 기간과 참여 한도를 확인하세요.',
  get amount(){return '참여 한도와 '+token()+' 잔액을 확인하세요.';},changed:member?'주문이 변경됐습니다. 참여 내역을 다시 확인하세요.':'진행 내역이 변경됐습니다. 같은 추천인 코드로 다시 확인하세요.',
  reverted:'원거래가 실패해 절차를 종료했습니다. 이 거래의 서비스 수수료는 없습니다.',
  transfer_failed:'원거래는 완료됐지만 수수료 이체가 실패했습니다. 추가 이체 없이 운영자 확인이 필요합니다.',
  interrupted:'원거래를 다시 보내지 마세요. 이어가기를 누르면 기존 거래와 건별 수수료를 먼저 확인합니다.',
  pending:'지갑에 처리 중인 거래가 있습니다. 확정된 뒤 다시 확인하세요.',
  recheck:'이전 거래가 취소되거나 실패했습니다. 지갑 거래 내역을 먼저 확인해 주세요.',
  evidence:'거래와 지급 내역을 대조하지 못했습니다. 다시 보내지 말고 지갑 거래 내역을 확인하세요.',
  unavailable:'계약 조회가 지연되고 있습니다. 잠시 뒤 같은 지갑으로 다시 확인하세요.'
};
let selected=137,current,busy=false,receipt,needsReferral;
const matchesWallet=state=>state && state.address===wallet.address && state.chainId===String(selected) && wallet.chainId===BigInt(selected);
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
function tabs(staking,moveFocus=false){
  if(busy)return;
  const activePanel=staking?'staking':'ilo';
  for(const panel of ['ilo','staking']){
    const active=panel===activePanel,tab=$('tab-'+panel);
    tab.tabIndex=active?0:-1;tab.setAttribute('aria-selected',String(active));$(panel).hidden=!active;
  }
  if(moveFocus)$('tab-'+activePanel).focus();
}
$('tab-ilo').onclick=()=>tabs(false);
$('return').onclick=()=>tabs(false,true);
$('tab-staking').onclick=()=>tabs(true);
document.querySelector('.tabs').onkeydown=ev=>{
  if(!busy && ['ArrowLeft','ArrowRight'].includes(ev.key)){
    ev.preventDefault();tabs($('staking').hidden,true);
  }
};
let clearPreview;
const showIloPreview=$('ilo-preview')?.querySelector && bindIloPreview($('ilo-preview'));
function network(chain){
  if(selected!==chain)clearPreview?.();
  selected=chain;
  $('principal-plan').hidden=chain!==137 || !!polygonRoute;
  showIloPreview?.(chain===137 && !polygonRoute);
  $('pol-ilo-link').hidden=chain!==137;
  $('bot').setAttribute('aria-pressed',String(chain===677));$('pol').setAttribute('aria-pressed',String(chain===137));
  const signup=chain===137 && !polygonRoute;
  if(!matchesWallet(needsReferral))needsReferral=null;
  const ask=!!needsReferral;
  const notice=chain===677 && botPaused()?botHold:signup && !ask?'신규 회원은 지갑을 확인해 가입을 진행하세요.':'';
  const signupLink=$('bot-signup');
  signupLink.hidden=chain!==677 || member;
  if(!signupLink.hidden){
    const next=new URL('/membership/?chain=677',location.origin);
    if(receipt?.chainId===677){
      next.searchParams.set('ref',receipt.ref);
      if(receipt.signature)next.searchParams.set('sig',receipt.signature);
    }
    signupLink.href=next.href;
  }
  $('availability').hidden=!notice;$('availability').textContent=notice;
  $('ref-fields').hidden=!ask;
  $('ref').disabled=busy || !ask;
  $('default-ref').hidden=chain!==137;
  $('sign').disabled=busy;
  $('sign').textContent=!ask?'지갑 확인 후 계속하기':signup?'추천인 확인 후 POL 가입으로 이동':'추천인 확인 후 서명';
  $('pol-note').hidden=!signup;$('sign-note').hidden=signup;
  if(!current){
    $('steps').children[1].textContent=member?'금액 선택':ask?'추천인 확인':'참여 정보';
    $('steps').children[2].textContent=signup?(ask?'가입 확인':'확인 완료'):'참여 완료';
    progress(ask?2:1);
  }
  if(member){
    $('intro').textContent=signup?'Polygon 신규 ILO는 POL 회원 납입·상환을 선택하세요.':'등록된 추천인으로 ILO에 참여하세요.';
    $('member-start').disabled=busy || chain!==137 || !polygonRoute;
  }
  $('stable-symbol').textContent=$('approval-symbol').textContent=token();
  $('pol-cost').hidden=chain!==137;
  $('legacy-cost').hidden=chain===137;
  $('reward-symbol').textContent=chain===137?'gsAGR':'AGR';
  $('reward-terms').textContent=chain===137?
    'Polygon의 USDR과 gsAGR은 BOT 토큰과 별개입니다. gsAGR은 양도할 수 없으며 AGR로 교환할 때 5%가 소각됩니다. USDR 자동 상환은 지원하지 않습니다.':
    'USDR과 AGR은 모두 지갑에 지급됩니다. 자동 스테이킹은 진행하지 않습니다.';
}
function selectNetwork(id){
  if(selected===id)return;
  status();
  // A manual switch cannot carry an invite or signature to a different chain.
  const next=new URL(url);
  if(receipt?.chainId!==id){
    for(const key of ['ref','recommId','sig'])next.searchParams.delete(key);
  }
  $('ref').value=receipt?.chainId===id?receipt.ref:'';
  next.searchParams.set('chain',String(id));
  history.replaceState(null,'',next);
  network(id);
}
$('bot').onclick=()=>selectNetwork(677);$('pol').onclick=()=>selectNetwork(137);
function reset(){
  current=null;needsReferral=null;
  $('signup').hidden=member;$('member-entry').hidden=!member;
  for(const id of ['participate','back','dashboard'])$(id).hidden=true;
  $('agree').checked=false;$('amount').value='';$('delivery').textContent='지갑으로 받을 예상 수량';
  $('confirm').hidden=false;showHash();status();progress(1);
  if(member)$('dashboard').hidden=false;
  network(selected);
}
$('back').onclick=()=>{reset();wallet.forgetConnection();};
$('paste').onclick=async()=>{
  try{$('ref').value=await navigator.clipboard.readText();$('ref').dispatchEvent(new Event('input'));}
  catch{$('ref').focus();status('입력칸을 길게 눌러 붙여넣어 주세요.');}
};
$('ref').oninput=()=>{status();receipt=null;};
$('default-ref').onclick=()=>{$('ref').value=polygon.root;$('ref').oninput();};
if($('principal-plan')?.querySelector){
  clearPreview=bindPlan($('principal-plan'));
  if(url.hash==='#principal-plan')$('principal-plan').open=true;
}
network(preferredNetwork(url));
if(member){
  $('signup').hidden=$('join-step').hidden=true;
  $('member-entry').hidden=$('dashboard').hidden=false;
  $('account-link').href=localPath('/dashboard/');$('account-link').textContent='대시보드';
  $('dashboard').href=dashboardRoute;
  const valid=url.searchParams.getAll('chain').length===1 && url.searchParams.get('chain')==='137' &&
    !['ref','recommId','sig'].some(key=>url.searchParams.has(key));
  if(!valid || !polygonRoute){
    $('member-start').disabled=true;
    if(valid && !polygonRoute)$('member-entry').hidden=true;
    status(selected===677?messages.paused:!valid?messages.signin:'신규 ILO는 위의 회원 납입·상환 화면에서 진행하세요.');
  }else $('member-start').onclick=startMember;
}else if(url.searchParams.has('ref')||url.searchParams.has('recommId')){
  try{
    receipt=referral(ethers,url.href,location.origin,selected);
    $('ref').value=receipt.ref;network(receipt.chainId);
  }catch{status(messages.invalid_ref,true);}
}
function showOutputs(n){
  const q=n && outputs(n,paymentNetwork(selected));
  $('usdr').textContent=q?fmt(q.usdr):'—';$('agr').textContent=q?fmt(q.gsAgr??q.agr,9):'—';
}
function quote(){
  if(!current?.view || current.complete)return;
  const v=current.view;
  let amount,warning='';
  const raw=$('amount').value.trim();
  try{
    // New manual amounts are whole units. A server-bound order may already
    // contain a fractional amount; resume it exactly, never round or replace it.
    if(!v.amount && !/^\d+$/.test(raw))throw Error('amount');
    const value=readAmount(raw);
    if(v.amount && value!==BigInt(v.amount))throw Error('changed');
    amount=value;
  }catch{
    if(v.amount)warning='기존 주문 금액이 변경되었습니다. 참여 내역을 다시 확인하세요.';
    else if(raw)warning='0보다 큰 정수 금액을 입력하세요 (소수점 제외).';
  }
  if(amount && (amount<BigInt(v.min)||amount>BigInt(v.max)))warning='참여 가능한 범위 안에서 선택하세요.';
  else if(amount && amount>BigInt(v.balance))warning='지갑의 '+token()+' 잔액이 부족합니다.';
  showOutputs(amount);
  $('go').disabled=busy || !amount || !!warning || !$('agree').checked;
  $('go').textContent=v.amount?'진행 상태 확인 후 이어가기':'금액 확인 후 ILO 참여';
  for(const btn of $('choices').children){
    btn.setAttribute('aria-pressed',String($('amount').value===btn.textContent));
    btn.disabled=busy || !!v.amount || readAmount(btn.textContent)>BigInt(v.max);
  }
  $('amount').readOnly=busy || !!v.amount;
  $('amount').setAttribute('aria-invalid',String(!!warning));
  $('choices').hidden=!!v.amount;
  if(!busy)status(warning,!!warning);
}
$('amount').oninput=$('agree').onchange=quote;
for(const btn of $('choices').children)btn.onclick=()=>{$('amount').value=btn.textContent;quote();};
function lock(on){
  busy=on;
  for(const id of ['bot','pol','back','paste','default-ref','tab-ilo','tab-staking','agree'])$(id).disabled=on;
  network(selected);quote();
}
function live(s){return current===s && wallet.address===s?.owner && wallet.chainId===BigInt(s.chainId) && selected===s.chainId;}
function check(s){if(!live(s))throw Error('signin');}
let accountRevision=0;
window.addEventListener('aegora:account',()=>{
  accountRevision++;
  if(current && !live(current)){reset();status(messages.signin,true);}
  else if(needsReferral && !matchesWallet(needsReferral))network(selected);
});
async function api(s,action){
  check(s);
  const res=await fetch('/api/one-touch',{method:'POST',credentials:'same-origin',cache:'no-store',
    headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(45000),
    body:JSON.stringify({action,chainId:s.chainId,sale:s.route.sale,owner:s.owner,amount:s.amount,
      atomic:s.chainId===137,proof:s.chainId===137?savedProof(s.owner):undefined,
      ...(member?{mode:'member',order:s.order}:{ref:s.ref,signature:s.signature})})});
  const data=await res.json();
  check(s);
  if(!res.ok)throw Error(data.error);
  if((s.chainId===137 || data.sale) && data.sale!==s.route.sale)throw Error('changed');
  if(member){
    if(data.member!==true || !ethers.isAddress(data.ref) || data.ref===s.owner ||
       typeof data.order!=='string' || !/^(0|[1-9]\d{0,77})$/.test(data.order) ||
       (s.order!=null && (s.order!==data.order || s.ref!==data.ref)) ||
       data.step==='join' || data.signature!=null)throw Error('changed');
    s.ref=data.ref;s.order=data.order;
  }
  return data;
}
function display(s,v){
  $('signup').hidden=$('member-entry').hidden=true;$('participate').hidden=false;
  $('wallet').textContent=gasName()+' · '+s.owner.slice(0,6)+'…'+s.owner.slice(-4);
  $('details').textContent=s.ref===ethers.ZeroAddress?'최상위 회원 · 추천인 없음':'추천인 '+s.ref;
  const draft=member?takeQuote(s.owner,s.route):'';
  if(v.completed){
    const q=outputs(BigInt(v.amount),s.route);
    if(q.usdr!==v.usdr||q.agr!==v.agr||q.gsAgr!==v.gsAgr)throw Error('evidence');
    s.complete=true;progress(3);
    $('choices').hidden=$('confirm').hidden=$('back').hidden=true;
    $('dashboard').hidden=false;$('amount').value=fmt(v.amount);$('amount').readOnly=true;
    $('limits').textContent='참여가 완료되었습니다.';$('delivery').textContent='지갑 지급 확인';
    showOutputs(BigInt(v.amount));showHash(v.hash);status();return;
  }
  s.view=v;s.signature=v.signature;$('steps').children[1].textContent='금액 선택';progress(2);
  $('back').hidden=false;
  $('limits').textContent='한도 '+fmt(v.min)+' – '+fmt(v.max)+' '+token()+' · 보유 '+fmt(v.balance)+' '+token();
  $('amount').value=v.amount?fmt(v.amount):draft;
}
// Resume only the matching transaction. Closing an unpaid dialog never
// authorizes another wallet request. The server independently checks the fee.
function settle(s,hash){
  check(s);showHash(hash);
  const dialog=$('fee-review');
  if(!dialog || dialog.open)throw Error('pending');
  return new Promise((resolve,reject)=>{
    let settled=false,failure;
    function onFee(ev){
      const d=ev.detail;
      if(d?.payer!==s.owner || d.chainId!==s.chainId || d.hash!==hash.toLowerCase())return;
      if(ev.type==='aegora:fee-failed')failure=d.failure;
      else settled=true;
    }
    window.addEventListener('aegora:fee-settled',onFee);
    window.addEventListener('aegora:fee-failed',onFee);
    dialog.addEventListener('close',()=>{
      window.removeEventListener('aegora:fee-settled',onFee);
      window.removeEventListener('aegora:fee-failed',onFee);
      if(failure)reject(Error(failure));
      else resolve(settled);
    },{once:true});
    window.AegoraGasFees.track(hash,s.owner,s.chainId);
  });
}
async function run(s,action){
  while(live(s)){
    status(member?'회원 정보와 ILO 계약을 확인하고 있습니다.':'가입 상태와 ILO 계약을 확인하고 있습니다.');
    let data;
    for(let attempt=0;;attempt++){
      try{data=await api(s,action);break;}
      catch(err){
        if(err.message!=='pending' || s.chainId!==137 || !savedProof(s.owner) || attempt>=6)throw err;
        await new Promise(r=>setTimeout(r,2000));
      }
    }
    if(s.chainId===137 && data.completed)clearProof(s.owner,data.hash);
    if(data.completed)return display(s,data);
    if(data.fee){
      if(s.chainId===137)throw Error('evidence');
      if(!await settle(s,data.fee))throw Error('pending');
      continue;
    }
    if(action==='review')return display(s,data);
    if(data.amount!==String(readAmount(s.amount)) || data.signature!==s.signature || data.order!==(member?s.order:'0') ||
       !Object.hasOwn(labels,data.step))throw Error('changed');
    if(s.chainId===137){
      if(!Array.isArray(data.charge?.steps) || !Array.isArray(data.charge.ids))throw Error('changed');
      s.view.amount=data.amount;
      status('일괄 결제 전 잔액과 수수료를 확인하고 있습니다.');
      const hash=await sendStep(ethers,wallet.provider,{...s,order:data.order,amount:data.amount},
        data.step,data.charge,()=>live(s),view=>window.confirm([
          'Polygon 원터치 · '+fmt(data.amount)+' USDC',
          view.steps.map(k=>labels[k].replace('USDT','USDC')).join(' → '),
          '예상 수령 '+fmt(view.expected.usdr)+' USDR + '+fmt(view.expected.gsAgr,9)+' gsAGR',
          '수수료 $0.50 × '+view.steps.length+'건 = $'+(view.steps.length/2).toFixed(2)+' ('+ethers.formatEther(view.fees)+' POL)',
          '네트워크 가스비는 별도입니다. 지갑에서 전체 거래와 비용을 확인하세요.'
        ].join('\n')));
      check(s);showHash(hash);
      status('일괄 결제의 확정과 지급 내역을 확인합니다. 다시 결제하지 마세요.');
      action='review';
      continue;
    }
    const tx=orders(ethers,s.route).transaction({...s,order:data.order,amount:data.amount},data.step);
    tx.nonce=ethers.toQuantity(BigInt(data.nonce));
    if(data.step!=='join')s.view.amount=data.amount;
    const provider=wallet.provider;
    status(labels[data.step].replace('USDT',token())+' · 지갑에서 거래를 확인해 주세요.');
    await provider.request({method:'eth_estimateGas',params:[tx]});
    check(s);
    const hash=await provider.request({method:'eth_sendTransaction',params:[tx]});
    if(!ethers.isHexString(hash,32))throw Error('pending');
    s.view.amount=data.amount;
    check(s);
    status(labels[data.step].replace('USDT',token())+' 거래 확정과 수수료 정산을 기다리고 있습니다.');
    if(!await settle(s,hash)){
      throw Error('interrupted');
    }
  }
}
function handle(error){
  if(error.message==='member'){location.replace(dashboardRoute);return;}
  if(error.message==='signin'){reset();wallet.forgetConnection();}
  if(error.message==='참여 네트워크를 확인해 주세요.'){
    status('지갑 연결 상태를 확인 중입니다. 잠시 후 선택한 네트워크로 다시 연결해 주세요.',true);return;
  }
  const cancelled=Number(error.code)===4001 || error.code==='ACTION_REJECTED';
  status(messages[error.message] || (cancelled?'지갑 요청을 취소했습니다. 완료된 거래는 유지됩니다.':
    '진행을 멈췄습니다. 지갑의 거래 내역과 '+gasName()+' 가스비 잔액을 확인한 뒤 다시 시도하세요.'),true);
}
async function startMember(){
  if(busy || !member || selected!==137 || !polygonRoute)return;
  lock(true);let failure;
  try{
    await wallet.switchNetwork(137n);
    if(!wallet.address || wallet.chainId!==137n)throw Error('signin');
    current={owner:wallet.address,chainId:137,route:polygonRoute};
    await run(current,'review');
  }catch(e){failure=e;}
  finally{lock(false);if(failure)handle(failure);}
}
$('signup').onsubmit=async ev=>{
  ev.preventDefault();if(busy || member)return;
  lock(true);let failure;
  try{
    status('지갑과 가입 상태를 확인하고 있습니다.');
    const id=selected;
    await wallet.switchNetwork(BigInt(id));
    // A disconnect and reconnect can end at the same address and chain.
    const revision=accountRevision;
    const isCurrent=()=>revision===accountRevision;
    let state;
    try{state=await participationStatus(wallet,id,fetch,isCurrent);}
    catch(error){if(isCurrent())throw error;}
    if(!isCurrent()){
      // A late authentication error must not clear the new connection.
      status('지갑 연결이 변경됐습니다. 현재 지갑으로 가입 상태를 다시 확인하세요.',true);
      return;
    }
    if(!matchesWallet(state))throw Error('signin');
    // A link is only a suggestion for a wallet that still needs to join.
    if(state.joined){needsReferral=null;location.replace(dashboardRoute);return;}
    if(id===677 && botPaused()){status('BOT 신규 납입은 중단되어 있습니다. 가입은 BOT 회원 가입하기에서 진행하세요.');return;}
    const confirmed=matchesWallet(needsReferral);
    needsReferral=state;
    if(!confirmed && !(receipt?.chainId===id && id===137 && !polygonRoute)){
      status();return;
    }
    let invite;
    try{invite=receipt?.chainId===id?receipt:referral(ethers,$('ref').value,location.origin,selected);}catch{throw Error('invalid_ref');}
    if(invite.chainId!==selected)throw Error('network');
    if(selected===137 && !polygonRoute){
      status('Polygon 추천인 등록을 확인하고 있습니다.');
      let next,lookupError;
      try{next=await polygonSignup(ethers,invite);}
      catch(err){lookupError=['invite','setup'].includes(err?.message)?err.message:'unavailable';}
      // An account event can retire this check even if the same address reconnects.
      if(needsReferral!==state || !matchesWallet(state)){
        status(messages.signin,true);
        return;
      }
      if(lookupError)throw Error(lookupError);
      location.assign(localPath(next));
      return;
    }
    if(selected!==137 && !window.AegoraGasFees)throw Error('unavailable');
    status('TokenPocket에서 추천인과 연결 지갑을 확인하고 서명하세요.');
    await wallet.switchNetwork(BigInt(invite.chainId),invite.ref,invite.signature);
    if(!matchesWallet(state))throw Error('signin');
    current={...invite,owner:wallet.address,route:paymentNetwork(invite.chainId)};
    await run(current,'review');
  }catch(e){failure=e;}
  finally{lock(false);if(failure)handle(failure);}
};
$('participate').onsubmit=async ev=>{
  ev.preventDefault();
  if(busy || !$('agree').checked || !current?.view || current.complete)return;
  quote(); // The input may have changed without an input event.
  if($('go').disabled)return;
  current.amount=$('amount').value;lock(true);
  let failure;
  try{await run(current,'next');}
  catch(e){failure=e;}
  finally{lock(false);if(failure)handle(failure);}
};
