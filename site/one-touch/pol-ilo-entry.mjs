import {createPolIloChain,polIloRelease} from './pol-ilo-chain.mjs?v=ilo-finality-check-3';
import {mountPolIloMember} from './pol-ilo-member.mjs?v=inline-ilo-copy-check-1';

// The public preview, V1 signup, and ordinary V2 never select this ledger.
// Neither the URL nor a wallet response can provide a release or a recipient.
export function connectDashboardIlo(panel,editor){
  return connectPolIlo(window,document,polIloRelease,createPolIloChain,mountPolIloMember,{panel,editor});
}
export function connectPolIlo(win,doc,release=polIloRelease,create=createPolIloChain,mount=mountPolIloMember,{panel,editor}={}){
  const root=doc.documentElement,box=doc.getElementById('pol-ilo-member'),status=doc.getElementById('pol-ilo-state');
  if(!box || !status || !root.hasAttribute('data-member'))return;
  if(!release){
    status.textContent='신규 ILO 금고 배포 완료 · 웹 납입은 개시 영수증 확인 후 연결됩니다.';
    return;
  }
  const retry=doc.getElementById('pol-ilo-retry');
  if(retry)retry.onclick=()=>void sync();
  let epoch=0,handle,closed=false;
  const drop=()=>{
    if(retry)retry.hidden=true;
    epoch++;handle?.dispose();handle=undefined;box.hidden=true;box.replaceChildren();
  };
  async function sync(){
    if(closed)return;
    drop();
    const tag=epoch,d=root.dataset,wallet=win.AegoraAccount;
    const account=wallet?.address,provider=wallet?.provider,expiry=Number(d.expires);
    const valid=()=>!closed && (!panel || (panel.isConnected && win.location.hash==='#one-touch')) &&
      tag===epoch && !doc.hidden && d.walletReady==='true' && d.chain==='137' &&
      d.account===account && Number.isSafeInteger(expiry) && expiry>Date.now() &&
      wallet?.chainId===137n && wallet.address===account && wallet.provider===provider && !!provider?.request;
    const authorize=async()=>{
      if(!valid())return false;
      const active=await win.AegoraAccess.status();
      return valid() && active?.address===account && active.chainId==='137' && active.expiry===expiry;
    };
    status.textContent='이 네트워크에 가입한 지갑으로 다시 연결하세요.';
    if(!valid())return;
    status.textContent='회원 인증 상태를 확인하고 있습니다. (최대 15초)';
    let timer;
    try{
      const verified=await Promise.race([authorize(),new Promise(resolve=>{
        timer=setTimeout(()=>resolve(false),15000);
      })]);
      if(!verified || !valid())throw Error('session');
      const chain=create(win.ethers,provider,release,account);
      if(!valid())return;
      status.textContent='';
      handle=mount({box,chain,account,e:win.ethers,provider,authorize,editor});
    }catch{
      if(tag===epoch){
        drop();
        status.textContent='접속이 실패했습니다. 지갑과 회원 인증 상태를 확인한 뒤 재시도하세요.';
        if(retry)retry.hidden=false;
      }
    }finally{clearTimeout(timer);}
  }
  // access.js hides the protected content while reverifying the signed session.
  const changes=new win.MutationObserver(sync);
  changes.observe(root,{attributes:true,attributeFilter:['data-wallet-ready','data-account','data-chain','data-expires']});
  win.addEventListener('aegora:account',sync);
  win.addEventListener('pagehide',drop);
  const resume=ev=>{if(ev.persisted)void sync();};
  win.addEventListener('pageshow',resume);
  if(panel)panel.disposeIlo=()=>{
    closed=true;
    changes.disconnect();
    win.removeEventListener('aegora:account',sync);
    win.removeEventListener('pagehide',drop);
    win.removeEventListener('pageshow',resume);
    if(retry)retry.onclick=null;
    delete panel.disposeIlo;
    drop();
  };
  return sync();
}
