// Only the authenticated Polygon operator page loads this module. The deployment
// transaction has no recipient, transfers no POL and never calls activate().
import {operator} from '../bot.mjs';
const checkoutPin='0x3ecd4e8ac94717c6647381c053468b19d70e68df3de85fc8f0b6bc57b58599cf';
const salePin='0xb43396adfc51af5de086b8b21afb1f9332182549e61a4a249d16ed91355da3a2';
const id=name=>document.getElementById(name?'ilo137-'+name:'ilo137');
const wallet=window.AegoraAccount;
let kind='checkout';
const key=()=> 'aegora.polygon.137.'+kind+'.'+operator;
const nonce=()=>kind==='checkout'?1:2;
const pin=()=>kind==='checkout'?checkoutPin:salePin;
const label=()=>kind==='checkout'?'합산 결제':'ILO';
const valid=hash=>ethers.isHexString(hash,32);
const say=message=>{id('status').textContent=message;};
const active=()=>wallet?.address===operator && wallet.chainId===137n && !!wallet.provider;
const receipt=()=>id('receipt').value.trim();
const read=()=>{try{return localStorage.getItem(key())||'';}catch{return '';}};
const issues={
  nonce_changed:'운영 지갑의 거래 순서가 변경됐습니다. 다시 배포하지 말고 기존 거래 해시를 확인하세요.',
  checkout_required:'0.50달러 합산 결제 계약과 유효한 시세를 먼저 확인하세요.',
  registry_required:'등록된 Polygon 회원 계약을 확인해 주세요.',
  expired:'모집 기간이 끝났습니다.',
  awaiting_finality:'Polygon에서 거래가 확정되면 같은 해시로 다시 검증하세요.',
  reverted:'배포가 실패했습니다. PolygonScan에서 거래를 확인하세요.',
  invalid_deployment:'체인, 운영 지갑 또는 배포 코드가 일치하지 않습니다.',
  already_registered:'이미 연결된 배포가 있습니다. 화면을 다시 열어 주세요.'
};
let draft=null,busy=false,registered=false;
function controls(){
  const hash=receipt();
  id('tx').hidden=!valid(hash);
  if(valid(hash))id('tx').href='https://polygonscan.com/tx/'+hash;
  id('actions').hidden=registered;
  id('prepare').disabled=busy || registered || !!hash || !!read();
  id('send').disabled=id('prepare').disabled || !draft || !id('consent').checked;
  id('receipt').disabled=busy;
  id('confirm').disabled=busy || registered || !valid(hash);
}
function reset(){
  draft=null;id('consent').checked=false;id('review').hidden=true;
}
const unavailable={
  status:'등록 상태를 불러오지 못했습니다. 화면을 새로고침하세요.',
  plan:'Polygon에서 배포 조건을 확인하지 못했습니다. 거래는 전송되지 않았습니다. 잠시 후 가스비를 다시 확인하세요.',
  estimate:'지갑과 서버에서 가스비를 조회하지 못했습니다. 거래는 전송되지 않았습니다. 잠시 후 다시 확인하세요.',
  register:'거래 확인이 지연됩니다. 다시 배포하지 말고 같은 거래 해시로 검증하세요.'
};
async function api(action,txHash,retryPlan=false){
  let r;
  try{
    r=await fetch('/api/polygon/'+action,{method:'POST',credentials:'same-origin',cache:'no-store',
      headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,txHash}),signal:AbortSignal.timeout(40000)});
  }catch{ /* Network errors and timeouts have no response. */ }
  if(r?.status===403 || r?.status===401)throw Error('POL 운영 인증을 확인할 수 없습니다. 운영 지갑으로 다시 로그인하세요.');
  if(!r || [429,502,503,504].includes(r.status)){
    if(action==='plan' && retryPlan){
      say('Polygon 응답이 지연되어 배포 조건을 한 번 더 확인하고 있습니다.');
      await new Promise(resolve=>setTimeout(resolve,600));
      return api('plan');
    }
    throw Error(unavailable[action]);
  }
  const data=await r.json().catch(()=>null);
  if(!r.ok || !data)throw Error(issues[data?.error] || unavailable[action]);
  return data;
}
function show(record){
  if(record.kind!==kind || record.chainId!==137 || !valid(record.txHash) ||
    record.address!==ethers.getCreateAddress({from:operator,nonce:nonce()}))throw Error(issues.invalid_deployment);
  if(kind==='checkout'){
    if(record.codeHash!=='0x002216a8b7f393bba86d870048a367acc09607861d2164c9ef01197e284945c0')throw Error(issues.invalid_deployment);
    id('checkout').href='https://polygonscan.com/address/'+record.address;
    id('checkout').hidden=false;
    try{localStorage.removeItem(key());}catch{}
    kind='receipts';reset();display();
    return;
  }
  const list=id('assets');
  list.replaceChildren();
  for(const [index,[name,address]] of [['ILO',record.address],['USDR',record.usdrToken],
    ['AGR',record.agrToken],['gsAGR',record.gsAGR]].entries()){
    if(index && address!==ethers.getCreateAddress({from:record.address,nonce:index}))throw Error(issues.invalid_deployment);
    const term=document.createElement('dt'),value=document.createElement('dd'),link=document.createElement('a');
    term.textContent=name;link.textContent=address;link.href='https://polygonscan.com/address/'+address;
    link.target='_blank';link.rel='noopener noreferrer';value.append(link);list.append(term,value);
  }
  registered=true;reset();list.hidden=false;id('receipt').value=record.txHash;
  try{localStorage.removeItem(key());}catch{}
  say('배포 거래와 토큰 계약을 검증했습니다. 판매 개시는 별도로 확인하세요.');
}
async function run(fn){
  if(busy || registered || !active())return;
  busy=true;controls();
  try{await fn();}
  catch(e){
    reset();
    say(Number(e.code)===4001?'지갑 요청을 취소했습니다.':e.message || '운영 지갑을 다시 확인하세요.');
  }finally{busy=false;controls();}
}
async function restore(current){
  if(!current)return;
  show(current);
  if(!registered && !receipt())await restore((await api('status')).current);
}
async function plan(retry=false){
  const p=await api('plan',undefined,retry);
  if(p.current){await restore(p.current);return null;}
  if(p.operator!==operator || p.chainId!==137 || p.kind!==kind || (kind==='receipts' && p.cap!=='200000000000') ||
     p.nonce!==ethers.toQuantity(nonce()) || p.hash!==pin() || ethers.keccak256(p.bytecode)!==pin())throw Error(issues.invalid_deployment);
  return {from:operator,chainId:'0x89',nonce:p.nonce,value:'0x0',data:p.bytecode};
}
async function check(){
  if(!active())throw Error('Polygon 운영 계정으로 다시 연결하세요.');
  const [chain,accounts]=await Promise.all([walletRead('eth_chainId'),walletRead('eth_accounts')]);
  if(!active() || BigInt(chain)!==137n || !accounts?.[0] || ethers.getAddress(accounts[0])!==operator)
    throw Error('Polygon 운영 지갑과 네트워크를 확인하세요.');
}
// Only these read requests can time out. Never retry or time out a wallet submission.
async function walletRead(method,params=[]){
  let timer;
  try{
    return await Promise.race([
      wallet.provider.request({method,params}),
      new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('지갑 조회 시간이 초과됐습니다.')),8000);})
    ]);
  }finally{clearTimeout(timer);}
}
function canFallback(e){
  const code=Number(e?.code), message=String(e?.message||'');
  if([4001,4100,4900,4901,-32002,3].includes(code) || e?.revert || e?.data?.startsWith?.('0x') ||
      /revert|denied|reject|cancel|insufficient|취소|거절/i.test(message))return false;
  return [-32601,4200,-32005].includes(code) ||
    /failed to fetch|network ?error|network request failed|load failed|timed? ?out|지갑 조회 시간이 초과/i.test(message);
}
async function quote({from,data,value}){
  const reads=await Promise.allSettled([
    walletRead('eth_estimateGas',[{from,data,value}]),walletRead('eth_gasPrice'),walletRead('eth_getBalance',[from,'latest'])
  ]);
  const errors=reads.filter(r=>r.status==='rejected');
  const blocked=errors.find(r=>!canFallback(r.reason));
  if(blocked)throw blocked.reason || Error('지갑에서 배포 가스비를 확인할 수 없습니다.');
  if(errors.length){
    await check();
    say('지갑 조회가 지연되어 서버에서 같은 계약의 가스비를 확인하고 있습니다.');
    return api('estimate');
  }
  const [gas,price,balance]=reads.map(r=>r.value);
  return {operator,chainId:137,kind,hash:pin(),gas,price,balance};
}
id('prepare').onclick=()=>run(async()=>{
  reset();say('계약과 예상 가스비를 확인하고 있습니다.');
  const tx=await plan(true);
  if(!tx)return;
  await check();
  say('Polygon 지갑에서 예상 가스비와 잔액을 조회합니다.');
  const q=await quote(tx);
  await check();
  if(q.current){await restore(q.current);return;}
  if(q.operator!==operator || q.chainId!==137 || q.kind!==kind || q.hash!==pin() ||
      ![q.gas,q.price,q.balance].every(v=>typeof v==='string' && /^0x[0-9a-f]{1,64}$/i.test(v)))throw Error(issues.invalid_deployment);
  const cost=BigInt(q.gas)*BigInt(q.price);
  if(!cost)throw Error('가스비를 확인하지 못했습니다.');
  id('signer').textContent=operator;id('hash').textContent=pin();
  id('balance').textContent=ethers.formatEther(q.balance)+' POL';
  id('cost').textContent=ethers.formatEther(cost)+' POL';
  id('review').hidden=false;
  if(cost>BigInt(q.balance))return say('가스비를 낼 POL이 부족합니다.');
  draft={expires:Date.now()+90000};
  say('가스비는 변동됩니다. 최종 금액을 지갑에서 확인하세요.');
});
id('consent').onchange=controls;
id('receipt').oninput=()=>{reset();controls();};
id('send').onclick=()=>run(async()=>{
  if(!draft || !id('consent').checked || receipt() || read())return;
  const {expires}=draft;reset();
  const tx=await plan();
  if(!tx)return;
  await check();
  if(read() || receipt() || expires<=Date.now())throw Error('거래 내역과 가스비를 다시 확인하세요.');
  say('지갑에서 '+label()+' 계약 생성을 검토하세요. 응답이 끊기면 거래 내역을 먼저 확인하세요.');
  let hash;
  try{hash=await wallet.provider.request({method:'eth_sendTransaction',params:[tx]});}
  catch(e){if(Number(e.code)===4001)throw e;}
  if(!valid(hash))throw Error('서명 결과를 받지 못했습니다. 재전송 전에 지갑에서 배포 거래 해시를 확인하세요.');
  try{localStorage.setItem(key(),hash);}catch{}
  id('receipt').value=hash;
  say('배포를 제출했습니다. 거래 확정 후 아래에서 검증하세요.');
});
id('confirm').onclick=()=>run(async()=>{
  const hash=receipt();
  if(!valid(hash))return;
  say('확정 블록에서 배포 코드와 토큰, 금고 주소를 대조하고 있습니다.');
  const result=await api('register',hash);
  if(result.txHash!==hash.toLowerCase())throw Error(issues.invalid_deployment);
  show(result);
});
function display(){
  const first=kind==='checkout';
  id('stage').textContent=first?'1단계 · 0.50 USD 합산 결제 계약':'2단계 · ILO와 USDR · AGR · gsAGR 배포';
  id('offer').hidden=first;
  id('terms').hidden=!first;
  id('receipt').value=read();
  id('prepare').textContent=label()+' 배포 가스비 확인';
  id('send').textContent='지갑에서 '+label()+' 배포 검토';
  say(receipt()?'기존 거래 해시를 검증하세요. 다시 배포할 필요가 없습니다.':
    first?'결제 계약의 예상 가스비를 먼저 확인하세요.':'결제 계약이 확인됐습니다. ILO 배포 후에도 납입은 닫혀 있습니다.');
  controls();
}
// This is an independent read of the known V1 sale. It cannot restore a
// deployment, change the web release or prepare a wallet transaction.
function mountStatus(){
  const button=id('check'),result=id('result'),snapshot=id('snapshot');
  const sale=ethers.getCreateAddress({from:operator,nonce:2});
  document.getElementById('pol-ilo').hidden=false;
  const resetStatus=()=>{
    snapshot.hidden=true;
    id('raised').textContent=id('quote').textContent='';
    id('explorer').removeAttribute('href');
  };
  button.onclick=async()=>{
    if(button.disabled)return;
    resetStatus();
    button.disabled=true;
    result.textContent='Polygon에서 ILO 계약과 누적 납입액을 확인하고 있습니다.';
    try{
      if(!active())throw Error();
      const response=await fetch('/api/polygon/ilo-review',{method:'POST',credentials:'same-origin',
        cache:'no-store',headers:{'Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(40000)});
      if(response.status===403 || response.status===401){
        result.textContent='POL 운영 계정으로 다시 인증한 뒤 확인하세요.';
        return;
      }
      if(!response.ok)throw Error();
      const s=await response.json();
      const uint=n=>typeof n==='string' && /^(0|[1-9]\d{0,19})$/.test(n);
      if(!active() || s?.chainId!==137 || s.sale!==sale || s.usdr!=='108000000' || s.gsAgr!=='20000000000' ||
        ![s.raised,s.block,s.timestamp,s.startsAt].every(uint) || s.block==='0' ||
        typeof s.ready!=='boolean' || typeof s.finalized!=='boolean' ||
        BigInt(s.raised)>200000000000n || BigInt(s.startsAt)>BigInt(s.timestamp) ||
        (s.ready && s.finalized) || (s.startsAt==='0' && (s.ready || s.finalized || s.raised!=='0')))throw Error();
      const status=s.finalized?'정산 완료':s.ready?'온체인 납입 가능 · 웹 납입 차단':
        BigInt(s.timestamp)>=1801785600n?'모집 기간 종료':s.startsAt==='0'?'개시 전':'온체인 납입 중단';
      id('raised').textContent=ethers.formatUnits(s.raised,6).replace(/\.0$/,'')+' USDC';
      id('quote').textContent=ethers.formatUnits(s.usdr,6).replace(/\.0$/,'')+' USDR + '+
        ethers.formatUnits(s.gsAgr,9).replace(/\.0$/,'')+' gsAGR';
      id('explorer').href='https://polygonscan.com/address/'+sale;
      result.textContent='V1 계약 확인 · '+status+' · 확정 블록 '+s.block;
      snapshot.hidden=false;
    }catch{
      resetStatus();
      result.textContent='ILO 상태를 확인하지 못했습니다. 잠시 후 다시 조회하세요. 거래는 요청하지 않았습니다.';
    }finally{
      button.disabled=false;button.textContent='기존 V1 상태 다시 확인';
    }
  };
}
if(active()){
  mountStatus();
  id('').hidden=false;display();
  void run(async()=>{
    if(receipt())return say('기존 거래 해시를 검증하세요. 다시 배포할 필요가 없습니다.');
    await restore((await api('status')).current);
  });
}
