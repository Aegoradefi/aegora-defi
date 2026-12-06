import {walletSession,walletProvider,authorize,handoffKey,connectionError} from './wallet.mjs';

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
document.getElementById('connection-status').textContent='지정된 운영 지갑에서 계정 연결을 눌러 주세요.';
