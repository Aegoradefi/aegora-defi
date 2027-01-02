'use strict';
window.AegoraAccess = (() => {
  const root=document.documentElement, gate=root.hasAttribute('data-signin');
  const protectedPage=root.hasAttribute('data-access');
  const memberPage=root.hasAttribute('data-member');
  const protectedContent=()=>document.getElementById('member-content') || document.body;
  function memberGate(){
    const query=['next='+encodeURIComponent(location.pathname+location.search+location.hash)];
    const params=new URLSearchParams(location.search);
    for(const name of ['ref','recommId','sig']){
      for(const value of params.getAll(name))query.push(name+'='+encodeURIComponent(value));
    }
    // A bare member return should start on the previously verified member chain.
    // Explicit payment or invitation routing still takes precedence.
    if(['677','137'].includes(root.dataset.chain) && !['chain','asset','ref','recommId','sig'].some(name=>params.has(name)))
      query.push('chain='+root.dataset.chain);
    return '/membership/?'+query.join('&');
  }
  // A passive server lookup needs no new wallet signature. Keep the wallet
  // reconnect action available only when the server check is no longer pending.
  let serverPhase=null, originalWalletNotice;
  const serverNotices={
    ko:['서버 인증 상태를 확인하고 있습니다. 새 서명 없이 자동으로 확인합니다.','서버 인증 상태 확인이 지연되고 있습니다. 새 서명 없이 자동으로 다시 확인합니다. 필요하면 새로고침하세요.'],
    fr:['Vérification de la session sur le serveur, automatiquement et sans nouvelle signature.','La vérification sur le serveur prend du temps. Nouvelle tentative automatique sans nouvelle signature. Actualisez la page si nécessaire.'],
    ja:['サーバーの認証状態を新しい署名なしで自動確認しています。','サーバーの認証確認が遅れています。新しい署名なしで自動的に再確認します。必要に応じてページを再読み込みしてください。'],
    ru:['Проверяем сеанс на сервере автоматически, без новой подписи.','Проверка на сервере задерживается. Повторим автоматически, без новой подписи. При необходимости обновите страницу.'],
    zh:['正在自动确认服务器认证状态，无需重新签名。','服务器认证确认延迟。系统将自动重试，无需重新签名。如有需要，请刷新页面。']
  };
  function updatePromptPhase(prompt){
    const link=prompt.querySelector('a');
    link.hidden=link.inert=Boolean(serverPhase);
    const status=prompt.querySelector('[role="status"]');
    if(typeof status?.textContent!=='string')return;
    if(serverPhase){
      if(originalWalletNotice===undefined)originalWalletNotice=status.textContent;
      const prefix=location.pathname.split('/')[1], requested=new URLSearchParams(location.search).get('lang');
      const pageLanguage=root.lang?.split('-')[0];
      const locale=Object.hasOwn(serverNotices,prefix)?prefix:
        !window.AegoraPreviewLocale&&Object.hasOwn(serverNotices,requested)?requested:pageLanguage;
      const notices=Object.hasOwn(serverNotices,locale)?serverNotices[locale]:serverNotices.ko;
      status.textContent=notices[serverPhase==='retry'?1:0];
    }else if(originalWalletNotice!==undefined){
      status.textContent=window.AegoraPreviewLocale?.translate(originalWalletNotice)??originalWalletNotice;
      originalWalletNotice=undefined;
    }
  }
  function updateReconnectLink(){
    const link=document.getElementById('member-connection')?.querySelector('a');
    if(link)link.href=memberGate();
  }
  function connectionPrompt(visible){
    const prompt=document.getElementById('member-connection');
    if(!prompt)return;
    prompt.hidden=!visible;
    updateReconnectLink();
    updatePromptPhase(prompt);
  }
  let leaving=false, rechecking=false, retryTimer, waitingForServer=false;
  let lifecycle=0, checkingLifecycle=0, repeatRecheck=false, suspended=false;
  let expiryTimer;
  function scheduleExpiry(expiry){
    clearTimeout(expiryTimer);
    root.dataset.expires=String(expiry);
    expiryTimer=setTimeout(lock,Math.max(0,expiry-Date.now()));
  }
  async function api(op,body={}) {
    const response=await fetch('/auth/'+op,{method:'POST',credentials:'same-origin',cache:'no-store',signal:globalThis.AbortSignal?.timeout?.(15000),
      headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    if(!response.ok)throw Object.assign(Error('Authentication unavailable'),{status:response.status});
    return response.json();
  }
  async function verify(proof){
    if(memberPage && (proof.address!==root.dataset.account || proof.chainId!==root.dataset.chain)){
      void lock();
      throw Error('Wallet changed');
    }
    const session=await api('verify',{nonce:proof.nonce,signature:proof.signature});
    if(memberPage){
      // A manual in-place reconnect creates a new cookie. Re-run the same
      // membership gate and never treat a redirect to signup as admission.
      const response=await fetch(location.pathname+location.search,{
        method:'HEAD',credentials:'same-origin',cache:'no-store',redirect:'manual',
        signal:globalThis.AbortSignal?.timeout?.(15000)
      });
      if(response.type==='opaqueredirect')void lock();
      if(leaving || !response.ok || session?.address!==proof.address || session.chainId!==proof.chainId ||
          !Number.isSafeInteger(session.expiry) || session.expiry<=Date.now()){
        throw Error('Membership unavailable');
      }
      scheduleExpiry(session.expiry);
    }
    return session;
  }
  function hide() {
    delete root.dataset.walletReady;
    const content=protectedContent();
    if(content){content.hidden=true;content.inert=true;}
    connectionPrompt(true);
  }
  // A response started before the tab was suspended cannot admit a later
  // return. Keep its content locked and coalesce a fresh check on resume.
  function suspend(){
    if(memberPage){
      lifecycle++;
      suspended=true;repeatRecheck=false;
      clearTimeout(retryTimer);
      waitingForServer=true;serverPhase='checking';
    }
    hide();
  }
  async function lock() {
    if(!protectedPage||leaving)return;
    leaving=true;serverPhase=null;hide();
    try{await api('logout');}catch{}
    // Always show the login page, including when a connection to the edge fails.
    if(memberPage){location.replace(memberGate());return;}
    location.replace('/'+(root.lang.split('-')[0]||'ko')+'/signin/?return='+encodeURIComponent(location.pathname+location.search+location.hash));
  }
  function destination(){
    const here=new URL(location.href);
    if(!/\/signin\/?$/.test(here.pathname))return here.href;
    const target=new URL(here.searchParams.get('return')||'/',here.origin);
    return target.origin===here.origin&&!/\/signin\/?$/.test(target.pathname)?target.href:here.origin+'/';
  }
  function ready(proof){
    if(gate){ location.replace(destination());return; }
    if(!protectedPage||leaving||waitingForServer||(memberPage&&document.hidden))return;
    if(!proof||proof.address!==root.dataset.account||proof.chainId!==root.dataset.chain||
        Date.now()>=Number(root.dataset.expires)){void lock();return;}
    const content=protectedContent();
    root.dataset.walletReady='true';content.hidden=false;content.inert=false;
    connectionPrompt(false);
  }
  let walletRetryDelay=500;
  async function recheck(){
    if(!protectedPage||leaving||(memberPage&&(suspended||document.hidden)))return;
    if(rechecking){
      if(memberPage&&checkingLifecycle!==lifecycle)repeatRecheck=true;
      return;
    }
    clearTimeout(retryTimer);
    rechecking=true;
    const revision=checkingLifecycle=lifecycle;
    const stale=()=>leaving||(memberPage&&revision!==lifecycle);
    if(memberPage){waitingForServer=true;serverPhase='checking';hide();}
    try{
      const s=await api('status');
      if(stale())return;
      if(!s || s.address!==root.dataset.account || s.chainId!==root.dataset.chain){void lock();return;}
      waitingForServer=false;
      if(memberPage){serverPhase=null;connectionPrompt(true);}
      await window.AegoraAccount?.resumeAccess();
      if(!stale())walletRetryDelay=500;
    }catch(error){
      if(stale())return;
      if(!memberPage || error.status===401 || error.status===403){void lock();return;}
      waitingForServer=true;
      if(serverPhase)serverPhase='retry';
      hide();
      const delay=error.code==='WALLET_NOT_READY'?walletRetryDelay:3000;
      walletRetryDelay=Math.min(4000,walletRetryDelay*2);
      if(!document.hidden && !leaving)retryTimer=setTimeout(recheck,delay);
    }finally{
      rechecking=false;
      if(repeatRecheck){
        repeatRecheck=false;
        if(!document.hidden&&!suspended&&!leaving)void recheck();
      }
    }
  }
  if(memberPage){
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>connectionPrompt(!root.dataset.walletReady),{once:true});
    else connectionPrompt(!root.dataset.walletReady);
    // Refresh the destination without changing the current verification phase.
    window.addEventListener('popstate',updateReconnectLink);
    window.addEventListener('hashchange',updateReconnectLink);
  }
  function resume(){
    if(document.hidden)return;
    suspended=false;
    void recheck();
  }
  if(protectedPage){
    scheduleExpiry(Number(root.dataset.expires));
    window.addEventListener('pagehide',suspend);
    window.addEventListener('pageshow',e=>{if(e.persisted)resume();});
    document.addEventListener('visibilitychange',()=>{
      if(!document.hidden)resume();
      else if(memberPage)suspend();
    });
  }
  return {gate,protectedPage,memberPage,ready,lock,verify,get waitingForServer(){return waitingForServer;},
    logout:()=>api('logout'),status:()=>api('status'),challenge:identity=>api('challenge',identity)};
})();
