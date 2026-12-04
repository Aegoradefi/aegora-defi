import {readSale, phase, decision} from './sale.mjs';

const el = id => document.getElementById(id);
const tabs = Array.from(document.querySelectorAll('.asset-tabs [role="tab"]'));
const routes = {'bot-usdt':AegoraChains.bot,'pol-usdc':AegoraChains.polygon};
let selected, chain, symbol, config, cfg, reader, account, loaded;
let busy=false, serial=0, sessionVersion=0;
const pending = new URL(location.href).searchParams.get('asset');
const amount = el('amount'), action = el('action');
const fmt = (value,places) => new Intl.NumberFormat(document.documentElement.lang,{maximumFractionDigits:places}).format(ethers.formatUnits(value,places));
const date = value => new Date(Number(value)*1000).toLocaleString(document.documentElement.lang,{timeZone:'UTC',hourCycle:'h23'})+' UTC';
const connection=window.AegoraAccount;

const tokenScale = 1000000000n;
const dayMs = 86400000;

function parseAmount(input) {
  if (['fr','ru'].includes(document.documentElement.lang)) input=input.replace(',','.');
  const parts = /^([0-9]{1,15})(?:\.([0-9]{0,9}))?$/.exec(input.trim());
  if (!parts) return null;
  return BigInt(parts[1])*tokenScale + BigInt((parts[2] || '').padEnd(9,'0'));
}

function formatAmount(value) {
  if (value === null) return '—';
  const fraction = (value % tokenScale).toString().padStart(9,'0').replace(/0+$/,'');
  const decimal = ['fr','ru'].includes(document.documentElement.lang) ? ',' : '.';
  return (value / tokenScale).toString() + (fraction ? decimal+fraction : '');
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

const purchaseDate = new Date();
const linearDays = 360;
const termDays = anniversaryDays(purchaseDate,2);
el('vesting-days').max = String(termDays);
el('vesting-maturity').textContent = '360일째에 점진 해제가 끝납니다. 2년 잠금 해제일(오늘 구매 기준) · '+new Intl.DateTimeFormat(document.documentElement.lang,{dateStyle:'long',timeZone:'UTC'}).format(new Date(purchaseDate.getTime()+termDays*dayMs));

function updateIloQuote() {
  const amount = parseAmount(el('amount').value);
  const total = amount !== null && amount > 0n ? amount/6n : null;
  el('quote').textContent = formatAmount(total);
  const elapsed = el('vesting-days').value;
  const validDay = /^\d{1,3}$/.test(elapsed) && Number(elapsed) <= termDays;
  const values = total === null ? null : vestingAt(total,validDay ? Number(elapsed) : 0,linearDays,termDays);
  for (const key of ['immediate','daily','cliff','dailyUnlock','available','locked']) {
    const needsDay = ['dailyUnlock','available','locked'].includes(key);
    el('ilo-'+key).textContent = formatAmount(values && (!needsDay || validDay) ? values[key] : null);
  }
}
el('vesting-days').addEventListener('input',()=>{if(chain && !cfg?.sale)updateIloQuote();});

function quantity() {
  const raw=amount.value.trim();
  const value=['fr','ru'].includes(document.documentElement.lang) ? raw.replace(',','.') : raw;
  return /^\d{1,18}(\.\d{1,6})?$/.test(value) ? ethers.parseUnits(value,6) : 0n;
}
function status(message) { el('status').textContent=message; }
function showTx(hash) {
  const link=el('tx'); link.hidden=!hash;
  if (hash) link.href=chain.explorer+'/tx/'+hash;
}
function showTerms(rows) {
  const list=el('terms'); list.replaceChildren();
  for (const [key,value] of rows) {
    const dt=document.createElement('dt'),dd=document.createElement('dd');
    dt.textContent=key; dd.textContent=value; list.append(dt,dd);
  }
  list.hidden=false;
}
function paint() {
  const s=loaded, n=quantity();
  if (!s) {
    if (!chain) return;
    if(!cfg?.sale) updateIloQuote();
    return;
  }
  const p=phase(s);
  el('phase').textContent=p;
  amount.disabled=busy;
  el('quote').textContent=n ? fmt(n*s.gsAgrPerLot/s.usdtPerLot,9) : '—';
  const rows=[['모집 기간',date(s.startsAt)+' ~ '+date(s.endsAt)],['정산 기한',date(s.settleBy)],
    ['모집액 / 목표 / 상한',[s.totalRaised,s.SOFT_CAP,s.HARD_CAP].map(v=>fmt(v,6)).join(' / ')+' '+symbol],
    ['최소 참여 / 계정 상한',fmt(s.MIN_PER_CALL,6)+' / '+fmt(s.MAX_PER_ADDRESS,6)+' '+symbol],
    ['ILO 발행 기준',fmt(s.usdtPerLot,6)+' '+symbol+' = '+fmt(s.gsAgrPerLot,9)+' gsAGR']];
  if (account) rows.push(['참여 주소',account],['누적 참여액',fmt(s.contributed,6)+' '+symbol],
    ['보유 gsAGR',fmt(s.receipts,9)],['정산 후 청구할 gsAGR',p==='환불 가능'?'0':fmt(s.credit,9)]);
  rows.push(['ILO 계약',cfg.sale],['gsAGR 계약',cfg.gsAGR]); showTerms(rows);
  const [op,label]=account?decision(s,n):[null,'토큰포켓 연결 후 참여'];
  const needsNetwork = connection.address && !account;
  action.textContent = needsNetwork ? chain.name+' · '+ '참여 네트워크를 확인해 주세요.' : label;
  action.disabled = busy || (!!account && !op);
}
function clear(message) {
  loaded=null; action.disabled=true;amount.disabled=true;el('terms').hidden=true;
  el('quote').textContent='—'; el('phase').textContent='확인 중';action.textContent='계약 확인 중';status(message);
}
async function refresh(message) {
  if (!reader) return;
  const tag=++serial, who=account;
  clear('모집 상태를 확인하고 있습니다.');
  try {
    const s=await readSale(reader,cfg,chain,who);
    if (tag!==serial) return;
    loaded=s; paint();status(message || (who?'연결한 주소의 참여 내역입니다.':chain.name+' · '+ '지갑 연결'));
  } catch (err) {
    if (tag===serial) { clear(err.shortMessage || err.message); el('phase').textContent='연결 확인 필요'; }
  }
}
async function wallet() {
  const injected=connection.provider;
  if (!injected || connection.address!==account) throw Error('토큰포켓 계정을 다시 확인해 주세요.');
  if (BigInt(await injected.request({method:'eth_chainId'}))!==chain.id) throw Error('참여 네트워크를 확인해 주세요.');
  return new ethers.BrowserProvider(injected,undefined,{cacheTimeout:-1});
}
function assertSession(who,tag) {
  if (account!==who || tag!==sessionVersion) throw Error('연결 상태가 변경됐습니다. 다시 확인해 주세요.');
}
action.onclick=async()=>{
  if (busy || !loaded || !chain) return;
  if (!connection.address) { await connection.connect(); return; }
  if (!account) {
    try { await connection.switchNetwork(chain.id); }
    catch { status(chain.name+' · '+'참여 네트워크를 확인해 주세요.'); }
    return;
  }
  const who=account, tag=sessionVersion, n=quantity();
  const expected=decision(loaded,n)[0];
  if (!expected) return;
  busy=true; serial++; paint(); showTx(null);
  for (const tab of tabs) tab.disabled=true;
  let result;
  try {
    const provider=await wallet(), signer=await provider.getSigner(who);
    const s=await readSale(provider,cfg,chain,who);
    assertSession(who,tag);
    if (decision(s,n)[0]!==expected) throw Error('모집 상태 또는 승인 한도가 변경됐습니다. 다시 확인해 주세요.');
    const sale=s.sale.connect(signer), token=s.token.connect(signer);
    let method,args;
    if (expected==='approve' || expected==='reset') {
      method=token.approve; args=[cfg.sale,expected==='reset'?0n:n];
    } else if (expected==='subscribe') {
      // Same cumulative amount and wallet produce the same order until a contribution is mined.
      const order=ethers.solidityPackedKeccak256(['uint256','address','address','uint256'],[chain.id,cfg.sale,who,s.contributed]);
      method=sale.subscribe; args=[order,n];
    } else { method=sale[expected]; args=[]; }
    await method.staticCall(...args);
    assertSession(who,tag);
    if (BigInt(await provider.send('eth_chainId',[]))!==chain.id ||
        ethers.getAddress((await provider.send('eth_accounts',[]))[0])!==who) throw Error('토큰포켓 연결을 다시 확인해 주세요.');
    assertSession(who,tag);
    const tx=await method(...args,{chainId:chain.id});
    if (tag===sessionVersion) {showTx(tx.hash);status('거래 확인을 기다리고 있습니다.');}
    const receipt=await tx.wait();
    if (receipt.status!==1) throw Error('거래가 완료되지 않았습니다.');
    result={approve:'승인이 완료됐습니다. ILO 참여하기를 눌러 참여를 확정하세요.',reset:'승인을 초기화했습니다.',
      subscribe:'참여가 확인됐습니다. 정산 후 참여한 계정으로 gsAGR를 청구하세요.',claimRewards:'gsAGR 발행이 확인됐습니다.',
      refund:symbol+ ' ' + '환불이 확인됐습니다.'}[expected];
  } catch(err) { result=err.shortMessage || err.message; }
  finally { busy=false; for (const tab of tabs) tab.disabled=false; await refresh(tag===sessionVersion?result:undefined); }
};
amount.addEventListener('input',paint);
function accountChanged() {
  account=chain && connection.chainId===chain.id ? connection.address : null;
  sessionVersion++; serial++;
  showTx(null);
  if (reader && !busy) void refresh();
}
function select(id, updateUrl=false) {
  if (busy || !tabs.some(tab=>tab.id===id)) return;
  if (reader) reader.destroy();
  if (selected!==id) amount.value='';
  selected=id; chain=routes[id]; symbol=id==='pol-usdc'?'USDC':id==='pol-ath'?'ATH':'USDT';
  cfg=config?.[id]; reader=null; loaded=null; amount.disabled=false;
  accountChanged();
  for (const tab of tabs) {
    const active=tab.id===id;
    tab.setAttribute('aria-selected',String(active)); tab.tabIndex=active?0:-1;
  }
  el('asset-panel').setAttribute('aria-labelledby',id);
  el('network-name').textContent=(chain?.name || (id==='bnb-usdt'?'BNB':'Polygon PoS'))+' · '+symbol;
  for (const node of document.querySelectorAll('[data-unit]')) node.textContent=symbol;
  el('stable-form').hidden=!chain; el('ath-note').hidden=id!=='pol-ath';
  el('bnb-note').hidden=id!=='bnb-usdt';
  const legacySale=Boolean(cfg?.sale && cfg?.gsAGR);
  el('vesting').hidden=legacySale;
  el('quote-offer').hidden=legacySale;
  el('sale-price').hidden=!legacySale;
  el('sale-terms').hidden=!legacySale;
  el('quote-token').textContent=legacySale?'gsAGR':'gsATH';
  el('terms').hidden=true; el('quote').textContent='—'; action.disabled=true;
  if (updateUrl) {
    const url=new URL(location.href); url.searchParams.set('asset',id); history.replaceState(null,'',url);
  }
  if (!chain) { el('phase').textContent='준비 중'; return; }
  el('phase').textContent=config?'납입 계약 미연결':'계약 확인 중';
  action.textContent='납입 계약 미연결';
  status('납입 계약이 연결되면 이 화면에서 참여할 수 있습니다.');
  paint();
  if (cfg?.sale && cfg?.gsAGR) {
    reader=new ethers.JsonRpcProvider(chain.rpc);
    void refresh();
  }
}
for (const [index,tab] of tabs.entries()) {
  tab.onclick=()=>select(tab.id,true);
  tab.onkeydown=event=>{
    const next={ArrowRight:(index+1)%tabs.length,ArrowLeft:(index+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1}[event.key];
    if (next===undefined || busy) return;
    event.preventDefault();tabs[next].focus();select(tabs[next].id,true);
  };
}
window.addEventListener('aegora:account',accountChanged);
select(tabs.some(tab=>tab.id===pending)?pending:'bot-usdt');
connection.paint();
async function init() {
  const response=await fetch('/ilo-config.json',{cache:'no-store'});
  if (!response.ok) throw Error('모집 설정을 확인할 수 없습니다.');
  config=await response.json();
  select(selected);
}
init().catch(err=>{if (chain) {clear(err.message);el('phase').textContent='연결 확인 필요';}});
setInterval(()=>{if(reader && !busy && !document.hidden) void refresh();},30000);
