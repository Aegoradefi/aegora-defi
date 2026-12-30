import {createPolIloChain,polIloRelease} from './pol-ilo-chain.mjs?v=99919360';
import {mountPolIloMember} from './pol-ilo-member.mjs?v=99919360';

// The public preview, V1 signup, and ordinary V2 never select this ledger.
// Neither the URL nor a wallet response can provide a release or a recipient.
export function connectPolIlo(win,doc,release=polIloRelease,create=createPolIloChain,mount=mountPolIloMember){
  const root=doc.documentElement,box=doc.getElementById('pol-ilo-member'),status=doc.getElementById('pol-ilo-state');
  if(!box || !status || !root.hasAttribute('data-member'))return;
  const back=doc.getElementById('pol-ilo-back');
  const languages=new URLSearchParams(win.location.search).getAll('lang');
  if(back && languages.length===1 && ['ko','zh','ja','fr','ru'].includes(languages[0]))
    back.href='/dashboard/?lang='+languages[0]+'#one-touch';
  if(!release){
    status.textContent='신규 ILO 금고 배포 완료 · 웹 납입은 개시 영수증 확인 후 연결됩니다.';
    return;
  }
  let epoch=0,handle;
  const drop=()=>{
    epoch++;handle?.dispose();handle=undefined;box.hidden=true;box.replaceChildren();
  };
  async function sync(){
    drop();
    const tag=epoch,d=root.dataset,wallet=win.AegoraAccount;
    const account=wallet?.address,provider=wallet?.provider,expiry=Number(d.expires);
    const valid=()=>tag===epoch && !doc.hidden && d.walletReady==='true' && d.chain==='137' &&
      d.account===account && Number.isSafeInteger(expiry) && expiry>Date.now() &&
      wallet?.chainId===137n && wallet.address===account && wallet.provider===provider && !!provider?.request;
    const authorize=async()=>{
      if(!valid())return false;
      const active=await win.AegoraAccess.status();
      return valid() && active?.address===account && active.chainId==='137' && active.expiry===expiry;
    };
    status.textContent='Polygon에 가입한 지갑으로 다시 연결하세요.';
    if(!valid())return;
    try{
      if(!await authorize())return;
      const chain=create(win.ethers,provider,release,account);
      if(!valid())return;
      status.textContent='';
      handle=mount({box,chain,account,e:win.ethers,provider,authorize});
    }catch{
      if(tag===epoch){drop();status.textContent='회원 인증 또는 개시 기록을 확인하지 못했습니다. 새로고침하세요.';}
    }
  }
  // access.js hides the protected content while reverifying the signed session.
  const changes=new win.MutationObserver(sync);
  changes.observe(root,{attributes:true,attributeFilter:['data-wallet-ready','data-account','data-chain','data-expires']});
  win.addEventListener('aegora:account',sync);
  win.addEventListener('pagehide',drop);
  win.addEventListener('pageshow',ev=>{if(ev.persisted)void sync();});
  return sync();
}
if(typeof window!=='undefined')void connectPolIlo(window,document);
