import {readSale, phase, decision, inviteFrom} from './sale.mjs?v=bot-deposit-hold-1';

const el = id => document.getElementById(id);
const tabs = Array.from(document.querySelectorAll('.asset-tabs [role="tab"]'));
const routes = {'bot-usdt':AegoraChains.bot};
let selected, chain, symbol, config, cfg, reader, account, loaded;
let busy=false, serial=0, sessionVersion=0;
const submittedRecords=new Map();
const submittedMessage='거래가 전송됐지만 완료 상태를 확인하지 못했습니다. 다시 전송하지 말고 거래 내역에서 확인해 주세요.';
const uncertainMessage='거래 전송 여부가 미확정입니다. 다시 전송하지 말고 지갑 승인창과 거래 내역을 확인해 주세요.';
const entry = new URL(location.href);
const pending = entry.searchParams.get('asset');
const invitation = inviteFrom(entry);
const referrer = el('referrer');
const tieredReferralTerms = '납입액 기준 1~10대 추천수당은 순서대로 5%, 2%, 1%, 0.50%, 0.40%, 0.35%, 0.30%, 0.20%, 0.15%, 0.10%입니다. 등록된 상위 추천인이 정산 후 청구할 수 있습니다.';
const actualReceiptsTerms = '모집이 마감되거나 상한에 도달하면 실제 납입액으로 정산합니다. 최소 모집액과 별도 정산 기한은 없습니다.';
function activeInvite() { return invitation?.asset === selected; }
function selectedInvite() { return activeInvite() ? invitation : null; }
function hideReferralAccount() {
  el('registration').hidden = true;
  el('ref-note').textContent = '';
}
function showReferralAccount(s) {
  const member = s.member;
  const joined = Boolean(member?.level);
  const ref = activeInvite() ? invitation.address : null;
  el('registration').hidden = !member || joined;
  referrer.value = ref || '';
  if (activeInvite() && !s.registry) el('ref-note').textContent = '이 모집 계약은 추천 가입을 지원하지 않습니다.';
  else if (joined && ref && ref !== member.referrer) el('ref-note').textContent = '이미 등록된 계보가 적용됩니다.';
  else if (member && !joined && !s.inviteValid) el('ref-note').textContent = '유효한 추천 링크가 필요합니다.';
  else el('ref-note').textContent = '';
}
const amount = el('amount'), action = el('action');
const fmt = (value,places) => new Intl.NumberFormat(document.documentElement.lang,{maximumFractionDigits:places}).format(ethers.formatUnits(value,places));
const connection=window.AegoraAccount;

const tokenScale = 1000000000n;
const dayMs = 86400000;

// Manual participation amounts use whole tokens; derived allocations retain smallest units.
function wholeAmount(input,maxDigits) {
  const value=input.trim();
  return /^\d+$/.test(value) && value.length<=maxDigits ? BigInt(value)*1000000n : 0n;
}
function showAmountError(input,errorId,units) {
  const invalid=input.value.trim()!=='' && units===0n;
  input.setAttribute('aria-invalid',String(invalid));
  el(errorId).hidden=!invalid;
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
  const amount = quantity();
  const price = loaded?.regularOpen ? loaded.regularPrice : (loaded?.usdtPerLot ?? 24000000n);
  const lot = loaded?.regularOpen ? tokenScale : (loaded?.gsAgrPerLot ?? 4000000000n);
  const total = amount > 0n ? amount*lot/price : null;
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
  return wholeAmount(amount.value,18);
}
function quotePolygon() {
  const input = el('source-amount');
  const comma = ['fr','ru'].includes(document.documentElement.lang);
  const gross = wholeAmount(input.value,24);
  showAmountError(input,'source-error',gross);
  function show(id,units,decimals) {
    let result = gross ? ethers.formatUnits(units,decimals).replace(/\.0$/,'') : '—';
    el(id).textContent = comma ? result.replace('.',',') : result;
  }
  show('source-gross',gross,6);
  show('source-quote',selected==='pol-usdc' ? gross : gross - gross/10n,6);
}
el('source-amount').addEventListener('input',quotePolygon);
function status(message) { el('status').textContent=message; }
function showTx(hash) {
  const link=el('tx'); link.hidden=!hash;
  if (hash) link.href=chain.explorer+'/tx/'+hash;
}
// Scope the recovery record to the authenticated wallet, chain and legacy sale.
function submittedKey(who=account,network=chain,sale=cfg?.sale) {
  return who && network && sale ? 'aegora.ilo.submitted.v1.'+network.id+'.'+who.toLowerCase()+'.'+sale.toLowerCase() : null;
}
function validHash(hash) { return ethers.isHexString(hash,32) && hash.toLowerCase()!==ethers.ZeroHash; }
function recordId(record) {
  if(!record)return null;
  if(validHash(record.hash))return record.hash.toLowerCase();
  if(!record.hash && ethers.isHexString(record.attempt,16))return record.attempt;
  return null;
}
function sameRecord(left,right) { return !!recordId(left) && recordId(left)===recordId(right); }
// The hash upgrades only its own request marker, never another tab's request.
function upgradesAttempt(candidate,marker) {
  return validHash(candidate?.hash) && validRecord(marker) && !marker.hash &&
    ethers.isHexString(candidate.attempt,16) && candidate.attempt===marker.attempt;
}
function matchesForClear(saved,record) { return sameRecord(saved,record) || upgradesAttempt(record,saved); }
function pendingMessage(record) { return record?.hash ? submittedMessage : uncertainMessage; }
function validRecord(record) { return !!recordId(record); }
function walletRejected(error) {
  const details=[error,error?.info?.error,error?.error,error?.data?.originalError].filter(Boolean);
  if(details.some(item=>item.receipt || validHash(item.hash) || validHash(item.transactionHash) ||
      validHash(item.transaction?.hash) || item.name==='TimeoutError' || item.name==='AbortError'))return false;
  const codes=details.map(item=>item.code).filter(code=>code!=null && code!=='UNKNOWN_ERROR').map(String);
  return codes.length>0 && codes.every(code=>code==='4001' || code==='ACTION_REJECTED');
}
function submittedRecord(key=submittedKey()) {
  if(!key)return null;
  let record=null;
  for(const name of ['localStorage','sessionStorage']){
    try{
      const saved=JSON.parse(globalThis[name].getItem(key));
      if(validRecord(saved) && (!record || upgradesAttempt(saved,record)))record=saved;
    }catch{}
  }
  const memory=submittedRecords.get(key);
  // A failed storage write can leave a readable but older attempt marker behind.
  // Keep the returned hash in memory (or the other store) for that exact attempt.
  if(!record || upgradesAttempt(memory,record))record=memory || null;
  if(record)submittedRecords.set(key,record);
  return record;
}
function saveSubmitted(key,record) {
  submittedRecords.set(key,record);
  for(const name of ['localStorage','sessionStorage'])
    try{globalThis[name].setItem(key,JSON.stringify(record));}catch{}
  return record;
}
function rememberAttempt(key) {
  // Record the request before calling the wallet. No hash is not proof of rejection.
  return saveSubmitted(key,{attempt:ethers.hexlify(ethers.randomBytes(16))});
}
function rememberSubmitted(key,tx,attempt) {
  const record={hash:tx.hash.toLowerCase(),attempt:attempt.attempt};
  if(Number.isSafeInteger(tx.nonce) && tx.nonce>=0)record.nonce=tx.nonce;
  const current=submittedRecord(key);
  if(!current || sameRecord(current,attempt))saveSubmitted(key,record);
  return record;
}
function forgetSubmitted(key,record) {
  // Never delete a different transaction/request, including one recorded by another tab.
  if(!record)return;
  if(matchesForClear(submittedRecords.get(key),record))submittedRecords.delete(key);
  for(const name of ['localStorage','sessionStorage']){
    try{
      const storage=globalThis[name], saved=JSON.parse(storage.getItem(key));
      if(matchesForClear(saved,record))storage.removeItem(key);
    }catch{}
  }
}
function confirmedStatus(receipt) {
  return receipt?.status===1 || receipt?.status===1n ? 1 :
    receipt?.status===0 || receipt?.status===0n ? 0 : null;
}
function paintSubmitted(record=submittedRecord()) {
  if(!record)return false;
  showTx(record.hash);action.textContent=record.hash?'거래 상태 확인':'거래 전송 여부 확인';action.disabled=busy || !reader;
  amount.disabled=true;
  return true;
}
function paint() {
  if (chain) updateIloQuote();
  const s=loaded, n=quantity();
  showAmountError(amount,'amount-error',n);
  const unit=s && !s.directAgr?'gsAGR':'AGR';
  const price=s?.regularOpen?s.regularPrice:(s?.usdtPerLot ?? 24000000n);
  const lot=s?.regularOpen ? 1000000000n : (s?.gsAgrPerLot ?? (selected==='bot-usdt' ? 4000000000n : 1000000000n));
  const immediate = selected === 'bot-usdt' && (s ? s.immediate : !cfg?.sale);
  el('vesting').hidden=Boolean(immediate || s?.regularOpen);
  el('immediate-issue').hidden=!immediate;
  if (immediate) {
    const net = n - n / 10n;
    const grossOutput = el('bot-gross');
    if (grossOutput) grossOutput.textContent = n ? fmt(n,6) : '—';
    el('issued-usdr').textContent=n ? fmt(net,6) : '—';
    el('exit-reserve').textContent=n ? fmt(net - net * 70n / 100n,6) : '—';
    el('quote').textContent=n ? fmt(n*lot/price,9) : '—';
  }
  el('regular-price-info').hidden=!!s && (!s.directAgr || s.regularOpen);
  el('unit-price').textContent=fmt(price,6);
  el('lot-output').textContent=fmt(lot,9)+' '+unit+(immediate ? ' + '+fmt(price-price/10n,6)+' USDR' : '');
  el('output-symbol').textContent=unit;
  if (!s) {paintSubmitted();return;}
  const p=phase(s);
  showReferralAccount(s);
  el('referral-terms').hidden = !s.registry;
  el('settlement-terms').textContent = s.settleBy === 0n ? actualReceiptsTerms : '기존 계약의 납입 내역과 청구 가능 금액은 연결한 지갑에서 확인하세요.';
  el('referral-terms').textContent=s.referralRates ? tieredReferralTerms : s.directAgr?'정산이 완료되면 직접 추천인은 ILO 납입액의 10%를 납입 자산으로 수령할 수 있습니다.':'정산이 완료되면 직접 추천인은 납입액의 3%, 상위 추천인은 2%를 납입 자산으로 수령할 수 있습니다.';
  el('phase').textContent=s.depositPaused && (p==='모집 중' || s.regularOpen) ? 'BOT 신규 납입 일시 중단' : p;
  amount.disabled=busy || s.depositPaused;
  el('quote').textContent=n ? fmt(n*lot/price,9) : '—';
  const [op,label]=account?decision(s,n):[null,s.depositPaused?'지갑 연결':'토큰포켓 연결 후 참여'];
  const needsNetwork = connection.address && !account;
  action.textContent = needsNetwork ? chain.name+' · '+ '참여 네트워크를 확인해 주세요.' : label;
  action.disabled = busy || (!!account && !op);
  paintSubmitted();
}
function clear(message) {
  loaded=null; hideReferralAccount(); action.disabled=true;amount.disabled=true;
  el('quote').textContent='—'; el('phase').textContent='확인 중';action.textContent='계약 확인 중';status(message);
}
function submittedStatus(message,messageRecord,record) {
  return message && sameRecord(messageRecord,record) ? message : pendingMessage(record);
}
async function refresh(message,messageRecord) {
  if (!reader) return;
  const tag=++serial, who=account;
  clear('모집 상태를 확인하고 있습니다.');
  try {
    const s=await readSale(reader,cfg,chain,who,0n,null,selectedInvite());
    if (tag!==serial) return;
    loaded=s; paint();
    const record=submittedRecord();
    status(record?submittedStatus(message,messageRecord,record):message || (who?'':chain.name+' · '+ '지갑 연결'));
  } catch (err) {
    if (tag===serial) {
      clear(err.shortMessage || err.message); el('phase').textContent='연결 확인 필요';
      const record=submittedRecord();
      if(paintSubmitted(record))status(submittedStatus(message,messageRecord,record));
      else if(message)status(message+' · '+(err.shortMessage || err.message));
    }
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
async function checkSubmitted(record,key) {
  const tag=sessionVersion, who=account, network=chain, provider=reader;
  busy=true;serial++;paintSubmitted(record);status('거래 상태를 확인하고 있습니다.');
  for(const tab of tabs)tab.disabled=true;
  let result;
  try{
    if((await provider.getNetwork()).chainId!==network.id)throw Error('참여 네트워크를 확인해 주세요.');
    if(!record.hash){
      if(tag!==sessionVersion || !sameRecord(submittedRecord(key),record))return;
      // Without a hash we cannot infer a transaction result from an RPC timeout or balance.
      // Ask for an explicit wallet-side check, never submit from this recovery action.
      if(!window.confirm('지갑에 이 요청의 대기 중인 승인이나 미확정 거래가 없고, 미전송 또는 확정·실패·취소 상태임을 확인했습니까? 확인하기 전에는 다시 전송하지 마세요.')){
        result=uncertainMessage;return;
      }
      if(tag!==sessionVersion || !sameRecord(submittedRecord(key),record))return;
      forgetSubmitted(key,record);
      result='지갑 내역 확인 응답을 받았습니다. 현재 모집 상태와 잔액을 다시 확인하세요.';
      return;
    }
    const receipt=await provider.getTransactionReceipt(record.hash), state=confirmedStatus(receipt);
    if(state!==null){
      forgetSubmitted(key,record);
      result=state===1?'거래 완료':'거래가 완료되지 않았습니다.';
    }else if(!receipt && Number.isSafeInteger(record.nonce) && record.nonce>=0 &&
        BigInt(await provider.getTransactionCount(who,'latest'))>BigInt(record.nonce)){
      forgetSubmitted(key,record);
      if(tag===sessionVersion)showTx(null);
      result='원래 거래 또는 대체·취소 거래가 확정됐습니다. 지갑 거래 내역과 현재 잔액을 확인하세요.';
    }else result='거래가 아직 확정되지 않았습니다. 다시 서명하지 말고 거래 상태를 확인하세요.';
  }catch{
    result=record.hash?'거래 상태 확인이 지연되고 있습니다. 다시 서명하지 말고 잠시 후 확인하세요.':uncertainMessage;
  }finally{
    busy=false;for(const tab of tabs)tab.disabled=false;
    await refresh(tag===sessionVersion?result:undefined,record);
  }
}
action.onclick=async()=>{
  if (busy || !chain) return;
  const key=submittedKey(), record=submittedRecord(key);
  if(record){if(reader)await checkSubmitted(record,key);return;}
  if (!loaded) return;
  if (!connection.address) { await connection.connect(); return; }
  if (!account) {
    const target=chain, version=sessionVersion;
    try { await connection.switchNetwork(target.id); }
    catch (err) {
      // The wallet may return after another asset or session has been selected.
      if (chain===target && version===sessionVersion) {
        status(Number(err?.code)===4001 || err?.code==='ACTION_REJECTED'
          ? '지갑에서 네트워크 전환을 취소했습니다. 다시 시도해 주세요.'
          : target.name+' · '+'참여 네트워크를 확인해 주세요.');
      }
    }
    return;
  }
  const who=account, tag=sessionVersion, n=quantity();
  const expected=decision(loaded,n)[0];
  if (!expected) return;
  busy=true; serial++; paint(); showTx(null);
  for (const tab of tabs) tab.disabled=true;
  let result, submitted=null;
  try {
    const provider=await wallet(), signer=await provider.getSigner(who);
    const s=await readSale(provider,cfg,chain,who,0n,null,selectedInvite());
    assertSession(who,tag);
    if (decision(s,n)[0]!==expected || s.spender!==loaded.spender || s.regularOpen!==loaded.regularOpen) throw Error('모집 상태 또는 승인 한도가 변경됐습니다. 다시 확인해 주세요.');
    const sale=s.sale.connect(signer), token=s.token.connect(signer);
    let method,args;
    if (expected==='join') {
      // Legacy signed ILO links must pass the same parent check as /membership/.
      const quote=await fetch('/api/referrals/join-cost',{method:'POST',credentials:'same-origin',cache:'no-store',
        headers:{'Content-Type':'application/json'},body:JSON.stringify({who,chainId:Number(chain.id),registry:s.registry.target,
          kind:invitation.address===s.root?'default':'issued',ref:invitation.address,inviteHash:ethers.keccak256(invitation.signature)})});
      assertSession(who,tag);
      if(!quote.ok)throw Error('가입 화면에서 기존 추천인과 네트워크를 확인해 주세요.');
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
    if(submittedRecord(key))throw Error(pendingMessage(submittedRecord(key)));
    if(!window.AegoraGasFees.consent())return;
    assertSession(who,tag);
    if(submittedRecord(key))throw Error(pendingMessage(submittedRecord(key)));
    submitted=rememberAttempt(key);
    let tx;
    try { tx=await method(...args,{chainId:chain.id}); }
    catch(err){
      if(walletRejected(err)){
        forgetSubmitted(key,submitted);
        throw Error('지갑에서 요청을 취소했습니다. 거래는 전송되지 않았습니다.');
      }
      throw Error(uncertainMessage);
    }
    if(!validHash(tx?.hash))throw Error(uncertainMessage);
    submitted=rememberSubmitted(key,tx,submitted);
    window.AegoraGasFees.track(tx.hash,who,chain.id);
    if (tag===sessionVersion) {showTx(tx.hash);status('거래 확인을 기다리고 있습니다.');}
    let receipt;
    try { receipt=await tx.wait(); }
    catch (err) {
      const state=confirmedStatus(err?.receipt);
      if(state===0){forgetSubmitted(key,submitted);throw Error('거래가 완료되지 않았습니다.');}
      if(err?.code==='TRANSACTION_REPLACED' && state===1){
        forgetSubmitted(key,submitted);
        const replacement=err.replacement?.hash || err.receipt.hash || err.receipt.transactionHash;
        if(tag===sessionVersion && ethers.isHexString(replacement,32))showTx(replacement);
        result='원래 거래 또는 대체·취소 거래가 확정됐습니다. 지갑 거래 내역과 현재 잔액을 확인하세요.';
        return;
      }
      throw Error(submittedMessage);
    }
    const state=confirmedStatus(receipt);
    if(state===null)throw Error(submittedMessage);
    forgetSubmitted(key,submitted);
    if(state===0)throw Error('거래가 완료되지 않았습니다.');
    result={join:'추천 계보 등록이 확인됐습니다.',claimReferral:'추천 수당 수령이 확인됐습니다.',approve:s.regularOpen?'승인이 완료됐습니다. AGR 구매를 눌러 주세요.':'승인이 완료됐습니다. ILO 참여하기를 눌러 참여를 확정하세요.',reset:'승인을 초기화했습니다.',
      buyRegular:s.immediate?'USDR와 AGR가 지갑에 지급됐습니다.':'AGR 구매가 완료됐습니다.',subscribe:s.immediate?'USDR와 AGR가 지갑에 지급됐습니다.':s.directAgr?'참여가 확인됐습니다. 정산 후 AGR를 수령하세요.':'참여가 확인됐습니다. 정산 후 참여한 계정으로 gsAGR를 청구하세요.',
      claimRewards:s.directAgr?'AGR 수령이 확인됐습니다.':'gsAGR 발행이 확인됐습니다.',
      refund:symbol+ ' ' + '납입금 수령이 확인됐습니다.'}[expected];
  } catch(err) { result=submitted && sameRecord(submittedRecord(key),submitted) ? pendingMessage(submitted) : err.shortMessage || err.message; }
  finally { busy=false; for (const tab of tabs) tab.disabled=false; await refresh(tag===sessionVersion?result:undefined,submitted); }
};
amount.addEventListener('input',paint);
function accountChanged() {
  account=chain && connection.chainId===chain.id ? connection.address : null;
  hideReferralAccount();
  referrer.value=activeInvite() ? invitation.address || '' : '';
  sessionVersion++; serial++;
  showTx(null);
  if (reader && !busy) void refresh();
}
function select(id, updateUrl=false) {
  if (busy || !tabs.some(tab=>tab.id===id)) return;
  if (reader) reader.destroy();
  if (selected!==id) { amount.value=''; el('source-amount').value=''; }
  selected=id; chain=routes[id]; symbol=id==='pol-usdc'?'USDC':'USDT';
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
  el('stable-form').hidden=!chain; el('source-note').hidden=!['pol-usdc','bnb-usdt'].includes(id);
  el('bot-payment-note').hidden=id!=='bot-usdt';
  el('pol-asset-note').hidden=id!=='pol-usdc';
  el('polygon-unit').textContent=symbol;
  quotePolygon();
  el('bnb-note').hidden=id!=='bnb-usdt';
  el('vesting').hidden=true; el('immediate-issue').hidden=true;
   el('quote').textContent='—'; action.disabled=true;
  if (updateUrl) {
    const url=new URL(location.href); url.searchParams.set('asset',id);
    if (invitation) url.searchParams.set('refAsset',invitation.asset);
    history.replaceState(null,'',url);
  }
  el('referral-terms').hidden=false;
  el('referral-terms').textContent=tieredReferralTerms;
  el('settlement-terms').textContent=actualReceiptsTerms;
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
const connectedChain=String(connection.chainId ?? document.documentElement.dataset?.chain ?? '');
const preferredAsset=invitation?.asset || (connectedChain==='677'?'bot-usdt':connectedChain==='56'?'bnb-usdt':'pol-usdc');
select([pending,preferredAsset].find(id=>tabs.some(tab=>tab.id===id)) || 'pol-usdc');
connection.paint();
async function init() {
  const response=await fetch('/ilo-config.json',{cache:'no-store'});
  if (!response.ok) throw Error('모집 설정을 확인할 수 없습니다.');
  config=await response.json();
  select(selected);
}
init().catch(err=>{if (chain) {clear(err.message);el('phase').textContent='연결 확인 필요';}});
setInterval(()=>{if(reader && !busy && !document.hidden) void refresh();},30000);
