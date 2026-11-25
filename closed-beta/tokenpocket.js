'use strict';

window.AegoraAccount = (() => {
  const chain = AegoraChains.bot;
  const sessionKey = 'aegora.tokenpocket.connected';
  const balanceOf = new ethers.Interface(['function balanceOf(address) view returns (uint256)']);
  const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let selected, announced, account = null, network = null, balance = '—';
  let revision = 0, balanceRead = 0, requesting = false, restoring = false, message = '';
  let wanted = false;
  try { wanted = sessionStorage.getItem(sessionKey) === '1'; } catch {}
  function remember(value) {
    wanted = value;
    try {
      if (value) sessionStorage.setItem(sessionKey, '1');
      else sessionStorage.removeItem(sessionKey);
    } catch {}
  }
  function detect() {
    const injected = window.ethereum;
    return window.tokenpocket?.ethereum || announced ||
      injected?.providers?.find(p => p.isTokenPocket) ||
      (injected?.isTokenPocket || /TokenPocket/i.test(navigator.userAgent) ? injected : null);
  }
  function setAll(selector, value) {
    for (const el of document.querySelectorAll(selector)) el.textContent = value;
  }
  function paint() {
    const label = account ? account.slice(0,6)+'…'+account.slice(-4) :
      requesting ? '연결 중…' : '연결';
    for (const el of document.querySelectorAll('[data-tp-connect]')) {
      const caption = el.querySelector('[data-tp-label]') || el;
      caption.textContent = label;
      el.disabled = requesting;
      el.setAttribute('data-tp-state',account ? 'connected' : requesting ? 'pending' : 'idle');
      el.title = account ? '연결한 계정 보기'+' · '+account : requesting ? label : '토큰포켓 연결';
      el.setAttribute('aria-label',el.title);
    }
    setAll('[data-tp-address]',account || '연결 전');
    setAll('[data-tp-balance]',balance);
    setAll('[data-tp-network]',network === chain.id ? 'BOT 메인넷' : network !== null ? '체인 ID '+network : '연결 전');
    setAll('[data-tp-status]',message || (account && network !== chain.id ? '토큰포켓에서 BOT 메인넷을 선택해 주세요.' : ''));
  }
  function setSession(nextAccount, nextNetwork, note = '') {
    const changed = account !== nextAccount || network !== nextNetwork;
    account = nextAccount;
    network = nextNetwork;
    message = note;
    balanceRead++;
    balance = '—';
    paint();
    if (changed) window.dispatchEvent(new Event('aegora:account'));
  }
  async function readBalance() {
    if (!account || network !== chain.id) return;
    const tag = ++balanceRead;
    try {
      const response = await selected.request({method:'eth_call',params:[{
        to:chain.assets[0].address,data:balanceOf.encodeFunctionData('balanceOf',[account])
      },'latest']});
      const [raw] = balanceOf.decodeFunctionResult('balanceOf',response);
      if (tag === balanceRead) balance = ethers.formatUnits(raw,chain.assets[0].decimals).replace(/\.0$/,'');
    } catch { if (tag === balanceRead) balance = '조회 실패'; }
    if (tag === balanceRead) paint();
  }
  async function sync(provider, tag) {
    const [accounts, id] = await Promise.all([
      provider.request({method:'eth_accounts'}), provider.request({method:'eth_chainId'})
    ]);
    if (tag !== revision || selected !== provider) return;
    const who = accounts?.length ? ethers.getAddress(accounts[0]) : null;
    remember(Boolean(who));
    setSession(who,who ? BigInt(id) : null);
    if (who) await readBalance();
  }
  function disconnected() {
    revision++;
    remember(false);
    setSession(null,null);
  }
  function changed() {
    if (!wanted && !requesting) return;
    const tag = ++revision;
    setSession(null,null);
    sync(selected,tag).catch(() => { if (tag === revision) disconnected(); });
  }
  function bind(provider) {
    if (selected === provider) return;
    for (const [event,handler] of [['accountsChanged',changed],['chainChanged',changed],['disconnect',disconnected]]) {
      selected?.removeListener?.(event,handler);
      provider.on?.(event,handler);
    }
    selected = provider;
  }
  async function restore() {
    const provider = detect();
    if (!wanted || requesting || restoring || account || !provider?.request) return;
    restoring = true;
    const tag = ++revision;
    try { bind(provider); await sync(provider,tag); }
    catch { if (tag === revision) disconnected(); }
    finally { restoring = false; }
  }
  const dialog = document.createElement('dialog');
  dialog.className = 'tp-dialog';
  dialog.setAttribute('aria-labelledby','tp-dialog-title');
  dialog.innerHTML = '<h2 id="tp-dialog-title">토큰포켓 연결</h2><p data-tp-help></p>'+
    '<p data-tp-detail hidden>입금 출처 · 출금 수령 주소<br><b data-tp-address></b><br><span data-tp-network></span></p>'+
    '<p data-tp-status role="status"></p><a data-tp-install href="https://www.tokenpocket.pro/" target="_blank" rel="noopener noreferrer">토큰포켓 설치 안내</a>'+
    '<form method="dialog"><button type="submit">닫기</button></form>';
  document.body.append(dialog);
  function details(help, install = false) {
    dialog.querySelector('[data-tp-help]').textContent = help;
    dialog.querySelector('[data-tp-install]').hidden = !install;
    dialog.querySelector('[data-tp-detail]').hidden = !account;
    paint();
    if (!dialog.open) dialog.showModal();
  }
  async function connect() {
    if (requesting) return;
    if (account) { details('토큰포켓에서 선택한 계정입니다.'); readBalance(); return; }
    window.dispatchEvent(new Event('eip6963:requestProvider'));
    const provider = detect();
    if (!provider?.request) {
      message = '';
      if (mobile) {
        details('앱이 열리면 연결 버튼을 눌러 주세요. 앱이 열리지 않으면 토큰포켓의 DApp 브라우저에서 이 사이트를 여세요.',true);
        const url = location.href;
        location.href = 'tpdapp://open?params='+encodeURIComponent(JSON.stringify({url,source:'Aegora'}));
      } else details('토큰포켓 브라우저 확장 프로그램을 활성화한 뒤 다시 연결해 주세요. 휴대폰에서는 토큰포켓 앱으로 접속할 수 있습니다.',true);
      return;
    }
    bind(provider);
    const tag = ++revision;
    requesting = true;
    message = '';
    paint();
    try {
      await provider.request({method:'eth_requestAccounts'});
      if (tag === revision) await sync(provider,tag);
    } catch (err) {
      if (tag === revision) {
        disconnected();
        message = err?.code === 4001 ? '연결 요청을 취소했습니다.' : '토큰포켓 연결을 확인한 뒤 다시 시도해 주세요.';
        details('');
      }
    } finally { requesting = false; paint(); }
  }
  window.addEventListener('eip6963:announceProvider', e => {
    const d = e.detail;
    if (d?.provider?.isTokenPocket || d?.info?.rdns === 'pro.tokenpocket' || d?.info?.rdns === 'com.tokenpocket') {
      announced = d.provider;
      restore();
    }
  });
  window.dispatchEvent(new Event('eip6963:requestProvider'));
  window.addEventListener('ethereum#initialized',restore);
  function resume() {
    if (requesting || restoring) return;
    if (!wanted || !selected) { restore(); return; }
    const tag = ++revision;
    sync(selected,tag).catch(() => { if (tag === revision) disconnected(); });
  }
  window.addEventListener('pageshow',resume);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) resume(); });
  document.addEventListener('click',e => { if (e.target.closest('[data-tp-connect]')) connect(); });
  window.addEventListener('aegora:account', () => {
    dialog.querySelector('[data-tp-detail]').hidden = !account;
  });
  restore();
  return {paint,get address(){return account;},get chainId(){return network;},get provider(){return selected;}};
})();
