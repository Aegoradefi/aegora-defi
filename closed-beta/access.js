'use strict';
window.AegoraAccess = (() => {
  const root=document.documentElement, gate=root.hasAttribute('data-signin');
  const protectedPage=root.hasAttribute('data-access');
  let leaving=false;
  async function api(op,body={}) {
    const response=await fetch('/auth/'+op,{method:'POST',credentials:'same-origin',cache:'no-store',
      headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    if(!response.ok)throw Error('Authentication unavailable');
    return response.json();
  }
  function hide() {
    delete root.dataset.walletReady;
    if(document.body){document.body.hidden=true;document.body.inert=true;}
  }
  async function lock() {
    if(!protectedPage||leaving)return;
    leaving=true;hide();
    try{await api('logout');}catch{}
    // Always show the login page, including when a connection to the edge fails.
    if(root.hasAttribute('data-member')){location.replace('/membership/?next='+encodeURIComponent(location.pathname+location.search+location.hash));return;}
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
    if(!protectedPage)return;
    if(!proof||proof.address!==root.dataset.account||proof.chainId!==root.dataset.chain||
        Date.now()>=Number(root.dataset.expires)){void lock();return;}
    root.dataset.walletReady='true';document.body.hidden=false;document.body.inert=false;
  }
  async function recheck(){
    if(!protectedPage||leaving)return;
    try{
      const s=await api('status');
      if(s.address!==root.dataset.account||s.chainId!==root.dataset.chain)throw Error();
      await window.AegoraAccount?.resumeAccess();
    }catch{void lock();}
  }
  if(protectedPage){
    setTimeout(lock,Math.max(0,Number(root.dataset.expires)-Date.now()));
    window.addEventListener('pagehide',hide);
    window.addEventListener('pageshow',e=>{if(e.persisted)void recheck();});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)void recheck();});
  }
  return {gate,protectedPage,ready,lock,logout:()=>api('logout'),status:()=>api('status'),challenge:identity=>api('challenge',identity),
    verify:proof=>api('verify',{nonce:proof.nonce,signature:proof.signature})};
})();
