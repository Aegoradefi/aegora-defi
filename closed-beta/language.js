(() => {
  const languages = ['ko', 'zh', 'ja', 'fr', 'ru'];
  const prefix = /^\/(ko|zh|ja|fr|ru)(?=\/|$)/;
  const {pathname, search, hash} = location;
  const current = pathname.match(prefix)?.[1];
  // Keep bookmarks and shared links authoritative, including explicit Korean links.
  const target = code => '/' + code + (pathname.replace(prefix, '') || '/') + search + hash;
  const key = 'aegora.language';
  let preferred = current || 'ko';
  try {
    const saved = localStorage.getItem(key);
    if (current) localStorage.setItem(key, current);
    else if (languages.includes(saved)) preferred = saved;
  } catch { /* Wallet browsers may restrict storage. */ }
  const relative = pathname.replace(prefix,'');
  const dashboardHash = /^#(?:dashboard|stake|swap|reward|gov|activity|intake|lab|console|regression|bottest)$/.test(hash);
  if (/^\/?(?:index\.html)?$/.test(relative) && dashboardHash && !(hash === '#stake' && /[?&](?:ref|recommId|project)=/.test(search))) {
    location.replace('/'+preferred+'/dashboard/'+search+hash);
    return;
  }
  if (!current && preferred !== 'ko' && /^\/(?:dashboard\/|ilo\/|core\/|operator\/)?$/.test(pathname)) {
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
