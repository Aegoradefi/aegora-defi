'use strict';
const grab = id => document.getElementById(id);
const msg = document.querySelector('[data-tp-status]');
const tabs = ['bot-usdt','pol-usdc','pol-ath'];
const amountPrice = BigInt(grab('unit-price').textContent.trim());
function quote(input, numerator = 1n, denominator = 1n) {
  const parts = /^([0-9]{1,15})(?:\.([0-9]{0,9}))?$/.exec(input.trim());
  if (!parts || denominator < 1n) return '—';
  const base = 10n ** 9n;
  const value = (BigInt(parts[1])*base+BigInt((parts[2] ?? '').padEnd(9,'0')))*numerator/denominator;
  const fraction=(value%base).toString().padStart(9,'0').replace(/0+$/,'');
  return (value/base).toString()+(fraction?'.'+fraction:'');
}
for (const [i, id] of tabs.entries()) {
  grab(id).addEventListener('click',() => {
    const asset = i===1?'USDC':'USDT';
    for (const [j, tab] of tabs.entries()) {
      grab(tab).setAttribute('aria-selected',String(i===j));
      grab(tab).tabIndex=i===j?0:-1;
    }
    grab('asset-panel').setAttribute('aria-labelledby',id);
    grab('ath-note').hidden=i!==2;
    grab('stable-form').hidden=i===2;
    grab('network-name').textContent=['BOT Chain · USDT','Polygon · USDC','Polygon · ATH'][i];
    document.querySelectorAll('[data-unit]').forEach(el=>el.textContent=asset);
  });
}
grab('amount').addEventListener('input',()=>{grab('quote').textContent=quote(grab('amount').value,1n,amountPrice);});
grab('ath-amount').addEventListener('input',()=>{grab('ath-quote').textContent=quote(grab('ath-amount').value,10n);});
grab('connect').addEventListener('click', async () => {
  try {
    const wallet = window.ethereum;
    if (!wallet?.request) { msg.textContent='테스트용 지갑의 브라우저에서 열어줘.';return; }
    const chain = await wallet.request({method:'eth_chainId'});
    if (!['0x13882','0x7a69'].includes(String(chain).toLowerCase())) {
      msg.textContent='Polygon Amoy 또는 로컬 테스트 네트워크를 직접 선택해줘.';return;
    }
    const [account]=await wallet.request({method:'eth_requestAccounts'});
    if (!/^0x[0-9a-f]{40}$/i.test(account??'')) throw new Error();
    if (chain!==await wallet.request({method:'eth_chainId'})) throw new Error();
    const nonce = Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
    const message = ['Aegora private preview — local verification only','No transaction. No approval. No reusable login.',location.origin,account,String(chain),nonce].join('\n');
    const signer=ethers.verifyMessage(message,await wallet.request({method:'personal_sign',params:[ethers.hexlify(ethers.toUtf8Bytes(message)),account]}));
    if (signer.toLowerCase()!==account.toLowerCase() || chain!==await wallet.request({method:'eth_chainId'})) throw new Error();
    document.querySelector('[data-tp-address]').textContent=account.slice(0,8)+'…'+account.slice(-4);
    msg.textContent='테스트 지갑 메시지 서명 확인. 자금 이동 없음.';
  } catch { msg.textContent='테스트 서명이 취소되었거나 확인되지 않았어. 실제 거래는 없었어.'; }
});
