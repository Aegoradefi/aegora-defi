'use strict';
const grab = id => document.getElementById(id);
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
