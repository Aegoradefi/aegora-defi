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
    if(button.disabled)return;
    button.disabled=true;
    const candidate=window.ethereum;
    try {
      const account=await window.AegoraPreviewWallet.connect();
      if(wallet!==candidate){
        wallet=candidate;
        wallet.on?.('accountsChanged',()=>setAccount(''));
        wallet.on?.('chainChanged',()=>setAccount(''));
      }
      setAccount(account);
      show('테스트 지갑 메시지 서명 확인. 자금 이동 없음.');
    } catch(error) { setAccount('');show(window.AegoraPreviewWallet.feedback(error)); }
    finally { button.disabled=false; }
  });
})();
