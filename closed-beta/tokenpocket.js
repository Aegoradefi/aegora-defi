'use strict';

window.AegoraAccount = (() => {
  const access = window.AegoraAccess;
  const chain = AegoraChains.bot;
  const sessionKey = 'aegora.tokenpocket.signed.v1';
  const balanceOf = new ethers.Interface(['function balanceOf(address) view returns (uint256)']);
  const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let selected, announced, account = null, network = null, balance = '—';
  let session, saved = null, balanceRead = 0, requesting = false, restoring = null, resuming = false, message = '';
  try { saved = JSON.parse(sessionStorage.getItem(sessionKey)); } catch {}
  function remember(proof) {
    saved = proof;
    try {
      if (proof) sessionStorage.setItem(sessionKey,JSON.stringify(proof));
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
      requesting ? '연결 중…' : '지갑 연결';
    for (const el of document.querySelectorAll('[data-tp-connect]')) {
      const caption = el.querySelector('[data-tp-label]') || el;
      caption.textContent = label;
      el.disabled = requesting;
      el.setAttribute('data-tp-state',account ? 'connected' : requesting ? 'pending' : 'idle');
      el.title = account ? '연결한 계정 보기'+' · '+account : requesting ? label : '지갑 연결';
      el.setAttribute('aria-label',el.title);
    }
    setAll('[data-tp-address]',account || '연결 전');
    setAll('[data-tp-balance]',balance);
    setAll('[data-tp-network]',network === chain.id ? 'BOT 메인넷' : network === 137n ? 'Polygon PoS' : network === 56n ? 'BNB Smart Chain' : network !== null ? '체인 ID '+network : '연결 전');
    setAll('[data-tp-status]',message || (account && ![chain.id,137n,56n].includes(network) ? 'BOT Chain · Polygon PoS · BNB Smart Chain' : ''));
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
  function bind(provider) {
    if (selected === provider) return;
    session?.dispose();
    selected = provider;
    session = new AegoraWalletSession(provider, reason => {
      // Invalidate the live transport immediately. Keep only the candidate for a
      // fresh verification if the wallet was still starting up or resuming.
      if (access?.memberPage && (restoring || resuming || access.waitingForServer) && reason==='WALLET_NOT_READY' &&
          saved && session.validTime(saved)) {
        if(restoring)restoring.interrupted=true;
        setSession(null,null);
        return;
      }
      if (account) void access?.lock();
      remember(null);
      setSession(null,null);
    });
  }
  function showProof(proof) {
    remember(proof);
    setSession(proof.address,BigInt(proof.chainId));
    access?.ready(proof);
    void readBalance();
  }
  async function restore() {
    const provider = detect();
    if (access?.gate || !saved || requesting || restoring || account || !provider?.request) return;
    restoring = {interrupted:false};
    const candidate = saved;
    try {
      bind(provider);
      const proof = await session.restore(candidate);
      if (session.proof === proof) showProof(proof);
    } catch (error) {
      // A newly injected mobile wallet can return an empty account list or a temporary RPC error.
      // The member page stays locked until the saved signature verifies against the live wallet.
      if(access?.memberPage && saved===candidate && session.validTime(candidate) &&
          (error?.code!=='INVALID_WALLET_PROOF' || restoring.interrupted))return;
      session?.invalidate();void access?.lock();
    }
    finally { restoring = null; paint(); }
  }
  const dialog = document.createElement('dialog');
  dialog.className = 'tp-dialog';
  dialog.setAttribute('aria-labelledby','tp-dialog-title');
  dialog.innerHTML = '<h2 id="tp-dialog-title">지갑 연결</h2><p data-tp-help></p>'+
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
    if (requesting || restoring) return;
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
    requesting = true;
    paint();
    try {
      const pending = session.sign(access?.challenge);
      message = '토큰포켓에서 연결 메시지에 서명해 주세요.';
      paint();
      const proof = await pending;
      if (session.proof !== proof) throw session.invalid();
      if(access) await access.verify(proof);
      if (session.proof !== proof) throw session.invalid();
      showProof(proof);
    } catch (err) {
      session.invalidate();
      message = err?.code === 4001 ? '연결 요청을 취소했습니다.' : '연결 서명을 확인하지 못했습니다. 다시 연결해 주세요.';
      details('');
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
    if (!session?.proof) { restore(); return; }
    session.check().then(() => readBalance()).catch(() => {});
  }
  // Member pages have one resume path via access.js, after the server check.
  if(!access?.memberPage){
    window.addEventListener('pageshow',resume);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) resume(); });
  }
  document.addEventListener('click',e => {
    if (e.target.closest('[data-tp-connect]')) {void connect();return;}
    // Some in-app browsers lose sessionStorage between documents. Reconnect
    // here on an explicit tap so the new proof need not survive another load.
    if(access?.memberPage && !saved && !account && detect()?.request && e.target.closest('#member-connection a')){
      e.preventDefault();
      void connect();
    }
  });
  window.addEventListener('aegora:account', () => {
    dialog.querySelector('[data-tp-detail]').hidden = !account;
  });
  restore();
  // Providers can arrive after deferred scripts in mobile DApp browsers.
  if(access?.memberPage){
    let delay=300;
    function retryMember(){
      if(account || !saved)return;
      if(!document.hidden)void restore();
      delay=Math.min(delay*2,4000);
      setTimeout(retryMember,delay);
    }
    setTimeout(retryMember,delay);
  } else if(access?.protectedPage) setTimeout(()=>{
    if (!saved || !detect()) void access.lock();
    else void restore();
  },1800);
  async function resumeAccess(){
    if(requesting || restoring)return;
    if (!session?.proof) {
      await restore();
      if(saved && !account)throw Object.assign(Error('Wallet unavailable'),{code:'WALLET_NOT_READY'});
      return;
    }
    resuming=true;
    try {
      access?.ready(await session.check({passive:true}));
      void readBalance();
    } finally {resuming=false;}
  }
  async function switchNetwork(id) {
    const target = [AegoraChains.bot,AegoraChains.bnb,AegoraChains.polygon].find(chain => chain?.id === id);
    if (!target || requesting || restoring) throw Error('참여 네트워크를 확인해 주세요.');
    const wallet = selected || detect();
    if (!wallet?.request) { await connect(); return; }
    const chainId = ethers.toQuantity(id);
    const switchChain = () => wallet.request({method:'wallet_switchEthereumChain',params:[{chainId}]});
    if (BigInt(await wallet.request({method:'eth_chainId'})) !== id) {
      try { await switchChain(); }
      catch (error) {
        if (Number(error?.code) !== 4902) throw error;
        await wallet.request({method:'wallet_addEthereumChain',params:[{chainId,chainName:target.name,
          rpcUrls:[target.rpc],blockExplorerUrls:[target.explorer],nativeCurrency:{name:target.gas,symbol:target.gas,decimals:18}}]});
        if (BigInt(await wallet.request({method:'eth_chainId'})) !== id) await switchChain();
      }
    }
    if (BigInt(await wallet.request({method:'eth_chainId'})) !== id) throw Error('참여 네트워크를 확인해 주세요.');
    if (account && network !== id) session.invalidate();
    if (!account) await connect();
  }
  async function signReferral(registry){
    const checked=session;
    const proof=await checked?.check();
    if(!proof || proof.chainId!=='677' || registry!=='0x34b7b11AD27DDb2d0d0913838B6CBC974Ef65DF2')
      throw Error('TokenPocket · BOT (677)');
    const signer=await new ethers.BrowserProvider(selected).getSigner(proof.address);
    const signature=await signer.signTypedData({name:'Aegora ILO',version:'1',chainId:677,verifyingContract:registry},
      {ReferralInvite:[{name:'referrer',type:'address'}]},{referrer:proof.address});
    if(session!==checked || await checked.check()!==proof)throw checked.invalid();
    return signature;
  }
  function forgetConnection(){
    session?.invalidate();
  }
  return {paint,connect,switchNetwork,resumeAccess,signReferral,forgetConnection,get address(){return account;},get chainId(){return network;},get provider(){return session?.proof ? session.transport : null;}};
})();
