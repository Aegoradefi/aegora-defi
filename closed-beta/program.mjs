import {bindProgram,parseInput,readPosition,decide} from './program-api.mjs';

const el=id=>document.getElementById(id), chain=AegoraChains.bot, account=window.AegoraAccount;
const mode=el('mode'), input=el('amount'), action=el('action');
const fmt=(v,d)=>ethers.formatUnits(v,d).replace(/\.0$/,'');
const unit=()=>mode.value==='stake'?'AGR':'USDT';
const quantity=()=>parseInput(input.value,mode.value==='stake'?9:6);
let binding,transport,config,view,provider,contracts,generation=0,page=0,busy=false,debounce;
const stateText=s=>{el('status').textContent=s;};
function current(tag) {return tag===generation;}
function clear() {
  ++generation; view=null;
  action.disabled=true; action.textContent='계약 확인 중';
  el('quote').textContent='—'; el('metrics').textContent=''; el('holdings').textContent=''; el('positions').hidden=true;
  el('list').replaceChildren();
}
function showRows(s) {
  el('list').replaceChildren();
  el('positions').hidden=!s.count;
  const ilo=mode.value==='ilo';
  for(const row of s.rows) {
    const li=document.createElement('li');
    const date=new Date(Number(row.unlockAt)*1000).toLocaleString(document.documentElement.lang,{timeZone:'UTC'});
    const text=row.amount ? fmt(row.amount,9)+(ilo?' gsAGR':' AGR + '+fmt(row.reward,9)+' AGR')+' · '+date+' UTC' : '수령 완료';
    li.append(document.createTextNode('#'+(row.id+1n)+' · '+text));
    if(row.amount>0n && row.unlockAt<=s.now) {
      const button=document.createElement('button');button.textContent='만기 수령';button.disabled=busy;
      button.onclick=()=>submit(ilo?'claimILO':'withdraw',row.id);li.append(button);
    }
    el('list').append(li);
  }
  el('prev').disabled=busy||page===0;
  el('next').disabled=busy||BigInt((page+1)*5)>=s.count;
}
async function refresh(message) {
  clear();const tag=generation;
  const m=mode.value,n=quantity(),who=account.address;
  el('unit').textContent=unit();
  el('estimate').textContent=m==='ilo'?'예상 발행량':'30일 보상';
  el('custody').hidden=m!=='ilo';el('iloTerms').hidden=m!=='ilo';el('stakeTerms').hidden=m==='ilo';
  if(!config?.program) {action.textContent='모집 준비 중';stateText('메인넷 모집 계약 연결을 기다리고 있습니다.');return;}
  if(!who||account.chainId!==chain.id||!account.provider) {stateText('토큰포켓 연결 후 참여');return;}
  try {
    if(transport!==account.provider||!binding) {
      transport=account.provider;
      const walletProvider=new ethers.BrowserProvider(transport,undefined,{cacheTimeout:-1});
      binding=bindProgram(walletProvider,config.program,chain).then(bound=>({p:walletProvider,c:bound}));
    }
    const {p,c}=await binding;
    const s=await readPosition(c,p,who,m,n,page);
    if(!current(tag))return;
    provider=p;contracts=c;view=s;
    const [op,label]=decide(s,m,n);action.disabled=busy||!op;action.textContent=label;
    el('metrics').textContent='ILO '+fmt(s.total,6)+' USDT · '+(s.stage?'#'+s.stage+' · ×'+(11n-s.stage):'—')+
      ' · '+(s.open?'스테이킹 개방':'스테이킹 대기');
    el('holdings').textContent=fmt(s.receipts,9)+' gsAGR · '+s.badges+' NFT · '+'투표권'+' '+fmt(s.votes,6);
    el('quote').textContent=m==='ilo'?(s.stage&&n?fmt(s.units,9)+' gsAGR':'—'):
      fmt(s.reward,9)+' AGR ('+fmt(s.rate,2)+'%)';
    showRows(s);
    stateText(message||'');
  } catch(err) {if(current(tag)){binding=null;stateText(err.shortMessage||err.message);}}
}
async function submit(claim,id) {
  if(busy||!view)return;
  const who=account.address,m=mode.value,n=quantity(),snap=view,tag=generation;
  const op=claim||decide(snap,m,n)[0];
  if(!op)return;
  busy=true;action.disabled=true;mode.disabled=true;input.disabled=true;el('tx').hidden=true;
  try {
    const signer=await provider.getSigner(who);
    const p=contracts.program.connect(signer), token=(m==='stake'?contracts.agr:contracts.usdt).connect(signer);
    const fresh=await readPosition(contracts,provider,who,m,n,page);
    if(!current(tag)||who!==account.address||account.chainId!==chain.id)throw Error('연결 상태가 변경됐습니다. 다시 확인해 주세요.');
    if(!claim && (decide(fresh,m,n)[0]!==op||fresh.count!==snap.count || (m==='ilo'&&fresh.stage!==snap.stage)))
      throw Error('모집 상태 또는 승인 한도가 변경됐습니다. 다시 확인해 주세요.');
    let call,args;
    if(claim) {call=p[claim];args=[id];}
    else if(op==='approve'||op==='reset') {call=token.approve;args=[p.target,op==='reset'?0n:n];}
    else {call=p[op];args=[n,m==='ilo'?snap.stage:snap.rate,snap.count];}
    await call.staticCall(...args);
    if(!current(tag)||who!==account.address)throw Error('연결 상태가 변경됐습니다. 다시 확인해 주세요.');
    const tx=await call(...args,{chainId:chain.id});const link=el('tx');
    link.href=chain.explorer+'/tx/'+tx.hash;link.hidden=false;stateText('거래 확인을 기다리고 있습니다.');
    await tx.wait();
    if(current(tag))await refresh('거래가 확인되었습니다.');
  } catch(err) {if(current(tag))await refresh(err.shortMessage||err.message);}
  finally {
    busy=false;mode.disabled=false;input.disabled=false;
    if(view){const [op]=decide(view,mode.value,quantity());action.disabled=!op;showRows(view);}
  }
}
action.onclick=()=>submit();
function changeMode(){page=0;void refresh();}
mode.onchange=changeMode;
function route(){mode.value=location.hash==='#stake'?'buy':'ilo';changeMode();}
window.addEventListener('hashchange',route);
input.oninput=()=>{clear();clearTimeout(debounce);debounce=setTimeout(()=>refresh(),180);};
el('prev').onclick=()=>{if(!busy&&page>0){page--;void refresh();}};
el('next').onclick=()=>{if(!busy&&view&&BigInt((page+1)*5)<view.count){page++;void refresh();}};
window.addEventListener('aegora:account',()=>{page=0;el('tx').hidden=true;void refresh();});
async function init(){
  const response=await fetch('/ilo-config.json',{cache:'no-store'});
  if(!response.ok)throw Error('모집 설정을 확인할 수 없습니다.');
  config=await response.json();route();
  const timer=setInterval(()=>{if(!busy&&!document.hidden&&config.program)void refresh();},30000);
  window.addEventListener('pagehide',()=>clearInterval(timer),{once:true});
}
init().catch(err=>stateText(err.message));
