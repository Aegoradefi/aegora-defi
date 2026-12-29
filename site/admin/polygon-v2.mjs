// The authenticated admin console supplies the wallet. The release supplies the
// only permitted action. This page never advances a release from a receipt.
import {adminPlan as v2Plan,iloPlan,iloOpening,reviewV2,operator,ReviewReadFailed,checkReviewWallet} from './polygon-v2-review.mjs?v=__REVIEW_BUILD__';

const names={deploy:'V2 계약 배포',activate:'일반 납입 개시',pause:'신규 납입 일시 중지',
  resume:'신규 납입 재개',finalize:'모집 정산'};
const methods={activate:'activate()',pause:'pauseDeposits()',resume:'resumeDeposits()',finalize:'finalize()'};
const check=ok=>{if(!ok)throw Error('review');};
const quantity=v=>{check(typeof v==='string' && /^0x(0|[1-9a-f][0-9a-f]*)$/i.test(v));return BigInt(v);};
const same=(a,b)=>typeof a==='string' && typeof b==='string' && a.toLowerCase()===b.toLowerCase();
const validHash=(e,h)=>e.isHexString(h,32)&&h!==e.ZeroHash;
class ReviewNotice extends Error {}
const readNames={
  eth_chainId:'네트워크',eth_accounts:'연결된 지갑',eth_getTransactionCount:'거래 순번',
  eth_getBlockByNumber:'Polygon 블록',eth_getTransactionReceipt:'배포 영수증',eth_getCode:'계약 코드',eth_call:'계약 상태',
  eth_estimateGas:'예상 가스 사용량',eth_gasPrice:'가스 단가',eth_getBalance:'지갑 잔액'
};
const nonceFailure={
  denied:'지갑이 요청을 거절했습니다. 사이트 연결 권한을 확인하세요.',
  busy:'지갑에서 다른 요청을 처리 중입니다. 대기 중인 요청을 확인한 뒤 다시 검토하세요.',
  disconnected:'지갑 연결이 끊겼습니다. Polygon PoS(137)에 다시 연결하세요.',
  unsupported:'현재 지갑 연결에서 이 조회를 지원하지 않습니다.',
  params:'지갑이 거래 순번 조회 형식을 거절했습니다.',
  rpc:'지갑에 연결된 Polygon 노드에서 조회 오류가 발생했습니다.',
  transport:'지갑의 Polygon 연결에서 응답을 받지 못했습니다.',
  unknown:'지갑이 조회를 완료하지 못했습니다.'
};
const stages={
  wallet:['지갑과 네트워크 확인','TokenPocket의 Polygon PoS(137)와 운영 계정을 확인하세요.'],
  network:['네트워크 확인','Polygon PoS(137)를 확인할 수 없습니다. TokenPocket에서 연결된 네트워크를 확인하세요.'],
  missing:['연결 계정 확인','지갑에서 연결된 계정을 받지 못했습니다. TokenPocket의 사이트 연결을 확인하세요.'],
  account:['운영 계정 확인','연결된 계정이 지정된 운영 지갑과 일치하지 않습니다. 운영 계정을 확인하세요.'],
  pending:['미결 거래 순번 조회','미결 거래 순번을 조회하지 못했습니다.'],
  latest:['최신 거래 순번 조회','최신 거래 순번을 조회하지 못했습니다.'],
  estimate:['서버에서 예상 가스비 조회','서버의 예상액을 확인하지 못했습니다. 전송을 차단했습니다.'],
  nonce:['거래 순번 확인','거래 순번이 맞지 않습니다. 지갑의 미결·완료 거래를 확인하고 재전송하지 마세요.'],
  block:['Polygon 확정 블록 조회','확정 블록을 확인하지 못했습니다. Polygon 연결을 확인하고 다시 검토하세요.'],
  time:['블록 시각 확인','블록과 기기의 시간이 맞지 않습니다. 자동 날짜 및 시간과 Polygon 연결을 확인하세요.'],
  contract:['계약 코드 대조','계약 코드 또는 상태를 확인하지 못했습니다. 배포 내역을 먼저 확인하세요.'],
  gas:['가스비와 잔액 조회','가스비를 계산하지 못했습니다. Polygon 연결과 지갑의 POL 잔액을 확인하세요.'],
  balance:['가스비 한도 확인','운영 지갑의 POL 잔액이 최대 가스비보다 적습니다.'],
  price:['가스비 변경 확인','최대 가스비가 올랐습니다. 변경된 금액을 다시 검토하세요.']
};

// TokenPocket may perform an injected wallet's read RPC with a fetch in this
// page's context, where the admin CSP blocks every Polygon host. Stateless
// reads may then use the same pinned public Polygon nodes the server uses.
// Wallet identity, permissions, signatures and broadcasts always stay on the
// selected wallet.
const polygonNodes=['https://polygon-bor-rpc.publicnode.com','https://polygon.drpc.org'];
const polygonReads=new Set(['eth_getCode','eth_call','eth_estimateGas','eth_blockNumber','eth_gasPrice',
  'eth_feeHistory','eth_getBlockByNumber','eth_getBlockByHash','eth_getTransactionByHash',
  'eth_getTransactionReceipt','eth_getTransactionCount','eth_getBalance']);
let polygonNode=0;
const polygonAttemptMs=5000,polygonBudgetMs=11000;
const upstreamError=message=>Object.assign(Error(message),{code:-32000});
const timeoutError=()=>Object.assign(Error('Polygon 조회 시간이 초과됐습니다.'),{name:'TimeoutError'});
function transportFailure(error){
  const code=Number(error?.code);
  if(code===4001 || code===-32002 || code===3 || error?.revert || error?.data?.startsWith?.('0x'))return false;
  return [error?.message,error?.error?.message,error?.info?.error?.message,error?.shortMessage]
    .some(text=>typeof text==='string' && /failed to fetch|networkerror|network request failed|load failed|network error|timed? ?out/i.test(text));
}
function attemptTimeout(ms,scope){
  if(ms<=0)throw timeoutError();
  if(!scope && typeof globalThis.AbortSignal?.timeout==='function')
    return {signal:globalThis.AbortSignal.timeout(ms),clear(){}};
  // A scoped request must also be cancellable on refresh. This works
  // in wallet WebViews without AbortSignal.timeout or AbortSignal.any.
  const controller=new globalThis.AbortController();
  const timer=setTimeout(()=>controller.abort(),ms);
  timer?.unref?.();
  scope?.pending.add(controller);
  return {signal:controller.signal,clear(){
    clearTimeout(timer);
    scope?.pending.delete(controller);
  }};
}
async function endpointRead(endpoint,method,params,deadline,scope){
  const remaining=Math.min(deadline-Date.now(),scope?.remaining()??Infinity);
  const limit=attemptTimeout(Math.min(polygonAttemptMs,remaining),scope);
  try{
    let response;
    try{
      response=await fetch(endpoint,{method:'POST',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',
        headers:{'Content-Type':'application/json'},signal:limit.signal,
        body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});
    }catch(error){
      if(limit.signal?.aborted)throw timeoutError();
      throw error;
    }
    if(!response.ok)throw upstreamError('Polygon 조회 노드가 응답하지 않았습니다 (HTTP '+response.status+').');
    let reply;
    try{reply=await response.json();}
    catch{
      if(limit.signal?.aborted)throw timeoutError();
      throw upstreamError('Polygon 조회 응답을 확인할 수 없습니다.');
    }
    if(limit.signal.aborted || Date.now()>=deadline || (scope && scope.remaining()<=0))throw timeoutError();
    if(reply?.jsonrpc!=='2.0' || reply.id!==1)throw upstreamError('Polygon 조회 응답을 확인할 수 없습니다.');
    if(reply.error)throw Object.assign(Error(reply.error.message || 'Polygon 조회가 실패했습니다.'),
      {code:reply.error.code,data:reply.error.data,rpc:true});
    if(!Object.hasOwn(reply,'result'))throw upstreamError('Polygon 조회 결과를 확인할 수 없습니다.');
    return reply.result;
  }finally{limit.clear();}
}
async function pinnedRead(method,params,scope){
  let failure;
  // Include time already spent waiting for the wallet. The whole review,
  // its current step and the fallback budget must all still be live.
  const budget=scope?Math.min(polygonBudgetMs,scope.remaining()-250):polygonBudgetMs;
  const start=polygonNode,deadline=Date.now()+budget;
  for(let attempt=0;attempt<polygonNodes.length;attempt++){
    const index=(start+attempt)%polygonNodes.length;
    const endpoint=polygonNodes[index];
    try{
      // Reserve a share for failover, including both the chain check and read.
      const now=Date.now();
      const end=scope?now+Math.floor((deadline-now)/(polygonNodes.length-attempt)):deadline;
      const chain=await endpointRead(endpoint,'eth_chainId',[],end,scope);
      if(BigInt(chain)!==137n)throw Object.assign(Error('Polygon 조회 노드의 체인 ID가 137과 다릅니다.'),{chain:true});
      const result=method==='eth_chainId'?chain:await endpointRead(endpoint,method,params,end,scope);
      polygonNode=index;
      return result;
    }catch(error){
      if(error?.rpc || (scope && scope.remaining()<=0))throw error;
      failure=error;
      if(deadline-Date.now()<=0)break;
    }
  }
  throw failure||timeoutError();
}
function readProvider(selected,scope){
  return {async request(input){
    if(scope)check(scope.remaining()>0);
    try{
      const result=await selected.request(input);
      if(scope)check(scope.remaining()>0);
      return result;
    }
    catch(error){
      // A wallet rejection wins even if a wrapper also reports "Network Error".
      const refusal=[error,error?.error,error?.info?.error,error?.data?.originalError,error?.cause]
        .find(item=>['4001','4100','4900','4901','-32002','ACTION_REJECTED'].includes(String(item?.code)));
      if(refusal)throw refusal;
      if((scope && scope.remaining()<=0) || !polygonReads.has(input?.method) || !transportFailure(error))throw error;
      if(scope)scope.publicRead=true;
      return pinnedRead(input.method,input.params??[],scope);
    }
  }};
}

function estimateFailure(status,data){
  if(status===403 || status===401)return '운영 인증을 다시 확인하세요. 전송을 차단했습니다.';
  if(status===409)return stages.nonce[1];
  if(status===429)return '서버 조회 요청이 너무 많습니다. 잠시 후 다시 검토하세요.';
  if(status===404)return '조회 경로를 찾지 못했습니다. 운영 화면을 새 탭에서 열어 주세요.';
  const reasons={
    rate_limit:'Polygon 노드의 요청 한도에 도달했습니다.',
    timeout:'Polygon 노드가 제시간에 응답하지 않았습니다.',
    transport:'서버에서 Polygon 노드에 연결하지 못했습니다.',
    upstream:'Polygon 노드가 요청을 처리할 수 없습니다.',
    rpc:'Polygon 노드가 조회 오류를 반환했습니다.',
    invalid:'Polygon 응답 형식을 확인할 수 없습니다.'
  };
  const stage=data?.stage,reason=data?.reason;
  if(status===503 && data?.error==='unavailable' && typeof stage==='string' && Object.hasOwn(stages,stage)){
    const label='서버 · '+(stage==='wallet'?'Polygon 네트워크·순번 조회':stages[stage][0])+' 실패. ';
    if(reason==='validation')return label+stages[stage][1];
    if(typeof reason==='string' && Object.hasOwn(reasons,reason))return label+reasons[reason];
  }
  return '예상액 조회 서버 오류 (HTTP '+status+'). 전송을 차단했습니다.';
}

export function mountV2Operator({box,wallet,e}){
  box.hidden=true;
  const provider=wallet.provider;
  const authorized=()=>wallet.chainId===137n && wallet.address===operator && provider?.request && wallet.provider===provider;
  if(!authorized())return;
  box.innerHTML='<h2>Polygon V2 · 일반 납입</h2><small>검토 버전 __REVIEW_BUILD__</small><p role="status" aria-live="polite" aria-atomic="true"></p>';
  box.hidden=false;
  const info=box.querySelector('[role=status]');
  const say=value=>{info.textContent=value;};
  const ilo=v2Plan?.action==='confirmed';
  let adminPlan=ilo?iloPlan:v2Plan;
  if(ilo){
    if(!validHash(e,v2Plan.deploymentTx) || !e.isAddress(v2Plan.sale) ||
        !e.isAddress(v2Plan.usdr) || !e.isAddress(v2Plan.agr) || !/^0x[0-9a-f]+$/.test(v2Plan.blockNumber)){
      say('V2 배포 기록을 확인할 수 없습니다. 새 거래를 보내지 마세요.');return;
    }
    box.insertAdjacentHTML('beforeend',`
      <p><strong>V2 배포 완료 · 일반 납입 닫힘</strong><br>
        <a href="https://polygonscan.com/tx/${v2Plan.deploymentTx}" target="_blank" rel="noopener noreferrer">확정 블록 ${BigInt(v2Plan.blockNumber).toLocaleString('en-US')} · 거래 확인 ↗</a>
      </p>
      <details><summary>검증된 V2 주소 보기</summary><dl>
        <dt>금고</dt><dd>${v2Plan.sale}</dd><dt>USDR</dt><dd>${v2Plan.usdr}</dd><dt>AGR</dt><dd>${v2Plan.agr}</dd>
      </dl></details>`);
    if(adminPlan?.action==='confirmed'){
      const p=adminPlan;
      if(p.mode!=='network-ilo' || p.chainId!==137 || p.cap!=='80000000000' || p.max!=='20000000000' ||
        p.nonce!=='0x4' || p.blockNumber!=='0x5f4a0cb' ||
        p.deploymentTx!=='0xe2725ba95fdd9629f4453d8602791464d71694f92f301f49218b8330b4b008ee' || p.blockHash!=='0xa603f7c41c48d72c5c4cd15f9dfa4accaae63d90e5dbdcb4c6e45607275ea330' ||
        p.sale!==e.getCreateAddress({from:operator,nonce:4}) ||
        p.usdr!==e.getCreateAddress({from:p.sale,nonce:1}) || p.agr!==e.getCreateAddress({from:p.sale,nonce:2}) ||
        !['sale','agr','usdr'].every(k=>validHash(e,p.hashes?.[k]))){
        say('신규 ILO 배포 기록을 확인할 수 없습니다. 재전송하지 마세요.');return;
      }
      box.insertAdjacentHTML('beforeend',`
        <h2>Polygon 신규 ILO · 배포 완료</h2>
        <p><strong>${iloOpening?'웹 납입 닫힘':'회원 납입 개시 전'}</strong><br>
          <a href="https://polygonscan.com/tx/${p.deploymentTx}" target="_blank" rel="noopener noreferrer">확정 블록 ${BigInt(p.blockNumber).toLocaleString('en-US')} · 거래 확인 ↗</a>
        </p>
        <p>모집 한도 80,000 USDC · 지갑당 20,000 USDC<br>120 USDC 납입 시 108 USDR과 20 AGR을 지급하고 12 USDC를 공동 준비금으로 보관합니다.</p>
        <details><summary>검증된 신규 ILO 주소 보기</summary><dl>
          <dt>금고</dt><dd>${p.sale}</dd><dt>USDR</dt><dd>${p.usdr}</dd><dt>AGR</dt><dd>${p.agr}</dd>
        </dl></details>
        <p>신규 ILO 금고와 두 토큰의 배포를 확인했습니다. 다시 배포하거나 금고 주소로 직접 송금하지 마세요. 납입 개시에는 별도 검토와 운영 지갑 서명이 필요합니다.</p>`);
      if(!iloOpening){info.hidden=true;return;}
      if(iloOpening.mode!=='network-ilo'||iloOpening.chainId!==137 || iloOpening.action!=='activate' ||
        iloOpening.sale!==p.sale || iloOpening.nonce!=='0x5' || iloOpening.max!==p.max ||
        iloOpening.allocationHash!==p.allocationHash || !validHash(e,p.allocationHash) ||
        iloOpening.hash!==e.keccak256(e.concat([e.id('activate(bytes32)').slice(0,10),p.allocationHash]))){
        say('개시 정보를 확인할 수 없어 서명을 차단했습니다.');return;
      }
      adminPlan=iloOpening;
      box.insertAdjacentHTML('beforeend',`
        <h2>Polygon 신규 ILO 납입 개시</h2>
        <p><strong>거래가 확정되면 Polygon 회원이 계약을 통해 납입할 수 있습니다.</strong> 웹 납입은 개시 영수증 검증 후 별도로 연결합니다.</p>
        <p>이번 요청은 신규 금고의 개시 함수만 호출합니다. 전송액은 0 POL이며 가스비가 듭니다. 일반 납입 V2, BOT, BNB는 개시하지 않습니다.</p>`);
    }else if(adminPlan?.mode!=='network-ilo' || adminPlan.action!=='deploy' || adminPlan.max!=='20000000000'){
      say('신규 ILO 배포 계획을 기다리고 있습니다.');return;
    }
    else box.insertAdjacentHTML('beforeend',`<h2>Polygon 신규 ILO 배포</h2>
      <p>120 USDC → 108 USDR + 20 AGR<br>12 USDC는 공동 준비금입니다. 개인 상환 기준은 108 USDR입니다.</p>
      <p>모집 한도 80,000 USDC · 지갑당 20,000 USDC<br>이번 서명은 신규 ILO 금고와 두 토큰을 생성합니다. 전송 금액은 0 POL이며 가스비만 사용합니다. 납입 개시는 별도 서명이 필요합니다.</p>`);
  }
  if(!adminPlan){
    say('검증된 금고 전용 또는 DAO 배포 설정을 기다리고 있습니다. V1을 활성화하지 마세요.');return;
  }
  const {action,sale,hash,nonce}=adminPlan;
  const custody=ilo||adminPlan.mode==='custody-only';
  const opening=ilo && action==='activate';
  const label=ilo?(opening?'신규 ILO 납입 개시':'신규 ILO 계약 배포'):names[action];
  const expectedCap=ilo?'80000000000':'200000000000';
  const governanceMatches=(a,b)=>custody? a.dao===undefined && a.governor===undefined && b.dao===undefined && b.governor===undefined :
    same(a.dao,b.dao) && same(a.governor,b.governor);
  let key,store;
  try{
    check(adminPlan.chainId===137 && (adminPlan.mode==='dao'||custody) &&
      (!custody || (!Object.hasOwn(adminPlan,'dao')&&!Object.hasOwn(adminPlan,'governor'))) && adminPlan.cap===expectedCap &&
      Object.hasOwn(names,action) && e.isAddress(sale) && sale!==e.ZeroAddress &&
      validHash(e,hash) && quantity(nonce)>=0n);
    key=[ilo?'aegora.admin.ilo4':'aegora.admin.v2',137,action,sale.toLowerCase(),hash.toLowerCase(),BigInt(nonce)].join('.');
    store=window.localStorage;
    check(navigator.locks?.request);
  }catch{say('운영 설정, 브라우저 저장소 또는 탭 잠금을 확인할 수 없어 전송을 차단했습니다.');return;}
  box.insertAdjacentHTML('beforeend',`
    <p>납입액은 전액 금고에 보관합니다. ${custody?'금고 전용 계약은 외부 운용과 스테이킹이 영구적으로 불가능합니다.':'외부 운용과 자동 스테이킹은 이 화면에서 실행할 수 없습니다.'}</p>
    ${!ilo && custody && action==='deploy'?'<p>이번 서명은 금고와 두 토큰을 배포합니다. 지갑에서 POL 가스비만 사용하며 고객 납입은 닫혀 있습니다. 거래 확정 후 실행 코드 검증과 별도 개시 서명이 필요합니다.</p>':''}
    <p>지갑 조회가 끊기면 PublicNode 또는 dRPC에서 Polygon 정보를 확인합니다. 이때 접속 IP와 조회에 필요한 운영 주소, 계약 생성 데이터 또는 거래 해시가 해당 노드에 전달될 수 있습니다. 서명과 전송은 지갑에서만 진행합니다.</p>
    <button type="button" class="secondary" data-v="review">계약과 가스비 검토</button>
    <div data-v="details" hidden>
      <dl data-v="summary"></dl>
      <label><input type="checkbox" data-v="confirm" autocomplete="off">${opening?'Polygon 신규 ILO 납입 개시와 금고 주소, 한도, 최대 가스비를 확인했습니다.':'운영 지갑, 실행 단계, 계약 주소와 최대 가스비를 확인했습니다.'}</label>
      <div class="actions"><button type="button" data-v="send" disabled></button></div>
    </div>
    <div data-v="recover" hidden>
      <label>지갑의 기존 거래 해시<input data-v="receipt" maxlength="66" autocomplete="off" spellcheck="false" placeholder="0x…"></label>
      <button type="button" class="secondary" data-v="lookup">기존 거래 대조</button>
    </div>
    <p><a data-v="scan" target="_blank" rel="noopener noreferrer" hidden></a></p>`);
  const el=k=>box.querySelector('[data-v="'+k+'"]');
  const review=el('review'),confirm=el('confirm'),send=el('send'),scan=el('scan'),lookup=el('lookup');
  review.after(info);
  const reviewLabel='계약과 가스비 검토';
  const reveal=(node,block)=>{
    // Scrolling is optional in a wallet WebView and must not change the result.
    try{node.scrollIntoView?.({block});}catch{}
  };
  const showStatus=()=>reveal(info,'center');
  let draft,busy=false,generation=0,cancelReads;
  const record=()=>{
    try{return store.getItem(key);}
    catch{throw new ReviewNotice('이전 전송 기록을 읽지 못했습니다. 브라우저 저장소와 지갑 거래 내역을 확인하세요.');}
  };
  const save=value=>{store.setItem(key,value);check(record()===value);};
  function reset(){
    review.textContent=reviewLabel;
    draft=null;confirm.checked=false;send.disabled=true;el('details').hidden=true;
  }
  function hold(txHash){
    reset();review.hidden=true;
    const known=validHash(e,txHash);
    el('recover').hidden=known;scan.hidden=!known;
    if(known){
      scan.href='https://polygonscan.com/tx/'+txHash;scan.textContent='PolygonScan 거래 확인 · '+txHash;
    }
    if(opening){
      say('개시 요청을 보관했습니다. 재전송하지 마세요. 지갑의 거래 해시로 개시 여부를 확인한 뒤 웹 납입을 연결합니다.');
      return;
    }
    say(label+' 요청을 보관했습니다. 다시 전송하지 마세요. 다음 단계는 운영 거래 영수증을 별도로 검증한 뒤 열립니다.');
  }
  function restore(){
    generation++;
    cancelReads?.();
    reset();
    try{
      const saved=record();
      if(saved!==null)return hold(saved);
      review.hidden=false;scan.hidden=el('recover').hidden=true;
      say('검토할 단계 · '+label);
    }catch{review.hidden=true;say('저장된 전송 요청을 확인할 수 없어 새 전송을 차단했습니다.');}
  }
  async function inspect(step,reads){
    check(authorized());
    const r=await reviewV2(e,reads,adminPlan,undefined,step),t=r.tx;
    check(r.action===action && same(r.sale,sale) && same(r.hash,hash) && r.cap===expectedCap &&
      r.mode===adminPlan.mode && (custody || [r.dao,r.governor].every(a=>e.isAddress(a)&&a!==e.ZeroAddress)) &&
      governanceMatches(r,adminPlan) &&
      same(t.from,operator) && quantity(t.nonce)===BigInt(nonce) && quantity(t.value??'0x0')===0n &&
      (t.chainId==null || BigInt(t.chainId)===137n) && same(e.keccak256(t.data),hash) &&
      quantity(t.gas)*quantity(t.gasPrice)===r.gasWei && r.gasWei>0n);
    if(action==='deploy')check(t.to==null && same(e.getCreateAddress({from:operator,nonce:t.nonce}),sale));
    else if(opening)check(same(t.to,iloPlan.sale) && same(t.data,e.concat([e.id('activate(bytes32)').slice(0,10),iloPlan.allocationHash])));
    else check(same(t.to,sale) && same(t.data,e.id(methods[action]).slice(0,10)));
    await checkReviewWallet(e,reads,step,'결과 표시 전');
    check(authorized());
    // Allowlist legacy gas fields. Never forward side effects or overrides.
    const tx={from:operator,data:t.data,value:'0x0',chainId:'0x89',nonce:t.nonce,gas:t.gas,gasPrice:t.gasPrice};
    if(action!=='deploy')tx.to=sale;
    return {dao:r.dao,governor:r.governor,cap:r.cap,gasWei:r.gasWei,tx};
  }
  // A separate estimate may explain a failed wallet read. It is display
  // text only and must never populate a draft or satisfy the send recheck.
  async function estimateNotice(step,reads,scope){
    step('estimate');
    say('지갑에서 거래 순번을 읽지 못해 서버에서 예상 가스비만 조회합니다. 전송은 차단됩니다.');
    let response,quote,request;
    try{
      request=attemptTimeout(Math.min(63000,scope.remaining()),scope);
      response=await fetch('/api/admin/v2-estimate',{credentials:'same-origin',cache:'no-store',
        redirect:'error',signal:request.signal});
      if(!response.ok && response.status!==503)return estimateFailure(response.status);
      try{quote=await response.json();}
      catch(error){
        if(error?.name!=='SyntaxError')throw error;
        return '서버의 예상액 응답 형식을 읽을 수 없습니다. 전송을 차단했습니다.';
      }
    }catch(error){
      return ['TimeoutError','AbortError'].includes(error?.name)?
        '예상액 조회 시간이 초과됐습니다. 전송을 차단했습니다.':
        '운영 화면에서 예상액 조회 서버에 연결하지 못했습니다. 전송을 차단했습니다.';
    }finally{request?.clear();}
    if(!response.ok)return estimateFailure(response.status,quote);
    if(quote?.chainId!==137 || quote.operator!==operator || quote.sale!==sale || quote.hash!==hash ||
      quote.nonce!==nonce || typeof quote.gasWei!=='string' || !/^[1-9][0-9]{0,77}$/.test(quote.gasWei))
      return '서버의 예상액과 배포 설정을 대조하지 못했습니다. 전송을 차단했습니다.';
    await checkReviewWallet(e,reads,step,'서버 조회 후');
    const age=Date.now()-quote.checkedAt;
    if(!Number.isSafeInteger(quote.checkedAt) || age < -30000 || age>30000)
      return '서버 응답 시각과 기기 시각을 대조하지 못했습니다. 자동 날짜 및 시간을 확인하세요.';
    return '조회 전용 · 서버 예상 최대 가스비 '+e.formatEther(BigInt(quote.gasWei))+
      ' POL. 지갑의 거래 순번을 확인할 때까지 전송할 수 없습니다.';
  }
  // Bound only the read phase. A wallet prompt or broadcast must never be
  // retried on a timer. A late response cannot populate a newer review.
  async function readQuote(recheck=false){
    const tag=generation,button=recheck?send:review;
    // ILO also verifies the predecessor, its tokens and all three new slots.
    // Bound the complete pass independently of the unchanged per-step timer.
    const lifetime=ilo?(recheck?105000:120000):(recheck?45000:75000),until=Date.now()+lifetime;
    let active=true,stage='wallet',point='',timer,stageUntil,deadline,expire,blocked=false;
    // A delayed wallet failure belongs only to the review that requested it.
    const scope={pending:new Set(),remaining:()=>active && generation===tag && authorized()?stageUntil-Date.now():0};
    const reads=readProvider(provider,scope);
    const cancel=()=>{
      active=false;
      for(const request of scope.pending)request.abort();
    };
    // An injected wallet may perform its RPC fetch in the page's context.
    // Observe only the directive, never the target URI or request data.
    const onPolicy=event=>{
      if(event.effectiveDirective==='connect-src' && event.disposition==='enforce' &&
        (stage==='pending' || stage==='latest'))blocked=true;
    };
    document.addEventListener?.('securitypolicyviolation',onPolicy);
    const timeout=new Promise((_,reject)=>{
      expire=()=>{
        reject(Error('read-timeout'));
        cancel();
      };
      cancelReads=expire;
      // The first, read-only pass may also wait for a diagnostic estimate.
      // Keep the tighter lifetime on the final pre-signature checks.
      deadline=setTimeout(expire,lifetime);
    });
    function step(next,where){
      check(active && generation===tag && authorized());
      if(stageUntil!==undefined && scope.remaining()<=0)throw Error('read-timeout');
      clearTimeout(timer);
      const duration=next==='estimate'?65000:15000;
      stageUntil=Math.min(until,Date.now()+duration);
      timer=setTimeout(expire,duration);
      stage=next;
      if(where)point=where;
      if(['block','contract','gas'].includes(next))point='';
      button.textContent=stages[stage][0]+' 중…';
    }
    try{
      step('wallet');
      say(recheck?'서명 요청 전 조건을 다시 확인하고 있습니다.':'최대 '+lifetime/1000+'초 동안 조회합니다. 지갑 서명이나 전송은 요청하지 않습니다.');
      if(!recheck)showStatus();
      const reading=inspect(step,reads).catch(async error=>{
        // Only one initial, failed transport read can be retried. Run all wallet
        // checks again and never repeat consent, signing, or a pre-send recheck.
        if(recheck || !custody || action!=='deploy' || !(error instanceof ReviewReadFailed) ||
          error.message!=='eth_getTransactionCount' || error.reason!=='transport' ||
          stage!=='pending' || point!=='조회 시작')throw error;
        step('pending');
        say('지갑 응답이 끊겨 계정과 미결 거래 순번을 한 번 더 확인합니다.');
        await new Promise(resolve=>setTimeout(resolve,450));
        check(active && generation===tag && authorized() && record()===null);
        return inspect(step,reads);
      }).catch(async error=>{
        if(!(error instanceof ReviewReadFailed) || error.message!=='eth_getTransactionCount' ||
            !['pending','latest'].includes(stage))throw error;
        const reason=error.reason==='transport' && blocked?
          '지갑의 외부 요청이 웹 화면 연결 정책에 차단되고 보조 Polygon 노드 조회도 실패했습니다.':
          nonceFailure[error.reason];
        const failure=point+' · '+stages[stage][0]+' 실패. '+reason+' (eth_getTransactionCount)';
        if(ilo || recheck || !custody || action!=='deploy' || !['unsupported','params','transport','rpc'].includes(error.reason))
          throw new ReviewNotice(failure);
        const notice=await estimateNotice(step,reads,scope);
        const help=error.reason==='transport' && !blocked?' TokenPocket에서 Polygon 노드 연결을 확인하세요.':'';
        throw new ReviewNotice(failure+' '+notice+help);
      });
      const result=await Promise.race([reading,timeout]);
      check(generation===tag && authorized());
      if(scope.remaining()<=0)throw Error('read-timeout');
      return {...result,publicRead:!!scope.publicRead};
    }catch(error){
      if(error instanceof ReviewNotice)throw error;
      const prefix=point?point+' · ':'';
      if(error instanceof ReviewReadFailed && Object.hasOwn(readNames,error.message)){
        const name=readNames[error.message]+' 조회';
        throw new ReviewNotice(prefix+name+'에 실패했습니다. 지갑 연결을 확인하고 다시 검토하세요. ('+error.message+')');
      }
      const message=error?.message==='read-timeout'?
        stages[stage][0]+' 응답이 늦어 중단했습니다. 이번에는 전송하지 않았습니다. 연결을 확인하고 다시 검토하세요.':
        stages[stage][1];
      throw new ReviewNotice(prefix+message);
    }finally{
      cancel();
      if(cancelReads===expire)cancelReads=null;
      clearTimeout(timer);clearTimeout(deadline);
      document.removeEventListener?.('securitypolicyviolation',onPolicy);
    }
  }
  function display(r){
    const dl=el('summary');dl.textContent='';
    for(const [name,value] of [['단계',label],['운영 지갑',operator],
      [action==='deploy'?'예상 계약 주소':'계약 주소',sale],...(custody?[['유형','금고 전용 · 외부 운용 불가']]:[['DAO',r.dao],['거버너',r.governor]]),
      ...(custody && action==='deploy' && adminPlan.usdr && adminPlan.agr?
        [['예상 USDR 주소',adminPlan.usdr],['예상 AGR 주소',adminPlan.agr],['납입 기준','정수 USDC · 1회 최소 100 · 지갑 누적 최대 '+(ilo?'20,000':'50,000')],
          ['출금 기준',ilo?'모집 정산 후 일일 발행 USDR의 최대 1% · 수수료 5% · AGR 비례 소각':'모집 정산 전 환불 불가 · 정산 후 주문 원금의 하루 최대 1% · 출금 수수료 5%']]:[]),
      ...(opening?[['네트워크','Polygon PoS (137)'],['전송액','0 POL'],['함수','activate(bytes32)'],
        ['최소 납입 · 지갑 누적 한도','100 · 20,000 USDC'],['납입 종료','2027년 2월 5일 00:00 UTC'],['배분표 해시',iloPlan.allocationHash]]:[]),
      ['모집 한도',(BigInt(r.cap)/1000000n).toLocaleString('ko-KR')+' USDC'],
      ['거래 순번',String(BigInt(nonce))],['호출 데이터 해시',hash],['최대 가스비',e.formatEther(r.gasWei)+' POL']]){
      const term=document.createElement('dt'),detail=document.createElement('dd');
      term.textContent=name;detail.textContent=value;dl.append(term,detail);
    }
    draft=r;send.textContent='지갑에서 '+label+' 검토';el('details').hidden=false;
    review.textContent='계약과 가스비 다시 검토';
    say('검토 완료 · 최대 '+e.formatEther(r.gasWei)+' POL. '+
      (r.publicRead?'공개 노드에서 일부 정보를 조회했습니다. 지갑에 미결 거래가 있으면 진행하지 마세요. ':'')+
      '아래 내용을 확인하고 동의란을 선택하면 지갑 검토 버튼이 켜집니다.');
    reveal(review,'start');
  }
  async function run(fn,recovery=false){
    if(busy)return;
    const tag=generation;
    busy=review.disabled=confirm.disabled=send.disabled=lookup.disabled=true;
    try{
      if(!authorized())throw new ReviewNotice(stages.wallet[1]);
      await fn();
    }catch(error){
      if(tag!==generation)return;
      restore();
      if(recovery)say('저장한 요청과 일치하는 거래를 확인하지 못했습니다. 지갑 기록을 확인하고 재전송하지 마세요.');
      else if(!review.hidden){
        review.textContent='계약과 가스비 다시 검토';
        say(error instanceof ReviewNotice?error.message:'전송 조건을 확인하지 못했습니다. 지갑에 이미 제출된 거래가 있는지 먼저 확인하세요.');
      }
      showStatus();
    }finally{busy=review.disabled=confirm.disabled=lookup.disabled=false;}
  }
  review.onclick=()=>run(async()=>{
    reset();
    if(record()!==null)return restore();
    const r=await readQuote();
    if(record()!==null)return restore();
    try{display(r);}
    catch{throw new ReviewNotice('조회가 끝났지만 검토 결과를 표시하지 못했습니다. 운영 화면을 새 탭에서 다시 열어 주세요.');}
  });
  confirm.onchange=()=>{send.disabled=busy||!draft||!confirm.checked;};
  send.onclick=()=>run(async()=>{
    const approved=draft;
    check(approved && confirm.checked);
    await navigator.locks.request(key,{ifAvailable:true},async lock=>{
      check(lock && record()===null);
      check(accepted());
      const r=await readQuote(true);
      check(accepted() && record()===null && governanceMatches(approved,r));
      if(r.gasWei>approved.gasWei)throw new ReviewNotice(stages.price[1]);
      save('pending');
      hold('pending');
      showStatus();
      let txHash;
      try{txHash=await provider.request({method:'eth_sendTransaction',params:[r.tx]});}
      catch(err){
        if(wallet.notDispatched?.(err)===true){
          store.removeItem(key);restore();say('지갑에 요청하기 전에 인증이 만료됐습니다. 다시 로그인하세요.');return;
        }
        const rejected=Number(err?.code)===4001 || err?.code==='ACTION_REJECTED';
        // A rejection accompanied by any transaction evidence is ambiguous.
        const ambiguous=err?.data!=null || err?.cause!=null || err?.error!=null ||
          ['hash','txHash','transactionHash','transaction','receipt','result','response','info'].some(k=>err?.[k]!=null) ||
          /0x[0-9a-f]{64}/i.test(err?.message||'');
        if(rejected && !ambiguous){
          store.removeItem(key);restore();say('지갑에서 요청을 거절했습니다. 다시 검토한 후 진행하세요.');showStatus();
        }
        return;
      }
      if(validHash(e,txHash)){
        hold(txHash);
        try{save(txHash);}catch{say('거래 해시를 복사해 보관하세요. 저장하지 못했습니다. 재전송하지 마세요.');}
      }
    });
    function accepted(){return authorized() && approved===draft && confirm.checked;}
  });
  lookup.onclick=()=>run(async()=>{
    const h=el('receipt').value.trim();
    check(record()==='pending' && validHash(e,h));
    const tag=generation,until=Date.now()+15000;
    let active=true,expire,timer;
    const scope={pending:new Set(),remaining:()=>active && generation===tag && authorized()?until-Date.now():0};
    const timeout=new Promise((_,reject)=>{
      cancelReads=expire=()=>{active=false;reject(timeoutError());};
      timer=setTimeout(expire,15000);
    });
    try{
      const lookup=readProvider(provider,scope).request({method:'eth_getTransactionByHash',params:[h]});
      const tx=await Promise.race([lookup,timeout]);
      check(scope.remaining()>0 && record()==='pending' && el('receipt').value.trim()===h &&
        same(tx?.hash,h) && same(tx.from,operator) && quantity(tx.chainId)===137n &&
        quantity(tx.nonce)===BigInt(nonce) && quantity(tx.value)===0n &&
        (action==='deploy'?tx.to===null:same(tx.to,sale)) && same(e.keccak256(tx.input),hash));
      save(h);hold(h);
    }finally{
      active=false;clearTimeout(timer);
      if(cancelReads===expire)cancelReads=null;
      for(const request of scope.pending)request.abort();
    }
  },true);
  window.addEventListener('storage',ev=>{if(!ev.key||ev.key===key)restore();});
  window.addEventListener('aegora:refresh',restore);
  window.addEventListener('pageshow',restore);
  restore();
}
