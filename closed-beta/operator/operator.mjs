import {network, deployed, fundingPlan, saleABI, chainId, treasury, operator, operatingWallet, exitReserveWallet, saleEnd} from './transactions.mjs';

import {walletSession,walletProvider,authorize,stage,connectionError,handoffKey} from '../ilo-access/wallet.mjs?v=pol-proof-2';

const el=id=>document.getElementById(id);
const input=id=>el(id).value.trim();
let session, artifacts, provider, who, draft, busy=false, record, leaving=false;
function message(s){ el('status').textContent=s.shortMessage || s.message || s; }
function connection(text){el('connection-status').textContent=text;}
function key(address=who){return 'aegora.bot-launch.ilo-dec06:'+address;}
function save(){localStorage.setItem(key(),JSON.stringify(record));}
function clearReview(){draft=null;el('plan').textContent='';el('sign').disabled=true;}
function link(hash){const a=el('lastTx');a.hidden=!hash;if(hash)a.href=AegoraChains.bot.explorer+'/tx/'+hash;}
function addresses(pairs) {
  const list=el('addresses');list.replaceChildren();
  for(const [label,address] of pairs){
    const dt=document.createElement('dt'),dd=document.createElement('dd'),a=document.createElement('a');
    dt.textContent=label;a.textContent=address;a.href=AegoraChains.bot.explorer+'/address/'+address;a.target='_blank';a.rel='noopener noreferrer';
    dd.append(a);list.append(dt,dd);
  }
}
async function current(){
  if(leaving)throw Error('운영 페이지가 잠겼습니다.');
  const proof=await session?.check();
  if(!proof || BigInt(proof.chainId)!==chainId || proof.address!==who)
    throw Error('운영 계정 또는 네트워크가 변경됐습니다. 다시 연결해 주세요.');
}
async function run(fn, report=message){
  if(busy || leaving)return;
  busy=true;
  for(const id of ['review','sign','recover','connect'])el(id).disabled=true;
  try{await fn();}catch(e){clearReview();report(e);}
  finally{busy=false;el('connect').disabled=leaving;el('review').disabled=el('recover').disabled=!who;el('sign').disabled=!draft;}
}
function closePanel(){
  el('operator-panel').hidden=true;
  if(leaving)return;
  leaving=true;
  try{sessionStorage.removeItem('aegora.admin.session');}catch{}
  who=null;draft=null;
  el('review-link').hidden=true;
  el('wallet').textContent='';
  void AegoraAccess.logout().catch(()=>{}).finally(()=>location.replace('/ilo-access/'));
}
function invalidate(){
  if(who)closePanel();
  who=null;provider=null;record=null;clearReview();addresses([]);link(null);
  el('wallet').textContent='';
  el('review-link').hidden=true;
  el('review').disabled=el('recover').disabled=true;
  connection('BOT 메인넷의 운영 계정을 다시 연결해 주세요.');
  message('운영 계정 연결 후 거래를 검토할 수 있습니다.');
}

async function connect(candidate){
  session?.dispose();
  invalidate();
  const attempt=walletSession(invalidate);
  session=attempt;
  if(candidate && (candidate.address!==operator || candidate.chainId!==String(chainId)))throw attempt.invalid();
  const proof=candidate ? await attempt.restore(candidate) : await authorize(attempt);
  const p=new ethers.BrowserProvider(attempt.transport,undefined,{cacheTimeout:-1});
  stage('BOT 메인넷 USDT 조회');
  connection('BOT 메인넷의 USDT 계약을 확인하는 중입니다.');
  await network(p);
  stage('배포 파일 다운로드');
  connection('서명한 계정으로 배포 파일을 불러오는 중입니다.');
  const raw=await fetch('/ilo-launch/artifacts.json',{cache:'no-store'});
  if(!raw.ok)throw Object.assign(Error('배포 파일 다운로드에 실패했습니다. 운영 계정을 다시 연결해 주세요.'),{status:raw.status});
  const bytecodeBundle=await raw.arrayBuffer();
  if(ethers.sha256(new Uint8Array(bytecodeBundle))!=='0x6e6f5e47ad32f53cabcd84e20357d5ab8ec2794d4c441987cb4504299b8b3477')
    throw Error('운영 화면과 배포 코드의 버전이 다릅니다. 새로고침 후 다시 연결해 주세요.');
  const bundle=JSON.parse(new TextDecoder().decode(bytecodeBundle));
  stage('운영 지갑 재확인');
  if(await attempt.check()!==proof)throw attempt.invalid();
  const storageKey=key(proof.address);
  const saved=JSON.parse(localStorage.getItem(storageKey)||'{}');
  localStorage.setItem(storageKey,JSON.stringify(saved));
  el('recoverFirst').value=saved.first||'';el('recoverSecond').value=saved.second||'';
  who=proof.address;provider=p;artifacts=bundle;record=saved;
  el('wallet').textContent=who;
  el('operator-panel').hidden=document.hidden;
  el('connect').textContent='운영 페이지 잠금';
  el('review-link').hidden=false;
  connection('운영 계정이 연결됐습니다. 다음 거래를 검토할 수 있습니다.');
  message('운영 조건을 확인하고 다음 거래 검토를 눌러 주세요.');
}
el('connect').onclick=()=>run(()=>who ? closePanel() : connect(null),connectionError);
el('connect').disabled=false;
el('wallet-help').hidden=!!walletProvider();
connection('TokenPocket에서 BOT 메인넷을 선택한 뒤 운영 계정 연결을 눌러 주세요.');
document.querySelectorAll('input').forEach(node=>node.addEventListener('input',clearReview));

async function restore(state) {
  let settle,launch, sale, gsAGR;
  if(state.first){
    settle=await deployed(provider,state.first,artifacts.BotSettlement,2);
    if(await settle.operatingWallet()!==operatingWallet || await settle.exitReserveWallet()!==exitReserveWallet)
      throw Error('배포한 계약의 운용금 또는 출금준비금 수령 주소가 확정된 주소와 다릅니다.');
  }
  if(state.second){
    if(!settle)throw Error('정산 계약 배포 거래도 입력해 주세요.');
    launch=await deployed(provider,state.second,artifacts.ClosedBetaLaunch,1);
    [sale,gsAGR]=await Promise.all([launch.sale(),launch.gsAGR()]);
    const s=new ethers.Contract(sale,saleABI,provider);
    if(await s.settlement()!==settle.target || await s.gsAGR()!==gsAGR)throw Error('두 배포 거래가 같은 모집에 속하지 않습니다.');
  }
  const pairs=[];
  if(settle)pairs.push(['정산 계약',settle.target],['AGR',await settle.agr()],['ILO USDR',await settle.usdr()],['AGR 정지·재개 권한 금고',await settle.treasury()],['운용금 63%',await settle.operatingWallet()],['출금준비금 27%',await settle.exitReserveWallet()]);
  if(launch)pairs.push(['ILO',sale],['gsAGR',gsAGR],['Senator NFT',await launch.nft()]);
  addresses(pairs);return {settle,launch,sale,gsAGR};
}
el('recover').onclick=()=>run(async()=>{
  clearReview();await current();
  const next={...record,first:input('recoverFirst'),second:input('recoverSecond')};
  if(!next.first)throw Error('정산 계약 배포 거래 해시를 입력해 주세요.');
  if(record.first && next.first!==record.first || record.second && next.second!==record.second)
    throw Error('저장된 배포 기록과 다른 거래입니다.');
  await restore(next);record=next;save();message('배포 주소와 계약 연결을 확인했습니다.');
});
async function nextPlan() {
  await current();await network(provider);
  if(record.pending) {
    const r=await provider.getTransactionReceipt(record.pending.hash);
    if(!r){link(record.pending.hash);throw Error('이전 거래가 블록에 포함되기를 기다리고 있습니다.');}
    if(r.status!==1 && record.pending.stage in record && record[record.pending.stage]===record.pending.hash)delete record[record.pending.stage];
    delete record.pending;save();
    if(r.status!==1)throw Error('이전 거래가 실패했습니다. 다음 거래를 다시 검토하세요.');
  }
  const {settle,launch,sale}=await restore(record);
  const block=await provider.getBlock('latest');
  if (!launch && block.timestamp >= saleEnd) return {done:'모집 기간이 끝났습니다.'};
  if (!settle) {
    const operating=ethers.getAddress(input('operating')), reserve=ethers.getAddress(input('reserve'));
    if (operating!==operatingWallet || reserve!==exitReserveWallet)
      throw Error('운용금과 출금준비금의 수령 지갑 주소를 확인해 주세요.');
    const factory=new ethers.ContractFactory(artifacts.BotSettlement.abi,artifacts.BotSettlement.bytecode);
    return {stage:'first',label:'BOT 정산 계약 배포',details:'운용금 63% '+operating+' · 출금준비금 27% '+reserve+' · 배포 후 수령 주소 변경 불가',
      tx:await factory.getDeployTransaction(operating,reserve)};
  }
  if (!launch) {
    if (await settle.sale()!==ethers.ZeroAddress) throw Error('이미 연결된 모집 계약이 있습니다. 기존 ILO 배포 거래 해시를 입력해 주세요.');
    const factory=new ethers.ContractFactory(artifacts.ClosedBetaLaunch.abi,artifacts.ClosedBetaLaunch.bytecode);
    return {stage:'second',label:'ILO 계약 배포',details:'정산 계약 '+settle.target+' · 운용 '+await settle.operatingWallet()+' · 출금준비금 '+await settle.exitReserveWallet(),
      tx:await factory.getDeployTransaction(settle.target)};
  }
  return {stage:'fund',...await fundingPlan(who,provider,settle,sale,BigInt(block.timestamp))};
}
el('review').onclick=()=>run(async()=>{
  clearReview();const p=await nextPlan();if(p.done){message(p.done);return;}
  const gas=await provider.estimateGas({...p.tx,from:who}), fees=await provider.getFeeData();
  draft={...p,who};el('plan').textContent=[p.label,p.details,
    p.tx.to?'호출 계약 '+p.tx.to:'새 계약 생성', '서명 지갑 '+who,'네트워크 BOT (677) · 예상 가스 '+gas,
    fees.gasPrice!==null?'현재 가스 가격 기준 약 '+ethers.formatEther(gas*fees.gasPrice)+' BOT':''].filter(Boolean).join('\n');
  message('수취처와 금액을 확인한 후 계정에서 서명하세요.');
});
el('sign').onclick=()=>run(async()=>{
  const approved=draft;clearReview();if(!approved) return;
  const plan=await nextPlan();
  if(!plan.tx || plan.stage!==approved.stage || plan.tx.data!==approved.tx.data || plan.tx.to!==approved.tx.to || who!==approved.who)
    throw Error('계약 상태 또는 입력이 변경됐습니다. 다시 검토해 주세요.');
  const signer=await provider.getSigner(who);await current();
  const saved=record,storageKey=key();
  const remembered=JSON.parse(localStorage.getItem(storageKey)||'{}');
  if (remembered.pending || remembered.first!==saved.first || remembered.second!==saved.second)
    throw Error('다른 창에서 배포 기록이 변경되었습니다. 다시 연결해 주세요.');
  const tx=await signer.sendTransaction({...plan.tx,chainId});
  saved.pending={stage:plan.stage,hash:tx.hash};
  if(plan.stage==='first'||plan.stage==='second')saved[plan.stage]=tx.hash;
  localStorage.setItem(storageKey,JSON.stringify(saved));link(tx.hash);
  el('recoverFirst').value=saved.first||'';el('recoverSecond').value=saved.second||'';
  message('거래를 보냈습니다. 블록 확인을 기다리고 있습니다.');
  await tx.wait();await current();delete saved.pending;save();await restore(record);
  message('거래가 확인됐습니다. 다음 거래 검토로 계속할 수 있습니다.');
});

// The login proof is transferred once within this tab. Revalidate it against
// the active wallet before showing the protected page or enabling transactions.
let handoff;
try{
  const value=sessionStorage.getItem(handoffKey);
  sessionStorage.removeItem(handoffKey);
  if(value)handoff=JSON.parse(value);
}catch{}
if(handoff)void run(()=>connect(handoff),error=>{
  connectionError(error);
  // A saved proof is no longer usable after a wallet or chain switch.
  if(!session?.proof)closePanel();
});
async function resumePanel(){
  if(!who || leaving)return;
  const active=session;
  el('operator-panel').hidden=true;
  try{
    const status=await AegoraAccess.status();
    if(status?.address!==operator || status.chainId!==String(chainId))throw active.invalid();
    await current();
    if(session===active && who && !leaving && !document.hidden)el('operator-panel').hidden=false;
  }catch{closePanel();}
}
window.addEventListener('pagehide',()=>{el('operator-panel').hidden=true;});
window.addEventListener('pageshow',event=>{if(event.persisted)void resumePanel();});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)el('operator-panel').hidden=true;
  else void resumePanel();
});
