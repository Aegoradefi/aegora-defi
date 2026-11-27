(() => {
  const languages = ['ko', 'zh', 'ja', 'fr', 'ru'];
  const prefix = /^\/(ko|zh|ja|fr|ru)(?=\/|$)/;
  const {pathname, search, hash} = location;
  const current = pathname.match(prefix)?.[1];
  // Keep bookmarks and shared links authoritative, including explicit Korean links.
  const target = code => '/' + code + (pathname.replace(prefix, '') || '/') + search + hash;
  const key = 'aegora.language';
  try {
    const saved = localStorage.getItem(key);
    if (current) localStorage.setItem(key, current);
    else if (languages.includes(saved) && saved !== 'ko' && /^\/(?:ilo\/|core\/|operator\/)?$/.test(pathname)) {
      location.replace(target(saved));
      return;
    }
  } catch { /* The selector also works in a wallet browser without storage. */ }
  document.addEventListener('change', event => {
    const field = event.target;
    if (field.matches('select[data-language]') && languages.includes(field.value)) {
      location.assign(target(field.value));
    }
  });
})();
