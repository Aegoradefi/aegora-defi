import {operator} from '../bot.mjs';
import {walletSession,handoffKey} from '../ilo-access/wallet.mjs?v=pol-proof-2';

const el=id=>document.getElementById(id);
const sessionKey='aegora.admin.session';
const abbreviate=s=>s.slice(0,6)+'…'+s.slice(-4);
let proof,session,network,locked=false,opened=false,loading=false;
const wallet={address:null,chainId:null,provider:null};
const home='/ilo-access/';
async function lock(logout=false){
  if(locked)return;
  locked=true;
  el('app').hidden=true;
  wallet.address=wallet.chainId=wallet.provider=null;
  try{sessionStorage.removeItem(sessionKey);sessionStorage.removeItem(handoffKey);}catch{}
  if(logout)await AegoraAccess.logout().catch(()=>{});
  location.replace(home+(network?'?chain='+network:''));
}
async function check(){
  const status=await AegoraAccess.status();
  if(locked || status?.address!==operator || status.chainId!==proof.chainId ||
    status.expiry!==proof.issued+AegoraWalletSession.duration || await session.check()!==session.proof || locked)
    throw Error('운영 지갑을 다시 인증하세요.');
}
async function resume(){
  if(locked || !opened || document.hidden)return;
  try{await check();if(!locked && !document.hidden)el('app').hidden=false;}
  catch{void lock();}
}
function badge(id,text,state=''){
  el(id).textContent=text;
  el(id).dataset.state=state;
}
function rows(id,items,base){
  const root=el(id);
  root.replaceChildren();
  for(const [label,address] of items){
    if(!ethers.isAddress(address) || address===ethers.ZeroAddress)continue;
    const row=document.createElement('div'),name=document.createElement('span');
    const link=document.createElement('a'),copy=document.createElement('button');
    row.className='address-row';name.textContent=label;
    link.href=base+'/address/'+address;link.target='_blank';link.rel='noopener noreferrer';
    link.textContent=abbreviate(address)+' ↗';link.title=address;
    copy.textContent='복사';copy.setAttribute('aria-label',label+' 주소 복사');
    copy.onclick=async()=>{
      try{await navigator.clipboard.writeText(address);copy.textContent='완료';setTimeout(()=>{copy.textContent='복사';},1500);}
      catch{link.textContent=address;copy.hidden=true;}
    };
    row.append(name,link,copy);root.append(row);
  }
}
const amount=value=>value==null?'—':Number(value).toLocaleString('ko-KR',{maximumFractionDigits:6});
function draw(data){
  const {bot,polygon}=data;
  for(const [id,chain] of Object.entries({bot,polygon})){
    const gas=chain?.gas;
    const visible=gas==null?'—':BigInt(gas)>0n && BigInt(gas)<1000000000000n?'<0.000001':amount(ethers.formatEther(gas));
    el(id+'-gas').textContent=visible;
    el(id+'-gas').title=gas==null?'':ethers.formatEther(gas);
    el(id+'-block').textContent=chain?.block?'#'+amount(BigInt(chain.block)):'';
  }
  const ok=!!(bot?.memberVerified && bot.info);
  badge('bot-badge',ok?'계약 확인 완료':'계약 확인 필요',ok?'ok':'');
  const stages={ready:'가입 가능',root_setup:'추천인 서명 대기',unconfigured:'계약 연결 대기'};
  badge('polygon-badge',stages[polygon?.stage]||'계약 확인 필요',polygon?.stage==='ready'?'ok':polygon?'wait':'');
  el('raised').textContent=bot?.info?amount(ethers.formatUnits(bot.info.raised,6))+' USDT':'조회 불가';
  rows('bot-addresses',[['회원 계약',bot?.registry],['ILO',bot?.sale],['gsAGR',bot?.gsAGR],['정산 계약',bot?.info?.settlement]],'https://scan.botchain.ai');
  rows('pol-addresses',[['회원 계약',polygon?.registry]],'https://polygonscan.com');
  el('pol-readonly').textContent=stages[polygon?.stage]||'현재 Polygon 회원 계약 상태를 확인하지 못했습니다.';
  const partial=!ok || !polygon || bot?.gas==null || polygon?.gas==null;
  el('asof').textContent=(partial?'일부 조회 지연 · ':'최근 조회 · ')+new Date().toLocaleTimeString('ko-KR',{hour12:false});
}
async function refresh(){
  if(loading || locked)return;
  loading=el('refresh').disabled=true;
  try{
    const r=await fetch('/api/admin/overview',{cache:'no-store',signal:AbortSignal.timeout(30000)});
    if(r.status===403 || r.status===401)return void lock();
    if(!r.ok)throw Error();
    draw(await r.json());
  }catch{
    draw({bot:null,polygon:null});
    el('asof').textContent='네트워크 조회 실패 · 다시 시도하세요.';
  }finally{loading=el('refresh').disabled=false;}
}
let selected,tab='join',requestId=0;
function view(key,mode){
  selected=key;tab=mode;
  const target=key==='polygon'?137n:677n, unit=key==='polygon'?'POL':'BOT';
  const current=network===target, fees=mode==='fees';
  document.querySelectorAll('[data-network]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.network===key)));
  document.querySelectorAll('[data-view]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.view===mode)));
  el('join-tab').textContent=unit+' 가입 · 계약';
  el('fees-tab').textContent=unit+' 가입비 정산';
  el('join-links').hidden=fees;
  el('join-link').href='/membership/?chain='+target;
  el('join-link').textContent=unit+' 가입 화면 ↗';
  el('copy-join').textContent='가입 링크 복사';
  el('view-bot').hidden=fees || key!=='bot';
  el('view-polygon').hidden=fees || key!=='polygon';
  el('view-fees').hidden=!fees || !current;
  if(fees && current && !el('fee-reload').disabled)el('fee-reload').click();
  el('switch').hidden=current;
  el('switch-text').textContent=unit+'에서 관리하려면 해당 네트워크로 전환한 후 다시 인증하세요.';
  el('reauth').href=home+'?chain='+target;
  el('reauth').textContent=unit+' 운영 지갑 인증';
}
async function loadJoins(recent){
  const id=++requestId,hash=el('join-hash').value.trim(),result=el('join-result'),list=el('join-rows');
  const pol=network===137n,unit=pol?'POL':'BOT';
  list.replaceChildren();
  if(!recent && !ethers.isHexString(hash,32)){
    result.textContent='0x로 시작하는 가입 거래 해시 66자를 입력하세요.';return;
  }
  if(recent)el('join-hash').value='';
  result.textContent=unit+'에서 확정된 가입 거래를 확인하고 있습니다.';
  const url='/api/admin/joins?chain='+network+(recent?'':'&tx='+hash);
  try{
    const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(30000)});
    if(r.status===403 || r.status===401)return void lock();
    const data=await r.json();
    if(locked || id!==requestId)return;
    if(!r.ok || data.chainId!==Number(network)){
      result.textContent=({unconfirmed:'확정된 '+unit+' 가입 거래를 확인하지 못했습니다. 네트워크와 거래 해시를 확인하세요.',
        unconfigured:'회원 계약을 먼저 연결해 주세요.'})[data.error]||'가입 거래 조회가 지연되고 있습니다. 잠시 후 다시 시도하세요.';
      return;
    }
    const total=data.rows.reduce((sum,row)=>sum+BigInt(row.gasWei),0n);
    result.textContent=(recent?'최근 100개 확정 블록 · 최대 5건'+(data.incomplete?' · 일부 검증 보류':'')+' · ':'')+
      (data.rows.length?'확인된 '+data.rows.length+'건의 가스비 합계 '+ethers.formatEther(total)+' '+unit:'확인된 가입 거래가 없습니다.');
    for(const row of data.rows){
      const box=document.createElement('div'),name=document.createElement('span'),value=document.createElement('strong');
      const detail=document.createElement('small'),link=document.createElement('a');
      box.className='address-row';
      name.textContent=abbreviate(row.member);name.title=row.member;
      value.textContent=ethers.formatEther(row.gasWei)+' '+unit;
      link.href=(pol?'https://polygonscan.com':'https://scan.botchain.ai')+'/tx/'+row.hash;
      link.target='_blank';link.rel='noopener noreferrer';link.textContent='거래 ↗';
      detail.textContent='블록 #'+BigInt(row.block)+' · 추천인 '+abbreviate(row.referrer);detail.title=row.referrer;
      box.append(name,value,link,detail);list.append(box);
    }
  }catch{if(id===requestId)result.textContent='가입 거래를 조회하지 못했습니다. 다시 시도하세요.';}
}
async function start(){
  const candidate=JSON.parse(sessionStorage.getItem(sessionKey)||'null');
  if(candidate?.address!==operator || !['137','677'].includes(candidate.chainId))return void lock();
  network=BigInt(candidate.chainId);
  const requested=new URL(location.href).searchParams.get('chain');
  if(requested && String(network)!==requested) return void lock();
  session=walletSession(()=>{if(opened)void lock(true);},network);
  proof=await session.restore(candidate);
  await check();
  wallet.address=operator;wallet.chainId=network;
  // Only local pre-dispatch failures can release a pending lock. Never trust a flag from the wallet.
  const blocked=new WeakSet();
  wallet.notDispatched=error=>blocked.has(error);
  const beforeWallet=()=>{const error=Error('운영 지갑을 다시 인증하세요.');blocked.add(error);return error;};
  wallet.provider={request:async req=>{
    if(locked)throw beforeWallet();
    if(req.method==='eth_sendTransaction'){
      try{await check();}catch{void lock();throw beforeWallet();}
    }
    return session.request(req);
  }};
  window.AegoraAccount=wallet;
  const pol=network===137n;
  el('active-network').textContent=pol?'POL':'BOT';
  el('on-bot').hidden=pol;el('on-polygon').hidden=!pol;
  el('owner').textContent=abbreviate(operator);el('address').textContent=operator;
  el('bot-tools').hidden=pol;
  el('gas-admin').hidden=false;
  el('pol-readonly').hidden=pol;
  el('bot-launch').onclick=async event=>{
    event.preventDefault();
    try{
      await check();
      sessionStorage.setItem(handoffKey,JSON.stringify(proof));
      location.assign('/ilo-launch/');
    }catch{void lock();}
  };
  el('lock').onclick=()=>lock(true);
  el('refresh').onclick=()=>{window.dispatchEvent(new Event('aegora:refresh'));void refresh();};
  for(const btn of document.querySelectorAll('[data-network]'))btn.onclick=()=>view(btn.dataset.network,tab);
  for(const btn of document.querySelectorAll('[data-view]'))btn.onclick=()=>view(selected,btn.dataset.view);
  view(pol?'polygon':'bot','join');
  el('copy-join').onclick=async()=>{
    const href=el('join-link').href;
    try{
      await navigator.clipboard.writeText(href);
      if(href===el('join-link').href)el('copy-join').textContent='복사 완료';
    }catch{if(href===el('join-link').href)el('copy-join').textContent=href;}
  };
  el('history-title').textContent=(pol?'POL':'BOT')+' 가입 거래';
  el('history-chain').textContent='Chain ID '+network;
  el('recent-joins').onclick=()=>loadJoins(true);
  el('lookup-join').onclick=()=>loadJoins(false);
  el('join-hash').oninput=()=>{requestId++;el('join-result').textContent='';el('join-rows').replaceChildren();};
  if(pol){
    await import('./polygon-setup.mjs?v=pol-proof-2');
    await import('./polygon-ilo.mjs?v=__REVIEW_BUILD__');
    const {mountV2Operator}=await import('./polygon-v2.mjs?v=__REVIEW_BUILD__');
    mountV2Operator({box:el('v2-operator'),wallet,e:ethers});
  }
  await import('./gas-admin.mjs?v=fee-outcome-1');
  await check();
  opened=true;
  window.addEventListener('aegora:account',refresh);
  el('waiting').hidden=true;
  el('app').hidden=document.hidden;
  if(pol && location.hash==='#v2-operator')el('v2-operator').scrollIntoView({block:'start'});
  if(pol && location.hash==='#pol-ilo')el('pol-ilo').scrollIntoView({block:'start'});
  void refresh();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)el('app').hidden=true;else void resume();});
window.addEventListener('pageshow',e=>{if(e.persisted)void resume();});
window.addEventListener('pagehide',()=>{el('app').hidden=true;});
start().catch(()=>{el('app').hidden=true;el('reason').textContent='지갑과 인증 내역을 확인할 수 없습니다. 같은 운영 지갑으로 다시 연결하세요.';});
