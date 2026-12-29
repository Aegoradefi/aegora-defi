import {walletSession,walletProvider,authorize,connectionError} from './wallet.mjs?v=pol-proof-2';
const el=id=>document.getElementById(id);
const connect=el('connect'),status=el('connection-status');
const requested=new URL(location.href).searchParams.get('chain');
let chosen=requested==='137'?137n:677n,attempt,manual=false;
function select(network){
  chosen=network;
  el('choose-bot').setAttribute('aria-pressed',String(network===677n));
  el('choose-pol').setAttribute('aria-pressed',String(network===137n));
  status.textContent='TokenPocket에서 '+(network===137n?'Polygon PoS(137)':'BOT 메인넷(677)')+'을 선택하고 지정된 운영 지갑으로 서명하세요.';
}
select(chosen);
el('choose-bot').onclick=()=>{manual=true;select(677n);};
el('choose-pol').onclick=()=>{manual=true;select(137n);};
connect.onclick=async()=>{
  if(connect.disabled)return;
  manual=true;
  connect.disabled=el('choose-bot').disabled=el('choose-pol').disabled=true;
  try{
    attempt?.dispose();
    attempt=walletSession(()=>{},chosen);
    const proof=await authorize(attempt,chosen);
    try{sessionStorage.setItem('aegora.admin.session',JSON.stringify(proof));}
    catch{await AegoraAccess.logout().catch(()=>{});throw Error('이 탭에서 세션을 저장할 수 없습니다. 브라우저 저장소를 허용해 주세요.');}
    const ilo=chosen===137n && new URL(location.href).searchParams.get('view')==='ilo';
    location.replace('/admin/?chain='+chosen+(chosen===137n?'&v=__REVIEW_BUILD__':'')+(ilo?'#pol-ilo':''));
  }catch(error){
    connectionError(error);
    connect.disabled=el('choose-bot').disabled=el('choose-pol').disabled=false;
  }
};
connect.disabled=false;
const provider=walletProvider();
el('wallet-help').hidden=!!provider;
if(provider && !requested)void (async()=>{
  try{
    const network=BigInt(await provider.request({method:'eth_chainId'}));
    if(!manual && [677n,137n].includes(network))select(network);
  }catch{}
})();
