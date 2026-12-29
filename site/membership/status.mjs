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
