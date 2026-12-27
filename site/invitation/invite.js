'use strict';
(() => {
  const zero = '0x' + '0'.repeat(40);
  const iloRoute = /^\/(?:(?:ko|en|zh|ja|fr|ru)\/)?ilo\/$/;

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

  let eligibility=null, lookup=0, issuing=false, lookupFailed=false;
  const translate=message=>window.AegoraPreviewLocale?.translate(message) || message;
  function canIssue(){
    const wallet=window.AegoraAccount;
    return [137n,677n].includes(wallet?.chainId) && eligibility?.address===address(wallet.address) && eligibility?.joined && eligibility?.canIssue;
  }
  function myLink(){
    const owner=address(window.AegoraAccount?.address);
    if(!owner || !canIssue() || !eligibility.issued)return '';
    const url=new URL('/membership/',location.origin);
    url.searchParams.set('ref',owner);
    if(window.AegoraAccount.chainId===137n && !eligibility.sharedLink)url.searchParams.set('chain','137');
    return url.href;
  }
  async function loadIssued(){
    const tag=++lookup,owner=address(window.AegoraAccount?.address);
    eligibility=null;lookupFailed=false;
    paint();
    const root=document.getElementById('invite-panel');
    if(root)status(root,'');
    if(!owner || !root)return;
    try{
      const state=await fetch('/api/referrals/status',{method:'POST',credentials:'same-origin',cache:'no-store',
        headers:{'Content-Type':'application/json'},body:'{}'});
      if(!state.ok)throw Error();
      const data=await state.json();
      if(tag===lookup && data.address===owner)eligibility=data;
    }catch{if(tag===lookup)lookupFailed=true;}finally{if(tag===lookup)paint();}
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
    const issue=root.querySelector('[data-invite-action="issue"]');
    issue.hidden=!canIssue() || !!link;
    issue.disabled=issuing;
    let note='sAGR 스테이킹 계약에 예치한 잔액이 있으면 추천 코드를 발급할 수 있습니다.';
    if(!owner)note='지갑을 연결해 주세요.';
    else if(![137n,677n].includes(window.AegoraAccount.chainId))note='Polygon 또는 BOT 메인넷에서 지갑을 연결해 주세요.';
    else if(lookupFailed)note='발급 상태를 확인하지 못했습니다. 다시 시도해 주세요.';
    else if(!eligibility)note='초대 링크 발급 상태를 확인하고 있습니다.';
    else if(!eligibility.stakeConfigured)note='sAGR 스테이킹 계약 연결 후 초대 링크를 발급할 수 있습니다.';
    root.querySelector('[data-eligibility]').textContent=translate(note);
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

  let delivery=0;
  async function copy(root, link, current) {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      if (!current()) return;
      selectLink(root.querySelector('[data-link-field]'));
      if (!current()) return;
      let copied = false;
      try { copied = document.execCommand('copy'); } catch {}
      if (!copied) {
        if (current()) status(root,'길게 눌러 선택된 링크를 복사하세요.');
        return;
      }
    }
    if (current()) status(root,'초대 링크를 복사했습니다.');
  }

  async function handleAction(event) {
    const button = event.target.closest('[data-invite-action]');
    if (!button) return;
    const root = button.closest('#invite-panel');
    const link = myLink();
    if (!root) return;
    if (button.dataset.inviteAction === 'issue') {
      if (issuing || !canIssue() || link) return;
      const tag=lookup, owner=eligibility.address;
      const current=()=>tag===lookup && root.isConnected && canIssue() && eligibility.address===owner;
      issuing=true;
      paint();
      status(root,'TokenPocket에서 초대 서명을 확인해 주세요.');
      try {
        const signature=await window.AegoraAccount.signReferral(eligibility.registry);
        if(!current())return;
        const response=await fetch('/api/referrals/issue',{method:'POST',credentials:'same-origin',cache:'no-store',
          headers:{'Content-Type':'application/json'},body:JSON.stringify({signature})});
        if(!response.ok || (await response.json()).ref!==owner)throw Error();
        if(!current())return;
        await loadIssued();
        if(eligibility?.address!==owner || !eligibility.issued)return;
        status(root,'초대 링크를 발급했습니다.');
      } catch(error) {
        if(current())status(root,Number(error?.code)===4001 || error?.code==='ACTION_REJECTED'?
          '지갑에서 요청을 취소했습니다.':'초대 링크 발급에 실패했습니다. 다시 시도해 주세요.');
      } finally {issuing=false;paint();}
      return;
    }
    const action=button.dataset.inviteAction;
    if (!link || !root.isConnected || !['copy','share'].includes(action)) return;
    // Native clipboard/share callbacks can finish after a new action or a wallet refresh.
    const attempt=++delivery, tag=lookup;
    const current=()=>delivery===attempt && lookup===tag && root.isConnected && myLink()===link;
    status(root,'');
    if (action === 'copy') {
      await copy(root,link,current);
      return;
    }
    if (action === 'share') {
      try {
        await navigator.share({title: 'Aegora', url: link});
      } catch (error) {
        if (error?.name !== 'AbortError' && current()) {
          status(root,'공유 창을 열 수 없습니다. 링크 복사를 이용하세요.');
        }
      }
    }
  }

  function carryRef() {
    const { inviter } = invitation();
    if (!inviter || inviter === address(window.AegoraAccount?.address)) return;
    document.querySelectorAll('a[href]').forEach(anchor => {
      const target = new URL(anchor.href,location.origin);
      if(target.origin!==location.origin || !iloRoute.test(target.pathname))return;
      target.searchParams.set('ref',inviter);
      anchor.href = target.href;
      anchor.dataset.inviteIlo = '';
    });
  }

  function sync() {
    document.querySelectorAll('a[data-invite-ilo]').forEach(anchor=>{
      const target=new URL(anchor.href,location.origin);
      target.searchParams.delete('ref');
      anchor.setAttribute('href',target.pathname+target.search+target.hash);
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
