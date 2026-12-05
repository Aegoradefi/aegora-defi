const byId = name => document.getElementById('usdr-'+name);
const panel = document.getElementById('usdr');
const op = byId('op'), amount = byId('amount'), ordinal = byId('position'), send = byId('send');
const wallet = window.AegoraAccount;
const tokenABI = ['function balanceOf(address) view returns(uint256)','function allowance(address,address) view returns(uint256)','function approve(address,uint256) returns(bool)'];
const vaultABI = [...tokenABI,'function collateral() view returns(address)','function agr() view returns(address)','function terms() view returns(address)',
  'function EPOCH() view returns(uint256)','function FIXED_BPS() view returns(uint256)','function EXIT_FEE_BPS() view returns(uint256)',
  'function positionCountOf(address) view returns(uint256)','function positionAt(address,uint256) view returns(uint256)',
  'function positions(uint256) view returns(address owner,uint64 opened,uint256 deposited,uint256 principal,uint256 closedPeriod,uint256 nextPeriod,uint256 changeIndex,uint256 earned)',
  'function preview(uint256) view returns(uint256 next,uint256 index,uint256 earned,uint256 completed)',
  'function issue(uint256)','function redemptionQuote(uint256) view returns(uint256 burnAGR,uint256 price)','function redeem(uint256,uint256)','function stake(uint256)','function withdraw(uint256,uint256)','function claim(uint256,uint256)','function checkpoint(uint256)'];
const policyABI = ['function termsAt(uint256) view returns(uint256 variableBps,uint256 price)'];
const format = ethers.formatUnits;
let chain,asset,entry,reader,state,requestId=0,contextId=0,busy=false;
const positionAction=()=>op.value==='withdraw'||op.value==='claim';

function units() {
  const text=amount.value.trim().replace(',','.');
  const decimals=op.value==='claim'?9:6;
  if (!new RegExp('^\\d{1,25}(?:\\.\\d{1,'+decimals+'})?$').test(text)) return 0n;
  return ethers.parseUnits(text,decimals);
}
// Same ceiling as the vault. The signed maximum stays bound to the displayed quote.
function requiredAGR(n, price) {
  return (n * 1000000000n + price - 1n) / price;
}
function action() {
  if (!entry?.vault) return [null,'납입 계약 미연결'];
  if (!wallet.address) return ['connect','지갑 연결'];
  if (wallet.chainId!==chain.id) return ['switch',chain.name+' · '+'참여 네트워크를 확인해 주세요.'];
  if (!state) return [null,'계약 확인 중'];
  if (positionAction() && !state.id) return [null,'예치 번호'];
  if (op.value==='claim' && state.rewardError) return [null,'연결 확인 필요'];
  if (op.value==='claim' && state.quote.next<state.quote.completed) return ['checkpoint','이전 에포크 정산'];
  const n=units();
  if (!n) return [null,'참여 금액 입력'];
  if (op.value==='issue') {
    if (n>state.stableBalance) return [null,'잔액 부족'];
    if (n>state.allowance) return state.allowance?['reset','기존 승인 초기화']:['approve','입력 금액 승인'];
  }
  if ((op.value==='stake'||op.value==='redeem') && n>state.liquid) return [null,'잔액 부족'];
  if (op.value==='redeem') {
    if (!state.burnPrice) return [null,'소각 견적 확인 필요'];
    const burn = requiredAGR(n,state.burnPrice);
    if (burn>state.agrBalance) return [null,'소각할 AGR 잔액 부족'];
    if (burn>state.agrAllowance) return ['approveAGR','AGR 소각 수량 승인'];
  }
  if (op.value==='withdraw' && n>state.position.principal) return [null,'잔액 부족'];
  if (op.value==='claim' && (n>state.quote.earned || n>state.inventory)) return [null,'잔액 부족'];
  return [op.value,op.selectedOptions[0].textContent];
}
function render(){
  const [method,label]=action();
  send.disabled=busy||!method;send.textContent=label;
  op.disabled=amount.disabled=ordinal.disabled=busy;
  byId('position-field').hidden=!positionAction();
  byId('unit').textContent=op.value==='claim'?'AGR':op.value==='issue'?asset?.symbol||'':'USDR';
  const n=units();
  let quote='';
  if (n && op.value==='withdraw' && state?.position && n<=state.position.principal) {
    const used=state.position.deposited-state.position.principal;
    const fee=(used+n+9n)/10n-(used+9n)/10n;
    quote='수수료'+' '+format(fee,6)+' USDR · '+'수령액'+' '+format(n-fee,6)+' USDR';
  } else if (n && (op.value==='issue'||op.value==='redeem')) {
    quote='수령액'+' '+format(n,6)+' '+(op.value==='issue'?'USDR':asset?.symbol||'');
    if (op.value==='redeem') {
      quote += ' · '+ '소각' +' '+format(n,6)+' USDR + '+(state?.burnPrice
        ? format(requiredAGR(n,state.burnPrice),9)+' AGR' : '소각 견적 확인 필요');
    }
  }
  byId('net').textContent=quote;
  byId('terms').textContent=state?.rates?'변동이율'+' '+format(state.rates.variableBps,2)+'% · 1 AGR = '+format(state.rates.price,6)+' USDR':'';
  const balances=[];
  if(state) {
    if(state.stableBalance!==undefined) balances.push(format(state.stableBalance,6)+' '+asset.symbol);
    balances.push(format(state.liquid,6)+' USDR');
    if (state.agrBalance!==undefined) balances.push(format(state.agrBalance,9)+' AGR');
    if (positionAction() && state.position) {
      balances.push('예치 원금'+' '+format(state.position.principal,6)+' USDR');
      if(state.quote)balances.push('미수령 보상'+' '+format(state.quote.earned,9)+' AGR');
    }
  }
  byId('balances').textContent=balances.join(' · ');
}
async function read(provider,who){
  const vault=new ethers.Contract(entry.vault,vaultABI,provider);
  const token=new ethers.Contract(asset.address,tokenABI,provider);
  const agr=new ethers.Contract(entry.agr,tokenABI,provider);
  const block=await provider.getBlock('latest');
  if (!block || (await provider.getNetwork()).chainId!==chain.id) throw Error('참여 네트워크를 확인해 주세요.');
  const opts={blockTag:block.number};
  const [backing,reward,policy,epoch,fixed,fee,liquid,count]=await Promise.all([
    vault.collateral(opts),vault.agr(opts),vault.terms(opts),vault.EPOCH(opts),vault.FIXED_BPS(opts),vault.EXIT_FEE_BPS(opts),
    vault.balanceOf(who,opts),vault.positionCountOf(who,opts)]);
  if(backing!==ethers.getAddress(token.target) || reward!==ethers.getAddress(agr.target) || epoch!==28800n || fixed!==10n || fee!==1000n)
    throw Error('모집 계약과 참여 자산을 확인할 수 없습니다.');
  const data={vault,token,agr,liquid,count};
  if (op.value==='issue') {
    [data.stableBalance,data.allowance]=await Promise.all([token.balanceOf(who,opts),token.allowance(who,vault.target,opts)]);
  }
  if (op.value==='redeem') {
    try {
      const [quote,balance,allowance] = await Promise.all([
        vault.redemptionQuote(1n,opts),agr.balanceOf(who,opts),agr.allowance(who,vault.target,opts)
      ]);
      data.burnPrice=quote.price;
      data.agrBalance=balance;
      data.agrAllowance=allowance;
    } catch { /* Leave redemption disabled until all required terms are available. */ }
  }
  // Internal position releases do not depend on a reward price.
  try{data.rates=await new ethers.Contract(policy,policyABI,provider).termsAt(block.timestamp,opts);}catch{}
  const index=ordinal.value===''?count:/^\d{1,24}$/.test(ordinal.value)?BigInt(ordinal.value):0n;
  if (positionAction() && index>0n && index<=count){
    data.index=index;
    data.id=await vault.positionAt(who,index-1n,opts);
    data.position=await vault.positions(data.id,opts);
    if (op.value==='claim') {
      try {
        [data.quote,data.inventory]=await Promise.all([vault.preview(data.id,opts),agr.balanceOf(vault.target,opts)]);
      } catch {data.rewardError=true;}
    }
  }
  return data;
}
async function refresh(message=''){
  const tag=++requestId;
  state=null;render();
  byId('status').textContent=message;
  if (!reader || !panel.open || !wallet.address || wallet.chainId!==chain?.id) return;
  try {
    const next=await read(reader,wallet.address);
    if(tag!==requestId)return;
    state=next;
    if(ordinal.value==='' && next.count)ordinal.value=String(next.count);
    ordinal.max=String(next.count);
    if(next.rewardError) byId('status').textContent='연결 확인 필요';
  } catch(e) {if(tag===requestId)byId('status').textContent=e.shortMessage||e.message;}
  if(tag===requestId)render();
}

function select(id,config) {
  const nextChain=id==='bot-usdt'?AegoraChains.bot:id==='pol-usdc'?AegoraChains.polygon:null;
  if(chain===nextChain && entry===config)return;
  contextId++;requestId++;reader?.destroy();reader=null;state=null;entry=config;chain=nextChain;
  const redemptionLink=window.location?.hash==='#usdr';
  panel.hidden=!chain || (!redemptionLink && (!entry?.vault || !entry?.agr));
  amount.value=ordinal.value='';op.value='issue';byId('tx').hidden=true;
  if(!chain){panel.open=false;return;}
  asset=chain.assets.find(t=>t.symbol===(id==='bot-usdt'?'USDT':'USDC'));
  if(entry?.vault && entry?.agr) reader=new ethers.JsonRpcProvider(chain.rpc);
  if (redemptionLink) { op.value='redeem';panel.open=true; }
  void refresh();
}
window.AegoraUSDR={select};
window.addEventListener('aegora:account',()=>{contextId++;ordinal.value='';byId('tx').hidden=true;void refresh();});
panel.addEventListener('toggle',()=>void refresh());
op.onchange=()=>{contextId++;amount.value='';void refresh();};
ordinal.onchange=()=>{contextId++;void refresh();};
amount.oninput=render;
setInterval(()=>{if(panel.open && !busy && !document.hidden)void refresh();},30000);
send.onclick=async()=>{
  const [method]=action();
  if (!method||busy||panel.hidden)return;
  if (method==='connect'){await wallet.connect();return;}
  if (method==='switch'){try{await wallet.switchNetwork(chain.id);}catch(e){byId('status').textContent=e.message;}return;}
  const who=wallet.address,version=contextId,network=chain,oldPosition=state.id,n=units();
  const maxAGR=op.value==='redeem'?requiredAGR(n,state.burnPrice):0n;
  const unchanged=()=>version===contextId && who===wallet.address && network.id===wallet.chainId;
  busy=true;requestId++;render();byId('tx').hidden=true;
  let message='';
  try{
    const provider=new ethers.BrowserProvider(wallet.provider,undefined,{cacheTimeout:-1});
    const current=await read(provider,who);
    if(!unchanged())throw Error('연결 상태가 변경됐습니다. 다시 확인해 주세요.');
    state=current;
    if (method!==action()[0] || current.id!==oldPosition)throw Error('모집 상태 또는 승인 한도가 변경됐습니다. 다시 확인해 주세요.');
    const signer=await provider.getSigner(who);
    if (op.value==='redeem' && requiredAGR(n,current.burnPrice)>maxAGR)
      throw Error('소각 수량이 증가했습니다. 다시 확인해 주세요.');
    const approval=method==='approve'||method==='reset'||method==='approveAGR';
    const approvalToken=method==='approveAGR'?current.agr:current.token;
    const fn=approval?approvalToken.connect(signer).approve:current.vault.connect(signer)[method];
    let args=[n];
    if (approval) {
      const limit=method==='approveAGR'?requiredAGR(n,current.burnPrice):n;
      args=[current.vault.target,method==='reset'?0n:limit];
    } else if (method==='redeem') args=[n,maxAGR];
    else if (method==='checkpoint') args=[current.id];
    else if (positionAction()) args=[current.id,n];
    await fn.staticCall(...args);
    if(!unchanged())throw Error('연결 상태가 변경됐습니다. 다시 확인해 주세요.');
    const tx=await fn(...args,{chainId:network.id});
    if(unchanged()){
      byId('tx').href=network.explorer+'/tx/'+tx.hash;byId('tx').hidden=false;
      byId('status').textContent='거래 확인을 기다리고 있습니다.';
    }
    if((await tx.wait()).status!==1)throw Error('거래가 완료되지 않았습니다.');
    message='거래 완료';
  }catch(e){message=e.shortMessage||e.message;}
  finally{busy=false;await refresh(unchanged()?message:'');}
};
