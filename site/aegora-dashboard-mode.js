'use strict';
const dashboardCatalogs = {
  rwa: {
    title:'RWA', icon:'realAssets', intro:'실물자산을 분야별로 살펴보세요.',
    navLabel:'RWA 카테고리', listTitle:'등록 자산', empty:'이 카테고리에 등록된 자산이 없습니다.',
    categories: {
      aviation: {title:'항공', icon:'aircraft', intro:'항공기와 항공 엔진'},
      maritime: {title:'선박', icon:'ship', intro:'여객선과 화물선 등 선박'},
      'real-estate': {title:'부동산', icon:'building', intro:'토지와 건물'}
    }
  },
  'ai-trends': {
    title:'AI 트렌드', icon:'ai', intro:'인공지능 기술을 활용 분야별로 살펴보세요.',
    navLabel:'AI 트렌드 카테고리', listTitle:'관련 프로젝트', empty:'이 카테고리에 등록된 프로젝트가 없습니다.',
    categories: {
      trading: {title:'AI 트레이딩', icon:'growth', intro:'시장 데이터 분석과 거래 전략'},
      computing: {title:'AI 컴퓨팅', icon:'chip', intro:'AI 모델 학습과 추론을 위한 컴퓨팅 인프라'},
      industry: {title:'AI 산업', icon:'factory', intro:'제조·물류·서비스 분야의 AI 활용'}
    }
  },
  finance: {
    title:'금융', icon:'portfolio', intro:'화폐, 원자재, 디지털자산을 살펴보세요.',
    navLabel:'금융 카테고리',
    categories: {
      currencies: {title:'화폐', icon:'banknote', intro:'세계 주요 국가·지역의 통화 20종',
        groups:[
          {title:'아시아·태평양', currencies:['KRW','JPY','CNY','INR','THB','SGD','IDR','AUD','NZD']},
          {title:'아메리카', currencies:['USD','CAD','MXN','BRL']},
          {title:'유럽', currencies:['EUR','GBP','CHF','SEK','NOK']},
          {title:'중동·아프리카', currencies:['SAR','ZAR']}
        ]},
      commodities: {title:'원자재', icon:'bullion', intro:'귀금속·산업금속·에너지·농산물 20종',
        groups:[
          {title:'귀금속', assets:[['금','XAU'],['은','XAG'],['백금','XPT']]},
          {title:'산업금속', assets:[['구리','Copper'],['알루미늄','Aluminium'],['니켈','Nickel'],
            ['아연','Zinc'],['주석','Tin'],['철광석','Iron ore']]},
          {title:'에너지', assets:[['브렌트유','Brent crude'],['천연가스','Natural gas'],['석탄','Coal']]},
          {title:'농산물', assets:[['밀','Wheat'],['옥수수','Maize'],['쌀','Rice'],['대두','Soybeans'],
            ['커피','Coffee'],['코코아','Cocoa'],['설탕','Sugar'],['면화','Cotton']]}
        ]},
      'digital-assets': {title:'디지털자산', icon:'coins', intro:'암호화폐와 주식 토큰',
        groups:[
          {title:'암호화폐', assets:[['비트코인','BTC'],['이더리움','ETH']]},
          {title:'주식 토큰', note:'xStocks는 각 회사의 주가를 추적하는 토큰화 증서입니다. 주주 의결권은 제공하지 않습니다.',
            assets:[
              ['스페이스엑스 xStock','SPCXx','https://assets.backed.fi/products/spacex-xstock'],
              ['애플 xStock','AAPLx','https://assets.backed.fi/products/apple-xstock'],
              ['엔비디아 xStock','NVDAx','https://assets.backed.fi/products/nvidia-xstock'],
              ['테슬라 xStock','TSLAx','https://assets.backed.fi/products/tesla-xstock']
            ]}
        ]}
    }
  }
};
const catalogPanels = {};
for (const [key,catalog] of Object.entries(dashboardCatalogs)) {
  catalogPanels[key] = catalog;
  for (const [slug,category] of Object.entries(catalog.categories)) {
    catalogPanels[key+'/'+slug] = category;
  }
}

const rwaTerms = [[180,20],[360,50],[720,120]];
const rwaDayLabels = {180:'180일',360:'360일',720:'720일'};
const rwaScale = 1000000n;

function rwaPrincipal(raw) {
  const locale = document.documentElement.lang;
  const value = new Intl.NumberFormat(locale).format(1.1).includes(',') ? raw.trim().replace(',', '.') : raw.trim();
  const parts = /^([0-9]{1,24})(?:\.([0-9]{1,6}))?$/.exec(value);
  if (!parts) return null;
  const units = BigInt(parts[1]) * rwaScale + BigInt((parts[2] || '').padEnd(6,'0'));
  return units > 0n ? units : null;
}

// USDR has six decimal places. The contract rounds the increase down to the smallest token unit.
function rwaNumber(units) {
  const scale = rwaScale;
  const format = new Intl.NumberFormat(document.documentElement.lang);
  const fraction = (units % scale).toString().padStart(6,'0').replace(/0+$/, '');
  if (!fraction) return format.format(units / scale);
  const separator = format.formatToParts(1.1).find(part => part.type === 'decimal').value;
  return format.format(units / scale) + separator + fraction;
}

function rwaAmounts(principal, percent) {
  if (principal === null) return ['—','—'];
  const reward = principal * BigInt(percent) / 100n;
  return [rwaNumber(reward), rwaNumber(principal + reward)];
}

function rwaLockupScreen() {
  const rows = rwaTerms.map(([days,percent]) => {
    const [reward,total] = rwaAmounts(1000n * rwaScale, percent);
    return '<tr><th scope="row">'+rwaDayLabels[days]+'</th><td>+'+percent+'%</td><td>'+reward+'</td><td>'+total+'</td></tr>';
  });
  return '<section class="card rwa-lockup" aria-labelledby="rwa-title"><h2 id="rwa-title">USDR 락업</h2>'+
    '<p>항공·선박·부동산 예치는 모두 만기까지 잠깁니다. 증가율은 선택한 기간 전체에 한 번 적용됩니다.</p>'+
    '<p>만기 후 수령을 요청하면 예치 원금을 반환하고 증가분만 USDR로 새로 발행합니다.</p>'+
    '<label for="rwa-principal">예치 수량</label><div class="field"><input id="rwa-principal" type="text" inputmode="decimal" autocomplete="off" maxlength="31" value="1000" aria-describedby="rwa-error"><span>USDR</span></div>'+
    '<p id="rwa-error" class="rwa-error" role="status" hidden>0보다 큰 수량을 입력하세요. 소수점 아래 6자리까지 계산할 수 있습니다.</p>'+
    '<table><caption>기간별 예상 수량 (USDR)</caption><thead><tr><th scope="col">락업 기간</th><th scope="col">증가율</th><th scope="col">신규 발행량</th><th scope="col">만기 합계</th></tr></thead><tbody>'+rows.join('')+'</tbody></table>'+
    '<p>신규 발행은 USDR 수량을 늘립니다. 그 자체로 상환 담보가 늘어나지는 않습니다.</p>'+
    '<p class="rwa-status">BOT 메인넷 예치 준비 중 · 현재는 예상 수량만 확인할 수 있습니다.</p></section>';
}

document.addEventListener('input', event => {
  if (event.target.id !== 'rwa-principal') return;
  const input = event.target;
  const section = input.closest('.rwa-lockup');
  const amount = rwaPrincipal(input.value);
  const invalid = input.value !== '' && amount === null;
  input.setAttribute('aria-invalid', String(invalid));
  section.querySelector('#rwa-error').hidden = !invalid;
  section.querySelectorAll('tbody tr').forEach((row,i) => {
    const [reward,total] = rwaAmounts(amount,rwaTerms[i][1]);
    row.cells[2].textContent = reward;
    row.cells[3].textContent = total;
  });
});

function financeGroup(group) {
  let assets = group.assets;
  if (group.currencies) {
    const names = new Intl.DisplayNames(document.documentElement.lang || 'ko', {type:'currency'});
    assets = group.currencies.map(code => [names.of(code),code]);
  }
  const rows = assets.map(([name,label,url]) => {
    const term = url ? '<a class="asset-source" href="'+url+'">'+name+'</a>' : name;
    return '<div><dt>'+term+'</dt><dd><bdi>'+label+'</bdi></dd></div>';
  });
  return '<section class="card catalog-list"><h2>'+group.title+'</h2>'+
    (group.note ? '<p class="asset-note">'+group.note+'</p>' : '')+
    '<dl class="catalog-assets">'+rows.join('')+'</dl></section>';
}

function catalogScreen(key) {
  const [root,slug] = key.split('/');
  const catalog = dashboardCatalogs[root];
  const entries = Object.entries(catalog.categories);
  const terms = root === 'rwa' ? rwaLockupScreen() : '';
  if (!slug) {
    const cards = entries.map(([id,category]) =>
      '<a class="catalog-card" href="#'+root+'/'+id+'"><span class="catalog-symbol">'+icon(category.icon)+'</span>'+
      '<span class="catalog-copy"><strong>'+category.title+'</strong><small>'+category.intro+'</small></span>'+
      icon('right')+'</a>');
    return '<nav class="catalog-cards" aria-label="'+catalog.navLabel+'">'+cards.join('')+'</nav>'+terms;
  }
  const links = entries.map(([id,category]) =>
    '<a href="#'+root+'/'+id+'"'+(slug===id ? ' aria-current="page"' : '')+'>'+category.title+'</a>');
  const groups = catalog.categories[slug].groups;
  const list = groups
    ? '<div class="finance-groups">'+groups.map(financeGroup).join('')+'</div>'
    : '<section class="card catalog-list"><h2>'+catalog.listTitle+'</h2><p class="empty">'+catalog.empty+'</p></section>';
  return '<nav class="catalog-categories" aria-label="'+catalog.navLabel+'"><a href="#'+root+'">전체 카테고리</a>'+links.join('')+'</nav>'+terms+list+
    (key==='rwa/real-estate' ? '<section class="card"><h2>호텔 건설과 회원권</h2><p>구상 예시입니다. 참여금액에 따라 숙박 서비스나 회원권을 제공하는 조건을 검토합니다.</p><a href="/whitepapers/terms/#finance-and-rwa">자금 배분과 참여 원칙</a></section>' : '');
}

window.AegoraBeta = {
    catalogs: dashboardCatalogs,
    panels: {...catalogPanels,
      'one-touch': {title:'원터치',icon:'touch',intro:'연결된 지갑으로 참여 절차를 진행하세요.'},
      'aegora-ai': {title:'Aegora AI',icon:'ai',intro:'Gemini로 질문에 답하고 문장을 요약하거나 번역합니다.'},
      card: {title:'Aegora 카드',icon:'banknote',intro:'Aegora의 카드 서비스를 소개합니다.'},
      pay: {title:'Aegora Pay',icon:'wallet',intro:'Aegora의 결제 서비스를 소개합니다.'},
      invite:{title:'초대 링크',icon:'transfer',intro:'지갑 주소가 담긴 링크로 친구를 아고라에 초대하세요.'},whitepaper: {title:'백서', icon:'book', intro:'아고라 프로토콜의 한국어 기술 백서입니다. 최신판과 이전 판을 PDF로 내려받을 수 있습니다.'}},
    screen(key) {
      if (Object.hasOwn(catalogPanels,key)) return catalogScreen(key);
      if (key === 'one-touch') return '<section id="one-touch-panel" aria-label="원터치"></section>';
      if (key === 'aegora-ai') return document.getElementById('ai-content').innerHTML;
      if (key === 'card') return '<section class="card"><h2>카드 발급 준비 중</h2><p>발급이 열리면 이곳에서 신청 조건과 이용 방법을 확인할 수 있습니다.</p></section>';
      if (key === 'pay') return '<section class="card"><h2>결제 서비스 준비 중</h2><p>서비스가 열리면 이곳에서 지원 결제 수단과 가맹점을 확인할 수 있습니다.</p></section>';
      if (key === 'invite') return document.getElementById('invite-content').innerHTML;
      if (key === 'whitepaper') return document.getElementById('wp-content').innerHTML;
      return '';
    },
    canUse(button){
    if (developerView && location.hash==='#lab') return true;
    return !button.matches('[data-vote],[data-collect],[data-switch],button[type="submit"]');
  }, lockControls(main){
    if (developerView && location.hash==='#lab') return;
    for (const control of main.querySelectorAll('button[type="submit"],button[data-action="vote"],button[data-vote],button[data-collect]')) {
      control.disabled=true;
      control.title='현재 실행할 수 없습니다.';
    }
    main.querySelectorAll('.chart').forEach(chart=>{
      const chartCard=chart.closest('.card');
      chart.remove();
      chartCard?.querySelector('.legend')?.remove();
      if(chartCard&&!chartCard.querySelector('.empty')){
        const empty=document.createElement('p');empty.className='empty';empty.textContent='표시할 이력이 없습니다.';chartCard.append(empty);
      }
    });
  }};
