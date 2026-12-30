// The dashboard session belongs to an existing member. Never turn it into
// a signup proof, or silently use that wallet as the next member's referrer.
import {botHold,botPaused,participationStatus,referral,readAmount,outputs,route,saveQuote} from './flow.mjs?v=status-recovery-1';
import {capabilities,preflight} from './preflight.mjs';
import {chainPreview,iloLimits} from './ilo-preview.mjs';
import {polIloRelease} from './pol-ilo-chain.mjs?v=99919360';
import {v2Release} from './v2-release.mjs';
import {polygon,polygonRoute} from './polygon.mjs';

const names={137:'POL',677:'BOT',56:'BNB'};
const symbol=id=>id===137?'USDC':'USDT';
const text=k=>window.AegoraPreviewLocale?.translate(k)??k;
const short=address=>address.slice(0,6)+'…'+address.slice(-4);
const wholeAmount='0보다 큰 정수 금액을 입력하세요 (소수점 제외).';
export function memberRoute(status,owner,id,release=polygonRoute,language){
  if(!owner || !Object.hasOwn(names,id) || status?.address!==owner || status.chainId!==String(id) || status.joined!==true)
    throw Error('session');
  const local=status.localMember===true;
  const available=local && id===137 && release?.chainId===137 && !!release.sale && status.registry===release.registry;
  const lang=['ko','zh','ja','fr','ru'].includes(language)?'&lang='+language:'';
  return {network:names[id],local,url:available?'/one-touch/?mode=member&chain=137'+lang:null};
}

export function estimate(raw,id){
  if(!Object.hasOwn(names,id))throw Error('network');
  // This field starts a new preview, not a previously reviewed or locked order.
  const value=String(raw).trim();
  if(!/^\d+$/.test(value))throw Error('amount');
  const amount=readAmount(value);
  // This is the ILO tab. The V2 principal quote belongs only to the separate ordinary deposit panel.
  const result=id===137 && !polygonRoute?chainPreview(id,value):outputs(amount,{chainId:id});
  return {value,usdr:String(result.usdr),reward:String(result.gsAgr??result.agr)};
}

export function feeSummary(steps,pol){
  if(!Number.isSafeInteger(steps) || steps<1 || typeof pol!=='string' || !pol)throw Error('fees');
  return '$0.50 × '+steps+' = $'+(steps/2).toFixed(2)+' · '+pol;
}

export async function verifyInvite(e,raw,id,origin,lookup=fetch){
  let invite;
  try{invite=referral(e,raw,origin,id);}catch{throw Error('invite');}
  if(invite.chainId!==id)throw Error('network');
  const path='/api/referrals/resolve?chain='+id+(invite.ref===polygon.root?'':'&ref='+invite.ref);
  const response=await lookup(path,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error([400,409].includes(response.status)?'invite':'unavailable');
  const data=await response.json();
  if(data.chainId!==id || data.registry!==(id===137?polygon.registry:route.registry) || data.ref!==invite.ref ||
     !e.isHexString(data.signature,true) || data.signature==='0x' ||
     (invite.signature && invite.signature.toLowerCase()!==data.signature.toLowerCase()))throw Error('invite');
  // Pass only the verified pair. The public flow resolves the current
  // invitation again before asking the new wallet for its own signature.
  const next=new URL('/one-touch/',origin);
  next.searchParams.set('chain',String(id));next.searchParams.set('ref',invite.ref);
  if(invite.signature)next.searchParams.set('sig',invite.signature);
  return {ref:invite.ref,url:next.href};
}

export async function mount(panel){
  if(!panel.isConnected)return;
  const wallet=window.AegoraAccount,owner=wallet.address,id=Number(wallet.chainId);
  const lang=document.documentElement.lang.split('-')[0];
  const display=(raw,decimals)=>ethers.formatUnits(raw,decimals).replace(/\.0$/,'').replace('.',['fr','ru'].includes(lang)?',':'.');
  const directPreview=id===137 && !polygonRoute;
  const [saleLabel,walletLabel]=({
    zh:['POL 募集上限','每个钱包累计上限'],ja:['POL 募集上限','ウォレットごとの累計上限'],
    fr:['Plafond POL','Cumul par portefeuille'],ru:['Лимит POL','Всего на кошелёк']
  })[lang]??['POL 모집 한도','지갑별 누적 한도'];
  const max=iloLimits[137].wallet.toLocaleString('en-US');
  const live=()=>panel.isConnected && owner===wallet.address && id===Number(wallet.chainId);
  const el=key=>panel.querySelector('[data-ot="'+key+'"]');
  panel.innerHTML=`
    <div class="ot-card">
      <div class="ot-wallet"><span class="ot-dot"></span><span data-ot="wallet"></span>
        <span data-ot="state" role="status">회원 확인 중</span></div>
      <button type="button" class="ot-secondary" data-ot="retry" hidden>다시 확인</button>
      <div data-ot="body" hidden>
        <div data-ot="legacy-quote">
        <div class="ot-head"><h2>ILO 참여 금액</h2><span data-ot="asset"></span></div>
        ${directPreview?'<p data-ot="new-ilo-limits">'+saleLabel+' '+iloLimits[137].cap.toLocaleString('en-US')+' USDC · '+walletLabel+' '+max+' USDC</p>':''}
        <label class="ot-input"><input aria-label="참여 금액" data-ot="amount" autocomplete="off" inputmode="numeric" maxlength="22" placeholder="0"><b data-ot="unit"></b></label>
        <div class="ot-values">${[100,120,300,500].map(n=>'<button type="button" data-value="'+n+'" aria-pressed="false">'+n+'</button>').join('')}</div>
        <p data-ot="error" class="ot-error" role="alert" hidden>${text(wholeAmount)}</p>
        <div class="ot-estimate" aria-live="polite"><h3>예상 수령량</h3>
          <div><span>USDR</span><strong data-ot="usdr">—</strong></div>
          <div><span>ILO · <b data-ot="reward-name">AGR</b></span><strong data-ot="reward">—</strong></div>
          ${directPreview?'<div><span>'+text('공동 준비금')+' · USDC</span><strong data-ot="reserve">—</strong></div>':''}
        </div>
        </div>
        <p data-ot="availability"></p>
        <button data-ot="check" type="button" class="ot-secondary" hidden>${text('POL 납입 사전 점검')}</button>
        <div class="ot-estimate" data-ot="budget" role="status" hidden>
          <h3 data-ot="check-state"></h3>
          <div><span>${text('보유 USDC')}</span><strong data-ot="balance"></strong></div>
          <div><span>${text('승인 한도')}</span><strong data-ot="allowance"></strong></div>
          <div><span>${text('보유 POL')}</span><strong data-ot="pol-balance"></strong></div>
          <div><span>${text('예상 수수료')}</span><strong data-ot="fees"></strong></div>
          <p data-ot="deficit"></p>
          <p data-ot="capability"></p>
          <p data-ot="expiry"></p>
        </div>
        <p data-ot="diagnostic" role="status" hidden></p>
        <a data-ot="ilo" class="ot-primary"></a>
        <button type="button" class="ot-secondary" data-ot="waiting" disabled hidden>원터치 ILO 준비 중</button>
      </div>
    </div>
    <details data-ot="share" class="ot-share" hidden>
      <summary>초대 링크와 QR 코드</summary>
      <div class="ot-share-body">
        <div class="ot-net" role="group" aria-label="참여 네트워크">
          <button type="button" data-ot="pol" aria-pressed="true">POL</button>
          <button type="button" data-ot="bot" aria-pressed="false">BOT</button>
        </div>
        <p data-ot="network-note"></p>
        <div class="ot-fields" data-ot="fields">
          <label for="ot-ref">추천인 주소 또는 초대 링크</label>
          <div class="ot-input ot-code"><input id="ot-ref" data-ot="ref" placeholder="0x…" maxlength="17000" autocomplete="off" spellcheck="false"></div>
          <button type="button" class="ot-default" data-ot="default">기본 추천인 사용</button>
          <p class="ot-error" role="status" data-ot="notice" hidden></p>
          <button type="button" class="ot-primary" data-ot="verify">추천인 확인</button>
          <div class="ot-invite" data-ot="link" hidden>
            <h3>추천인 확인 완료</h3>
            <bdi data-ot="verified"></bdi>
            <canvas data-ot="qr" role="img" aria-label="원터치 가입 QR 코드"></canvas>
            <input readonly data-ot="url" aria-label="원터치 가입 링크">
            <button type="button" class="ot-primary" data-ot="copy">링크 복사</button>
            <a class="ot-secondary" data-ot="open">초대 링크 열기</a>
          </div>
        </div>
      </div>
    </details>`;
  let network=137,lookup=0;
  function clear(){
    lookup++;el('notice').hidden=el('link').hidden=true;
    el('verify').disabled=el('verify').hidden=false;
    el('verify').textContent=text('추천인 확인');
    el('open').removeAttribute('href');el('url').value='';
    el('copy').textContent=text('링크 복사');
  }
  function choose(next){
    network=next;clear();
    el('pol').setAttribute('aria-pressed',String(network===137));
    el('bot').setAttribute('aria-pressed',String(network===677));
    const held=next===677 && botPaused();
    el('fields').hidden=held;
    const custody=next===137 && !polygonRoute && v2Release?.chainId===137 && v2Release.mode==='custody-only' && !!v2Release.sale;
    el('network-note').textContent=text(held?botHold:custody?
      'POL 가입 후 회원 화면에서 일반 납입 가능 여부를 확인하세요. 지갑에서 USDC 승인과 납입을 별도로 확인합니다.':next===137&&!polygonRoute?
      'POL 가입 후 회원 화면에서 신규 ILO에 참여하세요.':
      next===137?'가입과 납입을 지갑에 한 번에 요청합니다.':'가입과 납입은 지갑에서 각각 승인합니다.');
  }
  el('pol').onclick=()=>choose(137);el('bot').onclick=()=>choose(677);
  el('default').onclick=()=>{clear();el('ref').value=polygon.root;};
  el('ref').oninput=clear;
  el('ref').onkeydown=event=>{if(event.key==='Enter' && !el('verify').hidden)el('verify').click();};
  choose(network);
  el('share').ontoggle=()=>{if(!el('share').open)clear();};
  el('verify').onclick=async()=>{
    if(network===677 && botPaused())return;
    clear();const ticket=lookup;
    el('verify').disabled=true;el('verify').textContent=text('추천인 확인 중');
    try{
      const result=await verifyInvite(ethers,el('ref').value,network,location.origin);
      if(!live() || ticket!==lookup)return;
      el('verified').textContent=result.ref;el('open').href=result.url;el('url').value=result.url;
      el('qr').hidden=true;
      if(result.url.length<=1000 && window.AegoraInviteQR){
        try{window.AegoraInviteQR.draw(el('qr'),result.url);el('qr').hidden=false;}catch{}
      }
      el('verify').hidden=true;el('link').hidden=false;
      if(el('share').open)el('link').scrollIntoView({block:'nearest'});
    }catch(err){
      if(!live()||ticket!==lookup)return;
      clear();el('notice').hidden=false;
      el('notice').textContent=text(err.message==='network'?'초대 링크와 같은 네트워크를 선택하세요.':
        err.message==='invite'?'추천인 주소와 초대 링크를 확인하세요.':'조회가 지연되고 있습니다. 다시 시도하세요.');
    }
  };
  el('copy').onclick=async()=>{
    const ticket=lookup;
    try{await navigator.clipboard.writeText(el('url').value);
      if(ticket===lookup)el('copy').textContent=text('복사 완료');
    }catch{if(ticket===lookup){el('url').select();el('copy').textContent=text('선택한 링크를 복사하세요.');}}
  };
  if(!owner){el('state').textContent=text('지갑 연결 중');return;}
  el('wallet').textContent=(names[id]||'')+' · '+short(owner);el('wallet').title=owner;
  el('retry').onclick=()=>mount(panel);
  try{
    const status=await participationStatus(wallet,id);
    const current=memberRoute(status,owner,id,polygonRoute,lang);
    const direct=id===137 && current.local && status.registry===polygon.registry && polIloRelease?.chainId===137;
    if(!live())return;
    el('state').textContent=text('지갑 확인 완료');
    el('share').hidden=false;
    el('asset').textContent=current.network+' · '+symbol(id);
    el('unit').textContent=symbol(id);
    el('reward-name').textContent=id===137 && polygonRoute?'gsAGR':'AGR';
    const link=el('ilo');
    const normal=id===137 && current.local && !polygonRoute && v2Release?.chainId===137 && !!v2Release.sale;
    el('legacy-quote').hidden=normal;
    if(normal)current.url='/one-touch/?mode=member&chain=137';
    const note=id===56?'BNB의 USDT 납입은 준비 중입니다.':
      !current.local?(id===137?'BOT에 가입된 지갑입니다. 가입한 네트워크로 전환하세요.':'POL에 가입된 지갑입니다. 가입한 네트워크로 전환하세요.'):
      id===677?botHold:!current.url?'Polygon 회원 등록과 지갑 연결을 확인하세요.':
      '기존 추천인이 유지됩니다. 다시 가입할 필요가 없습니다.';
    el('availability').textContent=text(normal?'Polygon 일반 납입 화면에서 수량과 조건을 확인하세요. 자동 스테이킹은 적용되지 않습니다.':note);
    if(direct){
      link.href='/dashboard/pol-ilo/?chain=137'+(['ko','zh','ja','fr','ru'].includes(lang)?'&lang='+lang:'');
      link.textContent=text('POL 회원 납입·상환');
    }else if(current.url){
      link.href=current.url;link.textContent=text(normal?'V2 일반 납입 · 주문 조회 · 출금':'원터치 ILO 참여');
    }else if(id===677 && current.local){
      link.href='#activity';link.textContent=text('활동 내역');
    }else{
      link.hidden=true;
      if(id===137 && current.local)el('waiting').hidden=false;
    }
    el('body').hidden=false;
    const amount=el('amount'),buttons=panel.querySelectorAll('[data-value]');
    const check=el('check'),diagnostic=el('diagnostic'),budget=el('budget');
    check.hidden=id!==137 || !current.local || !polygonRoute;
    if(id===137 && !polygonRoute && !normal){
      if(direct)el('availability').textContent=text('공동 준비금 10%는 개인 상환 대상에서 제외됩니다. AGR은 양도할 수 없으며 상환 시 비례 소각됩니다.');
      const detail=document.createElement('a');
      detail.href='/one-touch/?chain=137'+(['zh','ja','fr','ru'].includes(lang)?'&lang='+lang:'')+'#ilo-preview';
      detail.textContent=text('ILO 상환 조건 · 120 USDC 예시');
      detail.className='ot-secondary';
      el('availability').after(detail);
    }
    let revision=0,expire;
    function clearCheck(){
      clearTimeout(expire);
      revision++;
      diagnostic.hidden=budget.hidden=true;
      check.disabled=false;
    }
    check.onclick=async()=>{
      if(!live() || check.disabled || check.hidden)return;
      clearCheck();
      const seq=revision;
      const valid=()=>live() && seq===revision;
      const notice=k=>{diagnostic.hidden=false;diagnostic.textContent=text(k);};
      let n;
      try{n=readAmount(estimate(amount.value,id).value);}catch{}
      if(!n){notice(wholeAmount);amount.focus();return;}
      if(n<100000000n || n>50000000000n){
        notice('100~50,000 USDC 사이의 금액을 선택하세요.');amount.focus();return;
      }
      check.disabled=true;
      notice('잔액과 합산 결제 지원 여부를 확인하고 있습니다. 서명과 송금은 없습니다.');
      const send=(method,params)=>wallet.provider.request({method,params});
      let timer;
      try{
        const [q,caps]=await Promise.race([
          Promise.all([preflight(ethers,send,owner,n),capabilities(send,owner)]),
          new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),30000);})
        ]);
        if(!valid())return;
        if(!q.joined || Number(q.validUntil)*1000<=Date.now())throw Error('stale');
        diagnostic.hidden=true;
        const show=(k,v)=>{el(k).textContent=v;};
        const pol=(v,up=false)=>display((v+(up?999999999999n:0n))/1000000000000n,6)+' POL';
        show('balance',display(q.balance,6));
        show('allowance',display(q.allowance,6)+' USDC');
        show('pol-balance',pol(q.native));
        show('fees',feeSummary(q.steps.length,pol(q.fees,true)));
        show('check-state',q.steps.map(k=>text({reset:'승인 초기화',approve:'USDC 승인',subscribe:'ILO 납입'}[k])).join(' → '));
        show('deficit',q.shortage?text('가스비 제외 부족액')+' ≈ '+pol(q.shortage,true):text('실제 네트워크 가스비가 추가로 필요합니다.'));
        show('capability',text(caps==='supported'?'지갑이 합산 결제 지원을 표시했습니다.':
          caps==='ready'?'지갑에서 합산 결제가 아직 활성화되지 않았습니다.':'지갑의 합산 결제 지원을 확인할 수 없습니다.'));
        show('expiry',text('건당 $0.50 · 가스비 별도 · 견적 만료')+' '+new Date(Number(q.validUntil)*1000).toLocaleTimeString(lang,{hour12:false}));
        if(n>q.max || n>q.balance)notice('참여 한도 또는 USDC 잔액을 초과했습니다.');
        else if(!q.open || !polygonRoute)notice('사전 점검만 가능합니다. 납입은 닫혀 있습니다.');
        budget.hidden=false;
        expire=setTimeout(()=>{if(valid()){clearCheck();notice('견적이 만료됐습니다. 다시 점검하세요.');}},
          Number(q.validUntil)*1000-Date.now());
      }catch{
        if(valid())notice('Polygon 잔액이나 시세를 확인하지 못했습니다. 지갑 네트워크를 확인한 후 다시 점검하세요.');
      }finally{clearTimeout(timer);if(valid())check.disabled=false;}
    };
    const update=()=>{
      clearCheck();
      const raw=amount.value.trim();
      let q;
      try{q=estimate(raw,id);}catch{}
      for(const button of buttons)button.setAttribute('aria-pressed',String(raw===button.dataset.value));
      el('usdr').textContent=q?display(q.usdr,6):'—';
      el('reward').textContent=q?display(q.reward,9):'—';
      if(directPreview){
        el('reserve').textContent=q?display(chainPreview(id,q.value).reserve,6):'—';
        el('error').textContent=text(wholeAmount)+' (100–'+max+' USDC)';
      }
      el('error').hidden=!raw || !!q;amount.setAttribute('aria-invalid',String(!el('error').hidden));
    };
    // Carry a quote only. The destination independently verifies the wallet,
    // network, sale and allowance. Never initiate a signing request here.
    link.onclick=event=>{
      if(!live()){event.preventDefault();return;}
      if(direct || normal || !current.url)return;
      let value;
      try{value=estimate(amount.value,id).value;}catch{
        if(amount.value.trim()){event.preventDefault();amount.focus();return;}
      }
      saveQuote(owner,polygonRoute,value);
    };
    amount.oninput=update;
    for(const button of buttons)button.onclick=()=>{amount.value=button.dataset.value;update();};
  }catch{
    if(live()){el('state').textContent=text('회원 확인 실패');el('retry').hidden=false;}
  }
}
