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
  function terms() {
    if (!byId('ai-terms')) return;
    const label=tr(state?.mode==='test-agr' ? '하루 테스트 AGR 3개 · 답변 1건당 테스트 AGR 1개' :
      state?.mode==='free' ? '테스트 기간 무료 · 지갑당 하루 3회' : '테스트 이용 조건 준비 중');
    byId('ai-terms').textContent=state?.remaining!=null ? label+' · '+tr('오늘 남은 횟수')+' '+state.remaining : label;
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
      state=data;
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
      state.remaining=data.remaining;pending=null;
      byId('ai-reply').textContent=data.answer;status('');
    } catch { if (turn===generation) status(messages.provider); }
    finally {
      busy=false;
      if (byId('ai-question')) byId('ai-question').readOnly=false;
      terms();update();
    }
  }
  document.addEventListener('input',e=>{if(e.target.id==='ai-question')update();});
  document.addEventListener('click',e=>{if(e.target.closest('#ai-send'))void send();});
  window.addEventListener('aegora:account',()=>{pending=null;if (byId('ai-panel'))void mount();});
  return {mount};
})();
