(() => {
  const dock = document.querySelector('[data-member-navigation]');
  if (!dock) return;
  const rail = document.getElementById('rail');
  const url = new URL(location.href);
  const labels = {
    ko: ['대시보드', 'ILO 참여', '초대 링크', '전체 메뉴'],
    zh: ['总览', '参与 ILO', '邀请链接', '全部菜单'],
    ja: ['ダッシュボード', 'ILO 参加', '招待リンク', '全メニュー'],
    fr: ['Tableau de bord', 'ILO', 'Invitation', 'Menu complet'],
    ru: ['Обзор', 'ILO', 'Приглашение', 'Всё меню']
  };
  const isIlo = !!document.querySelector('.ilo-menu');
  let preference = url.searchParams.get('lang');
  if (!preference) {
    try { preference = localStorage.getItem('aegora.language'); } catch {}
  }
  const language = !rail && !isIlo && Object.hasOwn(labels, preference)
    ? preference : document.documentElement.lang.split('-')[0];
  const lang = Object.hasOwn(labels, language) ? language : 'ko';
  const names = labels[lang];
  const dashboard = '/dashboard/?lang=' + lang;
  const destinations = [
    rail ? '#dashboard' : dashboard + '#dashboard',
    isIlo ? '#ilo' : '/' + lang + '/ilo/',
    rail ? '#invite' : dashboard + '&view=invite',
    dashboard + '&menu=open'
  ];
  const items = destinations.map((href, index) => {
    const item = document.createElement(rail && index === 3 ? 'button' : 'a');
    if (item.tagName === 'BUTTON') {
      item.type = 'button';
      item.dataset.action = 'menu';
      item.setAttribute('aria-controls', 'rail');
    } else item.href = href;
    item.textContent = names[index];
    dock.append(item);
    return item;
  });

  function markPage() {
    const current = rail ? rail.querySelector('a.nav[aria-current="page"]')?.hash : '';
    const selected = isIlo ? 1 : current === '#dashboard' ? 0 : current === '#invite' ? 2 : -1;
    items.forEach((item, index) => {
      if (index === selected) item.setAttribute('aria-current', 'page');
      else item.removeAttribute('aria-current');
    });
    if (rail) items[3].setAttribute('aria-expanded', String(document.body.classList.contains('menu')));
  }
  markPage();
  window.addEventListener('hashchange', markPage);
  dock.classList.add('ready');
})();
