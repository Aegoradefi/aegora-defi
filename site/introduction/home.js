'use strict';

// Keep incoming invitation and language choices when entering an existing app page.
const incoming = new URLSearchParams(location.search);
for (const link of document.querySelectorAll('[data-app-link]')) {
  const target = new URL(link.href);
  for (const name of ['ref', 'lang']) {
    for (const value of incoming.getAll(name)) target.searchParams.append(name, value);
  }
  link.href = target.href;
}
const menu = document.querySelector('.mobile-menu');
document.addEventListener('click', event => {
  if (menu.open && (!menu.contains(event.target) || event.target.closest('a'))) menu.open = false;
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.open) {
    menu.open = false;
    menu.querySelector('summary').focus();
  }
});
