'use strict';
const $ = s => document.querySelector(s);
const glyphs={
 touch:'<path d="M4 11a6 6 0 1 1 11-4M7 9a3 3 0 1 1 6-1.5"/><path d="M9 14V8a1.5 1.5 0 0 1 3 0v5-1a1.5 1.5 0 0 1 3 0v1a1.5 1.5 0 0 1 3 0v1a1.5 1.5 0 0 1 3 0v2c0 3-2 6-5 6h-3q-2 0-3.5-1.5L5 15a1.65 1.65 0 0 1 2.5-2L9 14Z"/>',
 portfolio:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12q9 5 18 0m-9 0v3"/>',
 banknote:'<rect x="2.5" y="5.5" width="19" height="13" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 12h1m10 0h1"/>',
 bullion:'<path d="m9 5-1 5h8l-1-5H9ZM4 13l-2 6h9l-1-6H4Zm10 0-1 6h9l-2-6h-6Z"/>',
 ai:'<path d="m12 3 2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3Z"/><path d="M20 2v4m-2-2h4"/>',
 chip:'<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M9 3v3m6-3v3M9 18v3m6-3v3M3 9h3m-3 6h3m12-6h3m-3 6h3"/>',
 factory:'<path d="M3 21V9l6 3V8l6 3 1-8h3l2 18H3Zm3-5h2m3 0h2m3 0h2"/>',
 realAssets:'<path d="m3 8 9-5 9 5-9 5-9-5Zm0 0v8l9 5 9-5V8m-9 5v8"/>',
 aircraft:'<path d="m12 2 1.5 1.5v5L21 14v2l-7.5-3v5l2 2v1L12 20l-3.5 1v-1l2-2v-5L3 16v-2l7.5-5.5v-5L12 2Z"/>',
 ship:'<path d="M5 13V8h14v5M9 8V4h6v4M3 14l9-4 9 4-3 5m-12 0-3-5m9-4v8M2 21q2.5 0 5-2 2.5 2 5 2t5-2q2.5 2 5 2"/>',
 building:'<path d="M3 21h18M5 21V6l9-3v18m0-12h5v12M8 9h2m-2 4h2m-2 4h2m8-4h1"/>',
 dashboard:'<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/>',
 stake:'<path d="m3 8 9-5 9 5-9 5-9-5Zm0 4 9 5 9-5M3 16l9 5 9-5"/>',
 swap:'<path d="M3 8h17m-4-4 4 4-4 4M21 16H4m4-4-4 4 4 4"/>',
 reward:'<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12M12 8C6 9 5 4 8 3c2-1 4 2 4 5Zm0 0c6 1 7-4 4-5-2-1-4 2-4 5Z"/>',
 gov:'<path d="m2 8 10-5 10 5M3 9h18M5 11v7m5-7v7m4-7v7m5-7v7M2 21h20"/>',
 activity:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
 book:'<path d="M4 4h13a2 2 0 0 1 2 2v14H6a2 2 0 0 1-2-2Zm0 13h15M8 8h7"/>',
 wallet:'<path d="M4 6h15l-1-3L5 5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h15V7H5"/><path d="M20 11h-6v5h6m-4-2.5h.1"/>',
 coins:'<ellipse cx="10" cy="6" rx="7" ry="3"/><path d="M3 6v4c0 3 7 4 12 2M3 10v4c0 2 4 3 7 3"/><ellipse cx="16.5" cy="15.5" rx="4.5" ry="2.5"/><path d="M12 15.5v3c0 3 9 3 9 0v-3"/>',
 growth:'<path d="m3 16 6-6 4 4 8-9m-6 0h6v6"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',right:'<path d="m9 5 7 7-7 7"/>',menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',transfer:'<path d="m3 10 18-7-7 18-3-8-8-3Zm8 3 5-5"/>',
 x:'<path d="m5 5 14 14M19 5 5 19"/>',leaf:'<path d="M20 3C8 3 3 8 5 15c2 6 12 5 14-4l1-8Zm-16 18c2-5 5-8 11-12"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.7 2.7 0 1 1 4.5 2c-1.5 1-2 1.4-2 3m0 3h.01"/>',
 sliders:'<path d="M3 7h8m4 0h6M3 17h3m4 0h11"/><circle cx="13" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'
};
function icon(k){return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+glyphs[k]+'</svg>'}
glyphs.lab=glyphs.sliders;
const pages={lab:'동작 테스트',dashboard:'대시보드',stake:'스테이킹',swap:'스왑',reward:'보상 센터',gov:'거버넌스',activity:'활동 내역'};
const beta = window.AegoraBeta;
const developerView = document.documentElement.hasAttribute('data-show-lab');
if (!developerView) delete pages.lab;
if (beta) {
  for (const [key, panel] of Object.entries(beta.panels)) {
    pages[key] = panel.title;
    glyphs[key] = glyphs[panel.icon];
  }
}
const pageTitles={...pages,dashboard:'자산 대시보드'};
const descriptions={lab:'두 계정과 가상 시계로 Aegora의 설계 동작을 검증하세요.',dashboard:'예치 자산과 리베이스 보상을 한눈에 확인하세요.',stake:'AGR 예치부터 원금 전송과 출금 견적까지 확인하세요.',swap:'참고 환율로 AGR와 USDC의 예상 교환 수량을 확인하세요.',reward:'정적 보상과 동적 수당의 청구 상태를 확인하세요.',gov:'리베이스 금리 변경 안건과 투표 현황을 확인하세요.',activity:'연습 계정의 예치·보상·전송 내역입니다.'};
if (beta) {
  Object.assign(descriptions, {dashboard:'연결 지갑과 예치 현황을 확인하세요.',activity:'연결 지갑의 활동을 확인하세요.',stake:'AGR 스테이킹과 언스테이킹을 확인하세요.',swap:'네트워크별 USDR 스왑과 수수료를 확인하세요.',lab:'동작별 점검 항목과 연습 계정을 살펴보세요.'});
  for (const [key,panel] of Object.entries(beta.panels)) descriptions[key] = panel.intro;
}
const PREC=Simulator.U, storeKey='aegora.demo.ledger.v2';
const epochBalances=[10000,10027,10054.0729,10081.21889683];
function loadLedger(){
  try{const v=JSON.parse(localStorage.getItem(storeKey));if(v){
    for(const key of ['A','B']) {
      const wallet=v.wallets[key];
      if(wallet.usdc===undefined && wallet.usdt!==undefined)wallet.usdc=(key==='A'?5000:1000)*PREC;
    }
    return Simulator.validate(v);
  }}catch{}
  const seed=Simulator.fresh();
  try{
    const old=JSON.parse(localStorage.getItem('aegora.design.v1'));
    if(old && Array.isArray(old.logs) && Array.isArray(old.queue)){
      const a=seed.wallets.A;
      for(const field of ['agr','principal','reward','vote','logs'])a[field]=old[field];
      a.queue=old.queue.map(q=>({...q,id:seed.requestId++}));
      return Simulator.validate(seed);
    }
  }catch{}
  return Simulator.fresh();
}
let ledger=beta ? Simulator.fresh() : loadLedger(),state=ledger.wallets[ledger.active];
const now=()=>ledger.time;
const summed=()=>state.principal+state.reward;
function esc(s){return String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
function datetime(ms){return new Intl.DateTimeFormat(document.documentElement.lang,{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(ms)}
function fmt(v,dp=2){return (v/PREC).toLocaleString(document.documentElement.lang,{minimumFractionDigits:dp,maximumFractionDigits:dp})}
function qty(v){return (v/PREC).toLocaleString(document.documentElement.lang,{maximumFractionDigits:9})}
function readAmount(s,invalid=0){if(['fr','ru'].includes(document.documentElement.lang))s=s.replace(',','.');if(!/^\d{1,7}(?:\.\d{1,9})?$/.test(s))return invalid;const [integer,dec='']=s.split('.');const val=Number(BigInt(integer)*BigInt(PREC)+BigInt(dec.padEnd(9,'0')));return Number.isSafeInteger(val)?val:invalid}
function readStakingAmount(s){return /^\d{1,7}$/.test(s)?readAmount(s,null):null}
const stakingAmountError='수량을 확인하세요. 소수점 없이 정수만 입력할 수 있습니다.';
function percent(v,pc){return Number(BigInt(v)*BigInt(pc)/100n)}
function save(){if(beta)return;try{localStorage.setItem(storeKey,JSON.stringify(ledger))}catch{}}
let timer,range=24,filter='all',stakeMode='deposit',rewardMode='static',govMode='budget',swapDir='buy',days=0;
const labels={deposit:'스테이킹',exit:'언스테이킹'};
function notify(msg){const el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('show'),2600)}
function page(){
  const key=location.hash.slice(1);
  if(!key && beta?.panels.invite && (new URLSearchParams(location.search).has('ref') || new URLSearchParams(location.search).get('view')==='invite'))return 'invite';
  if(beta && key==='stake/exit')return 'stake';
  if(Object.hasOwn(pages,key))return key;
  const root=key.split('/')[0];
  return beta?.catalogs && Object.hasOwn(beta.catalogs,root)?root:'dashboard';
}
function go(key,mode){
  if(beta && key==='stake'){
    const target=mode==='exit'?'stake/exit':'stake';
    setMenu(false);
    if(location.hash==='#'+target)render();else location.hash=target;
    return;
  }
  if(key==='stake'&&mode)stakeMode=mode;if(key==='reward'&&mode)rewardMode=mode;setMenu(false);if(page()===key)render();else location.hash=key
}
function setMenu(open){
  const restoreFocus=!open && document.body.classList.contains('menu') && $('#rail').contains(document.activeElement);
  document.body.classList.toggle('menu',open);
  const toggle=$('.hamb');
  toggle?.setAttribute('aria-expanded',String(open));
  if(restoreFocus)toggle?.focus({preventScroll:true});
}
function iloPath(){return '/'+document.documentElement.lang.split('-')[0]+'/ilo/';}
function apkMenuLabel(){
  const choices={ko:'아고라 AI 앱 다운로드',en:'Download Aegora AI app',zh:'下载 Aegora AI 应用',ja:'Aegora AIアプリをダウンロード',fr:'Télécharger l’application Aegora AI',ru:'Скачать приложение Aegora AI'};
  const requested=new URLSearchParams(location.search).get('lang');
  const lang=Object.hasOwn(choices,requested)?requested:document.documentElement.lang.split('-')[0];
  return Object.hasOwn(choices,lang)?choices[lang]:choices.ko;
}
function header(k){
const root=k.split('/')[0];
const nav=(key)=>{
  const selected=k===key;
  return '<a href="#'+key+'" class="nav '+(selected||root===key?'on':'')+'" '+(selected?'aria-current="page"':'')+'>'+icon(key)+pages[key]+'</a>';
};
function catalogNav(key){
  const categories=Object.keys(beta.catalogs[key].categories);
  const children=root===key ? '<div class="catalog-subnav">'+categories.map(slug=>nav(key+'/'+slug)).join('')+'</div>' : '';
  return nav(key)+children;
}
$('#rail').innerHTML=[
  '<a class="brand aegora-wordmark" href="#dashboard" aria-label="Aegora 대시보드"><span class="aegora-wordmark-frame"><img src="/introduction/aegora-wordmark.webp" alt="" width="1536" height="512"></span></a>',
  '<div class="raillabel">워크스페이스</div><nav aria-label="워크스페이스">',
  nav('dashboard'), beta?.panels['one-touch'] ? nav('one-touch') : '',
  ['stake','swap','reward'].map(nav).join(''),
  beta ? '<a href="'+iloPath()+'" class="nav">'+icon('wallet')+'1차 ILO 모집</a>' : '<a href="intake.html" class="nav">'+icon('wallet')+'멀티체인 입금</a>',
  '</nav><div class="raillabel">프로토콜</div><nav aria-label="프로토콜">',
  ['gov','activity'].map(nav).join(''), '</nav>',
  '<div class="raillabel">더보기</div><nav aria-label="더보기">',
  ['invite','whitepaper'].filter(key=>Object.hasOwn(pages,key)).map(nav).join(''), '</nav>',
  beta?.catalogs ? '<div class="raillabel">투자 분야</div><nav aria-label="투자 분야">'+
    ['rwa','finance','ai-trends'].map(catalogNav).join('')+'</nav>' : '',
  beta?.panels['aegora-ai'] ? '<div class="raillabel">생태계</div><nav aria-label="생태계">'+
    ['aegora-ai','card','pay'].map(nav).join('')+'</nav>' : '',
  developerView ? '<div class="raillabel">개발 도구</div><nav aria-label="개발 도구">' : '',
  !developerView ? '' : beta ? nav('lab') : '<span>'+icon('lab')+'테스트 콘솔</span>'+
  '<span>'+icon('lab')+'BOT 발행·ILO 테스트</span>', developerView ? '</nav>' : '',
  '<div class="railfoot"><button data-action="guide">'+icon('book')+'이용 가이드</button><small>Aegora Protocol</small><a class="app-apk-link" href="/downloads/aegora-ai-beta-v0.2.3.apk" download="aegora-ai-beta-v0.2.3.apk"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" stroke-linecap="round" stroke-linejoin="round"/></svg><span>'+apkMenuLabel()+'</span><small>APK · Beta</small></a></div>'
].join('');
$('#top').innerHTML='<div class="crumb"><button class="hamb" aria-controls="rail" aria-label="메뉴" aria-expanded="'+document.body.classList.contains('menu')+'" data-action="menu">'+icon('menu')+'</button>'+
  '<a class="top-brand aegora-wordmark" href="#dashboard" aria-label="Aegora 대시보드"><span class="aegora-wordmark-frame"><img src="/introduction/aegora-wordmark.webp" alt="" width="1536" height="512"></span></a></div><div class="toptools">'+(document.getElementById('language-menu')?.innerHTML || '')+(beta?'<a class="beta-ilo" href="'+iloPath()+'" aria-label="1차 ILO 모집">ILO</a>':'')+'<span class="mode">'+(beta?'':'모의 거래')+'</span>'+(beta?'<button type="button" data-tp-connect aria-label="지갑 연결"><span data-tp-label>지갑 연결</span></button>':'<button class="wallet" data-action="wallet">'+icon('wallet')+'계정 '+ledger.active+'</button>')+(window.AegoraPreviewLocale?.control()||'')+'</div>'}
function button(txt,act,cls='primary'){return '<button class="'+cls+'" data-action="'+act+'">'+txt+'</button>'}
function sums(items){return '<div class="summary">'+items.map(([k,v])=>'<div class="sumrow"><span>'+k+'</span><b>'+v+'</b></div>').join('')+'</div>'}
function action(k,title,sub,act,color=''){return '<button class="actionrow" data-action="'+act+'"><span class="actionicon '+color+'">'+icon(k)+'</span><span class="actiontext"><strong>'+title+'</strong><small>'+sub+'</small></span>'+icon('right')+'</button>'}
function logRows(items){if(!items.length)return '<p class="empty">해당 활동이 없습니다.</p>';return items.map(item=>'<div class="logrow"><span class="miniicon">'+icon(Object.hasOwn(pages,item.type)?item.type:'activity')+'</span><span class="logname">'+esc(item.name)+'<small>'+pages[item.type]+'</small></span><time>'+new Intl.DateTimeFormat(document.documentElement.lang,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Bangkok'}).format(item.time)+'</time><b>'+esc(item.value)+'</b></div>').join('')}
function metric(ic,title,value,caption){return '<div class="metric"><div class="mlabel"><span class="miniicon">'+icon(ic)+'</span>'+title+'</div><div class="mvalue">'+value+'</div>'+caption+'</div>'}
function chart(){const start=3-range/8, data=epochBalances.slice(start);const lo=Math.floor(data[0]/10)*10,hi=Math.ceil(data.at(-1)/10)*10,top=15,bottom=119,left=55,right=495;
const y=v=>bottom-(v-lo)/(hi-lo)*(bottom-top),x=i=>left+i*(right-left)/(data.length-1);
let path='M '+x(0)+' '+y(data[0]);for(let i=1;i<data.length;i++)path+=' H '+x(i)+' V '+y(data[i]);
let lines='';for(let j=0;j<=3;j++){const val=lo+(hi-lo)*j/3,yp=y(val);lines+='<line x1="'+left+'" y1="'+yp+'" x2="'+right+'" y2="'+yp+'" stroke="var(--border)" stroke-dasharray="3 4"/><text x="1" y="'+(yp+4)+'">'+Math.round(val).toLocaleString(document.documentElement.lang)+'</text>'}
const dots=data.map((v,i)=>'<circle cx="'+x(i)+'" cy="'+y(v)+'" r="3.7" stroke="var(--blue)" fill="white" stroke-width="2"><title>'+((start+i)*8)+'시간 · '+v+' sAGR</title></circle><text text-anchor="'+(i===0?'start':i===data.length-1?'end':'middle')+'" x="'+x(i)+'" y="143">'+((start+i)*8)+'시간</text>').join('');
return '<svg class="chart" viewBox="0 0 510 150" preserveAspectRatio="none" role="img" aria-label="'+range+'시간 기준 예치의 리베이스 추이"><defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#558cf4" stop-opacity=".36"/><stop offset="1" stop-color="#a9c8ff" stop-opacity=".06"/></linearGradient></defs>'+lines+'<path d="'+path+' V '+bottom+' H '+left+' Z" fill="url(#area)"/><path d="'+path+'" fill="none" stroke="var(--blue)" stroke-width="2.5" vector-effect="non-scaling-stroke"/>'+dots+'</svg>'}
function accountLine(label){
  return '<p class="tp-line">'+label+'<b data-tp-address>연결 전</b></p>';
}
function explorerActivity(){
  const account=window.AegoraAccount.address;
  if(!account) return '<p class="empty">지갑을 연결하면 BOT 탐색기에서 거래 내역을 확인할 수 있습니다.</p>';
  if(window.AegoraAccount.chainId!==AegoraChains.bot.id) return '<p class="empty">거래 내역을 보려면 BOT 메인넷을 선택해 주세요.</p>';
  return '<a class="beta-more" href="'+AegoraChains.bot.explorer+'/address/'+account+'" target="_blank" rel="noopener noreferrer">BOT 탐색기에서 거래 내역 보기</a>';
}
function dashboard(){return (beta?'<a href="#one-touch" class="btn primary" style="display:block;text-align:center;margin-bottom:12px;padding:14px">원터치 참여</a><p class="tp-line" data-polygon-wallet hidden>Polygon PoS · <strong data-polygon-usdc>—</strong> USDC</p>':'')+'<section class="hero'+(beta?' wallet-balances':'')+'"><img class="art" src="/aegora-lavender-symbol.svg" width="192" height="192" alt=""><div><div class="herolabel">'+icon(beta?'wallet':'stake')+(beta?'지갑 잔액':'활성 스테이킹 잔액')+'</div>'+(beta?"<div class=\"wallet-usdr\"><p id=\"wallet-usdr-label\">USDR 예치 원금</p><div class=\"amount\" aria-labelledby=\"wallet-usdr-label\"><b data-wallet-balance=\"usdr-principal\" aria-label=\"원금 미확인\">—</b><em>USDR</em></div></div><dl class=\"wallet-breakdown\" aria-label=\"자산별 잔액\"><div><dt>AGR <small>지갑</small></dt><dd data-wallet-balance=\"agr\" aria-label=\"잔액 미확인\">—</dd></div><div><dt>sAGR <small>스테이킹</small></dt><dd data-wallet-balance=\"sagr\" aria-label=\"잔액 미확인\">—</dd></div><div><dt>gsAGR <small>거버넌스</small></dt><dd data-wallet-balance=\"gsagr\" aria-label=\"잔액 미확인\">—</dd></div><div><dt>채권 베스팅 <small>락업 중</small></dt><dd data-wallet-balance=\"vesting\" aria-label=\"잔액 미확인\">—</dd></div></dl><p class=\"wallet-balance-note\">잔액과 채권 정보가 연결되면 표시됩니다.</p>":'<div class="amount"><b>'+fmt(summed())+'</b><em>sAGR</em></div><div class="heroactions">'+button(icon('plus')+'스테이킹','deposit','prime')+button('언스테이킹','exit','outline')+'</div>')+'</div></section><section class="metrics" aria-label="자산 지표">'+
metric('coins',beta?'AGR 스테이킹 원금':'예치 원금',(beta?'—':fmt(state.principal))+'<span class="unit">'+(beta?'AGR':'sAGR')+'</span>','<div class="note">리베이스 보상 제외</div>')+
metric('growth','누적 정적 보상',(beta?'—':'+'+fmt(state.reward))+'<span class="unit">sAGR</span>','<div class="note">활성 잔액에 포함된 리베이스 보상</div>')+
metric('clock',beta?'에포크 주기':'다음 에포크',beta?'8시간':'<span id="clock">--:--:--</span>',beta?'':'<div class="epochline"><div class="meter"><i id="progress"></i></div><span class="note">8시간 주기</span></div>')+'</section><div class="deskgrid"><section class="card"><div class="titleline"><h2>리베이스 추이</h2><div class="modes" aria-label="차트 기간">'+[8,16,24].map(n=>'<button data-range="'+n+'" aria-pressed="'+(range===n)+'" class="'+(range===n?'on':'')+'">'+n+'H</button>').join('')+'</div></div><div class="legend">기준 예치 10,000 AGR · 테스트 이율 0.27%</div>'+chart()+'</section><section class="card"><h2>빠른 실행</h2><div class="actionlist">'+action('reward','보상 청구','기간별 소각률과 수령액 확인','rewards','amber')+action('swap','토큰 스왑','USDR 교환 견적','swap','violet')+action('stake','스테이킹','AGR 스테이킹 화면 열기','deposit')+'</div></section></div><section class="card activity"><div class="titleline"><h2>최근 활동</h2>'+button('전체 보기','activity','textbutton')+'</div>'+(beta?explorerActivity():logRows(state.logs.slice(0,3)))+'</section>'}
function tick(){if(!$('#clock'))return;const e=8*3600,remaining=Math.ceil((ledger.nextEpoch-ledger.time)/1000);$('#clock').textContent=[Math.floor(remaining/3600),Math.floor(remaining/60)%60,remaining%60].map(x=>String(x).padStart(2,'0')).join(':');$('#progress').style.width=(100*(e-remaining)/e)+'%'}
function tabs(items,active,type){return '<div class="formtabs">'+Object.entries(items).map(([val,label])=>'<button data-tab="'+type+'" data-value="'+val+'" aria-pressed="'+(active===val)+'" class="'+(active===val?'on':'')+'">'+label+'</button>').join('')+'</div>'}
function field(unit,limit){const whole=page()==='stake';return '<label>수량<div class="field"><input id="amount" type="text" inputmode="'+(whole?'numeric':'decimal')+'" autocomplete="off" placeholder="'+(whole?'0':'0.00')+'" aria-label="수량"'+(whole?' aria-describedby="error"':'')+'><span>'+unit+'</span>'+(beta?'':'<button type="button" class="max" data-action="max">최대</button>')+'</div></label>'+(beta?'':'<span class="note">사용 가능 '+qty(limit)+' '+unit+'</span>')}
function ctx(){let k=page();if(k==='stake')return {kind:stakeMode,limit:stakeMode==='deposit'?state.agr:state.principal,unit:stakeMode==='exit'?'AGR':stakeMode==='deposit'?'AGR':'sAGR'};
if(k==='reward')return {kind:'claim',limit:state.reward,unit:'AGR'};return {kind:swapDir,limit:swapDir==='buy'?state.usdc:state.agr,unit:swapDir==='buy'?'USDC':'AGR'}}
const fees=Simulator.fees;
function quote(kind,v){if(kind==='exit'){let fee=percent(v,5);return [['요청 원금',qty(v)+' AGR'],[beta?'첫날 예상 수수료 · 5%':'예상 수수료 · 5%',qty(fee)+' AGR'],['예상 실수령액',qty(v-fee)+' AGR'],...(beta?[['수익금고','<bdi style="overflow-wrap:anywhere">'+AegoraRevenueWallet+'</bdi>']]:[])]}
if(kind==='claim'){let fee=percent(v,fees[days]);return [['소각률',fees[days]+'%'],['소각 수량',qty(fee)+' AGR'],[days?'만기 수령액':'즉시 수령액',qty(v-fee)+' AGR']]}
if(kind==='transfer')return [['전송 수수료','0 sAGR'],['수신자 원금 증가',qty(v)+' sAGR']];
if(kind==='deposit')return [['예치 비율','1 AGR = 1 sAGR'],['수령 예측',qty(v)+' sAGR']];
return [['참고 환율(고정)','1 AGR = 2 USDC'],['예상 수령액',kind==='buy'?qty(Math.floor(v/2))+' AGR':qty(v*2)+' USDC']]}
function form(){const c=ctx(),kind=c.kind;let extra='';
if(beta && ['deposit','exit','claim','buy','sell'].includes(kind)){
  extra=accountLine(kind==='deposit'?'연결 주소':kind==='exit'?'AGR 수령 주소':kind==='claim'?'출금 수령 주소':'연결 주소');
}
if(beta && kind==='transfer') extra='<label>받는 주소<input placeholder="0x…" disabled></label>';
if(!beta && kind==='transfer'){const other=ledger.active==='A'?'B':'A';extra='<label>받는 연습 계정<select id="recipient"><option value="'+other+'">계정 '+other+'</option></select></label>';}
if(kind==='claim')extra+='<label>상환 대기 기간</label><div class="chips">'+Object.keys(fees).map(n=>'<button type="button" data-day="'+n+'" aria-pressed="'+(Number(n)===days)+'" class="'+(Number(n)===days?'on':'')+'">'+(n==='0'?'즉시':n+'일')+'</button>').join('')+'</div>';
return '<form class="flowform" id="operation">'+field(c.unit,c.limit)+extra+'<div id="quote">'+sums(quote(kind,0))+'</div><div class="message" id="error" role="alert"></div><button type="submit" class="primary"'+(beta?' aria-describedby="transaction-unavailable"':'')+'>'+(beta?'':'모의 ')+({deposit:'스테이킹',exit:'언스테이킹',transfer:'전송',claim:'청구',buy:'스왑',sell:'스왑'}[kind])+' 확인</button>'+(beta?'<p class="note" id="transaction-unavailable" role="status">이 거래는 준비 중입니다. 현재는 견적만 확인할 수 있으며 지갑 승인이나 서명을 요청하지 않습니다.</p>':'')+'</form>'}
function info(title,body){return '<section class="card"><h2>'+title+'</h2>'+body+'</section>'}
function staking(){return '<div class="pagegrid"><section class="card">'+tabs(labels,stakeMode,'stake')+'<h2>'+labels[stakeMode]+' 견적</h2>'+form()+'</section><div class="twocards">'+info('내 포지션','<div class="flowform">'+sums([['활성 잔액',(beta?'—':fmt(summed()))+' sAGR'],['예치 원금',(beta?'—':qty(state.principal))+' sAGR'],['누적 정적 보상',(beta?'—':qty(state.reward))+' sAGR']])+'</div>')+'</div></div>'}
function swapPage(){if(beta)return window.AegoraSwapPreview.render();return '<div class="pagegrid"><section class="card">'+tabs({buy:'USDC → AGR',sell:'AGR → USDC'},swapDir,'swap')+'<h2>토큰 교환</h2>'+form()+'</section>'+info(beta?'연결 계정 잔액':'연습 계정 잔액','<div class="flowform">'+(beta?sums([['BOT USDT','<span data-tp-balance>—</span>']]):sums([['AGR',qty(state.agr)],['USDC',qty(state.usdc)]]))+'</div><p class="detailp">이 견적에는 고정 환율을 적용합니다. 로컬 풀의 양방향 교환 방식은 <span>스왑 컨트랙트 테스트</span>에서 확인하세요.</p>')+'</div>'}
function rewards(){let body=rewardMode==='static'?'<h2>정적 보상 상환</h2>'+form():'<h2>동적 수당</h2><p class="detailp">동적 수당은 지급 조건과 계산식이 확정되면 적립량과 청구 가능액을 표시합니다.</p>';let items=state.queue.map((q,i)=>'<div class="queue"><strong>'+qty(q.amount)+' AGR</strong><p class="note">'+datetime(q.unlock)+' 만기</p>'+(now()>=q.unlock?'<button class="secondary" data-collect="'+q.id+'">만기 수령</button>':'<span class="pill">대기 중</span>')+'</div>').join('');
return '<div class="pagegrid"><section class="card">'+tabs({static:'정적 보상',dynamic:'동적 수당'},rewardMode,'reward')+body+'</section><div class="twocards">'+(beta?info('USDR 운용 정적수당','<p>운용원금에 8시간마다 0.03%씩 단리로 적립합니다. 납입 후 21일이 지나고 첫 8시간이 끝나면 적립이 시작됩니다.</p><a class="beta-more" href="/whitepapers/terms/#operating-interest">8시간당 단리 · 30일 2.70%</a> &nbsp; <a class="beta-more" href="/settlement/">월 정산 상태</a>'):'')+info('상환 대기 내역',beta?'<p class="empty">상환 내역 연동 준비 중입니다.</p>':items||'<p class="empty">대기 중인 청구가 없습니다.</p>')+info('정적 보상 소각률','<div class="flowform">'+sums(Object.entries(fees).map(([d,f])=>[d==='0'?'즉시':d+'일 대기',f+'%']))+'</div>')+'</div></div>'}
function govern(){if(beta)return window.AegoraRateGovernance.render();const budget=govMode==='budget';return '<div class="pagegrid"><section class="card">'+tabs({budget:'예산 투표',rate:'금리 투표'},govMode,'gov')+'<span class="pill">'+(budget?'예산 제안':'금리 제안')+'</span><h2 style="margin-top:13px">'+(budget?'생태계 개발 예산 배정':'금리 변경 안내')+'</h2><p class="detailp">'+(budget?'현재 투표할 수 있는 안건이 없습니다.':'활성 sAGR 지분을 기준으로 금리 변경에 참여하는 전용 투표입니다. 설계안은 1:1 gsAGR 전환과 다음 에포크 적용을 포함합니다. <span>gsAGR 컨트랙트 테스트</span>')+'</p><div class="flowform">'+(budget?(state.vote?sums([['내 모의 투표',state.vote]]):'<div class="chips">'+['찬성','반대','기권'].map(v=>'<button data-vote="'+v+'">'+v+'</button>').join('')+'</div>'):sums([['전환 비율','1 sAGR = 1 gsAGR'],['gsAGR 상환 소각','5%'],['우대율 적용','다음 에포크']]))+'</div></section>'+info(budget?'예산 제안 규칙':'금리 투표 기준','<div class="flowform">'+sums(budget?[['제안 기준','1%'],['투표 기간','5일'],['정족수','10%'],['가결 후 실행 대기','48시간']]:[['가결 기준','활성 지분 10%'],['일반 금리 상한','0.27% / 에포크'],['gsAGR 금리 상한','0.28% / 에포크']])+'</div>')+'</div>'}
function activity(){if(beta)return info('BOT 거래 내역',explorerActivity());const opts={all:'전체',stake:'스테이킹',reward:'보상',swap:'스왑',gov:'투표'};return '<section class="card">'+tabs(opts,filter,'filter')+logRows(state.logs.filter(l=>filter==='all'||l.type===filter))+'</section>'}
function render(){
document.getElementById('one-touch-panel')?.disposeIlo?.();
if (!developerView && ['#lab','#console','#regression','#bottest'].includes(location.hash)) {
  location.replace('#dashboard'); return;
}
if (beta && location.hash === '#ilo') { location.replace(iloPath()); return; }
let k=page();
// The member login return path preserves the hash, not in-memory tab state.
if(beta && k==='stake')stakeMode=location.hash==='#stake/exit'?'exit':'deposit';
header(k);document.title=pageTitles[k]+' · Aegora';const date=new Intl.DateTimeFormat(document.documentElement.lang,{year:'numeric',month:'long',day:'numeric',weekday:'short',timeZone:'Asia/Bangkok'}).format(k==='lab'?now():Date.now());$('#main').innerHTML='<div class="inner"><div class="heading"><div>'+(k==='whitepaper'?'<p class="wp-label">문서</p>':'')+'<h1>'+pageTitles[k]+'</h1><p>'+descriptions[k]+'</p></div><span class="date">'+icon('calendar')+date+'</span></div>'+(beta && (k==='dashboard'||k==='intake')?accountLine('입금 출처 · 출금 수령 주소'):'')+(beta?'<p class="tp-line" data-tp-status role="status"></p>':'')+
(beta && Object.hasOwn(beta.panels,k) ? beta.screen(k) : (k==='lab' && developerView ? lab() : ({dashboard,stake:staking,swap:swapPage,reward:rewards,gov:govern,activity}[k])()))+'</div>';
if(k==='dashboard') $('#main .inner').append(document.createElement('aegora-macro'));
if(beta) {
  if(!developerView) for(const link of $('#main').querySelectorAll('a[href$="#console"],a[href$="#regression"],a[href$="#lab"],a[href$="#bottest"]')) link.remove();
  if(k==='one-touch'){
    const panel=$('#one-touch-panel');
    import('/one-touch/workspace.mjs?v=inline-ilo-copy-check-1').then(module=>module.mount(panel)).catch(()=>{
      if(panel.isConnected)panel.textContent=window.AegoraPreviewLocale.translate('조회가 지연되고 있습니다. 다시 시도하세요.');
    });
  }
  if(k==='aegora-ai') void window.AegoraAI.mount();
  beta.lockControls($('#main'));window.AegoraAccount.paint();window.AegoraInvite?.sync();if(k==='swap')window.AegoraSwapPreview.check(document.getElementById('swap-preview'),{prompt:'wrong'});}
tick()}
let pending=null;
function modal(title,body,action,label){pending=action;$('#modal').innerHTML='<div class="titleline"><h2 id="dialog-title">'+title+'</h2>'+button(icon('x'),'close','ghost')+'</div>'+body+button(label||'확인',action?'confirm':'close');$('#dlg').setAttribute('aria-labelledby','dialog-title');$('#modal .ghost').setAttribute('aria-label','닫기');if(beta) beta.lockControls($('#modal'));if(!$('#dlg').open)$('#dlg').showModal()}
function close(){pending=null;$('#dlg').close()}
function review(){if(beta)return;const c=ctx(),raw=$('#amount').value.trim(),whole=page()==='stake',v=whole?readStakingAmount(raw):readAmount(raw),err=$('#error');if(whole&&v===null){err.textContent=stakingAmountError;return}if(v<=0||v>c.limit){err.textContent=whole?'사용 가능 잔액 내에서 0보다 큰 정수를 입력하세요.':'사용 가능 잔액 내에서 0보다 큰 수량을 입력하세요 (소수점 최대 9자리).';return}const to=c.kind==='transfer'?$('#recipient').value:undefined;
if(c.kind==='buy'&&v<2){err.textContent='최소 수령 단위에 도달하도록 수량을 늘려주세요.';return}
const kind=c.kind,day=days;
modal('모의 거래 확인','<p>계정 '+ledger.active+'의 모의 잔액에 반영됩니다.</p>'+sums([['요청 수량',qty(v)+' '+c.unit],...(to?[['받는 계정','계정 '+to]]:[])])+sums(quote(kind,v)),()=>applyOp({kind,amount:v,to,days:day},'연습 계정의 활동 내역에 기록했습니다.'),'연습 계정에 반영')}
document.addEventListener('click',e=>{const b=e.target.closest('button,a.nav,a.brand');if(!b)return;if(b.matches('a.nav,a.brand')){setMenu(false);return}if(beta&&!beta.canUse(b))return;const d=b.dataset;
if(d.switch){close();applyOp({kind:'select',to:d.switch},'계정 '+d.switch+'를 선택했습니다.');return}
if(developerView&&d.case!==undefined){runChecks([Number(d.case)]);return}
if(developerView&&d.action&&labAction(d.action))return;
if(d.range){range=Number(d.range);render();return}if(d.tab){if(d.tab==='stake'&&Object.hasOwn(labels,d.value)){if(beta){go('stake',d.value);return}stakeMode=d.value;}if(d.tab==='swap')swapDir=d.value;if(d.tab==='gov')govMode=d.value;if(d.tab==='reward')rewardMode=d.value;if(d.tab==='filter')filter=d.value;render();return}if(d.day!==undefined){days=Number(d.day);document.querySelectorAll('[data-day]').forEach(x=>{x.classList.toggle('on',Number(x.dataset.day)===days);x.setAttribute('aria-pressed',Number(x.dataset.day)===days)});$('#quote').innerHTML=sums(quote('claim',readAmount($('#amount').value)));return}if(d.collect!==undefined){applyOp({kind:'collect',id:Number(d.collect)},'만기 보상을 수령했습니다.');return}
if(d.vote&&!state.vote){modal('모의 투표 확인','<p>예산 제안에 '+d.vote+'를 선택합니다.</p>',()=>applyOp({kind:'vote',choice:d.vote},'모의 투표를 기록했습니다.'),'투표 기록');return}
switch(d.action){case 'menu':setMenu(!document.body.classList.contains('menu'));break;case 'deposit':case 'exit':go('stake',d.action);break;case 'swap':case 'activity':go(d.action);break;case 'rewards':go('reward','static');break;case 'max':$('#amount').value=(page()==='stake'?Math.floor(ctx().limit/PREC):ctx().limit/PREC).toLocaleString(document.documentElement.lang,{useGrouping:false,maximumFractionDigits:9});$('#amount').dispatchEvent(new Event('input',{bubbles:true}));break;case 'wallet':modal('연습 계정','<p>화면에서 사용하는 모의 잔액입니다.</p>'+sums([['사용 가능 AGR',qty(state.agr)+' AGR'],['사용 가능 USDC',qty(state.usdc)+' USDC'],['활성 스테이킹',qty(summed())+' sAGR']])+'<div class="labcontrols"><button class="secondary" data-switch="'+(ledger.active==='A'?'B':'A')+'">다른 연습 계정으로 전환</button></div>'+button('연습 계정 초기화','reset','soft'));break;case 'reset':modal('연습 계정 초기화','<p>이 브라우저에서 추가한 모의 거래와 투표를 지우고 초기 설정 잔액으로 되돌립니다.</p>',()=>{ledger=Simulator.fresh();state=ledger.wallets.A;lastAction='';save();render();notify('연습 계정을 초기화했습니다.')},'초기화');break;case 'guide':modal('이용 가이드',beta?'<p>메뉴에서 스테이킹, 스왑, 보상과 거버넌스 화면을 살펴보세요. 수량을 입력하면 참고 견적을 확인할 수 있습니다.</p><p>모집 조건과 참여 상태는 <a href="'+iloPath()+'">1차 ILO 모집</a>에서 확인하세요.</p>':'<p>대시보드에서 활성 sAGR와 원금을 확인하세요. 스테이킹에서는 예치·전송·출금 견적을, 보상 센터에서는 기간별 상환액을 체험할 수 있습니다.</p><p>이 기능은 모의 잔액을 사용합니다. 모든 처리는 이 브라우저에 저장됩니다.</p>');break;case 'close':close();break;case 'confirm':{const f=pending;close();if(f)f();break}}});
document.addEventListener('input',e=>{
  if(e.target.id!=='amount')return;
  const raw=e.target.value.trim();
  const stakingInput=page()==='stake';
  const value=stakingInput?readStakingAmount(raw):readAmount(raw,null);
  const invalid=stakingInput && raw!=='' && value===null;
  if(stakingInput)e.target.setAttribute('aria-invalid',String(invalid));
  $('#quote').innerHTML=invalid?'':sums(quote(ctx().kind,value??0));
  $('#error').textContent=invalid?stakingAmountError:'';
});
document.addEventListener('submit',e=>{if(e.target.id==='operation'){e.preventDefault();review()}});
$('#shade').onclick=()=>setMenu(false);document.addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)});
document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();$('#main').focus()});
window.addEventListener('aegora:account',()=>{
  if(!beta) return;
  if(['activity','dashboard','one-touch'].includes(page())) render();
  else window.AegoraAccount.paint();
});
window.addEventListener('hashchange',()=>{setMenu(false);render();window.scrollTo(0,0);$('#main').focus({preventScroll:true})});render();
const entryUrl=new URL(location.href);
if(entryUrl.searchParams.get('menu')==='open'){
  if(window.matchMedia('(max-width:800px)').matches)setMenu(true);
  entryUrl.searchParams.delete('menu');
  history.replaceState(history.state,'',entryUrl);
}
