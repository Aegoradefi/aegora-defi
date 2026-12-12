import {walletSession,walletProvider,authorize,handoffKey,connectionError} from './wallet.mjs?v=networks';

const connect=document.getElementById('connect');
let attempt;
connect.onclick=async()=>{
  if(connect.disabled)return;
  connect.disabled=true;
  try{
    attempt?.dispose();
    attempt=walletSession(()=>{});
    const proof=await authorize(attempt);
    // If tab storage is unavailable the protected page can request a fresh proof.
    try{sessionStorage.setItem(handoffKey,JSON.stringify(proof));}catch{}
    location.replace('/ilo-launch/');
  }catch(error){
    connectionError(error);
    connect.disabled=false;
  }
};
connect.disabled=false;
document.getElementById('wallet-help').hidden=!!walletProvider();
document.getElementById('connection-status').textContent='BOT 계약을 관리하려면 지정된 운영 지갑으로 서명해 주세요.';
