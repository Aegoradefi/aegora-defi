'use strict';
(() => {
  let address = '';
  let wallet;
  const refresh = () => {
    document.querySelectorAll('[data-tp-address],[data-tp-label]').forEach(el=>{
      el.textContent = address ? address.slice(0,8)+'…'+address.slice(-4) : el.hasAttribute('data-tp-label')?'지갑 연결':'연결 전';
    });
  };
  let notice;
  function show(message) {
    if (!notice) {
      notice=document.createElement('div');
      notice.className='dev-feedback';
      notice.setAttribute('role','status');
      document.body.append(notice);
    }
    notice.hidden=false;
    notice.textContent=message;
    clearTimeout(show.timer);
    show.timer=setTimeout(()=>{notice.hidden=true;},4000);
  }
  const setAccount = value => { address=/^0x[0-9a-f]{40}$/i.test(value??'')?value:''; refresh(); };
  window.AegoraAccount = { get address(){return address;}, get chainId(){return null;}, paint: refresh };
  window.AegoraBeta = {panels:{}, canUse(button){
    if (location.hash==='#lab') return true;
    return !button.matches('[data-vote],[data-collect],[data-switch],button[type="submit"]');
  }, lockControls(main){
    if (location.hash==='#lab') return;
    for (const control of main.querySelectorAll('button[type="submit"],button[data-action="vote"],button[data-vote],button[data-collect]')) {
      control.disabled=true;
      control.title='현재 실행할 수 없습니다.';
    }
    main.querySelectorAll('.chart').forEach(chart=>{
      const chartCard=chart.closest('.card');
      chart.remove();
      chartCard?.querySelector('.legend')?.remove();
      if(chartCard&&!chartCard.querySelector('.empty')){
        const empty=document.createElement('p');empty.className='empty';empty.textContent='표시할 이력이 없습니다.';chartCard.append(empty);
      }
    });
  }};
  document.addEventListener('click', async event=>{
    const button=event.target.closest('[data-tp-connect]');
    if(!button)return;
    event.preventDefault();
    const candidate=window.ethereum;
    if(!candidate?.request){show('지갑 브라우저에서 열어줘.');return;}
    try {
      const chain=String(await candidate.request({method:'eth_chainId'})).toLowerCase();
      if(!['0x13882','0x7a69'].includes(chain)){show('Polygon Amoy 또는 로컬 테스트 네트워크를 선택해줘.');return;}
      const [account]=await candidate.request({method:'eth_requestAccounts'});
      if(!/^0x[0-9a-f]{40}$/i.test(account??''))return;
      if(chain!==String(await candidate.request({method:'eth_chainId'})).toLowerCase())return;
      if(wallet!==candidate){
        wallet=candidate;
        wallet.on?.('accountsChanged',()=>setAccount(''));
        wallet.on?.('chainChanged',()=>setAccount(''));
      }
      setAccount(account);
    } catch { show('지갑 연결이 완료되지 않았어.'); }
  });
})();
