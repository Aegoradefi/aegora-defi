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
  function updateReconnectLink(){
    const link=document.getElementById('member-connection')?.querySelector('a');
    if(link)link.href=memberGate();
  }
  function connectionPrompt(visible){
    const prompt=document.getElementById('member-connection');
    if(!prompt)return;
    prompt.hidden=!visible;
    updateReconnectLink();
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
      waitingForServer=true;
    }
    hide();
  }
  async function lock() {
    if(!protectedPage||leaving)return;
    leaving=true;hide();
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
    const stale=()=>memberPage&&revision!==lifecycle;
    if(memberPage){waitingForServer=true;hide();}
    try{
      const s=await api('status');
      if(stale())return;
      if(!s || s.address!==root.dataset.account || s.chainId!==root.dataset.chain){void lock();return;}
      waitingForServer=false;
      await window.AegoraAccount?.resumeAccess();
      if(!stale())walletRetryDelay=500;
    }catch(error){
      if(stale())return;
      if(!memberPage || error.status===401 || error.status===403){void lock();return;}
      waitingForServer=true;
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
    // Back/forward can change the menu or query while the wallet is still
    // being checked. Refresh only the destination, never the access state.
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
