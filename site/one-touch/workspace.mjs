// The dashboard session belongs to an existing member. Never turn it into
// a signup proof, or silently use that wallet as the next member's referrer.
import {referral,readAmount,outputs,route} from './flow.mjs';
import {polygon,polygonRoute} from './polygon.mjs';

const assets={137:'pol-usdc',677:'bot-usdt',56:'bnb-usdt'};
const names={137:'POL',677:'BOT',56:'BNB'};
const symbol=id=>id===137?'USDC':'USDT';
const text=k=>window.AegoraPreviewLocale?.translate(k)??k;
const short=address=>address.slice(0,6)+'…'+address.slice(-4);
const draftKey='aegora.ilo-prefill.v1';
const botHold='BOT 공식 달러 시세를 확인할 때까지 신규 결제는 보류됩니다.';
// The current release has no verified BOT/USD quote. Only an explicitly
// enabled checkout can open a new BOT payment path from the dashboard.
const botPaused=()=>window.AegoraCheckout?.paused?.(677)!==false;
export function memberRoute(status,owner,id,language){
  if(!owner || !Object.hasOwn(assets,id) || status?.address!==owner || status.chainId!==String(id) || status.joined!==true)
    throw Error('session');
  const lang=['ko','zh','ja','fr','ru'].includes(language)?language:'ko';
  return {network:names[id],asset:assets[id],local:status.localMember===true,
    url:'/'+lang+'/ilo/?asset='+assets[id]+'&from=one-touch'};
}

export function estimate(raw,id,language){
  if(!Object.hasOwn(assets,id))throw Error('network');
  const value=['fr','ru'].includes(language)?raw.replace(',','.'):raw;
  const amount=readAmount(value);
  const result=outputs(amount,{chainId:id});
  return {value:value.trim(),usdr:result.usdr,reward:result.gsAgr??result.agr};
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
  const live=()=>panel.isConnected && owner===wallet.address && id===Number(wallet.chainId);
  const el=key=>panel.querySelector('[data-ot="'+key+'"]');
  panel.innerHTML=`
    <div class="ot-switch" role="group" aria-label="참여 방식">
      <button type="button" data-ot="member" aria-pressed="true">내 지갑</button>
      <button type="button" data-ot="signup" aria-pressed="false">신규 지갑 가입</button>
    </div>
    <div data-ot="current" class="ot-card">
      <div class="ot-wallet"><span class="ot-dot"></span><span data-ot="wallet"></span>
        <span data-ot="state" role="status">회원 확인 중</span></div>
      <button type="button" class="ot-secondary" data-ot="retry" hidden>다시 확인</button>
      <div data-ot="body" hidden>
        <div class="ot-head"><h2>ILO 참여 금액</h2><span data-ot="asset"></span></div>
        <label class="ot-input"><input aria-label="참여 금액" data-ot="amount" autocomplete="off" inputmode="decimal" maxlength="22" placeholder="0.00"><b data-ot="unit"></b></label>
        <div class="ot-values">${[100,120,300,500].map(n=>'<button type="button" data-value="'+n+'" aria-pressed="false">'+n+'</button>').join('')}</div>
        <p data-ot="error" class="ot-error" role="alert" hidden>0보다 큰 금액을 소수점 여섯 자리까지 입력하세요.</p>
        <div class="ot-estimate" aria-live="polite"><h3>예상 수령량</h3>
          <div><span>USDR</span><strong data-ot="usdr">—</strong></div>
          <div><span>ILO · AGR</span><strong data-ot="reward">—</strong></div>
        </div>
        <p data-ot="availability"></p>
        <a data-ot="ilo" class="ot-primary"></a>
      </div>
    </div>
    <div data-ot="new" class="ot-card" hidden>
      <ol class="ot-progress"><li aria-current="step">추천인 확인</li><li>지갑 연결</li><li>가입 확인</li></ol>
      <h2>신규 지갑 가입</h2>
      <p>이미 가입한 지갑은 다시 가입할 수 없습니다. 새 지갑에서 초대 링크를 여세요.</p>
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
          <a class="ot-secondary" data-ot="open">새 지갑으로 계속하기</a>
        </div>
      </div>
    </div>`;
  let network=137,lookup=0;
  function clear(){
    lookup++;el('notice').hidden=el('link').hidden=true;
    el('verify').disabled=el('verify').hidden=false;
    el('verify').textContent=text('추천인 확인');
    el('open').removeAttribute('href');el('url').value='';
    el('copy').textContent=text('링크 복사');
    el('new').querySelector('li').setAttribute('aria-current','step');
    el('new').querySelector('li:nth-child(2)').removeAttribute('aria-current');
  }
  function choose(next){
    network=next;clear();
    el('pol').setAttribute('aria-pressed',String(network===137));
    el('bot').setAttribute('aria-pressed',String(network===677));
    const held=next===677 && botPaused();
    el('fields').hidden=held;
    el('network-note').textContent=text(held?botHold:next===137&&!polygonRoute?
      '지금은 POL 가입만 가능합니다. 가입하면 이후 신규 회원 전용 원터치 ILO에 참여할 수 없습니다.':
      '가입과 납입은 지갑에서 각각 승인합니다.');
  }
  function switchMode(signup){
    clear();el('current').hidden=signup;el('new').hidden=!signup;
    el('member').setAttribute('aria-pressed',String(!signup));
    el('signup').setAttribute('aria-pressed',String(signup));
  }
  el('signup').onclick=()=>switchMode(true);el('member').onclick=()=>switchMode(false);
  el('pol').onclick=()=>choose(137);el('bot').onclick=()=>choose(677);
  el('default').onclick=()=>{clear();el('ref').value=polygon.root;};
  el('ref').oninput=clear;
  el('ref').onkeydown=event=>{if(event.key==='Enter' && !el('verify').hidden)el('verify').click();};
  choose(network);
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
      el('new').querySelector('li').removeAttribute('aria-current');
      el('new').querySelector('li:nth-child(2)').setAttribute('aria-current','step');
      el('verify').hidden=true;el('link').hidden=false;
      el('link').scrollIntoView({block:'nearest'});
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
    const res=await fetch('/api/referrals/status',{method:'POST',credentials:'same-origin',cache:'no-store',
      signal:AbortSignal.timeout(15000),headers:{'Content-Type':'application/json'},body:'{}'});
    if(!res.ok)throw Error('session');
    const current=memberRoute(await res.json(),owner,id,lang);
    if(!live())return;
    el('state').textContent=text('기존 회원');
    el('asset').textContent=current.network+' · '+symbol(id);
    el('unit').textContent=symbol(id);
    const link=el('ilo');
    link.href=current.url;
    el('availability').textContent=text(id===137?'POL은 회원 가입만 가능합니다. USDC 납입은 준비 중입니다.':
      id===56?'BNB의 USDT 납입은 준비 중입니다.':!current.local?'BOT 등록 여부를 회원 가입 화면에서 확인하세요.':
      '기존 회원은 일반 ILO에서 한도와 승인 금액을 확인하세요.');
    link.textContent=text(id===677 && current.local?'일반 ILO에서 계속하기':'ILO 조건 확인');
    if(id===677 && !current.local){link.href='/membership/?chain=677';link.textContent=text('가입 상태 확인');}
    const held=id===677 && botPaused();
    if(held){
      el('availability').textContent=text(botHold);
      link.href='#activity';link.textContent=text('활동 내역');
    }
    el('body').hidden=false;
    const amount=el('amount'),buttons=panel.querySelectorAll('[data-value]');
    const update=()=>{
      const raw=amount.value.trim();
      let q;
      try{q=estimate(raw,id,lang);}catch{}
      for(const button of buttons)button.setAttribute('aria-pressed',String(raw===button.dataset.value));
      el('usdr').textContent=q?display(q.usdr,6):'—';
      el('reward').textContent=q?display(q.reward,9):'—';
      el('error').hidden=!raw || !!q;amount.setAttribute('aria-invalid',String(!el('error').hidden));
    };
    // Carry a quote only. The destination independently verifies the wallet,
    // network, sale and allowance. Never initiate a signing request here.
    link.onclick=event=>{
      if(!live()){event.preventDefault();return;}
      if(held || (id===677 && !current.local))return;
      let value;
      try{value=estimate(amount.value,id,lang).value;}catch{
        if(amount.value.trim()){event.preventDefault();amount.focus();return;}
      }
      try{
        sessionStorage.removeItem(draftKey);
        if(value)sessionStorage.setItem(draftKey,JSON.stringify({
          address:owner,chain:String(id),asset:current.asset,value,at:Date.now()
        }));
      }catch{} // Storage is optional in mobile wallet browsers.
    };
    amount.oninput=update;
    for(const button of buttons)button.onclick=()=>{amount.value=button.dataset.value;update();};
  }catch{
    if(live()){el('state').textContent=text('회원 확인 실패');el('retry').hidden=false;}
  }
}
