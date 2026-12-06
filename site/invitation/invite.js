'use strict';
(() => {
  const zero = '0x' + '0'.repeat(40);

  function address(value) {
    if (typeof value !== 'string' || !/^0x[0-9a-fA-F]{40}$/.test(value)) return '';
    try {
      const normalized = ethers.getAddress(value);
      return normalized === zero ? '' : normalized;
    } catch { return ''; }
  }

  function invitation() {
    const refs = new URL(location.href).searchParams.getAll('ref');
    const inviter = refs.length === 1 ? address(refs[0]) : '';
    return { inviter, invalid: refs.length > 0 && !inviter };
  }

  let issuedFor='',lookup=0;
  function myLink(){
    const owner=address(window.AegoraAccount?.address);
    if(!owner || owner!==issuedFor)return '';
    const url=new URL('/membership/',location.origin);
    url.searchParams.set('ref',owner);
    return url.href;
  }
  async function loadIssued(){
    const tag=++lookup,owner=address(window.AegoraAccount?.address);
    issuedFor='';
    paint();
    if(!owner || !document.getElementById('invite-panel'))return;
    try{
      const state=await fetch('/api/referrals/status',{method:'POST',credentials:'same-origin',cache:'no-store',
        headers:{'Content-Type':'application/json'},body:'{}'});
      if(!state.ok)return;
      const data=await state.json();
      if(tag===lookup && data.address===owner && data.canIssue && data.issued)issuedFor=owner;
    }catch{}finally{if(tag===lookup)paint();}
  }
  function paint() {
    const root = document.getElementById('invite-panel');
    if (!root) return;
    const { inviter, invalid } = invitation();
    const owner = address(window.AegoraAccount?.address);
    const link = myLink();
    root.querySelector('[data-incoming]').hidden = !inviter || owner === inviter;
    root.querySelector('[data-inviter]').textContent = inviter;
    root.querySelector('[data-invalid]').hidden = !invalid;
    root.querySelector('[data-own-empty]').hidden = !!link;
    root.querySelector('[data-own-link]').hidden = !link;
    root.querySelector('[data-own-address]').textContent = owner;
    root.querySelector('[data-link-field]').value = link;
    const canvas = root.querySelector('canvas');
    if (root.dataset.painted !== link) {
      root.dataset.painted = link;
      root.querySelector('[data-message]').textContent = '';
      if (link) window.AegoraInviteQR.draw(canvas,link);
      else canvas.width = canvas.width;
    }
    root.querySelector('[data-invite-action="share"]').hidden = typeof navigator.share !== 'function';
  }

  function status(root, message) {
    root.querySelector('[data-message]').textContent = window.AegoraPreviewLocale?.translate(message) || message;
  }

  function selectLink(field) {
    field.focus();
    field.select();
    field.setSelectionRange(0, field.value.length);
  }

  async function copy(root, link) {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      if (myLink() !== link || !root.isConnected) return;
      selectLink(root.querySelector('[data-link-field]'));
      let copied = false;
      try { copied = document.execCommand('copy'); } catch {}
      if (!copied) {
        status(root,'길게 눌러 선택된 링크를 복사하세요.');
        return;
      }
    }
    if (myLink() === link && root.isConnected) status(root,'초대 링크를 복사했습니다.');
  }

  async function handleAction(event) {
    const button = event.target.closest('[data-invite-action]');
    if (!button) return;
    const root = button.closest('#invite-panel');
    const link = myLink();
    if (!root || !link) return;
    if (button.dataset.inviteAction === 'copy') {
      await copy(root,link);
      return;
    }
    if (button.dataset.inviteAction === 'share') {
      try {
        await navigator.share({title: 'Aegora', url: link});
      } catch (error) {
        if (error?.name !== 'AbortError' && myLink() === link && root.isConnected) {
          status(root,'공유 창을 열 수 없습니다. 링크 복사를 이용하세요.');
        }
      }
    }
  }

  function carryRef() {
    const { inviter } = invitation();
    if (!inviter || inviter === address(window.AegoraAccount?.address)) return;
    document.querySelectorAll('a[href="/ilo/"]').forEach(anchor => {
      const target = new URL('/ilo/', location.origin);
      target.searchParams.set('ref',inviter);
      anchor.href = target.href;
      anchor.dataset.inviteIlo = '';
    });
  }

  function sync() {
    document.querySelectorAll('a[data-invite-ilo]').forEach(anchor=>{
      anchor.setAttribute('href','/ilo/');
      anchor.removeAttribute('data-invite-ilo');
    });
    carryRef();
    void loadIssued();
  }

  window.AegoraInvite = Object.freeze({sync});
  document.addEventListener('click',handleAction);
  window.addEventListener('aegora:account',sync);
  const recipient = document.getElementById('friend-referrer');
  if (recipient) {
    const { inviter, invalid } = invitation();
    if (inviter) {
      const brand = document.querySelector('.ilo-bar .brand');
      if (brand) {
        const dashboard = new URL(brand.href);
        dashboard.searchParams.set('ref',inviter);
        brand.href = dashboard.href;
      }
      recipient.hidden = false;
      recipient.querySelector('bdi').textContent = inviter;
    } else if (invalid) {
      document.getElementById('friend-invalid').hidden = false;
    }
  }
})();
