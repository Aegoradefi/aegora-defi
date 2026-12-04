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
const tokenScale = 1000000000n;
const dayMs = 86400000;

function parseAmount(input) {
  const parts = /^([0-9]{1,15})(?:\.([0-9]{0,9}))?$/.exec(input.trim());
  if (!parts) return null;
  return BigInt(parts[1])*tokenScale + BigInt((parts[2] || '').padEnd(9,'0'));
}

function formatAmount(value) {
  if (value === null) return '—';
  const fraction = (value % tokenScale).toString().padStart(9,'0').replace(/0+$/,'');
  return (value / tokenScale).toString() + (fraction ? '.'+fraction : '');
}

function anniversaryDays(purchaseTime, years) {
  const end = new Date(purchaseTime);
  end.setUTCFullYear(end.getUTCFullYear()+years);
  // A leap-day purchase matures on the last day of February.
  if (end.getUTCMonth() !== purchaseTime.getUTCMonth()) end.setUTCDate(0);
  return Math.round((end-purchaseTime)/dayMs);
}

function vestingAt(total, elapsedDays, linearDays, cliffDays) {
  const immediate = total/2n;
  const daily = total/4n;
  const cliff = total-immediate-daily;
  const days = Math.min(linearDays,Math.max(0,elapsedDays));
  // Cumulative weights 1 + 2 + ... + d conserve every smallest unit at maturity.
  const d = BigInt(days), n = BigInt(linearDays);
  const weight = n*(n+1n);
  const released = daily*d*(d+1n)/weight;
  const dailyUnlock = elapsedDays > 0 && elapsedDays <= linearDays
    ? released - daily*(d-1n)*d/weight : 0n;
  const available = immediate + released + (elapsedDays >= cliffDays ? cliff : 0n);
  return {immediate,daily,cliff,dailyUnlock,available,locked:total-available};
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
const purchaseDate = new Date();
const linearDays = 360;
const termDays = anniversaryDays(purchaseDate,2);
grab('vesting-days').max = String(termDays);
grab('vesting-maturity').textContent = '오늘 구매 시 '+linearDays+'일째에 일별 해제가 끝나고 '+termDays+'일째에 전액 사용할 수 있습니다.';

function updateIloQuote() {
  const amount = parseAmount(grab('amount').value);
  const total = amount !== null && amount > 0n ? amount/amountPrice : null;
  grab('quote').textContent = formatAmount(total);
  const elapsed = grab('vesting-days').value;
  const validDay = /^\d{1,3}$/.test(elapsed) && Number(elapsed) <= termDays;
  const values = total === null ? null : vestingAt(total,validDay ? Number(elapsed) : 0,linearDays,termDays);
  for (const key of ['immediate','daily','cliff','dailyUnlock','available','locked']) {
    const needsDay = ['dailyUnlock','available','locked'].includes(key);
    grab('ilo-'+key).textContent = formatAmount(values && (!needsDay || validDay) ? values[key] : null);
  }
}
grab('amount').addEventListener('input',updateIloQuote);
grab('vesting-days').addEventListener('input',updateIloQuote);
