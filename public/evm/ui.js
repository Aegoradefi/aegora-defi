'use strict';
(() => {
  const el=id=>document.getElementById(id);
  const put=(id,text)=>{el(id).textContent=text;};
  const make=(tag,text)=>{const node=document.createElement(tag);node.textContent=text;return node;};
  const fmt=n=>{const [whole,frac]=String(n).split('.');return BigInt(whole).toLocaleString('ko-KR')+(frac?'.'+frac:'');};
  const time=iso=>new Date(iso).toLocaleString('ko-KR',{timeZone:'UTC',hour12:false})+' UTC';
  let session=null, busy=false, ready=false, swapQuote=null;
  const available=Boolean(globalThis.Ganache && globalThis.ethers && globalThis.AegoraBuild && globalThis.AegoraEVM && globalThis.AegoraPayoutBuild && globalThis.AegoraPayoutTests && globalThis.AegoraSwap);
  function status(label,state=''){put('phase',label);el('light').className='dot '+state;}
  function controls(){
    ['run','start'].forEach(id=>el(id).disabled=!available||busy||Boolean(session));
    for(const key of ['swap','gsagr']) {
      el('case-'+key).disabled=!available||busy||Boolean(session && (!ready || session.report.scenarios[key]));
    }
    for(const key of ['swap-side','swap-amount','swap-quote'])el(key).disabled=!available||busy||Boolean(session&&!ready);
    el('swap-send').disabled=busy||!swapQuote;
    ['stake','transfer','unstake','settle','amount','wallet'].forEach(id=>el(id).disabled=!ready||busy);
    ['reset','export'].forEach(id=>el(id).disabled=!session||busy);
    put('transfer','지갑 '+(el('wallet').value==='A'?'B':'A')+'로 sAGR 전송');
  }
  function receiptRow(r,tag='li'){
    const n=document.createElement(tag);n.className='receipt';n.append(make('b',r.label));
    n.append(make('small',(r.expectedRevert?'예상된 거절':r.status===1?'승인':'실패')+' · 블록 '+r.blockNumber+' · 가스 '+fmt(r.gasUsed)));
    n.append(make('code',r.hash));return n;
  }
  function onReceipt(r){
    el('receipts').prepend(receiptRow(r));el('latest').replaceChildren(receiptRow(r,'div'));
    put('count',el('receipts').children.length+'건');put('block','블록 '+r.blockNumber);
    status(r.label+' 처리됨','busy');
  }
  function renderCases(){
    for(const [key,result] of Object.entries(session.report.scenarios)){
      const labels={passed:'통과', failed:'실패', error:'실행 오류', running:'실행 중'};
      const badge=el(key+'-state');
      badge.textContent=labels[result.status]+(result.total?' · '+result.passed+'/'+result.total:'');
      badge.className=result.status==='passed'?'pass':['error','failed'].includes(result.status)?'fail':'';
      const s=result.summary;
      if(!s)continue;
      const summary=key==='swap'?'매수 '+fmt(s.inputUSDC)+' testUSDC → '+fmt(s.boughtAGR)+' AGR / 매도 '+fmt(s.boughtAGR)+' AGR → '+fmt(s.returnedUSDC)+' testUSDC':
        '전환 '+fmt(s.convertedGsAGR)+' gsAGR · 지갑 수령 '+fmt(s.receivedAGR)+' AGR · 소각 '+fmt(s.burnedAGR)+' AGR';
      el(key+'-out').hidden=false; put(key+'-out',summary);
    }
  }
  function render(){
    renderCases();
    const {state:s,contracts,checks,withdrawals}=session.report;
    if(s){
      for(const account of ['A','B'])for(const token of ['agr','sagr'])put(account.toLowerCase()+'-'+token,fmt(s[account][token]));
      put('epoch','# '+s.epoch);put('interval',(s.epochSeconds/3600)+'시간');
      put('rate',(Number(s.rate)*100/Number(s.denominator))+'%');put('queued',fmt(s.queued)+' AGR');
      put('time','체인 시각 · '+time(s.time));put('next','다음 정산 · '+time(s.next));put('block','블록 '+s.block);
    }
    const addresses=el('addresses');addresses.replaceChildren();
    for(const [name,addrs] of Object.entries(contracts)){
      const row=document.createElement('div');row.className='addr';row.append(make('b',name));
      for(const [key,label] of [['proxy','프록시'],['implementation','구현'],['fixture','테스트 계약']]){
        if(addrs[key])row.append(make('small',label),make('code',addrs[key]));
      } addresses.append(row);
    }
    if(checks.length){
      const panel=el('checks');panel.replaceChildren();
      for(const c of checks){
        const row=document.createElement('div');row.className='check';
        const head=document.createElement('div');const badge=make('strong',c.passed?'통과':'실패');
        badge.className=c.passed?'pass':'fail';head.append(make('b',(c.scenario?session.report.scenarios[c.scenario].title+' · ':'')+c.name),badge);
        row.append(head,make('p','기대 '+c.expected+'　·　실측 '+c.actual));
        if(c.detail)row.append(make('p',c.detail));
        panel.append(row);
      }
      const pass=checks.filter(c=>c.passed).length;
      put('score','통과 '+pass+' · 실패 '+(checks.length-pass));
    }
    if(withdrawals.length){
      const w=withdrawals.at(-1);el('withdraw').hidden=false;
      put('withdraw','지갑 '+w.account+' 출금 결과 · 실제 수령 '+fmt(w.actual)+' AGR / 5% 차감 시 기대 수령 '+fmt(w.expectedAfterFee)+' AGR');
    }
  }
  async function perform(task,complete){
    if(busy)return;busy=true;controls();el('error').hidden=true;
    status('거래 처리 중','busy');
    try{await task();render();status(complete,'live');}
    catch(e){
      if(session && ready)try{await session.snapshot();}catch{}
      if(session)render();
      const message=e.shortMessage||e.message||String(e);
      el('error').hidden=false;put('error',message);status('실행 중단 · 오류 내용을 확인하세요.');
      if(session)session.report.lastError={message,at:new Date().toISOString()};
    }finally{busy=false;controls();}
  }
  async function ensureReady(){
    if(ready)return;
    session=await AegoraEVM.createSession(onReceipt);
    await session.setup();ready=true;await session.snapshot();render();
  }
  for(const [key,label] of [['swap','양방향 스왑'],['gsagr','gsAGR']]){
    el('case-'+key).onclick=()=>perform(async()=>{
      await ensureReady();
      await session.runCase(key);
      await session.snapshot();
    },label+' 검사 완료');
  }
  function clearQuote(){
    swapQuote=null;el('swap-detail').hidden=true;
    put('swap-unit','입력 수량 ('+(el('swap-side').value==='buy'?'testUSDC':'AGR')+')');controls();
  }
  el('swap-side').onchange=clearQuote;el('swap-amount').oninput=clearQuote;
  async function manualSwap(submit){
    const previous=submit?swapQuote:null;
    swapQuote=null;
    await perform(async()=>{
      await ensureReady();
      const r=await session.manualSwap(el('swap-side').value,el('swap-amount').value.trim(),previous);
      await session.snapshot();
      put('swap-balance','수동 지갑 잔액 · '+fmt(r.walletUSDC)+' testUSDC / '+fmt(r.walletAGR)+' AGR');
      el('swap-detail').hidden=false;
      if(submit)put('swap-detail','체결 · '+fmt(r.spent)+' '+r.from+' → '+fmt(r.received)+' '+r.to);
      else{
        swapQuote=r;
        put('swap-detail','예상 '+fmt(r.estimate)+' '+r.to+' · 최소 수령 '+fmt(r.minimumText)+' '+r.to+' (허용 변동 0.5%)');
      }
    },submit?'스왑 체결 완료':'풀 견적 조회 완료');
  }
  el('swap-quote').onclick=()=>manualSwap(false);
  el('swap-send').onclick=()=>manualSwap(true);
  async function start(auto){
    await perform(async()=>{
      await ensureReady();
      if(auto)await session.checkAll();
    },auto?'자동 검사 완료':'배포 완료 · 직접 거래 가능');
  }
  el('run').onclick=()=>start(true);el('start').onclick=()=>start(false);
  for(const key of ['stake','unstake','transfer']){
    el(key).onclick=()=>perform(()=>session.trade(key,el('wallet').value,el('amount').value.trim()),'거래 완료 · 잔액 조회됨');
  }
  el('wallet').onchange=controls;
  el('settle').onclick=()=>perform(()=>session.settle(el('wallet').value),'에포크 정산 완료');
  el('export').onclick=()=>{
    const copy={...session.report,exportedAt:new Date().toISOString()};
    const blob=new Blob([JSON.stringify(copy,null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;
    a.download='Aegora-EVM-'+copy.exportedAt.replace(/[:.]/g,'-')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
  };
  el('reset').onclick=async()=>{
    if(!confirm('현재 로컬 체인과 실행 기록을 지우고 처음으로 돌아갈까요?'))return;
    busy=true;controls();
    try{await session.close();}finally{location.reload();}
  };
  status(available?'배포 대기 · 테스트 방식을 선택하세요.':'실행 환경을 읽지 못했습니다. HTML을 Chrome 또는 Edge에서 열어 주세요.');
  controls();
})();
