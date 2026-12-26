import {v2Release} from './v2-release.mjs';
import {mountDepositV2} from './deposit-v2.mjs?v=whole-deposit';
import {polygonRoute} from './polygon.mjs';

// A member link may select the view, never a recipient, contract or amount.
export function isV2View(url,release,legacy){
  const p=url.searchParams;
  return Boolean(!legacy && release?.chainId===137 && release.sale &&
    p.getAll('mode').length===1 && p.get('mode')==='member' &&
    p.getAll('chain').length===1 && p.get('chain')==='137' &&
    !['ref','recommId','sig'].some(key=>p.has(key)));
}
export function connectV2(win,doc,release=v2Release,mount=mountDepositV2){
  if(!isV2View(new URL(win.location.href),release,polygonRoute))return;
  const el=id=>doc.getElementById(id),box=el('v2-deposit'),button=el('v2-connect');
  el('v1-view').hidden=true;
  el('v2-view').hidden=false;
  const hint=el('v2-hint');
  let dispose;
  function clear(){
    dispose?.();dispose=null;box.hidden=true;box.replaceChildren();
  }
  function sync(){
    clear();
    const wallet=win.AegoraAccount;
    const connected=wallet?.chainId===137n && !!wallet.address && !!wallet.provider?.request;
    button.hidden=connected;
    hint.textContent=connected?'네이티브 USDC만 사용할 수 있습니다. 계약 주소로 직접 송금하지 마세요.':'Polygon에 가입한 지갑을 연결하세요.';
    if(connected)dispose=mount({box,e:win.ethers,provider:wallet.provider,owner:wallet.address,release});
  }
  button.onclick=async()=>{
    button.disabled=true;
    try{await win.AegoraAccount.switchNetwork(137n);sync();}
    catch{hint.textContent='지갑에서 Polygon 연결을 확인한 후 다시 시도하세요.';}
    finally{button.disabled=false;}
  };
  win.addEventListener('aegora:account',sync);
  win.addEventListener('pagehide',clear);
  win.addEventListener('pageshow',event=>{if(event.persisted)sync();});
  sync();
}
if(typeof window!=='undefined')connectV2(window,document);
