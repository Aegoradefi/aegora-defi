'use strict';

window.AegoraAccount = (() => {
  const access = window.AegoraAccess;
  const chain = AegoraChains.bot;
  const sessionKey = 'aegora.tokenpocket.signed.v1';
  const balanceOf = new ethers.Interface(['function balanceOf(address) view returns (uint256)']);
  const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let switching = false, disconnecting = false;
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
    const label = disconnecting ? '연결 해제 중…' : account ? account.slice(0,6)+'…'+account.slice(-4) :
      requesting ? '연결 중…' : '지갑 연결';
    for (const el of document.querySelectorAll('[data-tp-connect]')) {
      const caption = el.querySelector('[data-tp-label]') || el;
      caption.textContent = label;
      el.disabled = requesting || switching || disconnecting;
      el.setAttribute('data-tp-state',disconnecting ? 'pending' : account ? 'connected' : requesting ? 'pending' : 'idle');
      el.title = disconnecting ? label : account ? '지갑 연결 해제'+' · '+account : requesting ? label : '지갑 연결';
      el.setAttribute('aria-label',el.title);
    }
    setAll('[data-tp-address]',account || '연결 전');
    setAll('[data-tp-balance]',network===chain.id ? balance : '—');
    setAll('[data-polygon-usdc]',network===137n ? balance : '—');
    for (const panel of document.querySelectorAll('[data-polygon-wallet]')) panel.hidden=network!==137n || !account;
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
    if (network===137n && /^\/membership(?:\/index\.html|\/)?$/.test(location.pathname)) return;
    const asset=network===137n ? AegoraChains.polygon.assets?.find(t=>t.symbol==='USDC') :
      network===chain.id ? chain.assets[0] : null;
    if (!account || !asset) return;
    const tag = ++balanceRead;
    try {
      const response = await AegoraWalletSession.wait(selected.request({method:'eth_call',params:[{
        to:asset.address,data:balanceOf.encodeFunctionData('balanceOf',[account])
      },'latest']}));
      const [raw] = balanceOf.decodeFunctionResult('balanceOf',response);
      if (tag === balanceRead) balance = ethers.formatUnits(raw,asset.decimals).replace(/\.0$/,'');
    } catch { if (tag === balanceRead) balance = '조회 실패'; }
    if (tag === balanceRead) paint();
  }
  const connectionErrorCode=error=>{
    const direct=error?.code;
    // A provider can wrap an explicit refusal or pending request in UNKNOWN_ERROR.
    // Keep a specific outer error (for example WALLET_TIMEOUT) authoritative.
    if(direct!=null && direct!=='UNKNOWN_ERROR')return direct;
    for(const code of [error?.error?.code,error?.info?.error?.code,error?.data?.originalError?.code]){
      if(Number(code)===4001 || Number(code)===-32002 || code==='ACTION_REJECTED')return code;
    }
    return direct ?? error?.error?.code;
  };
  const transient=error=>{
    if(error?.status)return error.status>=500;
    const code=connectionErrorCode(error);
    return ['TypeError','TimeoutError','NetworkError'].includes(error?.name) &&
      ![4001,-32002].includes(Number(code)) && code!=='ACTION_REJECTED';
  };

  class MemberSession extends AegoraWalletSession {
    async verifySigner(proof,text){
      // Match the server's owner-key check. A signed POL login does not need
      // an extra wallet RPC if the recovered key matches the selected address.
      if(proof.chainId==='137'){
        try { if(ethers.verifyMessage(text,proof.signature)===proof.address)return; } catch {}
      }
      // Non-owner proofs still need live contract validation on the signed chain.
      return super.verifySigner(proof,text);
    }
    async identity(){
      // Only retry reads while the mobile signing sheet is closing. A change
      // event invalidates the whole attempt, including any outstanding retry.
      const tag=this.generation;
      for(const delay of [0,180,480]){
        if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
        if(this.generation!==tag)throw this.invalid();
        try {return await super.identity();}
        catch(error){
          if(delay===480 || this.proof || this.expected?.chainId!=='137' ||
              !(error?.code==='WALLET_NOT_READY' || transient(error)))throw error;
        }
      }
    }
  }

  function bind(provider) {
    if (selected === provider) return;
    session?.dispose();
    selected = provider;
    session = new MemberSession(provider, reason => {
      // Invalidate the live transport immediately. Keep only the candidate for a
      // fresh verification if the wallet was still starting up or resuming.
      if (access?.memberPage && (restoring || resuming || access.waitingForServer) && reason==='WALLET_NOT_READY' &&
          saved && session.validTime(saved)) {
        if(restoring)restoring.interrupted=true;
        setSession(null,null);
        return;
      }
      if (account && !disconnecting) void access?.lock();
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
    if (access?.gate || !saved || disconnecting || requesting || switching || restoring || account || !provider?.request) return;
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
  async function connect(targetChain,oneTouchRef,inviteSignature) {
    if (disconnecting || requesting || restoring || (switching && targetChain==null)) return;
    if (account) { details('토큰포켓에서 선택한 계정입니다.'); readBalance(); return; }
    window.dispatchEvent(new Event('eip6963:requestProvider'));
    const provider = detect();
    if (!provider?.request) {
      message = '';
      if (mobile) {
        details('앱이 열리면 연결 버튼을 눌러 주세요. 앱이 열리지 않으면 토큰포켓의 DApp 브라우저에서 이 사이트를 여세요.',true);
        const route = new URL(location.href);
        if (oneTouchRef && targetChain != null && route.pathname.startsWith('/one-touch/')){
          // Carry only the invitation currently displayed, including when
          // it replaced a legacy recommId link in the same browser tab.
          route.searchParams.delete('recommId');
          route.searchParams.delete('sig');
          route.searchParams.set('ref',oneTouchRef);
          route.searchParams.set('chain',String(targetChain));
          if(inviteSignature)route.searchParams.set('sig',inviteSignature);
        }
        if (targetChain != null && /^\/membership(?:\/index\.html|\/)?$/.test(route.pathname)) {
          route.searchParams.set('chain', String(targetChain));
        }
        const url = route.href;
        location.href = 'tpdapp://open?params='+encodeURIComponent(JSON.stringify({url,source:'Aegora'}));
      } else details('토큰포켓 브라우저 확장 프로그램을 활성화한 뒤 다시 연결해 주세요. 휴대폰에서는 토큰포켓 앱으로 접속할 수 있습니다.',true);
      return;
    }
    bind(provider);
    requesting = true;
    paint();
    let stage='wallet';
    const challenge=access?.challenge && (async identity=>{
      stage='challenge';
      if(oneTouchRef && identity.address===oneTouchRef)throw Error('Invalid self referral');
      const request=oneTouchRef?{...identity,oneTouchRef}:identity;
      let result;
      try { result=await access.challenge(request); }
      catch(error){
        if(identity.chainId!=='137' || !transient(error))throw error;
        result=await access.challenge(request);
      }
      if(oneTouchRef && result.oneTouchRef!==oneTouchRef)throw Error('Wrong referral');
      stage='wallet';
      return result;
    });
    try {
      const pending = session.sign(challenge,targetChain);
      message = '토큰포켓에서 연결 메시지에 서명해 주세요.';
      paint();
      const proof = await pending;
      if (session.proof !== proof) throw session.invalid();
      if(access){
        stage='verify';
        try { await access.verify(proof); }
        catch(error){
          // A lost reply can follow a successful cookie write. Never replay
          // the one-use challenge, and never skip the protected-page check.
          if(proof.chainId!=='137' || access.protectedPage || !transient(error) ||
              session.proof!==proof || !access.status)throw error;
          const current=await access.status().catch(()=>null);
          if(!current || current.address!==proof.address || current.chainId!==proof.chainId ||
              current.expiry!==proof.issued+AegoraWalletSession.duration || !session.validTime(proof))throw error;
          stage='wallet';
          await session.check();
        }
      }
      stage='wallet';
      if (session.proof !== proof) throw session.invalid();
      showProof(proof);
    } catch (err) {
      session.invalidate();
      const code=stage==='wallet'?connectionErrorCode(err):(err?.code ?? err?.error?.code);
      if (Number(code)===4001 || code==='ACTION_REJECTED') message='연결 요청을 취소했습니다.';
      else if (code==='WALLET_NOT_READY') message='지갑에서 선택한 계정과 네트워크를 확인하고 다시 연결해 주세요.';
      else if (code==='WALLET_TIMEOUT' || Number(code)===-32002) message='TokenPocket의 대기 요청을 확인한 뒤 다시 연결해 주세요.';
      else if (stage!=='wallet'){
        const status=Number.isInteger(err?.status)?' (HTTP '+err.status+')':'';
        if(err?.status===401 || err?.status===403)
          message='인증 요청이 만료되었거나 거절되었습니다. 현재 탭에서 다시 연결해 주세요.'+status;
        else message=(stage==='challenge'?'서명 요청을 불러오지 못했습니다. 다시 연결해 주세요.':
          '서버에서 서명 확인 결과를 받지 못했습니다. 다시 연결해 주세요.')+status;
      }
      else if (transient(err)) message='TokenPocket에서 계정 또는 서명을 확인하지 못했습니다. 지갑의 계정과 네트워크를 확인해 주세요.';
      else message='연결 서명을 확인하지 못했습니다. 다시 연결해 주세요.';
      details('');
    } finally { requesting = false; paint(); }
  }
  // Disconnect only the site's session; do not ask the wallet to sign or
  // revoke its device-level DApp permissions. Clear the local proof first.
  async function disconnect() {
    if (!account || disconnecting || requesting || switching) return;
    disconnecting=true;
    try {
      session?.invalidate();
      if(dialog.open)dialog.close();
      if(access?.protectedPage)await access.lock();
      else await access?.logout?.();
    } catch {
      message='서버 로그아웃 확인 실패. 다시 연결하기 전에 새로고침해 주세요.';
      details('');
    } finally {disconnecting=false;paint();}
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
    if (disconnecting || requesting || restoring) return;
    if (!session?.proof) { restore(); return; }
    session.check().then(() => readBalance()).catch(() => {});
  }
  // Member pages have one resume path via access.js, after the server check.
  if(!access?.memberPage){
    window.addEventListener('pageshow',resume);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) resume(); });
  }
  document.addEventListener('click',e => {
    if (e.target.closest('[data-tp-connect]')) {void (account ? disconnect() : connect());return;}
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
    if(disconnecting || requesting || restoring)return;
    if (!session?.proof) {
      await restore();
      if(saved && !account)throw Object.assign(Error('Wallet unavailable'),{code:'WALLET_NOT_READY'});
      return;
    }
    resuming=true;
    try {
      const proof=await session.check({passive:true});
      if(!disconnecting && session?.proof===proof)access?.ready(proof);
      void readBalance();
    } finally {resuming=false;}
  }
  async function switchNetwork(id,oneTouchRef,inviteSignature) {
    const target = [AegoraChains.bot,AegoraChains.bnb,AegoraChains.polygon].find(chain => chain?.id === id);
    if (!target || disconnecting || requesting || restoring) throw Error('참여 네트워크를 확인해 주세요.');
    if(switching)return;
    switching=true;
    paint();
    try {
      window.dispatchEvent(new Event('eip6963:requestProvider'));
      const wallet=detect() || selected;
      if(!wallet?.request){await connect(id,oneTouchRef,inviteSignature);return;}
      if(selected && wallet!==selected)bind(wallet);
      const chainId=ethers.toQuantity(id);
      const request=(method,params)=>AegoraWalletSession.wait(wallet.request({method,params}),30000);
      const current=async()=>BigInt(await request('eth_chainId',[]));
      const switchChain=()=>request('wallet_switchEthereumChain',[{chainId}]);
      if(await current()!==id){
        try { await switchChain(); }
        catch(error) {
          if(Number(error?.code)!==4902)throw error;
          await request('wallet_addEthereumChain',[{chainId,chainName:target.name,
            rpcUrls:[target.rpc],blockExplorerUrls:[target.explorer],nativeCurrency:{name:target.gas,symbol:target.gas,decimals:18}}]);
          if(await current()!==id)await switchChain();
        }
      }
      for(const delay of [0,150,350,700,1200]){
        if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
        if(await current()===id)break;
        if(delay===1200)throw Error('참여 네트워크를 확인해 주세요.');
      }
      if(account && (network!==id || (oneTouchRef && session?.proof?.oneTouchRef!==oneTouchRef)))session.invalidate();
      if(!account)await connect(id,oneTouchRef,inviteSignature);
    } finally { switching=false;paint(); }
  }
  async function signReferral(registry){
    const checked=session;
    const proof=await checked?.check();
    if(!proof || !['137','677'].includes(proof.chainId) || !ethers.isAddress(registry) || registry===ethers.ZeroAddress)
      throw Error('참여 네트워크를 확인해 주세요.');
    if(proof.chainId==='677' && registry!=='0x34b7b11AD27DDb2d0d0913838B6CBC974Ef65DF2')throw checked.invalid();
    if(proof.chainId==='137'){
      const response=await fetch('/api/referrals/status',{method:'POST',credentials:'same-origin',cache:'no-store',
        headers:{'Content-Type':'application/json'},body:'{}'});
      if(!response.ok)throw checked.invalid();
      const state=await response.json();
      if(state.address!==proof.address || state.chainId!=='137' || state.registry!==registry ||
          !(state.needsDefault || state.canIssue) || checked.proof!==proof)throw checked.invalid();
    }
    const signer=await new ethers.BrowserProvider(selected).getSigner(proof.address);
    const signature=await signer.signTypedData({name:'Aegora ILO',version:'1',chainId:Number(proof.chainId),verifyingContract:registry},
      {ReferralInvite:[{name:'referrer',type:'address'}]},{referrer:proof.address});
    if(session!==checked || await checked.check()!==proof)throw checked.invalid();
    return signature;
  }
  function forgetConnection(){
    session?.invalidate();
  }
  return {paint,connect,switchNetwork,resumeAccess,signReferral,forgetConnection,get address(){return account;},get chainId(){return network;},get provider(){return session?.proof ? session.transport : null;}};
})();
