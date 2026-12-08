import {refreshGas,setGasInvite,openGasSignup} from './gas.mjs?v=4';
const el=id=>document.getElementById(id);
const api=async(path,data)=>{
  const options={credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(30000)};
  if(data)Object.assign(options,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const res=await fetch('/api/referrals/'+path,options);
  const result=await res.json();
  if(res.status===401)throw Error('지갑 연결이 만료됐습니다. 지갑을 다시 연결해 주세요.');
  if(!res.ok)throw Error(({wrong_network:'BOT 네트워크로 전환한 뒤 다시 연결해 주세요.',ineligible_invite:'이미 가입된 지갑이거나 유효하지 않은 추천 서명입니다. 페이지에서 가입 상태와 추천인을 다시 확인해 주세요.',root_setup:'기본 추천인의 초대 서명이 아직 등록되지 않았습니다. 기본 추천인 지갑으로 1회 등록하거나 발급받은 추천 링크를 열어 주세요.',unissued:'발급된 추천 링크가 아닙니다.',invalid_ref:'추천 코드 형식을 확인하세요.',lock_required:'현재 스테이킹한 sAGR이 있어야 추천 링크를 발급할 수 있습니다.',verification_unavailable:'BOT 확인이 지연되고 있습니다. 잠시 후 다시 시도하세요.'})[result?.error] || '추천 권한을 확인하지 못했습니다.');
  return result;
};
const params=new URL(location.href).searchParams;
let dest;
try{dest=new URL(params.get('next') || '/dashboard/',location.origin);}catch{dest=new URL('/dashboard/',location.origin);}
const local=dest.origin===location.origin && /^\/(?:$|(?:index\.html|dashboard|ilo|ko|zh|ru|fr|ja|settlement|rwa-launch)(?:\/|$))/.test(dest.pathname);
el('enter').href=local?dest.href:'/dashboard/';
const refs=[...params.getAll('ref'),...params.getAll('recommId')];
const sigs=params.getAll('sig');
const account=window.AegoraAccount;
const networkNames=new Map([[677n,'BOT'],[56n,'BNB'],[137n,'POL']]);
const joinABI=new ethers.Interface(['function join(address,bytes)']);
let version=0, busy=false, switching=false, state, invite, inviteKind;
const pending=new Map();
const joinStatus=message=>{el('join-status').textContent=message;};
function pendingHash(who){
  if(!who)return null;
  try{return pending.get(who)||sessionStorage.getItem('aegora.membership.677.'+who);}catch{return pending.get(who);}
}
function saveHash(who,hash){
  if(hash)pending.set(who,hash);else pending.delete(who);
  const key='aegora.membership.677.'+who;
  try{if(hash)sessionStorage.setItem(key,hash);else sessionStorage.removeItem(key);}catch{}
}
function walletMessage(error){
  const nested=error?.info?.error || error?.error || error?.data?.originalError;
  const code=Number(nested?.code ?? error?.code);
  const message=nested?.message || error?.reason || error?.message;
  if(code===4001 || error?.code==='ACTION_REJECTED')return '지갑에서 요청을 취소했습니다.';
  if(code===-32002)return 'TokenPocket에 대기 중인 요청이 있습니다. 지갑에서 기존 승인창을 확인해 주세요.';
  if(code===4200 || code===-32601)return 'TokenPocket에서 요청을 지원하지 않습니다. 지갑 앱에서 네트워크를 확인해 주세요.';
  if(error?.code==='INSUFFICIENT_FUNDS' || /insufficient funds/i.test(message))return '가입 거래에 사용할 BOT 가스비가 부족합니다.';
  if(error?.name==='TimeoutError')return '네트워크 조회가 지연되고 있습니다. 잠시 후 상태를 다시 확인해 주세요.';
  if(!message || /could not coalesce error/i.test(message))return 'TokenPocket에서 요청 결과를 확인하지 못했습니다. 지갑의 승인창과 거래내역을 확인해 주세요.';
  return message;
}
function controls(){
  const id=account?.chainId, name=networkNames.get(id);
  for(const choice of el('gas-networks').querySelectorAll('button')){
    const active=!!account?.address && id===BigInt(choice.dataset.signupChain);
    choice.setAttribute('aria-pressed',String(active));
    choice.disabled=active || switching || busy;
  }
  const hash=id===677n && pendingHash(account?.address);
  el('join').textContent=hash?'가입 거래 상태 확인':name?name+'로 가입':'가입';
  el('join').disabled=busy || switching || !name || !state || (!hash && (!invite || invite.ref===account?.address));
  el('issue').disabled=busy || switching || !state?.canIssue || id!==677n;
}
async function refresh(){
  const tag=++version;
  state=invite=inviteKind=null;
  el('enrollment').hidden=el('enter').hidden=el('invites').hidden=true;
  el('bootstrap').hidden=true;
  el('issued').textContent='';
  joinStatus('');
  controls();
  const gasState=refreshGas();
  if(!account?.address){el('notice').textContent='지갑을 연결하거나 위에서 가입 네트워크를 선택해 주세요.';return;}
  el('notice').textContent='가입 상태와 추천인을 확인하고 있습니다.';
  try{
    const [data,gasOrder]=await Promise.all([api('status',{}),gasState]);
    if(tag!==version || data.address!==account.address)return;
    state=data;
    if(data.joined){
      saveHash(data.address,null);
      setGasInvite(null,true);
      el('enter').hidden=el('invites').hidden=false;
      el('bootstrap').hidden=!data.needsDefault || account.chainId!==677n;
      el('stake-setup').hidden=data.stakeConfigured;
      el('notice').textContent='가입한 지갑입니다.';
      return;
    }
    const invalid=refs.some(ref=>!ethers.isAddress(ref) || ethers.getAddress(ref)===ethers.ZeroAddress || ethers.getAddress(ref)!==ethers.getAddress(refs[0])) ||
      sigs.length>1 || (sigs.length && (!refs.length || !ethers.isHexString(sigs[0]) || sigs[0]==='0x'));
    if(invalid)throw Error('추천 링크 형식이 잘못되었습니다.');
    const funded=gasOrder?.stage==='funded' && account.chainId===677n;
    const ref=funded?gasOrder.referrer:refs.length?ethers.getAddress(refs[0]):data.root;
    const kind=funded?gasOrder.invitation:refs.length?'issued':'default';
    el('parent').textContent=ref;
    el('enrollment').hidden=false;
    const resolved=await api(kind==='issued'?'resolve?ref='+encodeURIComponent(ref):'resolve');
    if(tag!==version)return;
    if(!funded && sigs.length && sigs[0].toLowerCase()!==resolved.signature.toLowerCase())throw Error('등록된 추천 서명과 다른 링크입니다.');
    invite=resolved;
    inviteKind=kind;
    setGasInvite({ref:resolved.ref,kind});
    const name=networkNames.get(account.chainId);
    el('notice').textContent=!name?'위에서 가입 네트워크를 선택해 주세요.':ref===account.address?'본인 지갑은 추천인으로 등록할 수 없습니다.':account.chainId!==677n?name+'로 가입비를 결제한 뒤 같은 주소로 BOT에서 최종 가입합니다.':funded?'BOT 가스비 지급을 확인했습니다. 결제 때 지정한 추천인으로 가입해 주세요.':refs.length?'링크의 추천인을 확인해 주세요.':'기본 추천인을 적용했습니다.';
    const hash=account.chainId===677n && pendingHash(data.address);
    if(hash)joinStatus('제출한 가입 거래 · '+hash);
  }catch(e){if(tag===version)el('notice').textContent=walletMessage(e);}
  finally{if(tag===version)controls();}
}
async function run(fn,report=message=>{el('notice').textContent=message;}){
  if(busy || switching)return;
  const tag=version;
  busy=true;controls();
  try{await fn();}catch(e){if(tag===version)report(walletMessage(e));}
  finally{busy=false;controls();}
}
el('gas-networks').onclick=async event=>{
  const choice=event.target.closest('[data-signup-chain]');
  if(!choice || choice.disabled || switching || busy || !account)return;
  const id=BigInt(choice.dataset.signupChain);
  switching=true;controls();
  el('notice').textContent='TokenPocket에서 '+networkNames.get(id)+' 네트워크 전환을 확인해 주세요.';
  try{await account.switchNetwork(id);}
  catch(e){el('notice').textContent=walletMessage(e);}
  finally{switching=false;controls();}
};
el('join').onclick=()=>run(async()=>{
  if(!state || !networkNames.has(account.chainId))return;
  const tag=version,who=state.address;
  if(account.chainId!==677n){
    if(!invite || invite.ref===who)return;
    joinStatus(networkNames.get(account.chainId)+' 가입비 주문을 확인합니다.');
    await openGasSignup();
    return;
  }
  let hash=pendingHash(who);
  if(hash){
    joinStatus('가입 거래 결과를 확인하고 있습니다. '+hash);
    if((await api('status',{})).joined){if(tag===version)await refresh();return;}
    if(tag!==version)return;
    const receipt=await account.provider.request({method:'eth_getTransactionReceipt',params:[hash]});
    if(tag!==version)return;
    if(receipt?.status!=null && BigInt(receipt.status)===0n){
      saveHash(who,null);
      throw Error('이전 가입 거래가 실패했습니다. 거래내역을 확인한 뒤 다시 가입할 수 있습니다. '+hash);
    }
    joinStatus('가입 확정을 기다리고 있습니다. '+hash);
    return;
  }
  if(!invite || invite.ref===who)return;
  const {ref,registry,signature}=invite;
  joinStatus('BOT 가입 가스비와 지갑 잔액을 확인하고 있습니다.');
  const {gas,gasPrice,balance}=await api('join-cost',{ref,kind:inviteKind});
  if(tag!==version || account.address!==who || account.chainId!==677n)return;
  const shortfall=BigInt(gas)*BigInt(gasPrice)-BigInt(balance);
  if(shortfall>0n)throw Error('현재 예상 가스비 기준으로 '+ethers.formatEther(shortfall)+' BOT가 더 필요합니다.');
  joinStatus('TokenPocket에서 BOT 가입 거래를 확인하고 승인해 주세요.');
  hash=await account.provider.request({method:'eth_sendTransaction',params:[{
    from:who,to:registry,data:joinABI.encodeFunctionData('join',[ref,signature]),chainId:'0x2a5',gas,gasPrice
  }]});
  if(!ethers.isHexString(hash,32))throw Error('지갑의 BOT 거래내역에서 가입 거래가 제출됐는지 확인해 주세요.');
  saveHash(who,hash);
  if(tag!==version)return;
  joinStatus('가입 거래를 제출했습니다. 확정을 기다리고 있습니다. '+hash);
  for(let i=0;i<15 && tag===version;i++){
    let status;
    try{status=await api('status',{});}catch{break;}
    if(tag!==version)return;
    if(status.joined){await refresh();return;}
    await new Promise(resolve=>setTimeout(resolve,2000));
  }
  if(tag===version)joinStatus('가입 거래를 제출했습니다. 가입 거래 상태 확인을 눌러 주세요. '+hash);
},joinStatus);
el('bootstrap').onclick=()=>run(async()=>{
  if(!state?.needsDefault || account.chainId!==677n)return;
  const tag=version;
  const signature=await account.signReferral(state.registry);
  if(tag!==version)return;
  await api('default',{signature});
  await refresh();
  el('notice').textContent='기본 추천인을 등록했습니다.';
});
el('issue').onclick=()=>run(async()=>{
  if(!state?.canIssue || account.chainId!==677n)return;
  const who=state.address,tag=version;
  const signature=await account.signReferral(state.registry);
  if(tag!==version || who!==account.address)return;
  const data=await api('issue',{signature});
  if(tag!==version || data.ref!==who)return;
  const url=new URL('/membership/',location.origin);url.searchParams.set('ref',who);
  el('issued').textContent=url.href;
  try{await navigator.clipboard.writeText(url.href);}catch{}
});
window.addEventListener('aegora:account',refresh);
refresh();
