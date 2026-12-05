'use strict';
window.AegoraAI = (() => {
  const messages = {
    unavailable:'Gemini 연결을 준비하고 있습니다.',
    wallet:'상단에서 지갑을 연결해 주세요.',
    busy:'이 지갑의 이전 질문을 처리 중입니다. 잠시 후 다시 시도해 주세요.',
    limit:'오늘 사용할 수 있는 횟수를 모두 사용했습니다.',
    capacity:'오늘의 테스트 이용 한도에 도달했습니다.',
    provider:'답변을 받지 못했습니다. 다시 시도해 주세요.',
    input:'1자에서 1,500자 사이의 질문을 입력해 주세요.',
    expired:'이전 요청이 만료됐습니다. 다시 시도해 주세요.'
  };
  const tr = text => window.AegoraPreviewLocale?.translate(text) || text;
  const language = () => document.documentElement.lang.split('-')[0];
  let generation=0, state, pending, busy=false;
  const byId=id=>document.getElementById(id);
  function status(text) { if (byId('ai-status')) byId('ai-status').textContent=text?tr(text):''; }
  function update() {
    const send=byId('ai-send');
    if (!send) return;
    send.disabled=busy || !state?.ready || !state.address || state.address!==window.AegoraAccount?.address ||
      state.remaining<=0 || !byId('ai-question').value.trim();
  }
  const format = (value, digits=0) => new Intl.NumberFormat(document.documentElement.lang,{maximumFractionDigits:digits}).format(value);
  const usd = cents => new Intl.NumberFormat(document.documentElement.lang,{style:'currency',currency:'USD'}).format(cents/100);
  function estimate() {
    if (!state?.gpt) return;
    const model=state.gpt.models.find(item=>item.name===byId('ai-model').value);
    const field=byId('ai-input-tokens');
    const budget=state.fee.usdCents*10000; // USD in millionths.
    const tokens=field.valueAsNumber;
    const valid=Number.isSafeInteger(tokens) && tokens>=0;
    const left=budget-tokens*model.input;
    field.setAttribute('aria-invalid',String(!valid || left<0));
    byId('ai-output-tokens').textContent=!valid ? '—' : left<0 ? tr('입력만으로 예산 초과') : format(Math.floor(left/model.output));
    byId('ai-rates').textContent=state.gpt.asOf+' · '+tr('100만 토큰당')+' '+tr('입력')+' '+usd(model.input*100)+' / '+tr('출력')+' '+usd(model.output*100);
  }
  function showPricing() {
    if (!state?.fee) return;
    const fee=state.fee;
    byId('ai-fee').textContent=tr('답변 1건당')+' '+usd(fee.usdCents)+' ≈ '+format(fee.agrUnits/1e9,9)+' AGR · '+
      tr('일반 판매 기준가')+' 1 AGR = '+usd(fee.agrPriceCents);
    if (state.gpt?.models?.length) {
      byId('ai-model').replaceChildren(...state.gpt.models.map(model=>new Option(model.name,model.name)));
      byId('ai-token-reference').hidden=false;
      estimate();
    }
  }
  function terms() {
    if (!byId('ai-terms')) return;
    const label=tr(state?.mode==='test-agr' ? '테스트 잔액에서 답변을 받을 때 차감합니다.' :
      '테스트 이용 조건 준비 중');
    byId('ai-terms').textContent=state?.trialBalanceCents!=null ?
      label+' · '+tr('테스트 잔액')+' '+usd(state.trialBalanceCents)+' · '+tr('오늘 남은 횟수')+' '+state.remaining : label;
  }
  async function mount() {
    const panel=byId('ai-panel');
    const turn=++generation;
    state=null;
    if (!panel) return;
    byId('ai-reply').textContent='';
    terms();update();
    try {
      const res=await fetch('/api/ai/status',{cache:'no-store'});
      if (!res.ok) throw Error();
      const data=await res.json();
      if (turn!==generation || !panel.isConnected) return;
      state=data;showPricing();
      status(!data.ready ? messages.unavailable : !data.address || data.address!==window.AegoraAccount?.address ? messages.wallet :
        data.remaining===0 ? messages.limit : '');
    } catch { if (turn===generation) status(messages.unavailable); }
    if (turn===generation) { terms();update(); }
  }
  async function send() {
    const panel=byId('ai-panel');
    if (!panel || !state?.ready || byId('ai-send').disabled) return;
    const prompt=byId('ai-question').value.trim();
    const address=state.address, lang=language();
    const turn=generation;
    if (!pending || pending.prompt!==prompt || pending.address!==address || pending.language!==lang)
      pending={id:crypto.randomUUID(),day:state.day,address,language:lang,prompt};
    busy=true;
    byId('ai-question').readOnly=true;
    byId('ai-reply').textContent='';
    status('답변을 작성하고 있습니다.');update();
    try {
      const res=await fetch('/api/ai/ask',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(pending)});
      const data=await res.json();
      if (turn!==generation || !panel.isConnected || window.AegoraAccount?.address!==address) return;
      if (!res.ok) {
        if (data.error==='expired' || data.error==='conflict') {pending=null;await mount();}
        if (data.error==='limit') state.remaining=0;
        status(messages[data.error]||messages.provider);return;
      }
      state.remaining=data.remaining;state.trialBalanceCents=data.trialBalanceCents;pending=null;
      byId('ai-reply').textContent=data.answer;status('');
    } catch { if (turn===generation) status(messages.provider); }
    finally {
      busy=false;
      if (byId('ai-question')) byId('ai-question').readOnly=false;
      terms();update();
    }
  }
  document.addEventListener('input',e=>{
    if(e.target.id==='ai-question')update();
    if(e.target.id==='ai-input-tokens')estimate();
  });
  document.addEventListener('change',e=>{if(e.target.id==='ai-model')estimate();});
  document.addEventListener('click',e=>{if(e.target.closest('#ai-send'))void send();});
  window.addEventListener('aegora:account',()=>{pending=null;if (byId('ai-panel'))void mount();});
  return {mount};
})();
