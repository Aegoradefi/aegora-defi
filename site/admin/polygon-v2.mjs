// The authenticated admin console supplies the wallet. The release supplies the
// only permitted action. This page never advances a release from a receipt.
import {adminPlan,reviewV2,operator} from './polygon-v2-review.mjs';

const names={deploy:'V2 계약 배포',activate:'일반 납입 개시',pause:'신규 납입 일시 중지',
  resume:'신규 납입 재개',finalize:'모집 정산'};
const methods={activate:'activate()',pause:'pauseDeposits()',resume:'resumeDeposits()',finalize:'finalize()'};
const check=ok=>{if(!ok)throw Error('review');};
const quantity=v=>{check(typeof v==='string' && /^0x(0|[1-9a-f][0-9a-f]*)$/i.test(v));return BigInt(v);};
const same=(a,b)=>typeof a==='string' && typeof b==='string' && a.toLowerCase()===b.toLowerCase();
const validHash=(e,h)=>e.isHexString(h,32)&&h!==e.ZeroHash;

export function mountV2Operator({box,wallet,e}){
  box.hidden=true;
  const provider=wallet.provider;
  const authorized=()=>wallet.chainId===137n && wallet.address===operator && provider?.request && wallet.provider===provider;
  if(!authorized())return;
  box.innerHTML='<h2>Polygon V2 · 일반 납입</h2><p role="status"></p>';
  box.hidden=false;
  const info=box.querySelector('[role=status]');
  const say=value=>{info.textContent=value;};
  if(!adminPlan){
    say('검증된 금고 전용 또는 DAO 배포 설정을 기다리고 있습니다. V1을 활성화하지 마세요.');return;
  }
  const {action,sale,hash,nonce}=adminPlan;
  const custody=adminPlan.mode==='custody-only';
  const governanceMatches=(a,b)=>custody? a.dao===undefined && a.governor===undefined && b.dao===undefined && b.governor===undefined :
    same(a.dao,b.dao) && same(a.governor,b.governor);
  let key,store;
  try{
    check(adminPlan.chainId===137 && (adminPlan.mode==='dao'||custody) &&
      (!custody || (!Object.hasOwn(adminPlan,'dao')&&!Object.hasOwn(adminPlan,'governor'))) && adminPlan.cap==='200000000000' &&
      Object.hasOwn(names,action) && e.isAddress(sale) && sale!==e.ZeroAddress &&
      validHash(e,hash) && quantity(nonce)>=0n);
    key=['aegora.admin.v2',137,action,sale.toLowerCase(),hash.toLowerCase(),BigInt(nonce)].join('.');
    store=window.localStorage;
    check(navigator.locks?.request);
  }catch{say('운영 설정, 브라우저 저장소 또는 탭 잠금을 확인할 수 없어 전송을 차단했습니다.');return;}
  box.insertAdjacentHTML('beforeend',`
    <p>납입액은 전액 금고에 보관합니다. ${custody?'금고 전용 계약은 외부 운용과 스테이킹이 영구적으로 불가능합니다.':'외부 운용과 자동 스테이킹은 이 화면에서 실행할 수 없습니다.'}</p>
    ${custody && action==='deploy'?'<p>이번 서명은 금고와 두 토큰을 배포합니다. 지갑에서 POL 가스비만 사용하며 고객 납입은 닫혀 있습니다. 거래 확정 후 실행 코드 검증과 별도 개시 서명이 필요합니다.</p>':''}
    <button type="button" class="secondary" data-v="review">계약과 가스비 검토</button>
    <div data-v="details" hidden>
      <dl></dl>
      <label><input type="checkbox" data-v="confirm" autocomplete="off">운영 지갑, 실행 단계, 계약 주소와 최대 가스비를 확인했습니다.</label>
      <div class="actions"><button type="button" data-v="send" disabled></button></div>
    </div>
    <div data-v="recover" hidden>
      <label>지갑의 기존 거래 해시<input data-v="receipt" maxlength="66" autocomplete="off" spellcheck="false" placeholder="0x…"></label>
      <button type="button" class="secondary" data-v="lookup">기존 거래 대조</button>
    </div>
    <p><a data-v="scan" target="_blank" rel="noopener noreferrer" hidden></a></p>`);
  const el=k=>box.querySelector('[data-v="'+k+'"]');
  const review=el('review'),confirm=el('confirm'),send=el('send'),scan=el('scan'),lookup=el('lookup');
  let draft,busy=false;
  const record=()=>store.getItem(key);
  const save=value=>{store.setItem(key,value);check(record()===value);};
  function reset(){
    draft=null;confirm.checked=false;send.disabled=true;el('details').hidden=true;
  }
  function hold(txHash){
    reset();review.hidden=true;
    const known=validHash(e,txHash);
    el('recover').hidden=known;scan.hidden=!known;
    if(known){
      scan.href='https://polygonscan.com/tx/'+txHash;scan.textContent='PolygonScan 거래 확인 · '+txHash;
    }
    say(names[action]+' 요청을 보관했습니다. 다시 전송하지 마세요. 다음 단계는 운영 거래 영수증을 별도로 검증한 뒤 열립니다.');
  }
  function restore(){
    reset();
    try{
      const saved=record();
      if(saved!==null)return hold(saved);
      review.hidden=false;scan.hidden=el('recover').hidden=true;
      say('검토할 단계 · '+names[action]);
    }catch{review.hidden=true;say('저장된 전송 요청을 확인할 수 없어 새 전송을 차단했습니다.');}
  }
  async function inspect(){
    check(authorized());
    const r=await reviewV2(e,provider,adminPlan),t=r.tx;
    check(r.action===action && same(r.sale,sale) && same(r.hash,hash) && r.cap==='200000000000' &&
      r.mode===adminPlan.mode && (custody || [r.dao,r.governor].every(a=>e.isAddress(a)&&a!==e.ZeroAddress)) &&
      governanceMatches(r,adminPlan) &&
      same(t.from,operator) && quantity(t.nonce)===BigInt(nonce) && quantity(t.value??'0x0')===0n &&
      (t.chainId==null || BigInt(t.chainId)===137n) && same(e.keccak256(t.data),hash) &&
      quantity(t.gas)*quantity(t.gasPrice)===r.gasWei && r.gasWei>0n);
    if(action==='deploy')check(t.to==null && same(e.getCreateAddress({from:operator,nonce:t.nonce}),sale));
    else check(same(t.to,sale) && same(t.data,e.id(methods[action]).slice(0,10)));
    const [network,accounts]=await Promise.all(['eth_chainId','eth_accounts'].map(method=>provider.request({method})));
    check(authorized() && quantity(network)===137n && same(accounts?.[0],operator));
    // Allowlist legacy gas fields. Never forward side effects or overrides.
    const tx={from:operator,data:t.data,value:'0x0',chainId:'0x89',nonce:t.nonce,gas:t.gas,gasPrice:t.gasPrice};
    if(action!=='deploy')tx.to=sale;
    return {dao:r.dao,governor:r.governor,cap:r.cap,gasWei:r.gasWei,tx};
  }
  function display(r){
    const dl=box.querySelector('dl');dl.replaceChildren();
    for(const [name,value] of [['단계',names[action]],['운영 지갑',operator],
      [action==='deploy'?'예상 계약 주소':'계약 주소',sale],...(custody?[['유형','금고 전용 · 외부 운용 불가']]:[['DAO',r.dao],['거버너',r.governor]]),
      ...(custody && action==='deploy' && adminPlan.usdr && adminPlan.agr?
        [['예상 USDR 주소',adminPlan.usdr],['예상 AGR 주소',adminPlan.agr],['납입 기준','정수 USDC · 1회 최소 100 · 지갑 누적 최대 50,000'],
          ['출금 기준','모집 정산 전 환불 불가 · 정산 후 주문 원금의 하루 최대 1% · 출금 수수료 5%']]:[]),
      ['모집 한도',(BigInt(r.cap)/1000000n).toLocaleString('ko-KR')+' USDC'],
      ['거래 순번',String(BigInt(nonce))],['호출 데이터 해시',hash],['최대 가스비',e.formatEther(r.gasWei)+' POL']]){
      const term=document.createElement('dt'),detail=document.createElement('dd');
      term.textContent=name;detail.textContent=value;dl.append(term,detail);
    }
    draft=r;send.textContent='지갑에서 '+names[action]+' 검토';el('details').hidden=false;
    say('지갑 요청 전 변경된 조건을 다시 검사합니다. 가스비가 오르면 재검토해야 합니다.');
  }
  async function run(fn,recovery=false){
    if(busy)return;
    busy=review.disabled=confirm.disabled=send.disabled=lookup.disabled=true;
    try{
      check(authorized());
      await fn();
    }catch{
      restore();
      if(recovery)say('저장한 요청과 일치하는 거래를 확인하지 못했습니다. 지갑 기록을 확인하고 재전송하지 마세요.');
      else if(!review.hidden)say('운영 지갑, 계약 상태 또는 가스비를 다시 확인하세요. 전송 조건이 일치하지 않습니다.');
    }finally{busy=review.disabled=confirm.disabled=lookup.disabled=false;}
  }
  review.onclick=()=>run(async()=>{
    reset();
    if(record()!==null)return restore();
    say('배포 설정과 현재 계약 상태를 대조하고 있습니다.');
    const r=await inspect();
    if(record()!==null)return restore();
    display(r);
  });
  confirm.onchange=()=>{send.disabled=busy||!draft||!confirm.checked;};
  send.onclick=()=>run(async()=>{
    const approved=draft;
    check(approved && confirm.checked);
    await navigator.locks.request(key,{ifAvailable:true},async lock=>{
      check(lock && record()===null);
      const r=await inspect();
      check(accepted() && record()===null && governanceMatches(approved,r) &&
        r.gasWei<=approved.gasWei);
      save('pending');
      hold('pending');
      let txHash;
      try{txHash=await provider.request({method:'eth_sendTransaction',params:[r.tx]});}
      catch(err){
        if(Number(err?.code)===4001 || err?.code==='ACTION_REJECTED'){
          store.removeItem(key);restore();say('지갑에서 요청을 거절했습니다. 다시 검토한 후 진행하세요.');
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
    const tx=await provider.request({method:'eth_getTransactionByHash',params:[h]});
    check(authorized() && same(tx?.hash,h) && same(tx.from,operator) && quantity(tx.chainId)===137n &&
      quantity(tx.nonce)===BigInt(nonce) && quantity(tx.value)===0n &&
      (action==='deploy'?tx.to===null:same(tx.to,sale)) && same(e.keccak256(tx.input),hash));
    save(h);hold(h);
  },true);
  window.addEventListener('storage',ev=>{if(!ev.key||ev.key===key)restore();});
  window.addEventListener('aegora:refresh',restore);
  window.addEventListener('pageshow',restore);
  restore();
}
