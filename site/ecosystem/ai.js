'use strict';
window.AegoraAI = (() => {
  const messages = {
    unavailable:'AGR 결제를 준비하고 있습니다.',
    wallet:'상단에서 지갑을 연결해 주세요.',
    busy:'이 지갑의 이전 질문을 처리 중입니다. 잠시 후 다시 시도해 주세요.',
    payment:'질문을 보내려면 1회 이용권을 결제해 주세요.',
    already_used:'이미 답변을 제공한 요청입니다.',
    network:'결제 상태를 확인할 수 없습니다.',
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

  const account=()=>window.AegoraAccount;
  const signed=()=>Boolean(state?.address && state.address===account()?.address && account().provider);
  const hasCredit=()=>BigInt(state?.remaining || 0)>0n;
  const storageKey=name=>'aegora.ai.'+name+':'+state?.payment?.agr+':'+state?.revenueVault+':'+state?.address;
  function saved(name) { try {return JSON.parse((name==='tx'?localStorage:sessionStorage).getItem(storageKey(name)));}catch{return null;} }
  function save(name,value) { try {(name==='tx'?localStorage:sessionStorage).setItem(storageKey(name),JSON.stringify(value));}catch{} }
  function update() {
    if (!byId('ai-send')) return;
    const active=state?.ready && signed() && !busy;
    const question=byId('ai-question').value.trim();
    byId('ai-send').disabled=!active || !question || (!hasCredit() && !saved('retry'));
    byId('ai-refresh').disabled=busy;
    const button=byId('ai-pay');
    button.disabled=!active || !!saved('tx') || hasCredit() || state.address===state.revenueVault;
    button.textContent=tr(!state?.ready?'AGR 결제 준비 중':saved('tx')?'결제 확인 중':'수익금고로 1회 결제');
    byId('ai-restore').disabled=!signed() || !state?.payment || busy || !/^0x[0-9a-f]{64}$/i.test(byId('ai-hash').value.trim());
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
    byId('ai-fee').textContent=tr('답변 1건당')+' '+usd(fee.usdCents)+' ≈ '+(state.payment ? ethers.formatUnits(state.payment.units,9) : format(fee.agrUnits/1e9,9))+' AGR · '+
      tr('일반 판매 기준가')+' 1 AGR = '+(state.payment ? ethers.formatUnits(state.payment.priceMicros,6)+' USDT' : usd(fee.agrPriceCents));
    if (state.gpt?.models?.length) {
      byId('ai-model').replaceChildren(...state.gpt.models.map(model=>new Option(model.name,model.name)));
      byId('ai-token-reference').hidden=false;
      estimate();
    }
  }
  function terms() {
    if (!byId('ai-terms')) return;
    const vault=state?.payment?.revenueVault || state?.revenueVault;
    byId('ai-route').textContent=vault ? tr('수익금고')+' · '+vault : tr('수익금고 주소 등록 대기 중');
    byId('ai-terms').textContent=state?.remaining!=null ? tr('사용 가능한 답변 횟수')+' · '+state.remaining : '';
  }
  async function confirmPayment(hash,turn) {
    const res=await fetch('/api/ai/payment',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({hash,address:state.address})});
    const data=await res.json();
    if(turn!==generation)return;
    if(!res.ok) {
      if(data.error==='invalid_payment' && saved('tx')===hash)save('tx',null);
      status(data.error==='confirming'?'결제 확인 중':data.error==='invalid_payment'?'이 지갑의 이용료 결제를 확인할 수 없습니다.':messages.network);
      return;
    }
    if(saved('tx')===hash)save('tx',null);
    state.remaining=data.remaining;
    status('결제를 확인했습니다.');
  }
  async function mount(clear=false) {
    const panel=byId('ai-panel'), turn=++generation;
    state=null;
    if (!panel) return;
    if(clear)byId('ai-reply').textContent='';
    terms();update();
    try {
      const res=await fetch('/api/ai/status',{cache:'no-store'});
      if (!res.ok) throw Error();
      const data=await res.json();
      if (turn!==generation || !panel.isConnected) return;
      state=data;showPricing();terms();
      status(!data.ready ? messages.unavailable : !signed() ? messages.wallet : hasCredit() ? '' : messages.payment);
      if(data.payment && signed() && saved('tx'))await confirmPayment(saved('tx'),turn);
    } catch { if (turn===generation) status(messages.network); }
    if(turn===generation){terms();update();}
  }
  async function pay() {
    if(byId('ai-pay').disabled)return;
    const {payment,address}=state, turn=generation, txKey=storageKey('tx');
    busy=true;update();
    try {
      const provider=account().provider;
      const [chain,accounts]=await Promise.all([provider.request({method:'eth_chainId'}),provider.request({method:'eth_accounts'})]);
      if(BigInt(chain)!==677n || !accounts[0] || ethers.getAddress(accounts[0])!==address ||
         turn!==generation || !signed() || saved('tx'))throw Error();
      const token=new ethers.Interface(['function transfer(address,uint256) returns(bool)']);
      const data=token.encodeFunctionData('transfer',[payment.revenueVault,BigInt(payment.units)]);
      if(!window.AegoraGasFees.consent())return;
      const hash=await provider.request({method:'eth_sendTransaction',params:[{from:address,to:payment.agr,
        chainId:ethers.toQuantity(677),data,value:'0x0'}]});
      if(!ethers.isHexString(hash,32))throw Error();
      window.AegoraGasFees.track(hash,address,677);
      try {localStorage.setItem(txKey,JSON.stringify(hash));} catch {}
      if(turn!==generation || !signed())return;
      byId('ai-hash').value=hash;status('결제 확인 중');
      for(let attempt=0;attempt<6;attempt++){
        await confirmPayment(hash,turn);
        if(turn!==generation || hasCredit() || !saved('tx'))break;
        await new Promise(resolve=>setTimeout(resolve,2500));
        if(turn!==generation)break;
      }
    } catch { if(turn===generation)status('지갑에서 거래 상태를 확인한 뒤 결제 상태를 새로고침하세요.'); }
    finally {busy=false;terms();update();}
  }
  async function restore() {
    if(byId('ai-restore').disabled)return;
    const turn=generation;
    busy=true;update();
    try {await confirmPayment(byId('ai-hash').value.trim(),turn);}
    catch {if(turn===generation)status(messages.network);}
    finally {busy=false;terms();update();}
  }
  async function send() {
    const panel=byId('ai-panel');
    if (!panel || !state?.ready || byId('ai-send').disabled) return;
    const prompt=byId('ai-question').value.trim();
    const address=state.address, lang=language();
    const turn=generation;
    busy=true;update();
    const digest=ethers.id(lang+'\n'+prompt);
    const prior=saved('retry');
    if(!hasCredit() && prior?.digest!==digest) {busy=false;status(messages.payment);update();return;}
    pending={id:prior?.digest===digest?prior.id:crypto.randomUUID(),address,language:lang,prompt};
    save('retry',{id:pending.id,digest});
    byId('ai-question').readOnly=true;
    byId('ai-reply').textContent='';
    status('답변을 작성하고 있습니다.');update();
    try {
      const res=await fetch('/api/ai/ask',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(pending)});
      const data=await res.json();
      if (turn!==generation || !panel.isConnected || window.AegoraAccount?.address!==address) return;
      if (!res.ok) {
        if (['expired','conflict','already_used','payment'].includes(data.error)) {pending=null;save('retry',null);await mount();}
        status(messages[data.error]||messages.provider);return;
      }
      state.remaining=data.remaining;save('retry',null);pending=null;
      byId('ai-reply').textContent=data.answer;status('');
    } catch { if (turn===generation) status(messages.provider); }
    finally {
      busy=false;
      if (byId('ai-question')) byId('ai-question').readOnly=false;
      terms();update();
    }
  }
  document.addEventListener('input',e=>{
    if(e.target.id==='ai-question' || e.target.id==='ai-hash')update();
    if(e.target.id==='ai-input-tokens')estimate();
  });
  document.addEventListener('change',e=>{if(e.target.id==='ai-model')estimate();});
  document.addEventListener('click',e=>{if(e.target.closest('#ai-send'))void send();
    if(e.target.closest('#ai-pay'))void pay();
    if(e.target.closest('#ai-restore'))void restore();
    if(e.target.closest('#ai-refresh') && !busy)void mount();});
  window.addEventListener('aegora:account',()=>{pending=null;if (byId('ai-panel'))void mount(true);});
  return {mount};
})();
