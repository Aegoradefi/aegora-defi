import {athGrossValue, readSale, phase, decision, inviteFrom, inviteLink, signInvite, pageSize} from './sale.mjs';

const el = id => document.getElementById(id);
const tabs = Array.from(document.querySelectorAll('.asset-tabs [role="tab"]'));
const routes = {'bot-usdt':AegoraChains.bot};
let selected, chain, symbol, config, cfg, reader, account, loaded;
let busy=false, serial=0, sessionVersion=0;
const entry = new URL(location.href);
const pending = entry.searchParams.get('asset');
const invitation = inviteFrom(entry);
const referrer = el('referrer');
const tieredReferralTerms = '납입액 기준 1~10대 추천수당은 순서대로 5%, 2%, 1%, 0.50%, 0.40%, 0.35%, 0.30%, 0.20%, 0.15%, 0.10%입니다. 등록된 상위 추천인이 정산 후 청구할 수 있습니다.';
const actualReceiptsTerms = '모집이 마감되거나 상한에 도달하면 실제 납입액으로 정산합니다. 최소 모집액과 별도 정산 기한은 없습니다.';
let childOffset = 0n, branchAccount = null, shareLink = '';
function activeInvite() { return invitation?.asset === selected; }
function selectedInvite() { return activeInvite() ? invitation : null; }
function hideReferralAccount() {
  el('registration').hidden = true;
  el('my-referrals').hidden = true;
  el('ref-note').textContent = '';
  el('invite-link').value = '';
}
function showReferralAccount(s) {
  const member = s.member;
  const joined = Boolean(member?.level);
  const ref = activeInvite() ? invitation.address : null;
  el('registration').hidden = !member || joined;
  referrer.value = ref || '';
  el('my-referrals').hidden = !joined;
  if (activeInvite() && !s.registry) el('ref-note').textContent = '이 모집 계약은 추천 가입을 지원하지 않습니다.';
  else if (joined && ref && ref !== member.referrer) el('ref-note').textContent = '이미 등록된 계보가 적용됩니다.';
  else if (member && !joined && !s.inviteValid) el('ref-note').textContent = '유효한 추천 링크가 필요합니다.';
  else el('ref-note').textContent = '';
  if (!joined) return;
  el('invite-link').value = shareLink;
  el('copy-invite').disabled = busy || !s.inviteOnly;
  el('share-info').hidden = !s.inviteOnly;
  const children = s.children;
  el('child-count').textContent = String(children.total);
  el('branch-address').textContent = s.branch;
  el('branch-up').disabled = busy || s.branchParent === ethers.ZeroAddress;
  el('branch-home').disabled = busy || s.branch === account;
  el('children').start = Number(childOffset) + 1;
  el('children').replaceChildren(...children.page.map(address => {
    const item = document.createElement('li');
    const open = document.createElement('button');
    open.type = 'button'; open.textContent = address; open.disabled = busy;
    open.onclick = () => browseBranch(address);
    item.append(open);
    return item;
  }));
  el('children-prev').disabled = busy || childOffset === 0n;
  el('children-next').disabled = busy || childOffset + pageSize >= children.total;
}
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
  const price = loaded?.regularOpen ? loaded.regularPrice : (loaded?.usdtPerLot ?? 24000000n);
  const lot = loaded?.regularOpen ? tokenScale : (loaded?.gsAgrPerLot ?? 4000000000n);
  const total = amount !== null && amount > 0n ? amount*lot/(1000n*price) : null;
  el('quote').textContent = formatAmount(total);
  const elapsed = el('vesting-days').value;
  const validDay = /^\d{1,3}$/.test(elapsed) && Number(elapsed) <= termDays;
  const values = total === null ? null : vestingAt(total,validDay ? Number(elapsed) : 0,linearDays,termDays);
  for (const key of ['immediate','daily','cliff','dailyUnlock','available','locked']) {
    const needsDay = ['dailyUnlock','available','locked'].includes(key);
    el('ilo-'+key).textContent = formatAmount(values && (!needsDay || validDay) ? values[key] : null);
  }
}
el('vesting-days').addEventListener('input',()=>{if(chain)updateIloQuote();});

function quantity() {
  const raw=amount.value.trim();
  const value=['fr','ru'].includes(document.documentElement.lang) ? raw.replace(',','.') : raw;
  return /^\d{1,18}(\.\d{1,6})?$/.test(value) ? ethers.parseUnits(value,6) : 0n;
}
function quotePolygon() {
  const input = el('ath-amount');
  const raw = input.value.trim();
  const comma = ['fr','ru'].includes(document.documentElement.lang);
  const normalized = comma ? raw.replace(',','.') : raw;
  const value = normalized.includes('.') ? normalized.replace(/0+$/,'').replace(/\.$/,'') : normalized;
  const parts = value.split('.');
  const valid = /^\d{1,24}(?:\.\d*)?$/.test(normalized) && (parts[1]?.length || 0) <= 6;
  const quantity = valid ? ethers.parseUnits(value,6) : 0n;
  const gross = selected === 'pol-ath' ? athGrossValue(quantity,6) : quantity;
  const invalid = raw !== '' && gross === 0n;
  input.setAttribute('aria-invalid',String(invalid));
  el('ath-error').hidden = !invalid;
  function show(id,units,decimals) {
    let result = gross ? ethers.formatUnits(units,decimals).replace(/\.0$/,'') : '—';
    el(id).textContent = comma ? result.replace('.',',') : result;
  }
  show('source-gross',gross,6);
  show('ath-quote',gross - gross/10n,6);
  show('source-ilo-agr',gross*1000000000n/6000000n,9);
  show('source-regular-agr',gross*1000000000n/12000000n,9);
}
el('ath-amount').addEventListener('input',quotePolygon);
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
  if (chain) updateIloQuote();
  const s=loaded, n=quantity();
  const unit=s && !s.directAgr?'gsAGR':'AGR';
  const price=s?.regularOpen?s.regularPrice:(s?.usdtPerLot ?? 24000000n);
  const lot=s?.regularOpen ? 1000000000n : (s?.gsAgrPerLot ?? (selected==='bot-usdt' ? 4000000000n : 1000000000n));
  const immediate = selected === 'bot-usdt' && (s ? s.immediate : !cfg?.sale);
  el('vesting').hidden=Boolean(immediate || s?.regularOpen);
  el('immediate-issue').hidden=!immediate;
  if (immediate) {
    const net = n - n / 10n;
    el('issued-usdr').textContent=n ? fmt(net,6) : '—';
    el('exit-reserve').textContent=n ? fmt(net - net * 70n / 100n,6) : '—';
    el('quote').textContent=n ? fmt(n*lot/price,9) : '—';
  }
  el('regular-price-info').hidden=!!s && (!s.directAgr || s.regularOpen);
  el('unit-price').textContent=fmt(price,6);
  el('lot-output').textContent=fmt(lot,9)+' '+unit+(immediate ? ' + '+fmt(price-price/10n,6)+' USDR' : '');
  el('output-symbol').textContent=unit;
  if (!s) return;
  const p=phase(s);
  showReferralAccount(s);
  el('referral-terms').hidden = !s.registry;
  el('settlement-terms').textContent = s.settleBy === 0n ? actualReceiptsTerms : '기존 계약의 납입 내역과 청구 가능 금액은 연결한 지갑에서 확인하세요.';
  el('referral-terms').textContent=s.referralRates ? tieredReferralTerms : s.directAgr?'정산이 완료되면 직접 추천인은 ILO 납입액의 10%를 납입 자산으로 수령할 수 있습니다.':'정산이 완료되면 직접 추천인은 납입액의 3%, 상위 추천인은 2%를 납입 자산으로 수령할 수 있습니다.';
  el('phase').textContent=p;
  amount.disabled=busy;
  el('quote').textContent=n ? fmt(n*lot/price,9) : '—';
  const rows=[['모집 기간',date(s.startsAt)+' ~ '+date(s.endsAt)],
    ...(s.settleBy ? [['정산 기한',date(s.settleBy)]] : []),
    s.SOFT_CAP === 0n ? ['모집액 / 상한',[s.totalRaised,s.HARD_CAP].map(v=>fmt(v,6)).join(' / ')+' '+symbol] :
    ['모집액 / 목표 / 상한',[s.totalRaised,s.SOFT_CAP,s.HARD_CAP].map(v=>fmt(v,6)).join(' / ')+' '+symbol],
    ['최소 참여 / 계정 상한',fmt(s.MIN_PER_CALL,6)+' / '+fmt(s.MAX_PER_ADDRESS,6)+' '+symbol],
    ['ILO 발행 기준',fmt(s.usdtPerLot,6)+' '+symbol+' = '+fmt(s.gsAgrPerLot,9)+' '+unit]];
  if (s.directAgr) rows.push(['일반 판매 가격',fmt(s.regularPrice,6)+' '+symbol+' / AGR']);
  if (account) rows.push(['참여 주소',account],['누적 참여액',fmt(s.contributed,6)+' '+symbol],
    ['보유 '+unit,fmt(s.directAgr?s.agrBalance:s.receipts,9)],...(s.immediate ? [['USDR',fmt(s.usdrBalance,6)]] : [['정산 후 청구할 '+unit,p==='납입금 청구 가능'?'0':fmt(s.credit,9)]]));
  if (s.inviteOnly) rows.push(['최상위 추천인',s.root]);
  if (s.member?.level) {
    rows.push(['계보 단계',String(s.member.level)],['직접 추천인',s.member.referrer===ethers.ZeroAddress?'—':s.member.referrer],
      ['상위 추천인',s.grandparent===ethers.ZeroAddress?'—':s.grandparent],
      [s.finalized?'수령 가능 수당':'정산 대기 수당',(p==='납입금 청구 가능'?'0':fmt(s.referralCredit,6))+' '+symbol]);
  }
  if (s.immediate) rows.push(['USDR',s.usdr]);
  rows.push(['ILO 계약',cfg.sale],[unit+' 계약',s.directAgr?s.assetAddress:cfg.gsAGR]); showTerms(rows);
  const [op,label]=account?decision(s,n):[null,'토큰포켓 연결 후 참여'];
  const needsNetwork = connection.address && !account;
  action.textContent = needsNetwork ? chain.name+' · '+ '참여 네트워크를 확인해 주세요.' : label;
  action.disabled = busy || (!!account && !op);
}
function clear(message) {
  loaded=null; hideReferralAccount(); action.disabled=true;amount.disabled=true;el('terms').hidden=true;
  el('quote').textContent='—'; el('phase').textContent='확인 중';action.textContent='계약 확인 중';status(message);
}
async function refresh(message) {
  if (!reader) return;
  const tag=++serial, who=account;
  clear('모집 상태를 확인하고 있습니다.');
  try {
    const s=await readSale(reader,cfg,chain,who,childOffset,branchAccount || who,selectedInvite());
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
    const s=await readSale(provider,cfg,chain,who,0n,who,selectedInvite());
    assertSession(who,tag);
    if (decision(s,n)[0]!==expected || s.spender!==loaded.spender || s.regularOpen!==loaded.regularOpen) throw Error('모집 상태 또는 승인 한도가 변경됐습니다. 다시 확인해 주세요.');
    const sale=s.sale.connect(signer), token=s.token.connect(signer);
    let method,args;
    if (expected==='join') {
      method=s.registry.connect(signer).join; args=[invitation.address,invitation.signature];
    } else if (expected==='approve' || expected==='reset') {
      method=token.approve; args=[s.spender,expected==='reset'?0n:n];
    } else if (expected==='buyRegular') {
      if (loaded.regularOrder!==s.regularOrder) throw Error('모집 상태 또는 승인 한도가 변경됐습니다. 다시 확인해 주세요.');
      method=sale.buyRegular; args=[s.regularOrder,n];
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
    result={join:'추천 계보 등록이 확인됐습니다.',claimReferral:'추천 수당 수령이 확인됐습니다.',approve:s.regularOpen?'승인이 완료됐습니다. AGR 구매를 눌러 주세요.':'승인이 완료됐습니다. ILO 참여하기를 눌러 참여를 확정하세요.',reset:'승인을 초기화했습니다.',
      buyRegular:s.immediate?'USDR와 AGR가 지갑에 지급됐습니다.':'AGR 구매가 완료됐습니다.',subscribe:s.immediate?'USDR와 AGR가 지갑에 지급됐습니다.':s.directAgr?'참여가 확인됐습니다. 정산 후 AGR를 수령하세요.':'참여가 확인됐습니다. 정산 후 참여한 계정으로 gsAGR를 청구하세요.',
      claimRewards:s.directAgr?'AGR 수령이 확인됐습니다.':'gsAGR 발행이 확인됐습니다.',
      refund:symbol+ ' ' + '납입금 수령이 확인됐습니다.'}[expected];
  } catch(err) { result=err.shortMessage || err.message; }
  finally { busy=false; for (const tab of tabs) tab.disabled=false; await refresh(tag===sessionVersion?result:undefined); }
};
amount.addEventListener('input',paint);
el('copy-invite').onclick=async()=>{
  if (busy || !loaded?.inviteOnly || !loaded.member?.level) return;
  const who=account, tag=sessionVersion, registry=loaded.registry;
  busy=true; paint();
  try {
    if (!shareLink) {
      const signer=await (await wallet()).getSigner(who);
      assertSession(who,tag);
      const signature=await signInvite(signer,chain.id,registry.target,who);
      assertSession(who,tag);
      if (!await registry.validInvite(who,signature)) throw Error('추천인 서명을 확인할 수 없습니다.');
      assertSession(who,tag);
      shareLink=inviteLink(location.href,selected,who,signature);
    }
    const field=el('invite-link'); field.value=shareLink;
    try {
      await navigator.clipboard.writeText(shareLink);
      if (tag===sessionVersion) el('ref-note').textContent='링크를 복사했습니다.';
    } catch {
      if (tag===sessionVersion) { field.select(); el('ref-note').textContent='초대 링크를 선택해 복사하세요.'; }
    }
  } catch(err) {
    if (tag===sessionVersion) status(err.shortMessage || err.message);
  } finally {
    busy=false;
    if (tag!==sessionVersion) await refresh();
    else {
      const feedback=el('ref-note').textContent;
      paint(); el('ref-note').textContent=feedback;
    }
  }
};
function movePage(step) {
  if (busy || !loaded?.member?.level) return;
  const next=childOffset+step;
  if (next<0n || next>=loaded.children.total) return;
  childOffset=next; void refresh();
}
function browseBranch(address) {
  if (busy || !loaded || !address || address === ethers.ZeroAddress) return;
  branchAccount = address;
  childOffset = 0n;
  void refresh();
}
el('branch-up').onclick=()=>browseBranch(loaded?.branchParent);
el('branch-home').onclick=()=>browseBranch(account);
el('children-prev').onclick=()=>movePage(-pageSize);
el('children-next').onclick=()=>movePage(pageSize);
function accountChanged() {
  account=chain && connection.chainId===chain.id ? connection.address : null;
  childOffset=0n; branchAccount=null; shareLink='';
  hideReferralAccount();
  referrer.value=activeInvite() ? invitation.address || '' : '';
  sessionVersion++; serial++;
  showTx(null);
  if (reader && !busy) void refresh();
}
function select(id, updateUrl=false) {
  if (busy || !tabs.some(tab=>tab.id===id)) return;
  if (reader) reader.destroy();
  if (selected!==id) { amount.value=''; el('ath-amount').value=''; }
  selected=id; chain=routes[id]; symbol=id==='pol-usdc'?'USDC':id==='pol-ath'?'ATH':'USDT';
  window.AegoraUSDR?.select(id,config?.[id]);
  cfg=config?.[id]; reader=null; loaded=null; amount.disabled=false;
  accountChanged();
  for (const tab of tabs) {
    const active=tab.id===id;
    tab.setAttribute('aria-selected',String(active)); tab.tabIndex=active?0:-1;
  }
  el('asset-panel').setAttribute('aria-labelledby',id);
  el('network-name').textContent=(chain?.name || (id==='bnb-usdt'?'BNB':'Polygon PoS'))+' · '+symbol;
  for (const node of document.querySelectorAll('[data-unit]')) node.textContent=symbol;
  el('stable-form').hidden=!chain; el('ath-note').hidden=!['pol-ath','pol-usdc','bnb-usdt'].includes(id);
  el('ath-valuation').hidden=id!=='pol-ath';
  el('polygon-unit').textContent=symbol;
  quotePolygon();
  window.AegoraPolygonOrder?.select(id,config);
  el('bnb-note').hidden=id!=='bnb-usdt';
  el('vesting').hidden=true; el('immediate-issue').hidden=true;
  el('terms').hidden=true; el('quote').textContent='—'; action.disabled=true;
  if (updateUrl) {
    const url=new URL(location.href); url.searchParams.set('asset',id);
    if (invitation) url.searchParams.set('refAsset',invitation.asset);
    history.replaceState(null,'',url);
  }
  el('referral-terms').hidden=false;
  el('referral-terms').textContent=tieredReferralTerms;
  el('settlement-terms').textContent=actualReceiptsTerms;
  if (!chain) { el('phase').textContent=config?.[id==='bnb-usdt'?'bnb-usdt':'pol-usdc']?.intake && !el('ath-note').hidden ? '주문 확인' : '준비 중'; return; }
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
