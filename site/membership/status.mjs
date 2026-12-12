// Repeat only the read-only status request. Keep a single deadline for both
// attempts, and stop before retrying a wallet or tab that is no longer active.
export async function readMembershipStatus(lookup,active,signal=AbortSignal.timeout(30000)){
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
  await new Promise(resolve=>setTimeout(resolve,500));
  return !signal.aborted && active()?read():first;
}
