// Only the authenticated entry can mount this view. It never opens the sale,
// requests wallet access, switches networks, or retries a wallet request.
import {blockReadLabel,polIloQuote,polIloExitQuote} from './pol-ilo-chain.mjs?v=ilo-block-f3-1';

const sale='0x16F831A1195469a26efe49bAd0A3Fb1f5F623Cf1';
const stable='0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359';
const steps={approve:'USDC 승인',reset:'기존 승인 취소',subscribe:'ILO 납입',withdraw:'상환'};
const readStages={
  walletRead:'지갑 계정 또는 네트워크 조회 실패',
  wrongChain:'네트워크 ID 137이 선택되지 않았습니다',
  finalityRead:'[F2-W] 지갑의 확정 블록 응답을 확인할 수 없습니다',
  sessionRead:'[F2-S] 회원 인증을 다시 확인할 수 없습니다',
  finalityAccess:'[F2-A] 확정 블록 요청이 거절됐습니다',
  finalityServer:'[F2-N] 서버에서 두 노드의 공통 확정 블록을 확인하지 못했습니다',
  finalityTimeout:'[F2-T] 확정 블록 서버 응답 시간이 초과됐습니다',
  finalityTransport:'[F2-C] 확정 블록 서버에 연결할 수 없습니다',
  finalityEvidence:'[F2-V] 서버의 확정 블록 정보가 유효하지 않습니다',
  blockRead:'블록 정보를 확인하지 못했습니다',
  proofRead:'ILO 개시 거래 조회 실패',
  codeRead:'계약 코드 조회 실패',
  registryRead:'회원 등록 정보 조회 실패',
  balanceRead:'금고 또는 토큰 잔액 조회 실패',
  allowanceRead:'USDC 승인액 조회 실패',
  vaultRead:'ILO 금고 또는 토큰 정보 조회 실패',
  queueTimeout:'조회 대기 시간 초과(90초)'
};
const messages={
  sessionRead:'회원 인증 상태를 확인하지 못했습니다. 다시 조회해 주세요.',
  snapshotTimeout:'조회 시간이 2분을 넘었습니다. 다시 조회해 주세요.',
  member:'이 네트워크에 가입한 지갑으로 다시 연결하세요. 다른 네트워크에만 가입했다면 여기서도 회원 등록이 필요합니다.',
  wallet:'연결한 계정과 네트워크 ID(137)를 확인하세요.',
  contract:'금고 또는 토큰 계약 검증을 마치지 못했습니다. 거래를 중단했습니다.',
  release:'ILO 개시 정보를 확인할 수 없습니다.',
  closed:'현재 신규 납입을 받지 않습니다.',
  amount:'납입 금액은 한도 안에서 소수점 없이 정수로 입력하세요.',
  allowance:'USDC 승인액이 변경되었습니다. 새로고침 후 다시 검토하세요.',
  balance:'이 거래에 필요한 지갑 잔액이 부족합니다.',
  order:'이 지갑의 주문 ID를 확인하세요.',
  limit:'상환 가능 수량과 잔액을 확인하세요. 소수점 여섯 자리까지 입력할 수 있습니다.',
  pending:'거래 결과를 확인 중입니다. 다시 보내지 말고 거래 내역을 확인하세요.',
  mismatch:'저장한 요청과 일치하는 확정 거래를 찾지 못했습니다. 거래 해시를 확인하세요.',
  reverted:'저장한 거래의 실패가 확정되었습니다. 잔액과 상태를 다시 검토하세요.',
  cancel:'지갑에서 요청을 거절했습니다. 이전에 확정된 승인과 거래는 유지됩니다.',
  storage:'거래 기록 또는 탭 잠금을 확인할 수 없어 조회만 가능합니다. 지갑 내역을 확인하세요.',
  finalityMismatch:'지갑과 서버의 확정 블록 정보가 일치하는지 확인할 수 없습니다. 잠시 후 ‘다시 조회’를 눌러 주세요.',
  stale:'검토 내용이 바뀌었습니다. 다시 조회하고 금액을 확인하세요.',
  network:'지갑 또는 네트워크 응답이 지연됩니다. 거래 내역을 확인하고 다시 조회를 눌러 주세요.'
};
const check=(ok,reason='stale')=>{if(!ok)throw Error(reason);};
const same=(a,b)=>typeof a==='string' && typeof b==='string' && a.toLowerCase()===b.toLowerCase();
const validId=x=>typeof x==='string' && /^0x[0-9a-f]{64}$/i.test(x) && BigInt(x)!==0n;
const units=1000000n;
function fmt(n,d=6){
  const scale=10n**BigInt(d),fraction=String(n%scale).padStart(d,'0').replace(/0+$/,'');
  return (n/scale).toLocaleString('en-US')+(fraction?'.'+fraction:'');
}
const serialize=record=>JSON.stringify(record,(_,v)=>typeof v==='bigint'?String(v):v);
const asError=err=>Object.hasOwn(messages,err?.message)?messages[err.message]:
  Object.hasOwn(messages,err?.code)?messages[err.code]:messages.network;
// Release the pending entry only on a clean refusal. Some wallets return
// rejection codes alongside evidence that a transaction was already sent.
const rejected=err=>[4001,'4001','ACTION_REJECTED'].includes(err?.code) &&
  !['data','error','cause','info','response','transactionHash','txHash','hash','transaction','result','receipt']
    .some(k=>err[k]!=null) &&
  ![err.message,err.shortMessage,err.reason].some(text=>/0x[0-9a-f]{64}/i.test(text||''));
// Full contract reads use a bounded work queue on mobile. Keep wallet prompts
// and session checks on their original deadline.
const readTimeout=120000;
function bounded(promise,reason='network',timeout=60000){
  let timer;
  return Promise.race([promise,new Promise((_,reject)=>{
    timer=setTimeout(()=>reject(Error(reason)),timeout);
  })]).finally(()=>clearTimeout(timer));
}
function preview(s,raw,exit){
  const id=exit?s.position?.id:s.nextOrderId;
  check(validId(id),'order');
  if(exit){
    check(s.finalized && /^(0|[1-9]\d{0,4})(?:\.\d{1,6})?$/.test(raw),'limit');
    const [whole,part='']=raw.split('.');
    const amount=BigInt(whole)*units+BigInt(part.padEnd(6,'0'));
    check(amount>0n && amount<=s.position.limit && amount<=s.usdrBalance,'limit');
    const result=polIloExitQuote(s.position,amount);
    check(result && result.net>0n && result.burn<=s.agrBalance,'limit');
    return {step:'withdraw',id,amount,...result};
  }
  check(s.ready && !s.paused && !s.finalized,'closed');
  check(/^[1-9]\d{0,4}$/.test(raw),'amount');
  const paid=BigInt(raw)*units;
  check(paid>=s.min && paid+s.contributed<=s.max && paid+s.raised<=s.cap,'amount');
  check(paid<=s.balance,'balance');
  const step=s.allowance===paid?'subscribe':s.allowance===0n?'approve':'reset';
  return {step,id,amount:step==='reset'?0n:paid,...polIloQuote(paid)};
}

// The journal is specific to the network, contract generation, sale and payer.
// A pending record is never discarded on expiry, network errors or reload.
function journal(owner,store,locks){
  const key='aegora.ilo.v4.137.'+sale.toLowerCase()+'.'+owner.toLowerCase();
  const digits=x=>typeof x==='string' && /^(0|[1-9]\d{0,77})$/.test(x);
  function validate(p,confirmed){
    check(validId(p.id) && Object.hasOwn(steps,p.step) && digits(p.amount) &&
      digits(p.after) && BigInt(p.after)>0n && (validId(p.hash)||(!confirmed && p.hash===null)));
    if(p.step==='withdraw')check(digits(p.net) && digits(p.burn) && BigInt(p.net)>0n && BigInt(p.net)<=BigInt(p.amount));
    else{
      check(p.step==='reset'?p.amount==='0':p.amount===p.paid);
      if(p.paid!==undefined)check(digits(p.paid) && BigInt(p.paid)%units===0n &&
        BigInt(p.paid)>=100n*units && BigInt(p.paid)<=20000n*units);
    }
  }
  function read(){
    try{
      const raw=store.getItem(key);
      if(raw===null)return {key,rev:0,orders:[],pending:null,last:null};
      const r=JSON.parse(raw);
      check(r.key===key && Number.isSafeInteger(r.rev) && r.rev>=1 && Array.isArray(r.orders) &&
        r.orders.every(validId) && new Set(r.orders).size===r.orders.length);
      if(r.pending!==null)validate(r.pending,false);
      if(r.last!==null)validate(r.last,true);
      return r;
    }catch{throw Error('storage');}
  }
  function save(before,patch){
    check(serialize(read())===serialize(before));
    const raw=serialize({...before,...patch,rev:before.rev+1});
    try{store.setItem(key,raw);check(store.getItem(key)===raw);}
    catch{throw Error('storage');}
    return read();
  }
  const writable=!!(store && locks?.request);
  function lock(expected,fn){
    check(writable,'storage');
    return locks.request(key,{ifAvailable:true},async token=>{
      check(token,'pending');
      const current=read();
      check(serialize(expected)===serialize(current));
      return fn(current);
    });
  }
  return {read,save,key,lock,writable};
}

const markup=`
  <div class="pi-row"><h2>ILO</h2><button data-ilo="refresh" type="button">다시 조회</button></div>
  <p role="status" aria-live="polite" data-ilo="status"></p>
  <button type="button" data-ilo="back" hidden>납입으로 돌아가기</button>
  <div data-ilo="body" hidden>
    <strong data-ilo="state"></strong>
    <section data-ilo="receipt" hidden><h3>최근 확정 거래</h3><p data-ilo="proof"></p>
      <a data-ilo="scan" target="_blank" rel="noopener noreferrer"></a></section>
    <section data-ilo="pending" hidden>
      <h3>기존 거래 확인</h3><p data-ilo="waiting"></p>
      <p>다시 보내지 마세요. 지갑에서 해당 거래가 확정되면 해시로 대조하세요.</p>
      <label>거래 해시<input data-ilo="hash" spellcheck="false" autocomplete="off" placeholder="0x…"></label>
      <button type="button" data-ilo="verify">거래 확정 확인</button>
    </section>
    <div data-ilo="normal" hidden>
      <div class="pi-row">
        <button type="button" data-ilo="deposit">신규 납입</button>
        <button type="button" data-ilo="exit">주문 조회 · 상환</button>
      </div>
      <section data-ilo="history" hidden>
        <label>이 기기에서 확인한 납입<select data-ilo="orders"></select></label>
        <label>주문 ID<input data-ilo="order" placeholder="0x…" autocomplete="off" spellcheck="false"></label>
        <button type="button" data-ilo="find">주문 조회</button>
        <p data-ilo="position"></p>
      </section>
      <section data-ilo="entry" hidden>
        <label data-ilo="field"><span data-ilo="unit"></span><input data-ilo="amount" autocomplete="off" inputmode="numeric" placeholder="금액 입력"></label>
        <button type="button" data-ilo="review">금액 검토</button>
      </section>
      <button type="button" data-ilo="revoke" hidden>남은 USDC 승인 취소 검토</button>
      <section data-ilo="reviewed" hidden>
        <h3 data-ilo="heading"></h3>
        <p data-ilo="quote"></p><p data-ilo="terms"></p>
        <p>승인 취소, 금액 승인, 납입과 상환은 각각 별도 거래로 POL 가스비가 필요합니다. 납입을 중단해도 승인액은 남을 수 있습니다.</p>
        <label class="pi-agree"><input type="checkbox" data-ilo="accept" autocomplete="off">
          <span><a href="/whitepapers/terms/#polygon-ilo" target="_blank" rel="noopener noreferrer">참여 약관</a>과 이번 거래의 수량, 금고 주소, 비용과 상환 조건을 확인하고 동의합니다.</span></label>
        <button type="button" data-ilo="send" disabled></button>
      </section>
    </div>
    <dl class="pi-grid">
      <div><dt>지갑 USDC</dt><dd data-ilo="cash"></dd></div>
      <div><dt>내 누적 납입</dt><dd data-ilo="paid"></dd></div>
      <div><dt>ILO USDR</dt><dd data-ilo="usdr"></dd></div>
      <div><dt>ILO AGR</dt><dd data-ilo="agr"></dd></div>
    </dl>
    <p data-ilo="limits"></p>
    <details><summary>확정 블록과 계약 확인</summary><p data-ilo="identity"></p></details>
  </div>`;

export function mountPolIloMember({box,e,provider,account,chain,authorize,editor}){
  box.hidden=true;
  const owner=e.getAddress(account);
  check(owner!==e.ZeroAddress && same(chain?.owner,owner) && same(chain?.sale,sale) &&
    typeof authorize==='function' && typeof provider?.request==='function','wallet');
  const abi=new e.Interface(['function approve(address,uint256)','function subscribe(bytes32,uint256)',
    'function withdraw(bytes32,uint256,uint256)']);
  const win=box.ownerDocument.defaultView;
  let store,locks;
  try{store=win.localStorage;locks=win.navigator.locks;}catch{/* balances stay available */}
  const log=journal(owner,store,locks);
  box.innerHTML='<div class="pol-ilo-member">'+markup+'</div>';
  const el=name=>box.querySelector('[data-ilo="'+name+'"]');
  const text=(name,value)=>{el(name).textContent=value;};
  const show=(name,on)=>{el(name).hidden=!on;};
  const tell=notice=>{text('status',notice);};
  const accept=el('accept'),send=el('send'),order=el('order'),hash=el('hash');
  const controls=[...box.querySelectorAll('input,select,button')];
  const depositAmount=editor?.amount??el('amount');
  let amount=depositAmount;
  if(editor)controls.push(depositAmount,...editor.buttons);
  let disposed=false,busy=false,queued=false,generation=0,state,record,review,selected='',exit=false,pendingRevision;
  const alive=tag=>!disposed && tag===generation;
  function clear(){
    review=null;accept.checked=false;send.disabled=true;show('reviewed',false);
  }
  async function auth(tag){
    check(alive(tag));
    const ok=await bounded(authorize(),'member');
    check(alive(tag) && ok===true,'member');
  }
  function receipt(p){
    show('receipt',!!p);
    if(!p)return;
    const value=BigInt(p.amount);
    const note=p.step==='withdraw'?fmt(value)+' USDR · 실수령 '+fmt(BigInt(p.net))+' USDC':
      p.step==='subscribe'?fmt(value)+' USDC · '+fmt(polIloQuote(value).usdr)+' USDR + '+fmt(polIloQuote(value).agr,9)+' AGR':
      p.step==='approve'?fmt(value)+' USDC · 납입은 별도 확인이 필요합니다.':'승인액 0 USDC';
    text('proof',steps[p.step]+' · '+note+'\n주문 ID '+p.id);
    const link=el('scan');link.href='https://polygonscan.com/tx/'+p.hash;link.textContent='탐색기에서 거래 확인 · '+p.hash;
  }
  function render(){
    const s=state,p=record?.pending;
    const status=s.finalized?'모집 정산 완료':s.paused?'납입 일시 중지':s.ready?'신규 납입 가능':'신규 납입 닫힘';
    text('state',status+' · 2027년 2월 5일 00시 UTC 종료');
    text('cash',fmt(s.balance));text('paid',fmt(s.contributed)+' USDC');
    text('usdr',fmt(s.usdrBalance));text('agr',fmt(s.agrBalance,9));
    const room=s.max-s.contributed,left=s.cap-s.raised;
    text('limits','모집 잔여 '+fmt(left)+' / '+fmt(s.cap)+' USDC\n지갑 잔여 '+fmt(room)+' / '+fmt(s.max)+
      ' USDC · 최소 '+fmt(s.min)+' USDC\n현재 금고 승인액 '+fmt(s.allowance)+' USDC');
    text('identity','네트워크 ID 137 · 확정 블록 '+BigInt(s.block)+'\n회원 '+owner+'\n납입 금고 '+sale+
      '\nUSDC '+stable+'\nUSDR '+s.usdr+'\nAGR '+s.agr+'\n계약 공동 준비금 '+fmt(s.commonReserve)+
      ' USDC\n금고 주소로 직접 송금하지 마세요.');
    receipt(record?.last);
    show('pending',!!p);show('normal',!p);
    if(editor){
      editor.form.hidden=!!p || exit;
      show('field',exit);
    }
    if(p){
      text('waiting',steps[p.step]+' · '+fmt(BigInt(p.amount))+(p.step==='withdraw'?' USDR':' USDC')+'\n주문 ID '+p.id);
      if(p.hash || pendingRevision!==record.rev)hash.value=p.hash||'';
      pendingRevision=record.rev;hash.readOnly=!!p.hash;
      el('verify').disabled=!log.writable;
      return;
    }
    pendingRevision=undefined;hash.value='';
    el('deposit').setAttribute('aria-pressed',String(!exit));
    el('exit').setAttribute('aria-pressed',String(exit));
    show('history',exit);
    const ids=record?.orders||[];
    el('orders').replaceChildren(...['',...ids].map(id=>{
      const option=box.ownerDocument.createElement('option');option.value=id;
      option.textContent=id?id.slice(0,10)+'…'+id.slice(-8):'주문 선택 또는 직접 입력';return option;
    }));
    el('orders').value=ids.includes(selected)?selected:'';
    order.value=selected;
    const pos=exit?s.position:null;
    let hint=selected?'이 회원의 주문을 찾지 못했습니다.':'다른 기기에서는 납입 시 받은 주문 ID를 입력하세요.';
    if(pos){
      hint='납입 '+fmt(pos.paid)+' USDC · 준비금 '+fmt(pos.reserve)+' USDC\n발행 '+fmt(pos.principal)+
        ' USDR + '+fmt(pos.issued,9)+' AGR\n미상환 '+fmt(pos.remaining)+' USDR\n'+
        (s.finalized?'오늘 상환 가능 '+fmt(pos.limit)+' USDR (수수료 차감 전)':'모집 정산 후 상환할 수 있습니다.');
    }
    text('position',hint);
    show('entry',!!(record && log.writable && (exit?pos && s.finalized && pos.limit>0n:
      s.ready && !s.paused && !s.finalized && room>=s.min && left>=s.min)));
    show('revoke',!!(record && log.writable && !exit && s.allowance>0n));
    text('unit',exit?'상환할 USDR':'납입할 USDC · 정수');
    amount.setAttribute('inputmode',exit?'decimal':'numeric');
    if(!exit && !amount.value && ['approve','reset'].includes(record?.last?.step) &&
      record.last.paid && record.last.id===s.nextOrderId){
      const paid=BigInt(record.last.paid);if(paid%units===0n)amount.value=String(paid/units);
    }
    if(!exit)editor?.update();
  }
  function currentQuote(revoke){
    if(revoke){
      check(state.allowance>0n && validId(state.nextOrderId),'allowance');
      return {step:'reset',id:state.nextOrderId,amount:0n};
    }
    check(!el('entry').hidden);
    if(exit)check(selected===order.value && same(state.position?.id,selected),'order');
    return preview(state,amount.value,exit);
  }
  function inspect(revoke=false){
    if(busy || disposed)return;
    clear();
    try{
      check(record && !record.pending && log.writable && state,'storage');
      const q=currentQuote(revoke);
      const note=q.step==='withdraw'?
        '소각 '+fmt(q.amount)+' USDR + '+fmt(q.burn,9)+' AGR\n이번 수수료 '+fmt(q.fee)+' USDC · 최소 실수령 '+fmt(q.net)+' USDC':
        (q.step==='reset'?'기존 승인액 '+fmt(state.allowance)+' USDC를 0으로 변경합니다.':
          q.step==='approve'?fmt(q.paid)+' USDC만 승인합니다. 승인 후 납입을 따로 검토하세요.':
          '지갑에서 '+fmt(q.paid)+' USDC가 금고로 이체됩니다.')+
        (revoke?'':'\n납입 '+fmt(q.paid)+' USDC → '+fmt(q.usdr)+' USDR + '+fmt(q.agr,9)+' AGR\n공동 준비금 '+
          fmt(q.reserve)+' USDC는 개별 상환할 수 없습니다.');
      text('heading',steps[q.step]+' 검토');
      text('quote',note+'\n금고 '+sale+'\n주문 ID '+q.id);
      text('terms','금고에 전액 보관하며 정산 전 상환은 불가능합니다. 정산 후 주문별 발행 USDR의 하루 최대 1%를 UTC 기준으로 상환합니다. 수수료율은 5%이며 누적 수수료는 USDC 최소 단위로 올림합니다. 해당 USDR와 비례 AGR이 소각됩니다. AGR은 전송할 수 없으며 상환권은 원 주문자에게 남습니다.');
      text('send',steps[q.step]+' · 지갑에서 확인');
      review={q,revoke,record,tag:generation};
      show('reviewed',true);tell('이번 단계의 금액과 금고를 확인하세요.');
    }catch(err){tell(asError(err));}
  }

  // Rebuild the only permissible call from the reviewed quantities. Never
  // forward overrides, a wallet-supplied spender or arbitrary transaction data.
  function checkedTx(q,plan){
    const approval=q.step==='approve'||q.step==='reset';
    const to=approval?stable:sale;
    const data=approval?abi.encodeFunctionData('approve',[sale,q.amount]):
      q.step==='subscribe'?abi.encodeFunctionData('subscribe',[q.id,q.amount]):
      abi.encodeFunctionData('withdraw',[q.id,q.amount,q.net]);
    const tx=plan.tx;
    check(same(tx.from,owner) && same(tx.to,to) && tx.value==='0x0' && same(tx.data,data));
    for(const k of ['gross','fee','net','burn','paid','usdr','agr','reserve']){
      if(q[k]!==undefined)check(plan[k]===q[k]);
    }
    return {from:owner,to,value:'0x0',data,chainId:'0x89'};
  }
  async function submit(tag){
    const approved=review;
    const current=()=>alive(tag) && approved===review && approved?.tag===tag && accept.checked &&
      serialize(approved.q)===serialize(currentQuote(approved.revoke));
    check(current());
    const q=approved.q;
    return log.lock(approved.record,async r=>{
      check(!r.pending && current());
      await auth(tag);
      const tx=checkedTx(q,await bounded(chain.prepare({...q}),'network',readTimeout));
      await auth(tag);
      const [network,users,block]=await bounded(Promise.all(['eth_chainId','eth_accounts','eth_blockNumber']
        .map(method=>provider.request({method,params:[]}))));
      check(same(network,'0x89') && Array.isArray(users) && same(users[0],owner),'wallet');
      check(/^0x[1-9a-f][0-9a-f]*$/i.test(block) && BigInt(block)>=BigInt(state.block) && current());
      const saved=log.save(r,{pending:{...q,after:BigInt(block),hash:null}});
      // The record exists even if the WebView is closed before the wallet returns.
      let result;
      try{
        tell('지갑에서 '+steps[q.step]+' 요청을 확인하세요. 다시 보내지 마세요.');
        result=await bounded(provider.request({method:'eth_sendTransaction',params:[tx]}),'pending');
      }catch(err){
        if(rejected(err)){
          log.save(saved,{pending:null});throw Error('cancel');
        }
        throw Error('pending');
      }
      check(validId(result),'pending');
      log.save(saved,{pending:{...saved.pending,hash:result}});
      return messages.pending;
    });
  }
  async function verify(tag){
    const entered=hash.value.trim();
    return log.lock(record,async r=>{
      const p=r.pending;
      check(p && validId(entered) && (!p.hash || same(p.hash,entered)),'mismatch');
      await auth(tag);
      const intent={step:p.step,id:p.id,amount:BigInt(p.amount),after:BigInt(p.after),
        burn:BigInt(p.burn??'0'),net:BigInt(p.net??'0'),hash:p.hash};
      try{
        check(await bounded(chain.verify(intent,entered),'pending',readTimeout)===true,'pending');
      }catch(err){
        if(alive(tag) && err?.code==='reverted' && err?.message==='reverted'){
          log.save(r,{pending:null});throw Error('reverted');
        }
        throw Error(err?.code==='mismatch'?'mismatch':'pending');
      }
      await auth(tag);
      check(hash.value.trim()===entered);
      const orders=p.step==='subscribe'?[p.id,...r.orders.filter(id=>id!==p.id)]:r.orders;
      log.save(r,{pending:null,last:{...p,hash:entered},orders});
      amount.value=['approve','reset'].includes(p.step) && p.paid?String(BigInt(p.paid)/units):'';
      return steps[p.step]+' 확정 · '+(p.step==='approve'?'금액을 다시 검토한 뒤 별도로 납입하세요.':'거래 내역을 확인하세요.');
    });
  }
  async function load(tag){
    clear();state=record=null;show('body',false);show('back',false);
    const confirmSession=async()=>{
      try{await auth(tag);}catch(err){
        if(!alive(tag))throw err;
        throw Error('sessionRead');
      }
    };
    await confirmSession();
    let s,nodeLabel='';
    try{
      // Display only. Transaction preparation and receipt verification still require wallet finality.
      const fallback=async()=>{
        const fail=stage=>{throw Object.assign(Error('network'),{stage});};
        try{await confirmSession();}catch{fail('sessionRead');}
        // Older wallet WebViews support aborting fetch but lack AbortSignal.timeout.
        const controller=new AbortController();
        const timer=setTimeout(()=>controller.abort(),30000);
        let response;
        try{
          response=await win.fetch('/api/polygon/ilo-finalized',{method:'POST',credentials:'same-origin',
            cache:'no-store',redirect:'error',signal:controller.signal});
          if(!alive(tag) || response.status===401)fail('sessionRead');
          if(response.status===403)fail('finalityAccess');
          if(!response.ok){
            const problem=await response.json().catch(()=>null);
            if(controller.signal.aborted)fail('finalityTimeout');
            const code=problem?.diagnostic;
            if(problem?.stage==='nodes' && typeof code==='string' &&
              /^(disagreement|[PD]-(head|common)-([1-5][0-9]{2}|transport|timeout|upstream|rate_limit|rpc_response|network|block_response|freshness|unexpected))$/.test(code))
              nodeLabel='['+code+'] ';
            fail(problem?.stage==='membership'?'sessionRead':problem?.stage==='nodes'?'finalityServer':'finalityTransport');
          }
          return await response.json();
        }catch(err){
          if(controller.signal.aborted || err?.name==='TimeoutError')fail('finalityTimeout');
          if(!response)fail('finalityTransport');
          throw err;
        }finally{clearTimeout(timer);}
      };
      s=await bounded(chain.snapshot(exit&&selected?selected:undefined,exit?undefined:fallback),'snapshotTimeout',readTimeout);
    }catch(err){
      if(err?.code==='network' && Object.hasOwn(readStages,err.stage)){
        const label=err.stage==='finalityServer'?nodeLabel:err.stage==='blockRead'?blockReadLabel(err):'';
        return label+readStages[err.stage]+'. 지갑과 네트워크 연결을 확인한 뒤 다시 조회해 주세요.';
      }
      throw err;
    }
    await confirmSession();
    check(s?.member===true,'member');
    check(same(s.owner,owner) && same(s.sale,sale) && same(s.stable,stable) && s.custody===true &&
      validId(s.nextOrderId) && (!s.position || same(s.position.id,selected)),'wallet');
    try{record=log.read();}catch{record=null;}
    state=s;
    render();show('body',true);
    return !record||!log.writable?messages.storage:record.pending?messages.pending:'';
  }
  async function run(action){
    if(disposed || busy)return;
    busy=true;
    for(const item of controls)item.disabled=true;
    // The dashboard amount is only a local calculator while reads are pending.
    if(editor && !action && !exit){
      depositAmount.disabled=false;
      for(const button of editor.buttons)button.disabled=false;
    }
    let result='';
    try{
      if(action){
        tell(action===verify?'거래 내역 대조 중…':'지갑 요청 전 조건 재확인 중…');
        try{result=await action(generation);}catch(err){result=asError(err);}
      }
      do{
        if(disposed)return;
        queued=false;
        tell((result?result+' ':'')+'확정 블록과 회원 상태 조회 중… 연결이 느리면 최대 2분 걸립니다.');
        try{
          const notice=await load(generation);
          if(!queued && !disposed)tell(result||notice||'확정 블록 기준입니다.');
        }catch(err){
          if(!queued&&!disposed){
            show('body',false);
            tell((result?result+' ':'')+asError(err));
          }
        }
      }while(queued);
    }finally{
      busy=false;
      if(!disposed){
        show('back',exit && el('body').hidden);
        for(const item of controls)item.disabled=false;
        send.disabled=true;el('verify').disabled=!log.writable;
      }
    }
  }
  function refresh(){
    if(disposed)return;
    generation++;clear();show('body',false);
    if(busy){queued=true;return;}
    return run();
  }
  function dispose(){
    if(disposed)return;
    disposed=true;generation++;
    for(const stop of cleanups)stop();
    box.hidden=true;box.replaceChildren();
  }
  const cleanups=[];
  function listen(target,name,fn){
    target.addEventListener(name,fn);
    cleanups.push(()=>target.removeEventListener(name,fn));
  }
  for(const name of ['accountsChanged','chainChanged','disconnect']){
    provider.on?.(name,dispose);
    cleanups.push(()=>provider.removeListener?.(name,dispose));
  }
  listen(win,'storage',event=>{if(!event.key || event.key===log.key)void refresh();});
  listen(win,'pageshow',event=>{if(event.persisted)void refresh();});
  listen(win,'pagehide',()=>{generation++;clear();show('body',false);});
  listen(box.ownerDocument,'visibilitychange',()=>{
    if(box.ownerDocument.hidden){generation++;clear();}
    else void refresh();
  });
  el('refresh').onclick=refresh;
  el('deposit').onclick=()=>{exit=false;selected='';amount=depositAmount;if(editor)editor.form.hidden=false;return refresh();};
  el('back').onclick=el('deposit').onclick;
  el('exit').onclick=()=>{exit=true;selected=record?.orders[0]||'';amount=el('amount');amount.value='';return refresh();};
  order.oninput=()=>{
    clear();selected='';show('entry',false);text('position','');amount.value='';
  };
  el('find').onclick=()=>{
    const id=order.value.trim().toLowerCase();order.oninput();
    if(!validId(id)){tell(messages.order);return;}
    selected=id;return refresh();
  };
  el('orders').onchange=()=>{order.value=el('orders').value;return el('find').onclick();};
  el('amount').oninput=()=>{clear();tell('금액을 검토한 뒤 이번 단계에 동의하세요.');};
  if(editor){
    depositAmount.oninput=()=>{
      editor.update();
      clear();
      if(!busy && state && !el('entry').hidden)tell('금액을 검토한 뒤 이번 단계에 동의하세요.');
    };
    cleanups.push(()=>{
      depositAmount.oninput=editor.update;
      depositAmount.disabled=false;
      for(const button of editor.buttons)button.disabled=false;
      editor.form.hidden=false;
    });
  }
  el('review').onclick=()=>inspect();
  el('revoke').onclick=()=>inspect(true);
  accept.onchange=()=>{send.disabled=busy||!review||!accept.checked;};
  send.onclick=()=>run(submit);
  el('verify').onclick=()=>run(verify);
  box.hidden=false;
  const ready=refresh();
  return {ready,refresh,dispose};
}
