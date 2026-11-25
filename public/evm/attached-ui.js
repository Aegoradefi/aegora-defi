'use strict';
(() => {
  const $=id=>document.getElementById(id);
  let bound, busy=false, approvalNeeded=false, generation=0;
  let walletProvider;
  function controls(){
    const swap=['buy','sell'].includes($('attached-action').value);
    $('attached-swap-addresses').hidden=!swap;$('attached-gs-address').hidden=swap;
    $('attached-bind').disabled=busy;
    $('attached-approve').disabled=busy||!bound||!approvalNeeded;
    $('attached-submit').disabled=busy||!bound||approvalNeeded;
    for(const id of ['action','router','pair','gs','amount'])$('attached-'+id).disabled=busy;
  }
  function reset(){
    ++generation;bound=null;approvalNeeded=false;
    $('attached-quote').textContent='';controls();
  }
  for(const id of ['action','router','pair','gs','amount'])$('attached-'+id).addEventListener('input',reset);
  function log(text) {
    const item=document.createElement('li');item.textContent=text;$('attached-log').prepend(item);
  }
  async function work(task){
    if(busy)return;
    busy=true;controls();$('attached-error').textContent='';
    try{await task();}catch(error){$('attached-error').textContent=error.shortMessage||error.message;}
    finally{busy=false;controls();}
  }
  $('attached-bind').onclick=()=>work(async()=>{
    reset();
    const revision=generation;
    const transport=window.ethereum;
    if(!transport)throw Error('테스트넷 지갑의 DApp 브라우저에서 이 페이지를 열어 주세요.');
    if(walletProvider!==transport){
      walletProvider=transport;
      transport.on?.('chainChanged',reset);transport.on?.('accountsChanged',reset);
    }
    await transport.request({method:'eth_requestAccounts'});
    const provider=new ethers.BrowserProvider(transport,undefined,{cacheTimeout:-1});
    const signer=await provider.getSigner();
    const handle=await AegoraAttached.bind(provider,signer,$('attached-action').value,
      {router:$('attached-router').value,pair:$('attached-pair').value,gs:$('attached-gs').value},$('attached-amount').value.trim());
    const needed=await handle.needsApproval();
    // The initial wallet connection can emit accountsChanged. Check the selected signer again.
    if(revision!==generation && (await transport.request({method:'eth_accounts'}))[0]?.toLowerCase()!==handle.wallet.toLowerCase())throw Error('연결 지갑이 변경됐습니다.');
    bound=handle;approvalNeeded=needed;
    $('attached-quote').textContent='체인 '+bound.chainId+' · 지갑 '+bound.wallet+' · 계약 '+bound.spender+' · 입력 '+bound.input+' '+bound.from+' · 예상 '+bound.estimate+' '+bound.to+' · 최소 '+bound.minimum+' '+bound.to;
  });
  $('attached-approve').onclick=()=>work(async()=>{
    const handle=bound,hash=await handle.approve();
    if(hash)log('사용 승인 · '+hash);
    if(bound===handle)approvalNeeded=await handle.needsApproval();
  });
  $('attached-submit').onclick=()=>work(async()=>{
    const handle=bound,r=await handle.verify();
    log((r.passed?'통과':'검증 실패')+' · '+r.spent+' '+r.from+' → '+r.received+' '+r.to+' · 블록 '+r.block+' · '+r.hash);
    reset();
  });
  controls();
})();
