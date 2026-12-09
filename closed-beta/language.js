(() => {
  const languages = ['ko', 'en', 'zh', 'ja', 'fr', 'ru'];
  const prefix = /^\/(ko|en|zh|ja|fr|ru)(?=\/|$)/;
  const {pathname, search, hash} = location;
  const current = pathname.match(prefix)?.[1];
  // Keep bookmarks and shared links authoritative, including explicit Korean links.
  const target = code => {
    const query=new URLSearchParams(search);
    if(query.has('lang'))query.set('lang',code);
    return '/' + code + (pathname.replace(prefix, '') || '/') + (query.size?'?'+query:'') + hash;
  };
  const key = 'aegora.language';
  const requested=new URLSearchParams(search).get('lang');
  let preferred=current||(languages.includes(requested)?requested:'ko');
  try {
    const saved = localStorage.getItem(key);
    if (current) localStorage.setItem(key, current);
    else if(!languages.includes(requested)&&languages.includes(saved))preferred=saved;
  } catch { /* Wallet browsers may restrict storage. */ }
  if (!current && preferred !== 'ko' && /^\/(?:ilo\/)?$/.test(pathname)) {
    location.replace(target(preferred));
    return;
  }
  document.addEventListener('change', event => {
    const field = event.target;
    if (field.matches('select[data-language]') && languages.includes(field.value)) {
      location.assign(target(field.value));
    }
  });
})();
