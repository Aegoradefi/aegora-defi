import {refreshGas,setGasInvite} from './gas.mjs';
const el=id=>document.getElementById(id);
const api=async(path,data)=>{
  const options={credentials:'same-origin',cache:'no-store'};
  if(data)Object.assign(options,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const res=await fetch('/api/referrals/'+path,options);
  const result=await res.json();
  if(!res.ok)throw Error(({root_setup:'기본 추천인의 초대 서명이 아직 등록되지 않았습니다. 기본 추천인 지갑으로 1회 등록하거나 발급받은 추천 링크를 열어 주세요.',unissued:'발급된 추천 링크가 아닙니다.',invalid_ref:'추천 코드 형식을 확인하세요.',lock_required:'현재 스테이킹한 sAGR이 있어야 추천 링크를 발급할 수 있습니다.',verification_unavailable:'BOT 확인이 지연되고 있습니다. 잠시 후 다시 시도하세요.'})[result?.error] || '추천 권한을 확인하지 못했습니다.');
  return result;
};
const params=new URL(location.href).searchParams;
let dest;
try{dest=new URL(params.get('next') || '/dashboard/',location.origin);}catch{dest=new URL('/dashboard/',location.origin);}
const local=dest.origin===location.origin && /^\/(?:$|(?:index\.html|dashboard|ilo|ko|zh|ru|fr|ja|settlement|rwa-launch)(?:\/|$))/.test(dest.pathname);
el('enter').href=local?dest.href:'/dashboard/';
const refs=[...params.getAll('ref'),...params.getAll('recommId')];
const sigs=params.getAll('sig');
let version=0, busy=false, state, invite, fundedOrder;
const account=window.AegoraAccount;
async function refresh(){
  const tag=++version;
  state=invite=fundedOrder=null;
  el('enrollment').hidden=el('enter').hidden=el('invites').hidden=true;
  el('join').disabled=el('issue').disabled=true;
  el('bootstrap').hidden=true;
  el('issued').textContent='';
  const gasState=refreshGas();
  el('gas-networks').hidden=!account?.address;
  for(const choice of el('gas-networks').querySelectorAll('button'))choice.disabled=account?.chainId===BigInt(choice.dataset.signupChain);
  if(!account?.address){el('notice').textContent='지갑을 연결해 주세요.';return;}
  try{
    const [data,gasOrder]=await Promise.all([api('status',{}),gasState]);
    if(tag!==version || data.address!==account.address)return;
    state=data;
    if(data.joined){
      el('gas-networks').hidden=true;
      setGasInvite(null,true);
      el('enter').hidden=el('invites').hidden=false;
      el('bootstrap').hidden=!data.needsDefault || account.chainId!==677n;
      el('stake-setup').hidden=data.stakeConfigured;
      el('issue').disabled=!data.canIssue || account.chainId!==677n;
      el('notice').textContent='가입한 지갑입니다.';
      return;
    }
    const invalid=refs.some(ref=>!ethers.isAddress(ref) || ethers.getAddress(ref)===ethers.ZeroAddress || ethers.getAddress(ref)!==ethers.getAddress(refs[0])) ||
      sigs.length>1 || (sigs.length && (!refs.length || !ethers.isHexString(sigs[0]) || sigs[0]==='0x'));
    if(invalid)throw Error('추천 링크 형식이 잘못되었습니다.');
    const funded=gasOrder?.stage==='funded' && account.chainId===677n;
    fundedOrder=funded?gasOrder:null;
    const ref=funded?gasOrder.referrer:refs.length?ethers.getAddress(refs[0]):data.root;
    const kind=funded?gasOrder.invitation:refs.length?'issued':'default';
    el('parent').textContent=ref;
    el('enrollment').hidden=false;
    el('join').hidden=[56n,137n].includes(account.chainId);
    const resolved=await api(kind==='issued'?'resolve?ref='+encodeURIComponent(ref):'resolve');
    if(tag!==version)return;
    if(!funded && sigs.length && sigs[0].toLowerCase()!==resolved.signature.toLowerCase())throw Error('등록된 추천 서명과 다른 링크입니다.');
    invite=resolved;
    setGasInvite({ref:resolved.ref,kind});
    el('join').disabled=account.chainId!==677n || ref===account.address;
    el('notice').textContent=[56n,137n].includes(account.chainId)?'추천인을 확인했습니다. 아래에서 가입비 견적을 요청해 주세요.':funded?'BOT 가스비 지급을 확인했습니다. 결제 때 지정한 추천인으로 가입해 주세요.':account.chainId!==677n?'BOT 메인넷(677)을 선택해 주세요.':refs.length?'링크의 추천인을 확인해 주세요.':'추천 코드가 없어 기본 추천인을 적용했습니다.';
  }catch(e){if(tag===version)el('notice').textContent=e.message;}
}
async function run(fn){
  if(busy)return;
  busy=true;el('join').disabled=el('issue').disabled=true;
  try{await fn();}catch(e){el('notice').textContent=e.shortMessage || e.message;}
  finally{busy=false;el('join').disabled=!invite || account.chainId!==677n;el('issue').disabled=!state?.canIssue || account.chainId!==677n;}
}
el('gas-networks').onclick=async event=>{
  const choice=event.target.closest('[data-signup-chain]');
  if(!choice || !account?.address)return;
  try{await account.switchNetwork(BigInt(choice.dataset.signupChain));}
  catch(e){if(account.address)el('notice').textContent=e.shortMessage||e.message;}
};
el('join').onclick=()=>run(async()=>{
  if(!invite || !state || account.chainId!==677n)return;
  const tag=version,who=state.address,{ref,registry,signature}=invite;
  const provider=new ethers.BrowserProvider(account.provider);
  const signer=await provider.getSigner(who);
  const contract=new ethers.Contract(registry,['function join(address,bytes)'],signer);
  const overrides={chainId:677n};
  if(fundedOrder){
    const [gasLimit,price,balance]=await Promise.all([
      contract.join.estimateGas(ref,signature),provider.send('eth_gasPrice',[]),provider.getBalance(who,'pending')
    ]);
    const gasPrice=BigInt(price), cost=gasLimit*gasPrice;
    if(balance<cost)throw Error('현재 가스비가 지급 시점보다 높습니다. 가입 지갑에 '+ethers.formatEther(cost-balance)+' BOT가 더 필요합니다.');
    Object.assign(overrides,{gasLimit,gasPrice,type:0});
  }else{
    await contract.join.staticCall(ref,signature);
  }
  if(tag!==version || account.address!==who)throw Error('연결한 지갑이 변경되었습니다.');
  const tx=await contract.join(ref,signature,overrides);
  el('notice').textContent='가입 거래가 확정되기를 기다리고 있습니다.';
  await tx.wait();
  for(let i=0;i<15 && tag===version;i++){
    if((await api('status',{})).joined){await refresh();return;}
    await new Promise(resolve=>setTimeout(resolve,2000));
  }
  if(tag===version)el('notice').textContent='가입 거래는 제출됐습니다. 블록 확정 후 페이지를 새로고침해 주세요.';
});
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
