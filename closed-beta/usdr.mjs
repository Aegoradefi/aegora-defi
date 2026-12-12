const byId = name => document.getElementById('usdr-'+name);
const panel = document.getElementById('usdr');
const op = byId('op'), amount = byId('amount'), ordinal = byId('position'), send = byId('send');
const wallet = window.AegoraAccount;
const tokenABI = ['function balanceOf(address) view returns(uint256)','function allowance(address,address) view returns(uint256)','function approve(address,uint256) returns(bool)'];
const vaultABI = [...tokenABI,'function collateral() view returns(address)','function agr() view returns(address)','function terms() view returns(address)',
  'function EPOCH() view returns(uint256)','function FIXED_BPS() view returns(uint256)','function EXIT_FEE_BPS() view returns(uint256)',
  'function feeRecipient() view returns(address)','function withdrawalQuote(uint256,uint256) view returns(uint256 fee,uint256 net)',
  'function positionCountOf(address) view returns(uint256)','function positionAt(address,uint256) view returns(uint256)',
  'function positions(uint256) view returns(address owner,uint64 opened,uint256 deposited,uint256 principal,uint256 closedPeriod,uint256 nextPeriod,uint256 changeIndex,uint256 earned)',
  'function preview(uint256) view returns(uint256 next,uint256 index,uint256 earned,uint256 completed)',
  'function issue(uint256)','function redeem(uint256)','function stake(uint256)','function withdraw(uint256,uint256)','function claim(uint256,uint256)','function checkpoint(uint256)'];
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
// BOT remains available for historic withdrawals. Future intake is limited
// to the native six-decimal USDC on Polygon PoS, never a symbol-only match.
function acceptsDeposits() {
  return chain?.id===137n && asset?.symbol==='USDC' && asset.decimals===6 &&
    asset.address.toLowerCase()==='0x3c499c542cef5e3811e1192ce70d8cc03d5c3359';
}
function action() {
  if (['issue','stake'].includes(op.value) && !acceptsDeposits()) return [null,'신규 납입 중단'];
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
  if (op.value==='withdraw') {
    if (n>state.position.principal) return [null,'잔액 부족'];
    if (state.exitQuote?.amount!==n) return [null,'계약 확인 중'];
  }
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
  if (op.value==='withdraw' && n && state?.exitQuote?.amount===n) {
    const {fee,net}=state.exitQuote;
    quote='수수료'+' '+format(fee,6)+' USDR · '+'수령액'+' '+format(net,6)+' USDR · '+'수익금고'+' '+state.feeWallet;
  } else if (n && (op.value==='issue'||op.value==='redeem')) {
    quote='수령액'+' '+format(n,6)+' '+(op.value==='issue'?'USDR':asset?.symbol||'');
  }
  byId('net').textContent=quote;
  byId('terms').textContent=state?.rates?'변동이율'+' '+format(state.rates.variableBps,2)+'% · 1 AGR = '+format(state.rates.price,6)+' USDR':'';
  const balances=[];
  if(state) {
    if(state.stableBalance!==undefined) balances.push(format(state.stableBalance,6)+' '+asset.symbol);
    balances.push(format(state.liquid,6)+' USDR');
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
  const [backing,reward,policy,epoch,fixed,fee,feeWallet,liquid,count]=await Promise.all([
    vault.collateral(opts),vault.agr(opts),vault.terms(opts),vault.EPOCH(opts),vault.FIXED_BPS(opts),vault.EXIT_FEE_BPS(opts),vault.feeRecipient(opts),
    vault.balanceOf(who,opts),vault.positionCountOf(who,opts)]);
  if(backing!==ethers.getAddress(token.target) || reward!==ethers.getAddress(agr.target) || epoch!==28800n || fixed!==10n || fee!==500n || feeWallet!==AegoraRevenueWallet)
    throw Error('모집 계약과 참여 자산을 확인할 수 없습니다.');
  const data={vault,token,liquid,count,feeWallet};
  if (op.value==='issue') {
    [data.stableBalance,data.allowance]=await Promise.all([token.balanceOf(who,opts),token.allowance(who,vault.target,opts)]);
  }
  // Principal withdrawals must work even if the reward pricing service or AGR token is unavailable.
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
let quoteRequest=0;
async function quoteWithdrawal(){
  const tag=++quoteRequest, current=state, n=units();
  if(current)current.exitQuote=null;
  render();
  if(op.value!=='withdraw' || !current?.id || !n || n>current.position.principal)return;
  try{
    const {fee,net}=await current.vault.withdrawalQuote(current.id,n);
    if(tag!==quoteRequest || current!==state)return;
    current.exitQuote={amount:n,fee,net};
  }catch(e){if(tag===quoteRequest && current===state)byId('status').textContent=e.shortMessage||e.message;}
  render();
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
  if(tag===requestId)await quoteWithdrawal();
}

function select(id,config) {
  const nextChain=id==='bot-usdt'?AegoraChains.bot:id==='pol-usdc'?AegoraChains.polygon:null;
  if(chain===nextChain && entry===config)return;
  contextId++;requestId++;reader?.destroy();reader=null;state=null;entry=config;chain=nextChain;
  panel.hidden=!chain || !entry?.vault || !entry?.agr;amount.value=ordinal.value='';op.value='issue';byId('tx').hidden=true;
  if(!chain){panel.open=false;return;}
  asset=chain.assets.find(t=>t.symbol===(id==='bot-usdt'?'USDT':'USDC'));
  for (const option of op.options || []) {
    if (['issue','stake'].includes(option.value)) option.disabled=!acceptsDeposits();
  }
  if (!acceptsDeposits()) op.value='withdraw';
  if(entry?.vault && entry?.agr) reader=new ethers.JsonRpcProvider(chain.rpc);
  void refresh();
}
window.AegoraUSDR={select};
window.addEventListener('aegora:account',()=>{contextId++;ordinal.value='';byId('tx').hidden=true;void refresh();});
panel.addEventListener('toggle',()=>void refresh());
op.onchange=()=>{contextId++;amount.value='';void refresh();};
ordinal.onchange=()=>{contextId++;void refresh();};
amount.oninput=quoteWithdrawal;
setInterval(()=>{if(panel.open && !busy && !document.hidden)void refresh();},30000);
send.onclick=async()=>{
  const [method]=action();
  if (!method||busy||panel.hidden)return;
  if (method==='connect'){await wallet.connect();return;}
  if (method==='switch'){try{await wallet.switchNetwork(chain.id);}catch(e){byId('status').textContent=e.message;}return;}
  const who=wallet.address,version=contextId,network=chain,oldPosition=state.id,n=units(),displayedQuote=state.exitQuote;
  const unchanged=()=>version===contextId && who===wallet.address && network.id===wallet.chainId;
  busy=true;requestId++;render();byId('tx').hidden=true;
  let message='';
  try{
    const provider=new ethers.BrowserProvider(wallet.provider,undefined,{cacheTimeout:-1});
    const current=await read(provider,who);
    if(!unchanged())throw Error('연결 상태가 변경됐습니다. 다시 확인해 주세요.');
    if(method==='withdraw' && current.id===oldPosition){
      const {fee,net}=await current.vault.withdrawalQuote(current.id,n);
      if(!unchanged() || net<displayedQuote.net)throw Error('모집 상태 또는 승인 한도가 변경됐습니다. 다시 확인해 주세요.');
      current.exitQuote={amount:n,fee,net};
    }
    state=current;
    if (method!==action()[0] || current.id!==oldPosition)throw Error('모집 상태 또는 승인 한도가 변경됐습니다. 다시 확인해 주세요.');
    const signer=await provider.getSigner(who);
    const approval=method==='approve'||method==='reset';
    const fn=approval?current.token.connect(signer).approve:current.vault.connect(signer)[method];
    const args=approval?[current.vault.target,method==='reset'?0n:n]:method==='checkpoint'?[current.id]:positionAction()?[current.id,n]:[n];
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
