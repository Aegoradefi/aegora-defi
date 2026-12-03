'use strict';
const grab = id => document.getElementById(id);
const routes = Object.freeze({
  'bot-usdt':{title:'BOT Chain · USDT',asset:'USDT',panel:'stable-form'},
  'pol-usdc':{title:'Polygon · USDC',asset:'USDC',panel:'stable-form'},
  'bnb-usdt':{title:'BNB · USDT',panel:'bnb-note'},
  'pol-ath':{title:'Polygon · ATH',panel:'ath-note'}
});
const tabs=Object.keys(routes);
const amountPrice = BigInt(grab('unit-price').textContent.trim());
function quote(input, numerator = 1n, denominator = 1n) {
  const parts = /^([0-9]{1,15})(?:\.([0-9]{0,9}))?$/.exec(input.trim());
  if (!parts || denominator < 1n) return '—';
  const base = 10n ** 9n;
  const value = (BigInt(parts[1])*base+BigInt((parts[2] ?? '').padEnd(9,'0')))*numerator/denominator;
  const fraction=(value%base).toString().padStart(9,'0').replace(/0+$/,'');
  return (value/base).toString()+(fraction?'.'+fraction:'');
}
function selectTab(id) {
  const route=routes[id];
  for(const tab of tabs){
    grab(tab).setAttribute('aria-selected',String(id===tab));
    grab(tab).tabIndex=id===tab?0:-1;
  }
  grab('asset-panel').setAttribute('aria-labelledby',id);
  for(const panel of ['stable-form','ath-note','bnb-note'])grab(panel).hidden=panel!==route.panel;
  grab('network-name').textContent=route.title;
  if(route.asset)document.querySelectorAll('[data-unit]').forEach(el=>el.textContent=route.asset);
}
for(const [i,id] of tabs.entries()){
  const tab=grab(id);
  tab.addEventListener('click',()=>selectTab(id));
  tab.addEventListener('keydown',e=>{
    const next={ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1}[e.key];
    if(!Number.isInteger(next))return;
    e.preventDefault();selectTab(tabs[next]);grab(tabs[next]).focus();
  });
}
grab('amount').addEventListener('input',()=>{grab('quote').textContent=quote(grab('amount').value,1n,amountPrice);});
