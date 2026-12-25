import {operator,treasury,USDT,network,tokenABI} from '/bot.mjs';
const operating=ethers.getAddress('0x1fb7376be2fcf9c02d4f59f6a8f46d023ba66489');
const revenue=window.AegoraRevenueWallet;
const $=id=>document.getElementById(id);
const set=(id,text)=>{$(id).textContent=text};
const amount=id=>{const raw=$(id).value.trim();if(!/^\d{1,25}(\.\d{1,6})?$/.test(raw))throw Error('수량을 소수점 6자리 이내로 입력하세요.');return ethers.parseUnits(raw,6);};
const period=()=>{const raw=$('period').value.trim();if(!/^\d{1,10}$/.test(raw))throw Error('정산 회차를 확인하세요.');return BigInt(raw)};
const statusLabels={awaiting_deployment:'월 정산 계약 배포·등록 대기',accruing:'정산 기간 진행 중',awaiting_close:'기간 종료 · 운영자 마감 대기',settled:'마지막 마감 회차 정산 완료',shortfall:'수익계좌와 ILO 금고를 합쳐도 부족',awaiting_approval:'부족분을 충당할 지갑 승인 대기',awaiting_retry:'충당 가능 · 재정산 대기'};
const cashABI=['function fundInterest(uint256,uint256)','function close(uint256,uint256,uint256,uint256,bytes32)','function retry(uint256)'];
const modes={
 deploy:['새 월 정산 계약 배포',['payout','start']],register:['배포 거래 검증 및 등록',['hash']],
 approve:['이번에 사용할 USDT 한도 승인',['amount']],fund:['실제 운용 이자 입금',['period','amount']],
 close:['기간 마감 및 자동 정산',['period','staticDue','subsidy','other','statement']],retry:['잔여액 재정산',['period']]
};
let status,session,proof,provider,verified,prepared,busy=false;
function clear(){prepared=null;$('send').disabled=true;set('preview','')}
function select(){clear();const fields=modes[$('action').value]?.[1]||[];document.querySelectorAll('[data-field]').forEach(el=>{el.hidden=!fields.includes(el.dataset.field)});}
function menu(){
  $('actions').hidden=true;clear();
  if(!proof || !status)return;
  const who=proof.address, list=[];
  if(status.status==='awaiting_deployment'){if(who===operator)list.push('deploy','register');}
  else if(status.contract){
    if([operating,revenue,treasury].includes(who))list.push('approve');
    if(who===operating)list.push('fund');
    if(who===operator)list.push('close');
    if(status.outstanding && BigInt(status.outstanding)>0n)list.push('retry');
  }
  $('action').replaceChildren(...list.map(k=>new Option(modes[k][0],k)));
  $('actions').hidden=list.length===0;select();
}
async function refresh(){
  status=null;menu();
  set('state','조회 중');$('figures').replaceChildren();
  try{
    const res=await fetch('/api/operating-settlement/status',{cache:'no-store'});
    if(!res.ok)throw Error('status');
    status=await res.json();
  }catch{
    set('state','정산 상태를 조회할 수 없습니다. 상태 갱신을 눌러 다시 확인해 주세요.');
    return;
  }
  set('state',statusLabels[status.status]||'상태 확인 필요');
  const row=(key,value)=>{const a=document.createElement('dt'),b=document.createElement('dd');a.textContent=key;b.textContent=value;b.style.overflowWrap='anywhere';$('figures').append(a,b)};
  if(status.contract){row('정산 계약',status.contract);row('지급계좌',status.payout);row('다음 마감 회차',status.nextPeriod);
    for(const [field,title] of [['interest','실제 이자 입금'],['due','확정 지급 재원'],['surplusSent','수익계좌로 보낸 잔여액'],['revenueUsed','수익계좌에서 충당'],['treasuryUsed','ILO 금고에서 충당'],['outstanding','미충당액'],['shortfall','두 계좌의 잔액으로도 부족한 금액']]){
      if(status[field]!=null)row(title,ethers.formatUnits(status[field],6)+' USDT');
    }
  }
  menu();
}
async function run(fn){if(busy)return;busy=true;try{await fn()}catch(e){if(!proof)$('actions').hidden=true;clear();set('result',e.shortMessage||e.message)}finally{busy=false}}
function invalidate(){proof=null;provider=null;clear();set('wallet','');menu()}
async function connect(){
  session?.dispose();invalidate();const raw=window.tokenpocket?.ethereum||window.ethereum;
  if(!raw)throw Error('TokenPocket DApp 브라우저에서 열어 주세요.');
  session=new AegoraWalletSession(raw,invalidate);provider=new ethers.BrowserProvider(session.transport,undefined,{cacheTimeout:-1});
  const identity=await session.sign(info=>{if(info.chainId!=='677')throw Error('BOT 메인넷을 선택하세요.');return AegoraAccess.challenge(info)});
  await AegoraAccess.verify(identity);await network(provider);proof=await session.check();set('wallet',proof.address);await refresh();
}
async function prepare(){
  clear();if(!proof || !status)throw Error('지갑과 정산 상태를 확인하세요.');
  await session.check();
  const mode=$('action').value;let tx,hash,details;
  if(mode==='register'){
    hash=$('hash').value.trim();if(!ethers.isHexString(hash,32))throw Error('거래 해시를 확인하세요.');details=hash;
  }else if(mode==='deploy'){
  if(!verified){const r=await fetch('/settlement/contract.json');if(!r.ok)throw Error('계약 코드를 읽을 수 없습니다.');verified=await r.json()}
    const pay=ethers.getAddress($('payout').value.trim()),ts=Date.parse($('start').value+'Z')/1000;
    if(!Number.isSafeInteger(ts)||ts<=0||[ethers.ZeroAddress,revenue,treasury,operating,USDT].includes(pay))throw Error('지급계좌와 UTC 시작 시각을 확인하세요.');
    tx=await new ethers.ContractFactory(verified.abi,verified.bytecode).getDeployTransaction(pay,ts);
    details='고정 지급계좌 '+pay+' / 시작 '+new Date(ts*1000).toISOString();
  }else{
    const cash=new ethers.Contract(status.contract,cashABI,provider), token=new ethers.Contract(USDT,tokenABI,provider);
    const p=mode==='approve'?null:period();const n=['approve','fund'].includes(mode)?amount('amount'):0n;
    if(mode==='approve'){tx=await token.approve.populateTransaction(status.contract,n);details='정산 계약 '+status.contract+' / 승인 한도 '+ethers.formatUnits(n,6)+' USDT';}
    if(mode==='fund'){tx=await cash.fundInterest.populateTransaction(p,n);details='회차 '+p+' / 운용 이자 입금 '+ethers.formatUnits(n,6)+' USDT';}
    if(mode==='close'){
      const s=amount('staticDue'),d=amount('subsidy'),o=amount('other'),e=$('statement').value.trim();
      if(!ethers.isHexString(e,32)||e===ethers.ZeroHash||d>s)throw Error('원장 해시와 매칭 보조액을 확인하세요.');
      tx=await cash.close.populateTransaction(p,s,d,o,e);
      details='회차 '+p+' / 지급계좌 '+status.payout+' / 확정 의무 '+ethers.formatUnits(s+d+o,6)+' USDT / 정산 원장 '+e;
    }
    if(mode==='retry'){tx=await cash.retry.populateTransaction(p);details='회차 '+p+' / 수익계좌 → ILO 금고 순서로 미충당액만 지급';}
  }
  if(tx)await provider.call({...tx,from:proof.address});
  prepared={mode,tx,hash,proof};set('preview',modes[mode][0]+' · '+details);$('send').disabled=false;
}
async function send(){
  const plan=prepared;clear();if(!plan||await session.check()!==plan.proof)throw Error('지갑 연결을 다시 확인하세요.');
  if(plan.hash){const res=await fetch('/api/operating-settlement/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({hash:plan.hash})});
    if(!res.ok)throw Error(res.status===422?'지정 운영 지갑의 배포 거래가 확정될 때까지 기다린 후 다시 등록하세요.':'계약 등록을 확인할 수 없습니다.');
    set('result','정산 계약을 등록했습니다.');await refresh();return;
  }
  const signer=await provider.getSigner(proof.address);
  const tx=await signer.sendTransaction({...plan.tx,chainId:677});$('last-tx').href='https://scan.botchain.ai/tx/'+tx.hash;$('last-tx').hidden=false;
  set('result','거래 확인 중 · '+tx.hash);await tx.wait();
  set('result',plan.mode==='deploy'?'배포 거래가 채굴되었습니다. 확정 후 이 거래 해시로 계약을 등록하세요.':'거래가 채굴되었습니다. 확정 블록에서 상태를 갱신하세요.');
  await refresh();
  if(plan.mode==='deploy' && $('action').querySelector('option[value="register"]')){$('action').value='register';select();$('hash').value=tx.hash;}
}
$('connect').onclick=()=>run(connect);$('refresh').onclick=()=>run(refresh);
$('action').onchange=select;$('actions').oninput=clear;$('actions').onsubmit=e=>e.preventDefault();
$('prepare').onclick=()=>run(prepare);$('send').onclick=()=>run(send);
run(refresh);
