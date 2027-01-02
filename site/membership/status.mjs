// Repeat only a read-only membership lookup for the explicit temporary error.
// Both attempts use the same deadline. Never repeat after a wallet change.
export async function readMembershipStatus(lookup,active,signal=AbortSignal.timeout(30000),delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))){
  const options={method:'POST',credentials:'same-origin',cache:'no-store',signal,
    headers:{'Content-Type':'application/json'},body:'{}'};
  async function read(){
    const response=await lookup('/api/referrals/status',options);
    const data=await response.json().catch(()=>null);
    return {response,data};
  }
  const first=await read();
  if(first.response.status!==503 || first.data?.error!=='verification_unavailable' ||
     signal.aborted || !active())return first;
  await delay(500);
  return !signal.aborted && active()?read():first;
}

// Use one native document request. A HEAD preflight would run the registry
// check twice and could succeed even if the subsequent navigation fails.
let pending;
export function beginEntry(link,status,replace){
  if(pending)return;
  const original=link.textContent,previous=status.textContent;
  const cancel=()=>{
    if(pending!==cancel)return;
    pending=null;
    clearTimeout(timer);
    window.removeEventListener('pagehide',leave);
    window.removeEventListener('aegora:account',changed);
    link.removeAttribute('aria-disabled');
    link.removeAttribute('aria-busy');
    link.textContent=original;
    return true;
  };
  function leave(){
    if(cancel())status.textContent=previous;
  }
  function changed(){
    if(cancel())window.stop();
  }
  const timer=setTimeout(()=>{
    if(!cancel())return;
    window.stop();
    status.textContent='접속이 실패했습니다. 지갑과 네트워크를 확인한 후 다시 시도하세요.';
    link.textContent='재시도';
  },15000);
  pending=cancel;
  window.addEventListener('pagehide',leave);
  window.addEventListener('aegora:account',changed);
  link.setAttribute('aria-disabled','true');
  link.setAttribute('aria-busy','true');
  status.textContent='회원 확인 중입니다. 확인되면 자동으로 이동합니다. (최대 15초)';
  if(replace)location.replace(link.href);
  else location.assign(link.href);
}
