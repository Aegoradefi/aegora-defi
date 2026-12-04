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
  }
};
const catalogPanels = {};
for (const [key,catalog] of Object.entries(dashboardCatalogs)) {
  catalogPanels[key] = catalog;
  for (const [slug,category] of Object.entries(catalog.categories)) {
    catalogPanels[key+'/'+slug] = category;
  }
}

function catalogScreen(key) {
  const [root,slug] = key.split('/');
  const catalog = dashboardCatalogs[root];
  const entries = Object.entries(catalog.categories);
  if (!slug) {
    const cards = entries.map(([id,category]) =>
      '<a class="catalog-card" href="#'+root+'/'+id+'"><span class="catalog-symbol">'+icon(category.icon)+'</span>'+
      '<span class="catalog-copy"><strong>'+category.title+'</strong><small>'+category.intro+'</small></span>'+
      icon('right')+'</a>');
    return '<nav class="catalog-cards" aria-label="'+catalog.navLabel+'">'+cards.join('')+'</nav>';
  }
  const links = entries.map(([id,category]) =>
    '<a href="#'+root+'/'+id+'"'+(slug===id ? ' aria-current="page"' : '')+'>'+category.title+'</a>');
  return '<nav class="catalog-categories" aria-label="'+catalog.navLabel+'"><a href="#'+root+'">전체 카테고리</a>'+links.join('')+'</nav>'+
    '<section class="card catalog-list"><h2>'+catalog.listTitle+'</h2><p class="empty">'+catalog.empty+'</p></section>';
}

window.AegoraBeta = {
    catalogs: dashboardCatalogs,
    panels: {...catalogPanels,invite:{title:'친구 초대',icon:'transfer',intro:'지갑 주소가 담긴 링크로 친구를 아고라에 초대하세요.'},whitepaper: {title:'백서', icon:'book', intro:'아고라 프로토콜의 한국어 기술 백서입니다. 최신판과 이전 판을 PDF로 내려받을 수 있습니다.'}},
    screen(key) {
      if (Object.hasOwn(catalogPanels,key)) return catalogScreen(key);
      if (key === 'invite') return document.getElementById('invite-content').innerHTML;
      if (key === 'whitepaper') return document.getElementById('wp-content').innerHTML;
      return '';
    },
    canUse(button){
    if (location.hash==='#lab') return true;
    return !button.matches('[data-vote],[data-collect],[data-switch],button[type="submit"]');
  }, lockControls(main){
    if (location.hash==='#lab') return;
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
