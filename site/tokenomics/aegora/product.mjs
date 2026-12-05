import {plans, estimate} from './rates.mjs';
const $ = id => document.getElementById(id);
const wallet = window.AegoraAccount, chain = AegoraChains.bot;
const currentPlan = () => Number(document.querySelector('[name=plan]:checked').value);
const fmt = (x,n=6) => ethers.formatUnits(x,n).replace(/\.0$/,'');
const percent = bps => (bps/100).toFixed(2)+'%';
const abi = [
  'function collateral() view returns(address)','function agr() view returns(address)','function fed() view returns(address)',
  'function productPolicy(uint16) pure returns(uint16,uint256,uint256)','function balanceOf(address) view returns(uint256)',
  'function baseDue(address) view returns(uint256,bool)','function baseReserve() view returns(uint256)',
  'function productCount(address) view returns(uint256)','function productAt(address,uint256) view returns(uint128 principal,uint64 last,uint64 maturity,uint128 openingPrincipal,uint16 durationDays,uint256 closedFixedAccrual,uint256 claimedValue)',
  'function productQuote(address,uint256) view returns(uint256 valueUSDR,uint256 agrOut)','function inventory() view returns(address)',
  'function claimBase()','function checkpointBase(address)','function openProduct(uint16,uint128)','function releaseProduct(uint256,uint128)','function claimProduct(uint256,uint256)'
];
let entry, observation, snapshot, seq=0, busy=false;
function units(id) {
  const v=$(id).value.trim();
  if (!/^\d{1,32}(\.\d{1,6})?$/.test(v)) return 0n;
  return ethers.parseUnits(v,6);
}
function quote() {
  const amount=units('amount'),days=currentPlan();
  const upper = observation?.upperBps;
  const daily = estimate(amount, days, 1, upper);
  const value = (n, unit) => n == null ? '관측 대기' : fmt(n) + ' ' + unit;
  $('daily').textContent = amount ? value(daily.agr, 'USDR 상당') : '금액을 확인하세요';
  $('base-daily').textContent = amount ? value(daily.base, 'USDR') : '—';
  $('term-forecast').hidden = !days;
  if (days) {
    $('forecast-title').textContent = days + '일 만기 예상';
    const term = estimate(amount, days, days, upper);
    const percentAmount = estimate(100000000n, days, days, upper).total;
    $('term-percent').textContent = percentAmount == null ? '관측 대기' : fmt((percentAmount + 5000n) / 10000n, 2) + '%';
    $('term-base').textContent = amount ? value(term.base, 'USDR') : '—';
    $('term-agr').textContent = amount ? value(term.agr, 'USDR 상당') : '—';
    $('term-total').textContent = amount ? value(term.total, 'USDR 상당') : '—';
    $('term-gross').textContent = amount ? value(term.total == null ? null : amount + term.total, 'USDR 상당') : '—';
  }
  $('unlock').textContent=days ? '참여 후 '+days+'일 이후' : '언제든지';
}
async function getRate() {
  try {
    const response=await fetch('/api/tokenomics/fed',{cache:'no-store'});
    if (!response.ok) throw Error();
    const data=await response.json();
    if (data.series!=='DFEDTARU' || !Number.isInteger(data.upperBps) || data.baseBps!==Math.max(0,data.upperBps-200)) throw Error();
    observation=data;
    $('base-rate').textContent='연 '+percent(data.baseBps);
    $('observation').textContent=data.date+' 공식 관측 기준 · 연준 상단 '+percent(data.upperBps);
  } catch {
    observation=null;$('base-rate').textContent='확인 전';$('observation').textContent='공식 관측값을 조회할 수 없습니다.';
  }
  quote();
}
function allowed(action) {
  const s=snapshot;
  if (!s || busy) return false;
  if (action==='open') return units('amount')>0n && units('amount')<=s.balance;
  if (action==='claim-base') return s.base[0]>0n && s.reserve>0n;
  if (action==='checkpoint') return s.base[1];
  if (!s.pos) return false;
  if (action==='release') return units('release-amount')>0n && units('release-amount')<=s.pos.principal && s.now>=s.pos.maturity;
  return s.reward>0n && s.reward<=s.stock;
}
const actions=['open','checkpoint','claim-base','release','claim-agr'];
function buttons(){for(const action of actions) $(action).disabled=!allowed(action);}
async function readAccount(provider,who,ordinal) {
  if ((await provider.getNetwork()).chainId!==chain.id) throw Error('BOT 네트워크를 확인하세요.');
  const block=await provider.getBlock('latest'), opt={blockTag:block.number};
  const v=new ethers.Contract(entry.vault,abi,provider);
  const [backing,rewardToken,fed,inventory,planRates]=await Promise.all([
    v.collateral(opt),v.agr(opt),v.fed(opt),v.inventory(opt),Promise.all([...plans.keys()].map(d=>v.productPolicy(d,opt)))
  ]);
  if (backing!==chain.assets[0].address || rewardToken!==ethers.getAddress(entry.agr) ||
    planRates.some((policy,i)=>policy.some((part,j)=>part!==[...plans.values()][i][j]))) throw Error('상품 계약과 참여 자산을 확인하세요.');
  const [balance,count]=await Promise.all([v.balanceOf(who,opt),v.productCount(who,opt)]);
  const book=new ethers.Contract(fed,['function nextDay() view returns(uint256)','function firstDay() view returns(uint256)'],provider);
  const s={v,who,balance,count,now:BigInt(block.timestamp),base:[0n,false],reserve:0n,reward:0n,stock:0n,paidThrough:null};
  try {
    const [base,reserve,day,first]=await Promise.all([v.baseDue(who,opt),v.baseReserve(opt),book.nextDay(opt),book.firstDay(opt)]);
    s.base=base;s.reserve=reserve;s.paidThrough=day>first?new Date(Number(day-1n)*86400000).toISOString().slice(0,10):'관측 대기';
  } catch { s.baseError=true; }
  const num=ordinal===''?count:/^[1-9]\d{0,18}$/.test(ordinal)?BigInt(ordinal):0n;
  if(num>0n && num<=count) {
    s.id=num-1n;s.pos=await v.productAt(who,s.id,opt);
    try{
      const [q,stock]=await Promise.all([v.productQuote(who,s.id,opt),
        new ethers.Contract(rewardToken,['function balanceOf(address) view returns(uint256)'],provider).balanceOf(inventory,opt)]);
      s.reward=q.agrOut;s.stock=stock;
    }catch{s.priceError=true;}
  }
  return s;
}
async function refresh() {
  const tag=++seq; snapshot=null;buttons();
  $('wallet-info').textContent=$('book-info').textContent=$('position-info').textContent='';$('positions').hidden=true;
  if (!entry?.vault || !entry?.agr) { $('state').textContent='상품 계약 연결 대기 · 예상 보상을 확인할 수 있습니다.'; return; }
  if (!wallet?.address || wallet.chainId!==chain.id) { $('state').textContent='BOT 네트워크에서 지갑을 연결하세요.';return; }
  try {
    const s=await readAccount(new ethers.BrowserProvider(wallet.provider,undefined,{cacheTimeout:-1}),wallet.address,$('position').value);
    if (tag!==seq) return;
    snapshot=s;$('state').textContent='BOT 네트워크';
    $('wallet-info').textContent='지갑 잔액 '+fmt(s.balance)+' USDR · 기본이자 '+(s.baseError?'조회 실패':fmt(s.base[0])+' USDR')+(s.base[1]?' · 이전 보유 내역 갱신 필요':'')+(s.base[0]>s.reserve?' · 현재 지급 가능 '+fmt(s.reserve)+' USDR':'');
    $('book-info').textContent='계약에 반영된 공식 관측일 '+(s.paidThrough??'확인 전');
    $('positions').hidden=s.count===0n;$('position').max=String(s.count);
    if (s.pos) {
      $('position').value=String(s.id+1n);
      $('position-info').textContent='원금 '+fmt(s.pos.principal)+' USDR · '+(s.pos.maturity?'만기 '+new Date(Number(s.pos.maturity)*1000).toLocaleString():'유동형')+' · 미청구 AGR '+(s.priceError?'가격 확인 전':fmt(s.reward,9))+(s.reward>s.stock?' · AGR 지급 재원 부족':'');
    }
    buttons();
  } catch(e){if(tag===seq)$('state').textContent=e.shortMessage||e.message;}
}
async function send(action) {
  if (!allowed(action)) return;
  const old=snapshot, tag=seq, days=currentPlan(),input=units('amount'),release=units('release-amount');
  const provider=new ethers.BrowserProvider(wallet.provider,undefined,{cacheTimeout:-1});
  busy=true;buttons();$('tx').hidden=true;$('result').textContent='';
  try{
    const signer=await provider.getSigner(old.who),v=old.v.connect(signer);
    const [method,args]={
      open:['openProduct',[days,input]], checkpoint:['checkpointBase',[old.who]], 'claim-base':['claimBase',[]],
      release:['releaseProduct',[old.id,release]],'claim-agr':['claimProduct',[old.id,old.reward]]
    }[action];
    const fn=v[method];await fn.staticCall(...args);
    if (tag!==seq || wallet.address!==old.who || wallet.chainId!==chain.id || days!==currentPlan() || input!==units('amount') || release!==units('release-amount')) throw Error('입력 또는 지갑이 변경됐습니다. 다시 확인하세요.');
    const tx=await fn(...args,{chainId:chain.id});$('tx').href=chain.explorer+'/tx/'+tx.hash;$('tx').hidden=false;
    $('result').textContent='거래 확인 중';await tx.wait();$('result').textContent='거래 완료';
    if (action==='open') $('position').value='';
  } catch(e){$('result').textContent=e.shortMessage||e.message;}
  finally{busy=false;await refresh();}
}
document.querySelectorAll('[name=plan]').forEach(el=>el.onchange=quote);
$('amount').oninput=()=>{quote();buttons();};$('release-amount').oninput=buttons;
$('position').onchange=()=>{void refresh();};
window.addEventListener('aegora:account',()=>{$('position').value='';$('tx').hidden=true;void refresh();});
for(const action of actions) $(action).onclick=()=>void send(action);
quote();void getRate();
try {const r=await fetch('/ilo-config.json',{cache:'no-store'});if(!r.ok)throw Error();entry=(await r.json())['bot-usdt'];}catch{}
await refresh();
setInterval(()=>{if(!document.hidden&&!busy)void refresh();},60000);
setInterval(()=>{if(!document.hidden)void getRate();},300000);
