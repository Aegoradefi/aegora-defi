'use strict';
(() => {
  const chainId = async wallet => String(await wallet.request({method:'eth_chainId'})).toLowerCase();
  async function connect() {
    const wallet = window.ethereum;
    if(!wallet?.request) throw new Error('no-wallet');
    const chain = await chainId(wallet);
    if(!['0x13882','0x7a69'].includes(chain)) throw new Error('wrong-chain');
    const [account] = await wallet.request({method:'eth_requestAccounts'});
    if(!/^0x[0-9a-f]{40}$/i.test(account??'') || chain!==await chainId(wallet)) throw new Error();
    const nonce = Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
    const message = ['Aegora private preview: local verification only','No transaction. No approval. No reusable login.',location.origin,account,chain,nonce].join('\n');
    const sig = await wallet.request({method:'personal_sign',params:[ethers.hexlify(ethers.toUtf8Bytes(message)),account]});
    if(ethers.verifyMessage(message,sig).toLowerCase()!==account.toLowerCase() || chain!==await chainId(wallet)) throw new Error();
    return account;
  }
  function feedback(error) {
    if(error?.message==='no-wallet') return '지갑 브라우저에서 열어줘.';
    if(error?.message==='wrong-chain') return 'Polygon Amoy 또는 로컬 테스트 네트워크를 먼저 선택해줘.';
    return '지갑 연결이 완료되지 않았어. 실제 거래는 없었어.';
  }
  window.AegoraPreviewWallet=Object.freeze({connect,feedback});
  const button=document.querySelector('#connect[data-tp-connect]');
  if(!button)return;
  const label=button.querySelector('[data-tp-label]');
  const status=document.querySelector('[data-tp-status]');
  let subscribed;
  const clear=()=>{label.textContent='지갑 연결';status.textContent='';};
  button.addEventListener('click',async()=>{
    if(button.disabled)return;
    button.disabled=true;
    try {
      const account=await connect();
      label.textContent=account.slice(0,8)+'…'+account.slice(-4);
      status.textContent='테스트 지갑 메시지 서명 확인. 자금 이동 없음.';
      if(subscribed!==window.ethereum) {
        subscribed=window.ethereum;
        subscribed.on?.('accountsChanged',clear);
        subscribed.on?.('chainChanged',clear);
      }
    } catch(error){clear();status.textContent=feedback(error);}
    finally{button.disabled=false;}
  });
})();
