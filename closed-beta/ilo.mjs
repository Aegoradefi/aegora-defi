import {readSale, phase, decision} from './sale.mjs';

const el = id => document.getElementById(id);
const chain = AegoraChains.bot;
const amount = el('amount'), action = el('action'), connect = el('connect');
const fmt = (value,places) => new Intl.NumberFormat(document.documentElement.lang,{maximumFractionDigits:places}).format(ethers.formatUnits(value,places));
const date = value => new Date(Number(value)*1000).toLocaleString(document.documentElement.lang,{timeZone:'UTC',hourCycle:'h23'})+' UTC';
let cfg,reader,account,loaded,busy=false,serial=0,timer;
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
    el('quote').textContent=n ? fmt(n*2000000000n/12000000n,9) : '—';
    return;
  }
  const p=phase(s);
  el('phase').textContent=p;
  amount.disabled=busy;
  el('quote').textContent=n ? fmt(n*s.gsAgrPerLot/s.usdtPerLot,9) : '—';
  const rows=[['모집 기간',date(s.startsAt)+' ~ '+date(s.endsAt)],['정산 기한',date(s.settleBy)],
    ['모집액 / 목표 / 상한',[s.totalRaised,s.SOFT_CAP,s.HARD_CAP].map(v=>fmt(v,6)).join(' / ')+' USDT'],
    ['최소 참여 / 지갑 상한',fmt(s.MIN_PER_CALL,6)+' / '+fmt(s.MAX_PER_ADDRESS,6)+' USDT'],
    ['ILO 발행 기준',fmt(s.usdtPerLot,6)+' USDT = '+fmt(s.gsAgrPerLot,9)+' gsAGR']];
  if (account) rows.push(['참여 지갑',account],['누적 참여액',fmt(s.contributed,6)+' USDT'],
    ['보유 gsAGR',fmt(s.receipts,9)],['정산 후 청구할 gsAGR',p==='환불 가능'?'0':fmt(s.credit,9)]);
  rows.push(['ILO 계약',cfg.sale],['gsAGR 계약',cfg.gsAGR]); showTerms(rows);
  const [op,label]=account?decision(s,n):[null,'지갑 연결 후 참여'];
  connect.hidden=Boolean(account); connect.disabled=busy;
  action.textContent=label; action.disabled=busy || !op;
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
    loaded=s; paint();status(message || (who?'현재 지갑의 참여 내역입니다.':'참여하려면 BOT 메인넷 지갑을 연결하세요.'));
  } catch (err) {
    if (tag===serial) { clear(err.shortMessage || err.message); el('phase').textContent='연결 확인 필요'; }
  }
}
async function wallet() {
  const injected=window.ethereum;
  if (!injected) throw Error('TokenPocket 등 EVM 지갑의 DApp 브라우저에서 열어 주세요.');
  if (BigInt(await injected.request({method:'eth_chainId'}))!==chain.id) throw Error('지갑에서 BOT 메인넷을 선택해 주세요.');
  return new ethers.BrowserProvider(injected,undefined,{cacheTimeout:-1});
}
connect.onclick=async()=>{
  if (busy) return;
  busy=true;connect.disabled=true;
  try {
    const provider=await wallet();
    const addresses=await provider.send('eth_requestAccounts',[]);
    account=ethers.getAddress(addresses[0]);
    await refresh();
  } catch(err) { status(err.shortMessage || err.message); }
  finally { busy=false;connect.disabled=false; paint(); }
};
function assertSession(who,tag) {
  if (account!==who || tag!==serial) throw Error('지갑 상태가 변경됐습니다. 다시 확인해 주세요.');
}
action.onclick=async()=>{
  if (busy || !account || !loaded) return;
  const who=account, tag=serial, n=quantity();
  const expected=decision(loaded,n)[0];
  if (!expected) return;
  busy=true; paint();showTx(null);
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
        ethers.getAddress((await provider.send('eth_accounts',[]))[0])!==who) throw Error('지갑 연결을 다시 확인해 주세요.');
    assertSession(who,tag);
    const tx=await method(...args,{chainId:chain.id}); showTx(tx.hash);status('거래 확인을 기다리고 있습니다.');
    const receipt=await tx.wait();
    if (receipt.status!==1) throw Error('거래가 완료되지 않았습니다.');
    result={approve:'승인이 완료됐습니다. ILO 참여하기를 눌러 참여를 확정하세요.',reset:'승인을 초기화했습니다.',
      subscribe:'참여가 확인됐습니다. 정산 후 이 지갑에서 gsAGR를 청구하세요.',claimRewards:'gsAGR 발행이 확인됐습니다.',
      refund:'USDT 환불이 확인됐습니다.'}[expected];
  } catch(err) { result=err.shortMessage || err.message; }
  finally { busy=false; await refresh(account===who?result:undefined); }
};
amount.addEventListener('input',paint);
function disconnect() {
  account=null; serial++;showTx(null);connect.hidden=false;refresh();
}
async function init() {
  const response=await fetch('/ilo-config.json',{cache:'no-store'});
  if (!response.ok) throw Error('모집 설정을 확인할 수 없습니다.');
  cfg=await response.json();
  if (cfg.sale===null && cfg.gsAGR===null) return;
  cfg={sale:ethers.getAddress(cfg.sale),gsAGR:ethers.getAddress(cfg.gsAGR)};
  reader=new ethers.JsonRpcProvider(chain.rpc);
  window.ethereum?.on?.('accountsChanged',disconnect);
  window.ethereum?.on?.('chainChanged',disconnect);
  await refresh();
  timer=setInterval(()=>{if(!busy && !document.hidden) refresh();},30000);
  window.addEventListener('pagehide',()=>clearInterval(timer),{once:true});
}
init().catch(err=>{clear(err.message);el('phase').textContent='연결 확인 필요';});
