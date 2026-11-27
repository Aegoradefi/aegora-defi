import {registry,openProject,parseInput,spendPlan} from './ags-api.mjs';

import {readInvite,routeUrl} from './core/invite.mjs';

const el=id=>document.getElementById(id), account=window.AegoraAccount, chain=AegoraChains.bot;
const url=new URL(location.href), zero=ethers.ZeroAddress;
const units=(n,d)=>ethers.formatUnits(n,d).replace(/\.0$/,'');
const date=n=>new Date(Number(n)*1000).toISOString().slice(0,19).replace('T',' ')+' UTC';
const status=s=>{el('status').textContent=s;};
const modes={
  ilo:['amount'],buy:['amount','boost'],stake:['amount','boost'],transfer:['amount','id','addr'],list:['amount','id','price'],
  purchase:['id','addr'],cancel:['id'],claim:['id','amount'],withdraw:['id'],referral:[],fund:['amount'],link:['addr'],unlink:['addr']
};
let invite;
try { invite=readInvite(url); } catch { invite=null; }
let cfg,reg,transport,project,provider,plan,version=0,busy=false,page=0,timer;
const mode=()=>el('mode').value;
function fields(){
  const m=mode(),shown=modes[m];
  for(const key of ['amount','id','addr','price','boost'])el(key+'Row').hidden=!shown.includes(key);
  el('unit').textContent=['ilo','buy'].includes(m)?'USDT':['stake','fund'].includes(m)?'AGR':'AGS';
  el('addrLabel').textContent=m==='purchase'?'판매자 주소':['link','unlink'].includes(m)?'상대 프로젝트 주소':'수령 주소';
}
function invalidate(){
  ++version;plan=null;el('action').disabled=true;el('join').disabled=true;
  el('quote').textContent='';
}
function planFor(c,method,args,label){return {contract:c,method,args,label};}
async function prepare(x,who,mine,block){
  const {p,ags,hub,usdt,agr}=x,m=mode(),opt={blockTag:block.number};
  const now=BigInt(block.timestamp),n=parseInput(el('amount').value,['ilo','buy'].includes(m)?6:9);
  const id=/^\d{1,30}$/.test(el('series').value.trim())?BigInt(el('series').value.trim()):null;
  const price=parseInput(el('price').value,6),boost=el('boost').checked;
  const raw=el('other').value.trim(),other=ethers.isAddress(raw)?ethers.getAddress(raw):null;
  const label=el('mode').selectedOptions[0].textContent;
  const stop=reason=>({reason});
  if(modes[m].includes('id') && id===null)return stop('번호를 입력하세요.');
  if(modes[m].includes('amount')&&!n)return stop('참여 금액 입력');
  if(modes[m].includes('addr')&&(!other||other===zero))return stop('주소를 확인하세요.');
  if(m==='ilo'){
    if(mine!==p.target)return stop('내 프로젝트에서 참여하세요.');
    const s=await p.stage(opt);
    if(!s||n<100000000n)return stop('모집 기간과 최소 100 USDT를 확인하세요.');
    const q=units(n*(11n-s)*1000000000n/12000000n,9)+' AGS';
    const next=await spendPlan(usdt,who,p.target,n,opt)||planFor(p,'subscribe',[n,s,await p.orders(who,opt)],label);
    return {...next,detail:q};
  }
  if(m==='buy'||m==='stake'){
    if(!await p.stakingOpen(opt))return stop('스테이킹 대기');
    if(mine!==p.target && await ags.unitsOf(who,opt)===0n)return stop('내 프로젝트에서 참여하세요.');
    const amount=m==='buy'?n*1000000000n/12000000n:n;
    const q=await p.stakeQuote(who,amount,boost,opt),reward=q.base+q.bonus;
    const detail=units(q.baseBps,2)+'% + '+(boost?units(q.share*2n,18):'0')+'%p · '+units(reward,9)+' AGR';
    if(!q.base || reward>await p.freeRewards(opt))return {reason:'보상 재원 부족',detail};
    const next=await spendPlan(m==='buy'?usdt:agr,who,p.target,n,opt)||
      planFor(p,'stake',[n,m==='buy',boost,reward,await p.stakeCount(who,opt)],label);
    return {...next,detail};
  }
  if(m==='fund')return await spendPlan(agr,who,p.target,n,opt)||planFor(p,'fundRewards',[n],label);
  if(m==='referral'){
    const credit=await p.referrals(who,opt);
    return credit?{...planFor(p,'collectReferral',[],label),detail:units(credit,6)+' USDT'}:stop('잔액 부족');
  }
  if(m==='link'||m==='unlink'){
    if(x.founder!==who||other===p.target||await hub.founderOf(other,opt)===zero)return stop('프로젝트 주소를 확인하세요.');
    return planFor(hub,'setLink',[other,m==='link'],label);
  }
  if(m==='withdraw'){
    if(id>=await p.stakeCount(who,opt))return stop('번호를 입력하세요.');
    const pos=await p.stakeAt(who,id,opt);
    if(!pos.principal||pos.unlockAt>now)return stop('만기를 확인하세요.');
    return planFor(p,'withdraw',[id],label);
  }
  if(m==='purchase'){
    const o=await ags.offers(other,id,opt);
    if(!o.units||o.expiry<=now||other===who)return stop('판매 주문을 확인하세요.');
    const [floor,lock,held]=await Promise.all([p.minimumPrice(id,o.units,opt),ags.locks(other,opt),ags.unitsOf(other,opt)]);
    if(lock.until>now && held<lock.units+o.units)return stop('가산 적용 수량이 잠겨 있습니다.');
    if(o.price<floor)return stop('판매 주문을 확인하세요.');
    const next=await spendPlan(usdt,who,ags.target,o.price,opt)||planFor(ags,'buy',[other,id,o.nonce,o.price],label);
    return {...next,detail:units(o.units,9)+' AGS · '+units(o.price,6)+' USDT · '+date(o.expiry)};
  }
  if(m==='cancel')return (await ags.offers(who,id,opt)).units?planFor(ags,'cancel',[id],label):stop('판매 주문을 확인하세요.');
  if(n>await ags.balanceOf(who,id,opt))return stop('잔액 부족');
  const lock=await ags.locks(who,opt);
  if(lock.until>now && await ags.unitsOf(who,opt)-n<lock.units)return stop('가산 적용 수량이 잠겨 있습니다.');
  if(m==='transfer')return planFor(ags,'safeTransferFrom',[who,other,id,n,'0x'],label);
  if(m==='claim'){
    if((await p.series(id,opt)).unlockAt>now)return stop('만기를 확인하세요.');
    return planFor(p,'claimILO',[id,n],label);
  }
  const floor=await p.minimumPrice(id,n,opt),detail='담보 기준 최저 총액'+' · '+units(floor,6)+' USDT';
  if(price<floor)return {reason:'판매 총액을 확인하세요.',detail};
  return {...planFor(ags,'list',[id,n,price,now+7n*86400n],label),detail:detail+' · '+'7일 유효'};
}
async function rows(x,who,block,tag){
  const opt={blockTag:block.number},stake=mode()==='withdraw',count=stake?await x.p.stakeCount(who,opt):await x.ags.ownedCount(who,opt);
  const ids=Array.from({length:5},(_,i)=>count-1n-BigInt(5*page+i)).filter(i=>i>=0n);
  const values=await Promise.all(ids.map(async i=>{
    if(stake){const s=await x.p.stakeAt(who,i,opt);return '#'+i+' · '+units(s.principal,9)+' AGR · '+date(s.unlockAt);}
    const id=await x.ags.ownedAt(who,i,opt),[quantity,s]=await Promise.all([x.ags.balanceOf(who,id,opt),x.p.series(id,opt)]);
    const text='#'+id+' · '+units(quantity,9)+' AGS · '+date(s.unlockAt);
    const offer=await x.ags.offers(who,id,opt);
    if(!offer.units||offer.expiry<=BigInt(block.timestamp))return text;
    const url=new URL(location.href);url.search='';url.hash='p2p';
    url.searchParams.set('project',x.p.target);url.searchParams.set('seller',who);url.searchParams.set('id',id);
    const link=document.createElement('a');link.href=url.href;link.textContent=text+' · P2P '+units(offer.price,6)+' USDT';return link;
  }));
  if(tag!==version)return;
  el('list').replaceChildren(...values.map(v=>{const item=document.createElement('li');if(typeof v==='string')item.textContent=v;else item.append(v);return item;}));
  el('prev').disabled=busy||page===0;el('next').disabled=busy||BigInt((page+1)*5)>=count;
}
async function refresh(message){
  invalidate();const tag=version;fields();
  el('community-box').hidden=true;
  el('shareProject').href='';el('project-metrics').hidden=true;
  if(!project){el('panel').hidden=true;el('registration').hidden=true;el('summary').textContent='';el('holdings').textContent='';}
  if(!invite){status('초대 주소를 확인하세요. 새 초대 링크를 요청해 주세요.');return;}
  if(!cfg?.hub){status('메인넷 모집 계약 연결을 기다리고 있습니다.');return;}
  const who=account.address;
  if(!who||!account.provider||account.chainId!==chain.id){status('BOT 메인넷을 선택해 주세요.');return;}
  const report=s=>{if(tag===version)status(s);};
  try{
    if(transport!==account.provider || !reg){
      transport=account.provider;provider=new ethers.BrowserProvider(transport,undefined,{cacheTimeout:-1});
      reg=registry(provider,cfg.hub,chain);project=null;
    }
    const r=await reg,block=await provider.getBlock('latest'),opt={blockTag:block.number};
    const mine=await r.hub.projectOf(who,opt),requested=invite.project;
    const input=el('ref').value.trim();
    let refProject=zero;
    if(mine===zero && input && ethers.isAddress(input) && ethers.getAddress(input)!==who && ethers.getAddress(input)!==zero)
      refProject=await r.hub.projectOf(input,opt);
    const target=requested?ethers.getAddress(requested):mine!==zero?mine:refProject;
    if(tag!==version)return;
    const needsRef = !input && Boolean(invite.ref || requested);
    const invalidRef = Boolean(input) && (refProject===zero || (requested && refProject!==target));
    el('registration').hidden=mine!==zero;
    el('join').disabled=busy || needsRef || invalidRef;
    el('join').textContent=input?'프로젝트 가입':'독립 프로젝트 만들기';
    if (mine===zero && (invalidRef || (needsRef && !requested))) {
      report('추천인 주소를 확인하세요.');return;
    }
    if(target===zero){report(message||'프로젝트 가입');return;}
    const x=project?.p.target===target?project:await openProject(r,target);
    const [total,net,s,held,share,credit,nft,votes,lock]=await Promise.all([x.p.totalILO(opt),x.p.collateral(opt),x.p.stage(opt),
      x.ags.unitsOf(who,opt),x.ags.shareWad(who,opt),x.p.referrals(who,opt),x.voting.balanceOf(who,opt),x.voting.getVotes(who,opt),x.ags.locks(who,opt)]);
    if(tag!==version)return;
    project=x;el('panel').hidden=false;
    el('project-metrics').hidden=false;
    el('stage-value').textContent=s>0n?String(s)+' / 10':'—';
    el('gross-value').textContent=units(total,6)+' USDT';
    el('net-value').textContent=units(net,6)+' USDT';
    el('summary').textContent='설립자'+' '+x.founder;
    el('holdings').textContent=units(held,9)+' AGS ('+units(share*100n,18)+'%) · '+units(credit,6)+' USDT · '+nft+' NFT · '+'투표권'+' '+units(votes,6)+(lock.until>BigInt(block.timestamp)?' · 🔒 '+units(lock.units,9)+' AGS · '+date(lock.until):'');
    if(mine===target){
      const link=routeUrl(url,'core',{project:target,ref:who});
      el('earned-credit').textContent=units(credit,6)+' USDT';
      el('shareProject').href=link.href;el('shareProject').textContent=link.href;
      el('community-box').hidden=false;
      el('send-invite').hidden=typeof globalThis.navigator?.share!=='function';
    }
    const [,next]=await Promise.all([rows(x,who,block,tag),prepare(x,who,mine,block)]);
    if(tag!==version)return;
    plan=next;el('quote').textContent=next.detail||'';el('action').textContent=next.label||next.reason;
    el('action').disabled=busy||!next.method;report(message||'');
  }catch(err){if(tag===version){reg=null;report(err.shortMessage||err.message);}}
}
async function transact(registration){
  if(busy||!account.address)return;
  const tag=version,who=account.address;let next=plan;
  busy=true;el('action').disabled=el('join').disabled=true;
  let msg;
  try{
    if(registration){
      const input=el('ref').value.trim(),ref=input?ethers.getAddress(input):zero;
      const r=await reg;
      if (!invite || (input && ref===zero) || ref===who || (!input && (invite.ref || invite.project))) throw Error('추천인 주소를 확인하세요.');
      if(ref!==zero){
        const referred=await r.hub.projectOf(ref);
        if(referred===zero || (invite.project && ethers.getAddress(invite.project)!==referred))throw Error('추천인 주소를 확인하세요.');
      }
      next=planFor(r.hub,'join',[ref]);
    }
    if(!next?.method)return;
    const signer=await provider.getSigner(who),call=next.contract.connect(signer)[next.method];
    await call.staticCall(...next.args);
    if(tag!==version||who!==account.address||account.chainId!==chain.id)throw Error('연결 상태가 변경됐습니다. 다시 확인해 주세요.');
    const tx=await call(...next.args,{chainId:chain.id});el('tx').href=chain.explorer+'/tx/'+tx.hash;el('tx').hidden=false;
    status('거래 확인을 기다리고 있습니다.');await tx.wait();msg='거래가 확인되었습니다.';
    if(registration && tag===version){
      const own=await (await reg).hub.projectOf(who);url.searchParams.set('project',own);url.searchParams.delete('ref');url.searchParams.delete('recommId');
      invite=readInvite(url);el('ref').value='';
      history.replaceState(null,'',url.href);
    }
  }catch(err){msg=err.shortMessage||err.message;}
  finally{busy=false;await refresh(account.address===who?msg:undefined);}
}
function changed(){invalidate();fields();clearTimeout(timer);timer=setTimeout(()=>refresh(),180);}
for(const id of ['amount','series','price','other','ref'])el(id).oninput=changed;
el('mode').onchange=()=>{page=0;changed();};el('boost').onchange=changed;
el('prev').onclick=()=>{if(page>0){page--;void refresh();}};el('next').onclick=()=>{page++;void refresh();};
el('join').onclick=()=>transact(true);el('action').onclick=()=>transact(false);
window.addEventListener('aegora:account',()=>{page=0;project=null;reg=null;el('share-status').textContent='';el('tx').hidden=true;void refresh();});
el('ref').value=invite?.ref||'';
el('copy-invite').onclick=async()=>{
  if(el('community-box').hidden)return;
  try {
    await navigator.clipboard.writeText(el('shareProject').href);
    el('share-status').textContent='링크를 복사했습니다.';
  } catch {
    const range=document.createRange();range.selectNodeContents(el('shareProject'));
    const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
    el('share-status').textContent='선택된 링크를 복사하세요.';
  }
};
el('send-invite').onclick=async()=>{
  if(el('community-box').hidden)return;
  try { await navigator.share({title:'Aegora',url:el('shareProject').href}); }
  catch(err){ if(err.name!=='AbortError')el('share-status').textContent='링크 복사를 이용하세요.'; }
};
const initialMode=()=>location.hash==='#p2p'?'purchase':location.hash==='#stake'?'buy':location.hash==='#community'?'referral':'ilo';
el('mode').value=initialMode();el('other').value=url.searchParams.get('seller')||'';el('series').value=url.searchParams.get('id')||'';
window.addEventListener('hashchange',()=>{el('mode').value=initialMode();page=0;void refresh();});
fetch('/ilo-config.json',{cache:'no-store'}).then(r=>r.json()).then(value=>{cfg=value;void refresh();
  const timerId=setInterval(()=>{if(!busy&&!document.hidden)void refresh();},30000);
  window.addEventListener('pagehide',()=>clearInterval(timerId),{once:true});
}).catch(err=>status(err.message));
