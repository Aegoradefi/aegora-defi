import {readAmount} from './flow.mjs?v=2';
import {createV2Chain,exitQuote} from './v2-chain.mjs';

const isId=v=>typeof v==='string' && /^0x[0-9a-f]{64}$/i.test(v) && BigInt(v)!==0n;
const labels={reset:'기존 USDC 승인 취소',approve:'USDC 금액 승인',subscribe:'일반 납입',withdraw:'출금'};
const errors={
  amount:'표시된 한도 안에서 소수점 여섯 자리까지 입력해 주세요.',
  whole:'신규 납입 금액은 소수점 없이 0보다 큰 정수로 입력해 주세요.',
  balance:'지갑 잔액이 부족합니다.',order:'이 지갑의 납입 주문 ID를 확인해 주세요.',
  closed:'신규 납입을 받을 수 없습니다.',limit:'오늘 이 주문에서 출금 가능한 수량을 확인해 주세요.',
  storage:'거래 기록을 안전하게 저장할 수 없습니다. 이 브라우저에서는 조회만 가능합니다.',
  pending:'처리 중인 거래가 있습니다. 새로 보내지 말고 기존 거래를 조회하세요.',
  mismatch:'주문과 일치하는 거래를 확인하지 못했습니다. 지갑의 거래 내역을 확인하세요.',
  stale:'거래 조건이 변경되었습니다. 새로고침 후 다시 확인하세요.',
  fee_review:'수수료 확인이 완료되지 않아 지갑에 요청하지 않았습니다. 수수료 안내를 확인한 뒤 거래를 다시 검토해 주세요.',
  cancel:'지갑에서 요청을 거절했습니다. 이전에 확정된 거래는 유지됩니다.',
  reverted:'거래 실패가 확인됐습니다. 잔액과 한도를 다시 확인하세요.',
  wallet:'연결한 지갑과 Polygon 네트워크를 다시 확인하세요.'
};
const message=err=>errors[err?.message]||'상태를 확인할 수 없습니다. 지갑 내역을 확인한 후 새로고침하세요.';
const closedMessages={
  'not-started':'모집이 아직 시작되지 않았습니다. 개시 후 새로고침하여 확인하세요.',
  'not-started-expired':'모집이 시작되지 않은 채 종료 시각에 도달했습니다. 신규 납입은 불가능합니다.',
  paused:'신규 납입이 일시 중지되었습니다. 재개 후 새로고침하여 확인하세요.',
  capacity:'모집 잔여 한도가 최소 납입액보다 적어 신규 납입이 종료되었습니다. 정산 완료 전에는 출금할 수 없습니다.',
  deadline:'모집 종료 시각 기준으로 신규 납입을 중단했습니다. 정산 완료 전에는 출금할 수 없습니다.',
  finalized:'모집 정산이 완료되어 신규 납입은 종료되었습니다. 주문 조회 · 출금에서 기존 주문을 확인하세요.'
};
const isRejectionCode=code=>code===4001 || code==='4001' || code==='ACTION_REJECTED';

function walletRejected(err){
  const code=err?.code;
  if(isRejectionCode(code))return true;
  // A timeout or other specific outer error is still an uncertain submission.
  if(code!=null && code!=='UNKNOWN_ERROR')return false;
  return isRejectionCode(err?.info?.error?.code ?? err?.error?.code ?? err?.data?.originalError?.code);
}

// New manual deposits use whole USDC. Do not change an existing fractional
// draft, withdrawal quantity, or receipt amount into a rounded transaction.
function readV2Amount(raw,id,exit,draft){
  if(exit || /^\d+$/.test(String(raw).trim()))return readAmount(raw);
  let paid;
  try{paid=readAmount(raw);}catch{throw Error('whole');}
  if(draft?.id===id && draft.paid===String(paid) && paid%1000000n!==0n)return paid;
  throw Error('whole');
}

// The wallet can only perform one explicitly reviewed step at a time.
export function v2Quote(s,id,raw,exit=false,draft){
  if(!s?.member || !isId(id))throw Error('order');
  // Only legacy DAO-mode contracts permitted fractional principal. A stored
  // draft cannot override the custody-only contract's whole-USDC rule.
  const paid=readV2Amount(raw,id,exit,s.custody?undefined:draft);
  if(exit){
    const p=s.position;
    if(!s.finalized || p?.id!==id || paid>p.limit || paid>s.usdrBalance || paid>p.remaining)throw Error('limit');
    const out=exitQuote(p,paid);
    if(!out)throw Error('amount');
    if(out.burn>s.agrBalance)throw Error('balance');
    return {id,step:'withdraw',paid,amount:paid,...out};
  }
  if(!s.ready || s.paused || s.finalized)throw Error('closed');
  if(s.position)throw Error('order');
  if(paid<s.min || paid+s.contributed>s.max || paid+s.raised>s.cap)throw Error('amount');
  if(paid>s.balance)throw Error('balance');
  const step=s.allowance===paid?'subscribe':s.allowance===0n?'approve':'reset';
  return {id,step,paid,amount:step==='reset'?0n:paid,fee:0n,net:0n,burn:0n};
}

// One durable intent per Polygon wallet and pinned sale. Never expire an
// uncertain broadcast. A separate tab must refresh even after confirmation.
export function v2Journal({owner,sale,store,locks,provider,chain,fees}){
  const key='aegora.v2.137.'+sale.toLowerCase()+'.'+owner.toLowerCase();
  function read(){
    try{
      const serialized=store.getItem(key);
      if(serialized===null)return {rev:0,orders:[]};
      const r=JSON.parse(serialized);
      if(!Number.isSafeInteger(r.rev)||r.rev<1||!r.orders.every(isId)||
        (r.draft&&!isId(r.draft.id)) || (r.pending&&(!isId(r.pending.id) ||
         !Object.hasOwn(labels,r.pending.step) || (r.pending.hash&&!isId(r.pending.hash)))))throw Error();
      return r;
    }catch{throw Error('storage');}
  }
  function save(r){
    if(read().rev!==r.rev)throw Error('stale');
    const raw=JSON.stringify({...r,rev:r.rev+1},(_,v)=>typeof v==='bigint'?String(v):v);
    try{
      store.setItem(key,raw);
      if(store.getItem(key)!==raw)throw Error();
    }catch{throw Error('storage');}
    r.rev++;
  }
  const writable=Boolean(store&&locks?.request);
  function locked(fn){
    if(!writable)throw Error('storage');
    return locks.request(key,{ifAvailable:true},lock=>{
      if(!lock)throw Error('pending');
      return fn(read());
    });
  }
  function submit(q,rev,current){
    return locked(async r=>{
      if(r.pending)throw Error('pending');
      if(rev!==r.rev || !current())throw Error('stale');
      if(fees && !fees.consent())throw Error('fee_review');
      const plan=await chain.prepare(q);
      if(q.step==='withdraw' && (plan.gross!==q.amount || plan.net!==q.net ||
        plan.fee!==q.fee || plan.burn!==q.burn))throw Error('stale');
      const [block,network,accounts]=await Promise.all(['eth_blockNumber','eth_chainId','eth_accounts']
        .map(method=>provider.request({method})));
      if(BigInt(network)!==137n || accounts[0]?.toLowerCase()!==owner.toLowerCase())throw Error('wallet');
      if(!current() || !/^0x[1-9a-f][0-9a-f]*$/i.test(block))throw Error('stale');
      r.pending={...q,after:BigInt(block),hash:null};
      if(q.step!=='withdraw')r.draft={id:q.id,paid:q.paid};
      save(r); // must be durable BEFORE the wallet prompt, including on page unload
      let hash;
      try{hash=await provider.request({method:'eth_sendTransaction',params:[plan.tx]});}
      catch(err){
        if(walletRejected(err)){
          delete r.pending;save(r);throw Error('cancel');
        }
        throw Error('pending');
      }
      if(!isId(hash))throw Error('pending');
      r.pending.hash=hash;save(r);
      return hash;
    });
  }
  function verify(hash){
    return locked(async r=>{
      const p=r.pending;
      if(!p || !isId(hash) || (p.hash&&hash!==p.hash))throw Error('mismatch');
      const intent={id:p.id,step:p.step,amount:BigInt(p.amount),net:BigInt(p.net),after:BigInt(p.after)};
      try{
        if(await chain.verify(intent,hash)!==true)throw Error('pending');
      }catch(err){
        // "reverted" means the matching transaction was confirmed with status 0.
        if(err?.message==='reverted' && err?.code==='reverted'){delete r.pending;save(r);}
        throw err;
      }
      // The original on-chain action is final. Track its existing fee by hash
      // before clearing the durable intent. Never send the fee from here.
      fees?.track(hash,owner,137);
      if(p.step==='subscribe')delete r.draft;
      if(p.step==='subscribe'||p.step==='withdraw')r.orders=[p.id,...r.orders.filter(id=>id!==p.id)];
      r.last={id:p.id,step:p.step,hash};
      delete r.pending;save(r);
      return p;
    });
  }
  return {key,read,submit,verify,writable};
}

const markup=`
<div class="card">
  <div class="between"><div><span class="tag">Polygon PoS · V2</span><h2>일반 납입과 출금</h2></div>
    <button type="button" data-v="refresh">새로고침</button></div>
  <details><summary>내 지갑과 계약 주소</summary><p data-v="addresses"></p></details>
  <p class="hint" data-v="read-only" hidden></p>
  <p role="status" data-v="status" hidden></p>
  <div class="hint" data-v="pending" hidden>
    <h3 data-v="pending-title"></h3><p data-v="pending-id"></p>
    <p>새 거래를 보내지 마세요. 같은 지갑의 거래 내역에서 해시를 찾아 확인하세요.</p>
    <label>거래 해시<input data-v="hash" placeholder="0x…" autocomplete="off" maxlength="66" spellcheck="false"></label>
    <button type="button" class="primary" data-v="verify">기존 거래 조회</button>
  </div>
  <div data-v="normal" hidden>
    <div class="networks" role="group" aria-label="일반 납입과 주문 조회">
      <button type="button" data-v="deposit">일반 납입</button>
      <button type="button" data-v="exit">주문 조회 · 출금</button>
    </div>
    <div data-v="sale">
      <p data-v="limits"></p>
      <p data-v="campaign"></p>
      <p data-v="settlement-rule"></p>
      <p>납입액 전액을 금고에 보관합니다. 자동 스테이킹은 신청되지 않으며 외부 운용은 DAO 가결과 별도 참여 동의가 필요합니다.</p>
    </div>
    <div data-v="lookup" hidden>
      <label data-v="history">이 브라우저에 저장된 주문<select data-v="orders"></select></label>
      <label>내 주문 ID<input data-v="order" placeholder="0x…" maxlength="66" autocomplete="off" spellcheck="false"></label>
      <button type="button" data-v="find">주문 조회</button>
      <div class="summary" data-v="position" hidden><p data-v="holdings"></p></div>
    </div>
    <div data-v="entry" hidden>
      <label class="field"><input data-v="amount" inputmode="numeric" maxlength="22" autocomplete="off">
        <b data-v="unit"></b></label>
      <p data-v="prior-draft" hidden>이 브라우저에 저장된 이전 납입 요청 금액은 그대로 확인할 수 있습니다. 변경할 때는 정수 금액을 입력하세요.</p>
      <p data-v="problem" role="alert" hidden></p>
      <div class="summary" data-v="quote" hidden>
        <h3 data-v="step"></h3>
        <dl><dt data-v="a"></dt><dd data-v="x"></dd><dt data-v="b"></dt><dd data-v="y"></dd></dl>
        <p data-v="cost"></p>
      </div>
    </div>
    <p>모집 정산 후 매일 주문 원금의 최대 1%까지 출금할 수 있습니다. 한도는 한국 시간 오전 9시에 갱신됩니다. 출금 수수료율은 5%이며, 누적 수수료는 USDC 최소 단위로 올림합니다. 이번 출금 수수료에는 앞선 출금에서 올림한 금액이 반영됩니다. 출금 시 해당 USDR와 비례하는 AGR가 소각됩니다.</p>
    <p>USDR를 다른 지갑으로 보내도 주문 출금 권리는 이전되지 않습니다. AGR는 전송하거나 따로 상환할 수 없습니다.</p>
    <div data-v="confirmation" hidden>
      <p>승인 초기화, 금액 승인, 납입, 출금은 각각 지갑 확인과 POL 가스비가 필요합니다. 성공한 거래마다 실제 가스비의 50%를 POL로 별도 정산합니다. 수수료 이체에는 네트워크 가스비만 들며 USDC 납입 원금은 차감하지 않습니다. 승인은 납입을 중단해도 남습니다.</p>
      <p data-v="identifier"></p>
      <label class="accept"><input type="checkbox" data-v="accept" autocomplete="off">
        <span><a href="/whitepapers/terms/" target="_blank" rel="noopener">참여 약관</a>, 수량과 수수료를 확인했고 이번 단계에 동의합니다.</span></label>
      <button class="primary" type="button" data-v="send" disabled></button>
    </div>
  </div>
  <details data-v="receipt" hidden><summary>최근 확인한 거래</summary><p data-v="proof"></p></details>
</div>`;

export function mountDepositV2({box,e,provider,owner,release}){
  box.hidden=true;
  if(!release?.sale || !owner || !provider?.request || !e)return ()=>{};
  let chain,store;
  try{chain=createV2Chain(e,provider,release,owner);}catch{return ()=>{};}
  try{store=window.localStorage;}catch{} // Allow read-only lookups.
  const fees=window.AegoraGasFees;
  const billing=typeof fees?.track==='function' && typeof fees?.consent==='function';
  const journal=v2Journal({owner,sale:release.sale,store,locks:billing?navigator.locks:null,provider,chain,fees});
  const fmt=(n,d=6)=>e.formatUnits(n,d).replace(/\.0$/,'');
  const usdcFormat=new Intl.NumberFormat('ko-KR',{maximumFractionDigits:6});
  const usdc=n=>usdcFormat.format(fmt(n))+' USDC';
  const abort=new AbortController(),{signal}=abort;
  let resumeRevision=0;
  box.innerHTML=release.mode==='custody-only'?markup.replace(
    '납입액 전액을 금고에 보관합니다. 자동 스테이킹은 신청되지 않으며 외부 운용은 DAO 가결과 별도 참여 동의가 필요합니다.',
    '금고 전용 V2: 납입액 전액을 이 계약에 보관합니다. 스테이킹·외부 운용·자동 이관은 계약에서 영구적으로 불가능합니다. 별도의 미래 계약은 새로운 동의와 별도 거래가 필요합니다.'):markup;
  box.hidden=false;
  const $=key=>box.querySelector('[data-v="'+key+'"]');
  const show=(key,on)=>{$(key).hidden=!on;};
  const text=(key,value)=>{$(key).textContent=value;};
  const inform=value=>{text('status',value);show('status',value);};
  text('read-only',billing?errors.storage:'건별 수수료를 확인할 수 없어 조회만 가능합니다. 새로고침해 주세요.');
  let state,rec,id,quote,accepted,busy=false,exit=false,canWrite=false;
  let pendingRevision,refreshQueued=false;
  function clear(){
    accepted=null;$('accept').checked=false;$('send').disabled=true;
  }
  function cleanup(){
    if(signal.aborted)return;
    abort.abort();
    for(const name of ['accountsChanged','chainChanged','disconnect'])provider.removeListener?.(name,cleanup);
    box.hidden=true;box.replaceChildren();
  }
  function preview(){
    clear();quote=null;
    show('problem',false);show('quote',false);show('confirmation',false);
    if($('entry').hidden || !$('amount').value || rec?.pending || !state)return;
    try{quote=v2Quote(state,id,$('amount').value,exit,rec?.draft);}
    catch(err){show('problem',true);text('problem',!exit && err?.message==='amount'?'표시된 납입 한도 안에서 금액을 입력해 주세요.':message(err));return;}
    const q=quote,paid=fmt(q.paid);
    text('step',exit?'출금 예상 내역':'납입 완료 후 받을 수량');
    text('a',exit?'이번 출금 수수료':'USDR');text('x',exit?fmt(q.fee)+' USDC':paid);
    text('b',exit?'최소 실수령':'AGR');text('y',exit?fmt(q.net)+' USDC':paid);
    text('cost',exit?paid+' USDR와 '+fmt(q.burn,9)+' AGR를 소각합니다.':
      '현재 승인액 '+fmt(state.allowance)+' USDC · '+(q.step==='reset'?'이전 승인을 0으로 만든 후 새 금액을 승인합니다.':
      q.step==='approve'?'이 주문 금액만 승인합니다. 승인 후 납입을 따로 확인해 주세요.':'승인 금액과 일치합니다. 납입하면 지갑에서 USDC가 이체됩니다.'));
    text('identifier','주문 ID '+id+' · 다른 기기에서 조회할 수 있도록 보관하세요.');
    text('send',q.step==='reset'?labels.reset:paid+(exit?' USDR 출금':q.step==='approve'?' USDC 승인':' USDC 납입'));
    show('quote',true);show('confirmation',canWrite);
  }
  function render(){
    const p=rec.pending,s=state;
    show('pending',p);show('normal',!p && s);show('receipt',rec.last);
    show('read-only',!p && s && !canWrite);
    if(rec.last)text('proof',labels[rec.last.step]+' · 주문 ID '+rec.last.id+' · 거래 해시 '+rec.last.hash);
    if(p){
      text('pending-title',labels[p.step]+' 확인 중 · '+fmt(BigInt(p.amount))+(p.step==='withdraw'?' USDR':' USDC'));
      text('pending-id','주문 ID '+p.id);
      // Keep a manually entered hash only while this same intent is pending.
      if(p.hash || pendingRevision!==rec.rev)$('hash').value=p.hash||'';
      pendingRevision=rec.rev;
      $('hash').readOnly=Boolean(p.hash);
      return;
    }
    pendingRevision=undefined;$('hash').value='';
    if(!s)return;
    text('addresses','내 지갑 '+owner+'\n납입 계약 '+s.sale+'\nUSDC '+s.stable+'\nUSDR '+s.usdr+'\nAGR '+s.agr);
    $('deposit').setAttribute('aria-pressed',String(!exit));$('exit').setAttribute('aria-pressed',String(exit));
    show('sale',!exit);show('lookup',exit);
    const remaining=s.cap-s.raised,walletRoom=s.max-s.contributed;
    const headroom=walletRoom<remaining?walletRoom:remaining;
    const deadline=new Date(Number(s.endsAt)*1000).toISOString().slice(0,16).replace('T',' ')+' UTC';
    text('campaign','모집 총한도 '+usdc(s.cap)+' · 잔여 '+usdc(remaining));
    text('settlement-rule','모집 시작 후 '+deadline+'에 도달하거나 모집 잔여 '+usdc(s.min)+
      ' 미만이면 정산할 수 있습니다. 정산 완료 후 출금할 수 있습니다.');
    text('limits','내 잔액 '+fmt(s.balance)+' USDC · '+(!s.ready?
      (closedMessages[s.closedReason]||errors.closed+' 새로고침하여 상태를 확인하세요.'):
      headroom<s.min?'지갑별 남은 한도가 최소 납입액보다 적습니다. 기존 주문은 주문 조회에서 확인하세요.':
      '이번 주문 '+fmt(s.min)+'~'+fmt(headroom)+' USDC · 누적 '+fmt(s.contributed)+' USDC'));
    const pos=exit?s.position:null;
    show('history',rec.orders.length);show('position',pos);
    $('orders').replaceChildren(new Option('주문 선택 또는 직접 입력',''),
      ...rec.orders.map(order=>new Option(order.slice(0,10)+'…'+order.slice(-8),order)));
    $('orders').value=rec.orders.includes(id)?id:'';
    if(pos){
      let withdrawal='모집 정산 전에는 출금할 수 없습니다.';
      if(s.finalized){
        withdrawal='계약 기준 오늘 주문 한도 '+fmt(pos.grossLimit)+' USDR · 현재 USDR 기준 최대 출금 수량 '+
          fmt(pos.limit)+' USDR (수수료 차감 전)';
        const hint=pos.remaining===0n?'이 주문의 원금 출금이 완료되었습니다.':
          pos.grossLimit===0n?'오늘 이 주문의 계약 기준 한도가 없습니다. 주문 상태를 확인하고 한도 갱신 후 다시 조회하세요.':
          s.usdrBalance===0n?'이 주문의 지갑에 USDR가 없어 출금할 수 없습니다. 같은 지갑의 USDR 잔액을 확인하세요.':
          pos.limit===0n?'현재 출금 가능한 최소 단위와 수수료 조건을 충족하지 못했습니다. 주문 한도와 USDR 잔액을 다시 확인하세요.':
          s.usdrBalance<pos.grossLimit?'지갑 USDR 잔액으로 출금 수량이 제한됩니다. 표시된 수량 안에서 입력하세요.':'';
        if(hint)withdrawal+='\n'+hint;
      }
      text('holdings','주문 원금 '+fmt(pos.principal)+' USDC · 남은 원금 '+fmt(pos.remaining)+
        ' USDC · 금고 '+fmt(pos.vault)+' USDC\n내 USDR 잔액 '+fmt(s.usdrBalance)+' USDR\n'+withdrawal);
    }
    show('entry',exit?pos&&s.finalized&&pos.limit>0n:s.ready&&headroom>=s.min);
    $('amount').placeholder=exit?'소각할 수량':'납입할 정수 금액';
    $('amount').setAttribute('inputmode',exit?'decimal':'numeric');
    show('prior-draft',!exit && !s.custody && rec.draft?.id===id && BigInt(rec.draft.paid)%1000000n!==0n);
    $('amount').setAttribute('aria-label',exit?'출금 수량 USDR':'납입 금액 USDC');
    text('unit',exit?'USDR':'USDC');preview();
  }
  async function load(){
    const revision=resumeRevision;
    state=null;clear();
    try{rec=journal.read();canWrite=journal.writable;}
    catch{rec={orders:[]};canWrite=false;}
    if(rec.draft&&!exit){
      id=rec.draft.id;$('amount').value=fmt(BigInt(rec.draft.paid));
    }else if(exit)id=$('order').value.trim().toLowerCase();
    else id=e.hexlify(e.randomBytes(32));
    if(exit&&id&&!isId(id)){id='';inform(errors.order);}
    let s;
    try{s=await chain.snapshot(id||undefined);}
    catch(err){
      if(!signal.aborted && revision!==resumeRevision)return load();
      throw err;
    }
    if(signal.aborted)return;
    // A native wallet can change balances without a browser storage/account
    // event. If the page returned while this snapshot was in flight, discard
    // it and read the current journal and finalized chain state again.
    if(revision!==resumeRevision)return load();
    if(!s.member){inform('Polygon 회원으로 가입한 지갑을 연결하세요.');return;}
    state=s;box.hidden=false;
    if(exit&&id&&!s.position)inform(errors.order);
  }
  async function run(action){
    if(busy||signal.aborted)return;
    busy=true;inform('조회 중…');
    const controls=box.querySelectorAll('button,input,select');
    for(const el of controls)el.disabled=true;
    let result='';
    try{if(action)result=await action();}
    catch(err){result=message(err);}
    if(signal.aborted)return;
    // Storage events during an in-flight lookup can invalidate the journal
    // revision and wallet-wide balances just read. Keep controls disabled and
    // coalesce those events into a fresh lookup before rendering.
    do{
      refreshQueued=false;
      inform(result);
      try{await load();}
      catch(err){if(!signal.aborted)inform(message(err));}
      if(signal.aborted)return;
    }while(refreshQueued);
    busy=false;
    for(const el of controls)el.disabled=false;
    clear();render();
  }
  async function confirm(hash){
    const p=await journal.verify(hash);
    if(signal.aborted)return;
    if(p.step==='subscribe'||p.step==='withdraw'){
      exit=true;$('order').value=p.id;$('amount').value='';
    }
    return labels[p.step]+' 완료 · '+fmt(BigInt(p.amount))+(p.step==='withdraw'?' USDR':' USDC')+
      (p.step==='reset'||p.step==='approve'?' · 다음 단계를 직접 확인해 주세요.':'');
  }
  $('refresh').onclick=()=>run();
  for(const key of ['deposit','exit'])$(key).onclick=()=>run(()=>{
    exit=key==='exit';$('order').value=exit?rec.orders[0]||'':'';$('amount').value='';
  });
  $('orders').onchange=()=>run(()=>{$('order').value=$('orders').value;$('amount').value='';});
  $('order').oninput=()=>{
    clear();id=null;quote=null;$('amount').value='';$('orders').value='';
    for(const key of ['entry','position','confirmation'])show(key,false);
  };
  $('find').onclick=()=>run(()=>{if(!$('order').value.trim())throw Error('order');});
  $('amount').oninput=preview;
  $('accept').onchange=()=>{
    if(!quote||busy||!$('accept').checked)return clear();
    accepted=quote;$('send').disabled=false;
  };
  $('send').onclick=()=>{
    const q=accepted;
    const current=()=>{
      try{return !signal.aborted && q && q===accepted && q===quote && $('accept').checked &&
        q.id===id && (!exit||$('order').value.trim().toLowerCase()===id) && readV2Amount($('amount').value,id,exit,rec?.draft)===q.paid;}
      catch{return false;}
    };
    if(!current())return clear();
    run(async()=>{
      inform('지갑의 네트워크, 계약 주소와 금액을 확인하세요.');
      const hash=await journal.submit(q,rec.rev,current);
      if(signal.aborted)return;
      inform('전송한 거래를 확인하고 있습니다.');
      return confirm(hash);
    });
  };
  $('verify').onclick=()=>run(()=>confirm($('hash').value.trim()));
  window.addEventListener('storage',ev=>{
    if(!ev.key||ev.key===journal.key){
      clear();
      if(busy)refreshQueued=true;
      else run();
    }
  },{signal});
  function refreshOnReturn(){
    if(signal.aborted)return;
    clear();resumeRevision++;
    if(!busy)run();
  }
  window.addEventListener('pageshow',refreshOnReturn,{signal});
  const doc=box.ownerDocument;
  doc?.addEventListener('visibilitychange',()=>{
    if(doc.visibilityState==='visible')refreshOnReturn();
    else clear();
  },{signal});
  window.addEventListener('aegora:account',clear,{signal});
  for(const name of ['accountsChanged','chainChanged','disconnect'])provider.on?.(name,cleanup);
  run();
  return cleanup;
}
