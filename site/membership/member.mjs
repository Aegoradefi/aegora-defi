import {readMembershipStatus} from './status.mjs?v=status-recovery-1';
import {refreshGas,setGasInvite,openGasSignup} from './gas.mjs?v=fee-outcome-1';
const el=id=>document.getElementById(id);
const memberRefresh=el('member-refresh');
const lineageErrors={
  gas_parent_conflict:'가입비 대행 주문의 추천인이 다릅니다. 기존 주문을 먼저 확인해 주세요.',
  parent_missing:'기존 추천인이 이 네트워크에 먼저 등록해야 합니다.',
  lineage_conflict:'두 네트워크의 추천 관계가 다릅니다. 등록을 중단하고 기존 추천인을 확인해 주세요.',
  already_registered:'이미 등록한 지갑입니다. 가입 상태를 다시 확인해 주세요.',
  parent_pending:'다른 추천인으로 가입을 검토 중입니다. 기존 거래를 확인하고 2분 후 다시 시도해 주세요.',
  wrong_account:'지갑이 바뀌었습니다. 현재 지갑을 다시 연결해 주세요.'
};
const inviteUnavailable=()=>Object.assign(Error('추천인 확인이 지연되고 있습니다.'),{code:'INVITE_UNAVAILABLE'});
const api=async(path,data,signal=AbortSignal.timeout(30000))=>{
  const tag=version;
  let res,result;
  if(path==='status'){
    const owner=account.address,id=account.chainId;
    const active=()=>tag===version && owner===account.address && id===account.chainId;
    ({response:res,data:result}=await readMembershipStatus(fetch,active,signal));
    if(!active())throw Error(lineageErrors.wrong_account);
    if(res.ok && typeof result?.joined!=='boolean')throw Error('회원 정보를 다시 확인해 주세요.');
  }else{
    const options={credentials:'same-origin',cache:'no-store',signal};
    if(data)Object.assign(options,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
    try{
      res=await fetch('/api/referrals/'+path,options);
      result=await res.json();
    }catch(error){
      if(!path.startsWith('resolve?') || (res && res.status<500))throw error;
      throw inviteUnavailable();
    }
    if(path.startsWith('resolve?') && res.status>=500)throw inviteUnavailable();
  }
  if(res.status===401 || (res.ok && (path==='status'||path==='lineage') && (result.address!==account.address || (result.chainId && BigInt(result.chainId)!==account.chainId)))){
    const message='지갑 연결이 만료됐습니다. 지갑을 다시 연결해 주세요.';
    if(tag===version){
      account.forgetConnection();
      el('notice').textContent=message;
    }
    throw Error(message);
  }
  if(path==='join-cost' && res.status===503 && result?.error==='verification_unavailable')
    throw Object.assign(Error('가입 가스비를 확인하지 못해 거래는 전송되지 않았습니다. 잠시 후 다시 시도해 주세요.'),{code:'QUOTE_UNAVAILABLE'});
  if(!res.ok)throw Error(({...lineageErrors,polygon_unconfigured:'Polygon 가입 계약 연결을 준비하고 있습니다. 기존 회원은 가입한 주소로 접속할 수 있습니다.',wrong_network:'선택한 가입 네트워크를 확인한 뒤 다시 연결해 주세요.',ineligible_invite:'이미 가입된 지갑이거나 유효하지 않은 추천 서명입니다. 페이지에서 가입 상태와 추천인을 다시 확인해 주세요.',root_setup:'기본 추천인의 초대 서명이 아직 등록되지 않았습니다. 기본 추천인 지갑으로 1회 등록하거나 발급받은 추천 링크를 열어 주세요.',unissued:'발급된 추천 링크가 아닙니다.',invalid_ref:'추천 코드 형식을 확인하세요.',lock_required:'현재 스테이킹한 sAGR이 있어야 추천 링크를 발급할 수 있습니다.',verification_unavailable:'회원 기록 확인이 지연되고 있습니다. 잠시 후 다시 시도하세요.'})[result?.error] || '추천 권한을 확인하지 못했습니다.');
  return result;
};
const params=new URL(location.href).searchParams;
const language=['ko','zh','ja','fr','ru'].includes(params.get('lang'))?params.get('lang'):null;
const oneTouchDashboard=()=>{
  const next=new URL('/dashboard/',location.origin);
  if(language)next.searchParams.set('lang',language);
  next.hash='one-touch';
  return next.pathname+next.search+next.hash;
};
let dest;
try{dest=new URL(params.get('next') || '/dashboard/',location.origin);}catch{dest=new URL('/dashboard/',location.origin);}
const local=dest.origin===location.origin && /^\/(?:$|(?:index\.html|dashboard|ilo|ko|zh|ru|fr|ja|settlement|rwa-launch)(?:\/|$))/.test(dest.pathname);
if(!params.get('next') && ['ko','zh','ja','fr','ru'].includes(params.get('lang')))dest.searchParams.set('lang',params.get('lang'));
if(local && !dest.hash && location.hash)dest.hash=location.hash;
el('enter').href=local?dest.href:'/dashboard/';
el('enter').onclick=event=>{
  if(event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)return;
  event.preventDefault();
  location.replace(el('enter').href);
};
const polHandoff=params.get('from')==='one-touch' && params.get('chain')==='137';
if(polHandoff && !params.has('next')){
  el('enter').href=oneTouchDashboard();
  el('enter').textContent='원터치로 계속하기';
}
const refs=[...params.getAll('ref'),...params.getAll('recommId')];
const sigs=params.getAll('sig');
const account=window.AegoraAccount;
const networkNames=new Map([[677n,'BOT'],[56n,'BNB'],[137n,'POL']]);
const requestedAsset=(local && dest.searchParams.get('asset')) || params.get('asset');
const requestedChain=params.get('chain') || (local && dest.searchParams.get('chain'));
const chainByAsset=new Map([['pol-usdc',137n],['bot-usdt',677n],['bnb-usdt',56n]]);
const linkedChain=[...networkNames.keys()].find(id=>String(id)===requestedChain);
let chosen=linkedChain ?? chainByAsset.get(requestedAsset) ?? (refs.length ? 677n : 137n);
const bnbTarget=params.get('target')==='137'?137:677;
const destination=id=>id===56n?bnbTarget:id===137n?137:677;
for(const [id,name] of [[677,'target-bot'],[137,'target-pol']]){
  el(name).disabled=id===bnbTarget;
  el(name).onclick=()=>{
    if(busy || switching || id===bnbTarget)return;
    const url=new URL(location.href);
    url.searchParams.set('chain','56');
    url.searchParams.set('target',String(id));
    location.assign(url.href);
  };
}
const direct=id=>id===677n || id===137n;
const joinABI=new ethers.Interface(['function join(address,bytes)']);
let version=0, busy=false, switching=false, state, invite, inviteKind;
const pending=new Map();
const uncertain=new Set();
let defaultReceipt=null;
const joinStatus=message=>{el('join-status').textContent=message;};
// Keep the deployed hash key stable so an already submitted join survives this update.
const storageKey=(kind,who,id)=>kind==='hash'?'aegora.membership.'+id+'.'+who:'aegora.membership.'+kind+'.'+id+'.'+who;
// TokenPocket can close the tab while the wallet is showing its approval sheet.
// Retain existing per-tab keys and survive a fresh tab on the same device.
function readMarker(key){
  try{const value=localStorage.getItem(key);if(value)return value;}catch{}
  try{return sessionStorage.getItem(key);}catch{return null;}
}
function writeMarker(key,value){
  let stored=false;
  for(const storage of ['localStorage','sessionStorage']){
    try{
      const target=globalThis[storage];
      if(value)target.setItem(key,value);else target.removeItem(key);
      if(target.getItem(key)===value)stored=true;
    }catch{}
  }
  return stored;
}
function pendingHash(who,id){
  if(!who || !direct(id))return null;
  const key=storageKey('hash',who,id);
  return pending.get(key)||readMarker(key);
}
function saveHash(who,id,hash){
  if(!direct(id))return;
  const key=storageKey('hash',who,id);
  if(hash)pending.set(key,hash);else pending.delete(key);
  return writeMarker(key,hash);
}
function uncertainSubmit(who,id){
  if(!who || !direct(id))return false;
  const key=storageKey('uncertain',who,id);
  return uncertain.has(key) || readMarker(key)==='1';
}
function saveUncertain(who,id,value){
  if(!direct(id))return;
  const key=storageKey('uncertain',who,id);
  if(value)uncertain.add(key);else uncertain.delete(key);
  return writeMarker(key,value?'1':null);
}
function walletMessage(error){
  const nested=error?.info?.error || error?.error || error?.data?.originalError;
  const code=Number(nested?.code ?? error?.code);
  const message=nested?.message || error?.reason || error?.message;
  if(code===4001 || error?.code==='ACTION_REJECTED')return '지갑에서 요청을 취소했습니다.';
  if(code===-32002)return 'TokenPocket에 대기 중인 요청이 있습니다. 지갑에서 기존 승인창을 확인해 주세요.';
  if(code===4200 || code===-32601)return 'TokenPocket에서 요청을 지원하지 않습니다. 지갑 앱에서 네트워크를 확인해 주세요.';
  if(error?.code==='INSUFFICIENT_FUNDS' || /insufficient funds/i.test(message))return '가입 거래에 사용할 '+networkNames.get(account.chainId)+' 가스비가 부족합니다.';
  if(error?.name==='TimeoutError' || code==='WALLET_TIMEOUT')return '네트워크 조회가 지연되고 있습니다. 잠시 후 상태를 다시 확인해 주세요.';
  if(!message || /could not coalesce error/i.test(message))return 'TokenPocket에서 요청 결과를 확인하지 못했습니다. 지갑의 승인창과 거래내역을 확인해 주세요.';
  return message;
}
function controls(){
  const id=account?.chainId, name=networkNames.get(id);
  for(const choice of el('gas-networks').querySelectorAll('button')){
    const active=(id??chosen)===BigInt(choice.dataset.signupChain);
    choice.setAttribute('aria-pressed',String(active));
    choice.disabled=(active && !!account?.address) || switching || busy;
  }
  const entry=new URL('/one-touch/',location.href);
  // Signed links stay on their original network, even when another wallet session is restored.
  const inviteNetwork=refs.length?destination(linkedChain??chainByAsset.get(requestedAsset)??677n):destination(id??chosen);
  entry.searchParams.set('chain',String(inviteNetwork));
  if(language)entry.searchParams.set('lang',language);
  for(const key of ['ref','recommId','sig'])for(const value of params.getAll(key))entry.searchParams.append(key,value);
  el('one-touch-entry').hidden=!state?.joined && (polHandoff || (!!account?.address && !state));
  el('one-touch-link').textContent='원터치 참여 →';
  el('one-touch-link').href=state?.joined?oneTouchDashboard():entry.href;
  el('gas-destination').hidden=(id??chosen)!==56n;
  const hash=pendingHash(account?.address,id);
  const unknown=uncertainSubmit(account?.address,id);
  el('join').textContent=hash?'가입 거래 상태 확인':unknown?'가입 전송 여부 확인':id===56n?networkNames.get(BigInt(bnbTarget))+' 가입비 견적 요청':name?name+'로 가입':'가입';
  el('join').disabled=busy || switching || !name || !state || (!hash && !unknown && (!invite || invite.ref===account?.address));
  el('lineage-refresh').disabled=busy || switching;
  if(memberRefresh)memberRefresh.disabled=busy || switching;
  el('bootstrap').disabled=busy || switching;
  el('bootstrap').textContent=defaultReceipt?'초대 서명 저장 상태 확인':'기본 추천인 1회 등록';
  if(!hash && !unknown && state?.joined && invite)el('join').textContent=name+'에 같은 추천인으로 등록';
}
function registrationRefs(link){
  return link?.kind==='issued'?[link.ref]:refs;
}
function validLink(refs){
  return !refs.some(ref=>!ethers.isAddress(ref) || ethers.getAddress(ref)===ethers.ZeroAddress || ethers.getAddress(ref)!==ethers.getAddress(refs[0])) &&
    sigs.length<=1 && (!sigs.length || (refs.length && ethers.isHexString(sigs[0]) && sigs[0]!=='0x'));
}
function localMember(data){
  // Legacy servers returned only joined. A peer membership is not a receipt.
  return data.localMember ?? data.joined;
}
async function loadLineage(tag,id,data){
  const current=networkNames.get(id),other=id===137n?'BOT':'POL';
  const panel=el('lineage'),note=el('lineage-state');
  panel.hidden=false;
  note.textContent='두 네트워크의 추천인을 확인하고 있습니다.';
  el('lineage-refresh').hidden=true;
  try{
    const path=await api('lineage',{});
    if(tag!==version)return;
    if(path.state==='single'){panel.hidden=true;return;}
    if(path.registry!==data.registry || path.local!==data.localMember)
      throw Error('가입 상태가 바뀌었습니다. 다시 확인해 주세요.');
    const labels={
      shared:'BOT와 POL에 같은 추천 관계가 등록되어 있습니다.',
      local:current+'에 등록된 추천인입니다. '+other+'에도 등록하려면 위에서 네트워크를 바꿔 주세요.',
      conflict:lineageErrors.lineage_conflict,
      unverified:'가입 기록을 확인할 수 없습니다. 기존 지갑의 추천 관계를 확인해 주세요.',
      parent_missing:lineageErrors.parent_missing,
      invite_missing:'기존 추천인이 '+current+'에서 먼저 초대 링크를 발급해야 합니다.',
      root_setup:current+' 기본 추천인 지갑의 초대 서명 등록을 기다리고 있습니다.'
    };
    if(path.state!=='link'){
      note.textContent=labels[path.state] || '가입 상태를 다시 확인해 주세요.';
      el('lineage-refresh').hidden=['shared','local'].includes(path.state);
      if(path.ref && path.ref!==ethers.ZeroAddress){
        el('lineage-ref').textContent=path.ref;
        el('lineage-ref').hidden=false;
      }
      return;
    }
    if(!path.peer || path.local || !ethers.isAddress(path.ref) || path.ref===data.address || path.ref===ethers.ZeroAddress)
      throw Error(lineageErrors.lineage_conflict);
    if(!validLink(refs) || (refs.length && ethers.getAddress(refs[0])!==path.ref))
      throw Error('링크의 추천인이 기존 기록과 다릅니다. 초대 링크 없이 가입 페이지를 열어 주세요.');
    note.textContent=other+'의 추천인을 '+current+'에도 등록할 수 있습니다. 등록하지 않아도 접속할 수 있습니다.';
    return path;
  }catch(error){
    if(tag!==version)return;
    note.textContent=walletMessage(error);
    el('lineage-refresh').hidden=false;
  }
}
async function refresh(){
  const tag=++version;
  state=invite=inviteKind=defaultReceipt=null;
  if(memberRefresh)memberRefresh.hidden=true;
  el('enrollment').hidden=el('enter').hidden=el('regular-entry').hidden=true;
  el('parent-row').hidden=true;
  el('join-terms').hidden=false;
  el('parent').textContent='';
  el('bootstrap').hidden=true;
  el('lineage').hidden=el('lineage-ref').hidden=true;
  el('lineage-ref').textContent='';
  joinStatus('');
  controls();
  const id=account?.chainId;
  if(networkNames.has(id))chosen=id;
  const target=destination(id);
  const gasState=refreshGas(target);
  if(!account?.address){el('notice').textContent=networkNames.get(chosen)+' 지갑을 연결하고 서명해 주세요.';return;}
  el('notice').textContent='가입 상태와 추천인을 확인하고 있습니다.';
  try{
    const data=await api('status',{});
    if(tag!==version || data.address!==account.address)return;
    state=data;
    let link;
    if(data.joined){
      if(localMember(data)){saveHash(data.address,id,null);saveUncertain(data.address,id,false);}
      el('enter').hidden=false;
      if(polHandoff){
        el('notice').textContent='이미 가입된 지갑입니다. 재가입 없이 원터치 ILO에서 참여 조건을 확인하세요.';
        el('regular-entry').hidden=false;
        void gasState.then(()=>{if(tag===version)setGasInvite(null,true);});
        return;
      }
      const isRoot=direct(id) && data.address===data.root && localMember(data);
      el('bootstrap').hidden=!isRoot || !data.needsDefault;
      el('notice').textContent=!isRoot?'가입한 지갑입니다.':data.needsDefault?
        networkNames.get(id)+' 최상위 회원입니다. 신규 가입을 열려면 아래 ‘기본 추천인 1회 등록’을 눌러 초대 서명을 해 주세요.':
        networkNames.get(id)+' 최상위 회원입니다. 기본 추천인 초대 서명이 등록되어 있습니다.';
      if(data.compare && direct(id) && data.address!==data.root)link=await loadLineage(tag,id,data);
      if(tag!==version)return;
      if(!link){
        void gasState.then(()=>{if(tag===version)setGasInvite(null,true);});
        return;
      }
    }
    if(id===137n && !data.registry){
      el('notice').textContent='Polygon 가입 계약 연결을 준비하고 있습니다. 지금은 BOT에서 가입할 수 있습니다.';
      return;
    }
    const gasOrder=await gasState;
    if(tag!==version)return;
    const refs=registrationRefs(link);
    const invalid=!validLink(refs);
    if(invalid)throw Error('추천 링크 형식이 잘못되었습니다.');
    const funded=gasOrder?.stage==='funded' && account.chainId===BigInt(target);
    const ref=funded?gasOrder.referrer:refs.length?ethers.getAddress(refs[0]):data.root;
    if(polHandoff && target!==137 && !funded)throw Error('POL 초대는 POL 네트워크에서 확인해 주세요.');
    const defaultRef=polHandoff && ref===data.root;
    const kind=funded?gasOrder.invitation:link?link.kind:refs.length && !defaultRef?'issued':'default';
    if(link && ref!==link.ref)throw Error(lineageErrors.gas_parent_conflict);
    el('enrollment').hidden=false;
    const unit=networkNames.get(BigInt(target));
    el('join-terms').textContent=direct(id) ?
      unit+'에서 가입 후 추천인이 고정됩니다. '+(funded?'가스비 대행 수수료는 이미 포함되어 있습니다.':'가입 수수료는 실제 가스비의 50%입니다. 이체 가스비는 별도입니다.') :
      'BNB로 가스비를 결제하고 같은 주소로 '+unit+'에서 가입합니다.';
    const resolved=await api('resolve?chain='+target+(kind==='issued'?'&ref='+encodeURIComponent(ref):''));
    if(tag!==version)return;
    if(resolved.chainId!==target || !ethers.isAddress(resolved.registry) || (direct(id) && resolved.registry!==data.registry) || resolved.ref!==ref || (funded && gasOrder.targetRegistry && gasOrder.targetRegistry!==resolved.registry))
      throw Error('가입 네트워크와 추천 계약을 다시 확인해 주세요.');
    if((link || !funded) && sigs.length && sigs[0].toLowerCase()!==resolved.signature.toLowerCase())throw Error('등록된 추천 서명과 다른 링크입니다.');
    invite=resolved;
    inviteKind=kind;
    el('parent').textContent=resolved.ref;
    el('parent-row').hidden=false;
    setGasInvite({ref:resolved.ref,kind});
    const name=networkNames.get(account.chainId);
    const notice=el('notice');
    if(!name)notice.textContent='위에서 가입 네트워크를 선택해 주세요.';
    else if(ref===account.address)notice.textContent='본인 지갑은 추천인으로 등록할 수 없습니다.';
    else if(link)notice.textContent='가입한 지갑입니다.';
    else if(id===56n)notice.textContent='BNB 가입비 견적을 확인해 주세요.';
    else if(funded)notice.textContent=unit+' 가스비 지급을 확인했습니다. 결제 때 지정한 추천인으로 가입해 주세요.';
    else notice.textContent=refs.length?'링크의 추천인을 확인해 주세요.':'기본 추천인을 적용했습니다.';
    const hash=pendingHash(data.address,id);
    if(hash)joinStatus('제출한 가입 거래 · '+hash);
  }catch(e){
    if(tag!==version)return;
    const retry=!!account.address && (!state || e?.code==='INVITE_UNAVAILABLE');
    el('notice').textContent=walletMessage(e)+(retry?(memberRefresh?' 가입 상태 다시 확인을 눌러 주세요.':' 페이지를 새로고침해 주세요.'):'');
    // Do not treat an unavailable status as nonmembership, change the original
    // invitation, or remove evidence of a pending join. Only repeat the lookup.
    if(retry && memberRefresh)memberRefresh.hidden=false;
  }finally{
    if(tag===version){
      // A saved direct join is recoverable after authenticated status succeeds,
      // even when the current invitation/lineage can no longer be resolved.
      // Recovery only checks the prior transaction; it cannot authorize a new join.
      if(state && state.address===account.address && id===account.chainId &&
          !localMember(state) && !(polHandoff && state.joined)){
        const hash=pendingHash(state.address,id), unknown=uncertainSubmit(state.address,id);
        if(hash || unknown){
          el('enrollment').hidden=false;
          if(!invite)el('join-terms').hidden=true;
          joinStatus(hash?'가입 거래를 제출했습니다. 가입 거래 상태 확인을 눌러 주세요. '+hash:
            '가입 거래 전송 여부가 미확정입니다. 다시 전송하지 말고 지갑 승인창과 거래내역을 확인해 주세요.');
        }
      }
      controls();
    }
  }
}
async function run(fn,report=message=>{el('notice').textContent=message;}){
  if(busy || switching)return;
  const tag=version;
  busy=true;controls();
  try{await fn();}catch(e){if(tag===version)report(walletMessage(e));}
  finally{busy=false;controls();}
}
function networkSwitchMessage(error){
  // A specific provider code takes precedence. Only trust a wrapper when its codes agree.
  const direct=error?.code;
  const codes=direct!=null && direct!=='UNKNOWN_ERROR' ? [direct] :
    [error?.error?.code,error?.info?.error?.code,error?.data?.originalError?.code].filter(code=>code!=null);
  if(codes.length && codes.every(code=>code===4001 || code==='4001' || code==='ACTION_REJECTED'))
    return '지갑 연결 요청을 취소했습니다. 준비되면 지갑을 다시 연결해 주세요.';
  if(codes.length && codes.every(code=>code===-32002 || code==='-32002'))
    return 'TokenPocket에 대기 중인 연결 요청이 있습니다. 새 요청 대신 기존 승인창을 확인해 주세요.';
  if(codes.length && codes.every(code=>[4200,'4200',-32601,'-32601'].includes(code)))
    return walletMessage({code:codes[0]});
  return '지갑 연결 상태를 확인하지 못했습니다. TokenPocket의 네트워크와 기존 요청을 확인한 뒤 다시 시도해 주세요.';
}
async function selectNetwork(id){
  if(switching || busy || !account || !networkNames.has(id))return;
  chosen=id;
  switching=true;
  controls();
  el('notice').textContent='TokenPocket에서 '+networkNames.get(id)+' 계정과 연결 서명을 확인해 주세요.';
  try{
    const result=await account.switchNetwork(id);
    if(!account.address)el('notice').textContent=result?.connectionNotice ||
      '연결을 마치려면 '+networkNames.get(id)+' 지갑을 확인하고 다시 연결해 주세요.';
  }catch(e){el('notice').textContent=networkSwitchMessage(e);}
  finally{switching=false;controls();}
}
if(memberRefresh)memberRefresh.onclick=()=>{
  if(!busy && !switching && account.address && !memberRefresh.hidden)return refresh();
};
el('lineage-refresh').onclick=()=>{if(!busy && !switching)void refresh();};
el('gas-networks').onclick=event=>{
  const choice=event.target.closest('[data-signup-chain]');
  if(choice && !choice.disabled)return selectNetwork(BigInt(choice.dataset.signupChain));
};
el('connect-wallet').onclick=event=>{
  if(account?.address)return;
  event.stopPropagation();
  return selectNetwork(chosen);
};
// Only repeat a temporarily unavailable estimate, never a wallet operation.
async function joinQuote(input,tag){
  const signal=AbortSignal.timeout(30000);
  const current=()=>tag===version && account.address===input.who && Number(account.chainId)===input.chainId;
  try{return await api('join-cost',input,signal);}
  catch(error){
    if(error.code!=='QUOTE_UNAVAILABLE' || !current())throw error;
    joinStatus('가입 가스비 조회가 지연되어 한 번 더 확인하고 있습니다.');
    await new Promise(resolve=>setTimeout(resolve,800));
    if(!current())throw Error(lineageErrors.wrong_account);
    if(signal.aborted)throw error;
    return api('join-cost',input,signal);
  }
}
el('join').onclick=()=>run(async()=>{
  if(!state || (polHandoff && state.joined) || !networkNames.has(account.chainId))return;
  const tag=version,who=state.address,id=account.chainId,name=networkNames.get(id);
  if(id===56n){
    if(!invite || invite.ref===who)return;
    joinStatus(networkNames.get(account.chainId)+' 가입비 주문을 확인합니다.');
    await openGasSignup();
    return;
  }
  let hash=pendingHash(who,id);
  if(hash){
    joinStatus('가입 거래 결과를 확인하고 있습니다. '+hash);
    if(localMember(await api('status',{}))){if(tag===version)await refresh();return;}
    if(tag!==version)return;
    const provider=account.provider;
    const current=()=>tag===version && account.address===who && account.chainId===id && account.provider===provider;
    const identityMatches=async()=>{
      const [selected,addresses]=await Promise.all([provider.request({method:'eth_chainId'}),provider.request({method:'eth_accounts'})]);
      return current() && BigInt(selected)===id && ethers.isAddress(addresses?.[0]) && ethers.getAddress(addresses[0])===who;
    };
    const identityChanged=()=>{
      if(tag===version)joinStatus('가입 거래를 확인하는 지갑 또는 네트워크가 다릅니다. 다시 전송하지 말고 기존 지갑과 네트워크에 연결한 뒤 상태 확인을 눌러 주세요. '+hash);
    };
    let receipt;
    try{
      // Read-only wallet requests are not bound to the authenticated chain by the transport.
      // Check around the receipt lookup because mobile wallets can switch before emitting an event.
      if(!current() || !await identityMatches()){identityChanged();return;}
      receipt=await provider.request({method:'eth_getTransactionReceipt',params:[hash]});
      if(!current() || (receipt!=null && !await identityMatches())){identityChanged();return;}
    }catch{
      if(tag===version)joinStatus('가입 거래는 이미 제출됐지만 완료 상태를 확인하지 못했습니다. 다시 전송하지 말고 지갑 거래내역을 확인한 뒤 상태 확인을 다시 눌러 주세요. '+hash);
      return;
    }
    if(!current())return;
    // A different or malformed receipt is not evidence that this particular join failed.
    const receiptStatus=['0x0',0,0n].includes(receipt?.status)?0n:['0x1',1,1n].includes(receipt?.status)?1n:null;
    if(receipt!=null && (!ethers.isHexString(receipt.transactionHash,32) ||
        receipt.transactionHash.toLowerCase()!==hash.toLowerCase() || receiptStatus===null)){
      joinStatus('기존 가입 거래의 영수증을 확인할 수 없습니다. 다시 전송하지 말고 지갑 거래내역에서 해시를 확인한 뒤 상태 확인을 눌러 주세요. '+hash);
      return;
    }
    if(receiptStatus===0n){
      saveHash(who,id,null);saveUncertain(who,id,false);
      throw Error((invite?'이전 가입 거래가 실패했습니다. 거래내역을 확인한 뒤 다시 가입할 수 있습니다. ':'이전 가입 거래가 실패했습니다. 가입 화면을 다시 열어 추천인을 확인해 주세요. ')+hash);
    }
    if(receiptStatus===1n){
      joinStatus('가입 거래가 성공했습니다. 회원 등록을 확인 중입니다. 다시 전송하지 말고 잠시 후 상태 확인을 눌러 주세요. '+hash);
      return;
    }
    joinStatus('가입 확정을 기다리고 있습니다. 다시 전송하지 말고 상태 확인을 이용해 주세요. '+hash);
    return;
  }
  if(uncertainSubmit(who,id)){
    joinStatus('가입 거래의 전송 여부를 다시 확인하고 있습니다.');
    const latest=await api('status',{});
    if(localMember(latest)){saveUncertain(who,id,false);if(tag===version)await refresh();return;}
    if(tag!==version)return;
    const confirmed=window.confirm('지갑에 이 가입 거래의 대기 중인 승인 요청이 없고, 거래내역에도 제출된 가입 거래가 없는 것을 확인했습니까? 둘 다 확인하기 전에는 같은 가입을 다시 전송하지 마세요.');
    if(!confirmed){
      joinStatus('가입 거래 전송 여부가 미확정입니다. 다시 전송하지 말고 지갑 승인창과 거래내역을 확인해 주세요.');
      return;
    }
    saveUncertain(who,id,false);
    joinStatus(invite?'지갑 거래내역에서 미전송을 확인했습니다. 가입을 다시 눌러 새 거래를 시작할 수 있습니다.':'지갑 거래내역에서 미전송을 확인했습니다. 가입 화면을 다시 열어 추천인을 확인해 주세요.');
    return;
  }
  if(!invite || invite.ref===who)return;
  const {ref,registry,signature}=invite;
  joinStatus(name+' 가입 가스비와 지갑 잔액을 확인하고 있습니다.');
  const {gas,gasPrice,balance}=await joinQuote({who,ref,kind:inviteKind,chainId:Number(id),registry,inviteHash:ethers.keccak256(signature)},tag);
  if(tag!==version || account.address!==who || account.chainId!==id)return;
  const provider=account.provider;
  const [selected,addresses]=await Promise.all([provider.request({method:'eth_chainId'}),provider.request({method:'eth_accounts'})]);
  if(provider!==account.provider)return;
  if(BigInt(selected)!==id || !addresses?.length || ethers.getAddress(addresses[0])!==who)
    throw Error(lineageErrors.wrong_account);
  if(tag!==version || account.address!==who || account.chainId!==id)return;
  const gasCost=BigInt(gas)*BigInt(gasPrice);
  const shortfall=gasCost-BigInt(balance);
  if(shortfall>0n)throw Error('현재 예상 가스비 기준으로 '+ethers.formatEther(shortfall)+' '+name+'가 더 필요합니다.');
  if(!window.AegoraGasFees)throw Error('수수료 화면을 불러오지 못했습니다. 새로고침해 주세요.');
  joinStatus('예상 가입 가스비 '+ethers.formatEther(gasCost)+' '+name+' · 지갑에서 가입 거래를 확인해 주세요.');
  if(pendingHash(who,id) || uncertainSubmit(who,id))throw Error('이미 요청한 가입 거래의 상태를 먼저 확인해 주세요.');
  if(!saveUncertain(who,id,true)){
    saveUncertain(who,id,false);
    throw Error('거래 확인 기록을 저장할 수 없어 가입 요청을 중단했습니다. 브라우저 저장 공간을 확인해 주세요.');
  }
  try{
    hash=await account.provider.request({method:'eth_sendTransaction',params:[{
      from:who,to:registry,data:joinABI.encodeFunctionData('join',[ref,signature]),chainId:ethers.toQuantity(id),gas,gasPrice
    }]});
  }catch(error){
    // After the send call, clear the marker only for an unambiguous wallet rejection.
    // Specific outer errors and transport interruptions override wrapper details.
    const outer=error?.code;
    const nested=[error?.info?.error?.code,error?.error?.code,error?.data?.originalError?.code];
    const codes=(outer==null || outer==='UNKNOWN_ERROR' ? nested : [outer])
      .filter(code=>code!=null).map(code=>String(code));
    const interrupted=error?.name==='TimeoutError' || error?.name==='AbortError';
    const rejected=code=>code==='4001'||code==='ACTION_REJECTED';
    if(!interrupted && codes.length && codes.every(rejected)){
      saveUncertain(who,id,false);
      throw Error('지갑에서 가입 요청을 취소했습니다.');
    }
    saveUncertain(who,id,true);
    if(codes.includes('-32002'))
      throw Error('지갑에 대기 중인 가입 요청이 있습니다. 기존 승인창과 거래내역을 확인해 주세요. 가입 거래 전송 여부가 미확정입니다. 다시 전송하지 마세요.');
    throw Error('지갑 응답을 확인하지 못해 가입 거래 전송 여부가 미확정입니다. 다시 전송하지 말고 지갑 승인창과 거래내역을 확인해 주세요.');
  }
  if(!ethers.isHexString(hash,32)){
    saveUncertain(who,id,true);
    throw Error('지갑 응답을 확인하지 못해 가입 거래 전송 여부가 미확정입니다. 다시 전송하지 말고 지갑 승인창과 거래내역을 확인해 주세요.');
  }
  if(saveHash(who,id,hash))saveUncertain(who,id,false);
  window.AegoraGasFees.track(hash,who,id);
  if(tag!==version)return;
  joinStatus('가입 거래를 제출했습니다. 확정을 기다리고 있습니다. '+hash);
  for(let i=0;i<15 && tag===version;i++){
    let status;
    try{status=await api('status',{});}catch{break;}
    if(tag!==version)return;
    if(localMember(status)){await refresh();return;}
    await new Promise(resolve=>setTimeout(resolve,2000));
  }
  if(tag===version)joinStatus('가입 거래를 제출했습니다. 가입 거래 상태 확인을 눌러 주세요. '+hash);
},joinStatus);
el('bootstrap').onclick=()=>run(async()=>{
  if(!state?.needsDefault || !direct(account.chainId) || !localMember(state) || state.address!==state.root)return;
  const tag=version,id=account.chainId,{registry,root}=state;
  const current=()=>tag===version && account.chainId===id && account.address===root;
  if(!current())return;
  if(!defaultReceipt){
    el('notice').textContent=networkNames.get(id)+' 기본 추천인 초대 메시지를 확인하고 서명해 주세요.';
    const signature=await account.signReferral(registry);
    if(!current())return;
    const saved=await api('default',{signature});
    if(!current())return;
    if(saved?.registry!==registry || saved.ref!==root || !ethers.isHexString(saved.signature) || saved.signature==='0x')
      throw Error('초대 서명 저장 결과가 지갑 또는 회원 계약과 일치하지 않습니다. 가입 화면을 다시 열어 주세요.');
    // The server can return an existing valid invite. Check the stored
    // signature through the same endpoint that new members will use.
    defaultReceipt=saved;
    controls();
  }
  el('notice').textContent='신규 가입 화면에서 초대 서명을 사용할 수 있는지 확인하고 있습니다.';
  let resolved;
  try {resolved=await api('resolve?chain='+id);}
  catch {
    if(current())el('notice').textContent='초대 서명 저장 여부를 확인하지 못했습니다. 아래 버튼으로 다시 확인해 주세요. 추가 서명은 필요 없습니다.';
    return;
  }
  if(!current())return;
  if(resolved?.chainId!==Number(id) || resolved.registry!==registry || resolved.ref!==root ||
      resolved.signature!==defaultReceipt.signature)
    throw Error('가입 화면의 초대 서명이 저장 결과와 다릅니다. 네트워크와 등록 상태를 다시 확인해 주세요.');
  state.needsDefault=false;
  defaultReceipt=null;
  el('bootstrap').hidden=true;
  el('notice').textContent=networkNames.get(id)+' 기본 추천인을 등록했습니다. 신규 가입에 사용할 초대 서명을 확인했습니다.';
});
window.addEventListener('aegora:account',refresh);
refresh();
