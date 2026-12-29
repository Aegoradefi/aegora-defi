import {operator} from '../bot.mjs';
const wallet=window.AegoraAccount;
const id=name=>document.getElementById('pol-'+name);
const pins={membership:'0x089c8f402d7d04a9e4a4367ee4413eeaec61345a6a7bc521bde103fd17c8fa4a'};
const reasons={
  awaiting_finality:'Polygon에서 거래 확정을 기다립니다. 잠시 후 같은 해시로 다시 확인하세요.',
  invalid_deployment:'배포 코드, 운영 계정 또는 네트워크가 일치하지 않습니다. 거래 내역을 확인하세요.',
  already_registered:'등록된 계약이 있습니다. 화면을 새로고침하세요.',
  reverted:'배포 거래가 실패했습니다. 가스비와 지갑의 실패 사유를 확인하세요.',
  verification_unavailable:'Polygon에서 거래를 확인하지 못했습니다. 배포를 반복하지 말고 거래 해시로 다시 확인하세요.'
};
const active=()=>wallet?.address===operator && wallet.chainId===137n && !!wallet.provider;
function info(text){id('message').textContent=text;}
let version=0, busy=false, review=null, registered=false;
function key(){return 'aegora.polygon.137.'+id('kind').value+'.'+operator;}
function saved(){try{return localStorage.getItem(key());}catch{return null;}}
function controls(){
  const hash=id('receipt').value.trim();
  const pending=!!hash || !!saved();
  id('tx').hidden=registered || !ethers.isHexString(hash,32);
  if(!id('tx').hidden)id('tx').href='https://polygonscan.com/tx/'+hash;
  id('prepare').disabled=busy || registered || pending;
  id('deploy').disabled=busy || registered || pending || !review;
  id('register').disabled=busy || registered || !ethers.isHexString(id('receipt').value.trim(),32);
  id('kind').disabled=busy;
  id('receipt').disabled=registered || busy;
  id('actions').hidden=registered;
}
function clear(){review=null;id('review').hidden=true;}
function guard(tag){
  if(!active() || version!==tag)throw Error('연결한 지갑과 네트워크를 다시 확인하세요.');
}
async function api(action,kind,txHash){
  const res=await fetch('/api/polygon/'+action,{method:'POST',credentials:'same-origin',cache:'no-store',
    headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,txHash}),signal:AbortSignal.timeout(30000)});
  const data=await res.json();
  if(!res.ok){
    if(data?.error==='reverted' && saved()===txHash){
      try{localStorage.removeItem(key());}catch{}
      id('receipt').value='';
    }
    if(action==='estimate' && data?.error==='verification_unavailable')throw Error('Polygon 가스비를 조회하지 못했습니다. 거래는 전송되지 않았습니다.');
    throw Error(reasons[data?.error] || '운영 지갑으로 Polygon에 다시 연결하세요.');
  }
  return data;
}
async function run(fn){
  if(busy || !active())return;
  const tag=version;
  busy=true;controls();
  try{await fn(tag,id('kind').value);}
  catch(e){
    if(tag===version){
      clear();
      info(e.code===4001?'서명을 취소했습니다.':e.shortMessage || e.message);
    }
  }finally{if(tag===version){busy=false;controls();}}
}
function showCurrent(record){
  registered=true;clear();
  id('contract').href='https://polygonscan.com/address/'+record.address;
  id('contract').textContent='Polygon PoS · '+record.address;
  id('contract').hidden=false;
  info('등록된 회원 계약 주소입니다. 다시 배포할 필요가 없습니다.');
}
async function plan(tag,kind){
  const data=await api('plan',kind);
  guard(tag);
  if(data.current){showCurrent(data.current);return;}
  if(data.operator!==operator || data.chainId!==137 || data.kind!==kind ||
     !Object.hasOwn(pins,kind) || ethers.keccak256(data.bytecode)!==pins[kind] || data.hash!==pins[kind])
    throw Error('배포 코드가 현재 버전과 일치하지 않습니다.');
  return data;
}
function reset(){
  version++;busy=false;registered=false;clear();
  id('setup').hidden=!active();
  id('contract').hidden=true;
  id('receipt').value='';
  info('');
  if(!active())return;
  id('receipt').value=saved() || '';
  void run(async(tag,kind)=>{
    info('등록 상태를 확인합니다.');
    if(await plan(tag,kind))info(saved()?'이전 배포 거래가 있습니다. 거래를 다시 보내지 말고 확정을 확인하세요.':
      '처음 배포할 때는 예상 가스비부터 확인하세요. USDC는 이동하지 않습니다.');
  });
}
id('prepare').onclick=()=>run(async(tag,kind)=>{
  clear();
  const data=await plan(tag,kind);
  if(!data || saved())return;
  const tx={from:operator,chainId:'0x89',data:data.bytecode,value:'0x0'};
  const send=(method,params=[])=>wallet.provider.request({method,params});
  const confirmWallet=async()=>{
    const [chain,accounts]=await Promise.all([send('eth_chainId'),send('eth_accounts')]);
    guard(tag);
    if(BigInt(chain)!==137n || !accounts?.[0] || ethers.getAddress(accounts[0])!==operator)
      throw Error('Polygon 운영 지갑과 네트워크를 확인하세요.');
  };
  await confirmWallet();
  let gas,price,balance,viaServer=false;
  try{
    [gas,price,balance]=await Promise.all([send('eth_estimateGas',[tx]),send('eth_gasPrice'),send('eth_getBalance',[operator,'latest'])]);
  }catch(error){
    guard(tag);
    if([4001,-32002,3].includes(Number(error?.code)) || error?.revert || error?.data?.startsWith?.('0x') ||
       !/failed to fetch|network ?error|network request failed|load failed|timed? ?out/i.test(error?.message))throw error;
    info('지갑의 조회가 지연되어 Polygon에서 예상 가스비를 다시 확인합니다.');
    const estimate=await api('estimate',kind);
    guard(tag);
    if(estimate.current){showCurrent(estimate.current);return;}
    if(estimate.operator!==operator || estimate.chainId!==137 || estimate.kind!==kind || estimate.hash!==data.hash)
      throw Error('예상 가스비와 배포 대상이 일치하지 않습니다.');
    ({gas,price,balance}=estimate);
    viaServer=true;
  }
  await confirmWallet();
  if(![gas,price,balance].every(x=>typeof x==='string' && /^0x[0-9a-f]{1,64}$/i.test(x)) ||
     !BigInt(gas) || !BigInt(price))throw Error('Polygon 가스비를 확인하세요.');
  const cost=BigInt(gas)*BigInt(price);
  id('estimate').textContent=ethers.formatEther(cost)+' POL'+(viaServer?' · 서버 조회':'');
  id('signer').textContent=operator;
  id('root').textContent=data.rootReferrer;
  id('code').textContent=data.hash;
  id('review').hidden=false;
  if(cost>BigInt(balance)){info('운영 지갑의 POL 잔액이 예상 가스비보다 적습니다.');return;}
  review={tx,kind,expires:Date.now()+90000};
  info('계약 생성 거래입니다. 지갑에서 최종 가스비와 계정을 확인한 뒤 서명하세요.');
});
id('deploy').onclick=()=>run(async(tag,kind)=>{
  const draft=review;clear();
  if(!draft || draft.kind!==kind || draft.expires<Date.now())throw Error('가스비를 다시 확인하세요.');
  const next=await plan(tag,kind);
  if(!next || saved() || id('receipt').value.trim())return;
  const storageKey=key();
  info('지갑에서 승인 여부를 확인하세요. 앱을 닫았다면 지갑 거래내역을 먼저 확인하세요.');
  const hash=await wallet.provider.request({method:'eth_sendTransaction',params:[draft.tx]});
  if(!ethers.isHexString(hash,32))throw Error('지갑에서 배포 해시를 확인하세요.');
  try{localStorage.setItem(storageKey,hash);}catch{}
  guard(tag);
  id('receipt').value=hash;
  info('제출한 거래 해시를 보관하세요. 확정 후 아래 버튼을 눌러 계약을 연결하세요.');
});
id('register').onclick=()=>run(async(tag,kind)=>{
  const hash=id('receipt').value.trim();
  if(!ethers.isHexString(hash,32))return;
  info('Polygon에서 거래 확정과 배포 코드를 대조하고 있습니다.');
  const record=await api('register',kind,hash);
  guard(tag);
  if(record.kind!==kind || record.chainId!==137 || record.txHash!==hash.toLowerCase())throw Error('등록 결과를 확인하세요.');
  try{localStorage.removeItem(key());}catch{}
  showCurrent(record);
  window.dispatchEvent(new Event('aegora:account'));
});
id('receipt').oninput=()=>{clear();controls();};
id('kind').onchange=reset;
window.addEventListener('aegora:account',reset);
reset();

// Status reads never request signatures. The dashboard refresh button updates both networks.
if(window.location){
  id('progress').hidden=false;
  let check=0;
  async function progress(){
    const tag=++check;
    id('scan').hidden=true;
    id('invite').hidden=true;
    id('step').textContent='계약 연결 상태를 확인하고 있습니다.';
    try{
      const res=await fetch('/api/referrals/resolve?chain=137',{cache:'no-store',signal:AbortSignal.timeout(15000)});
      const data=await res.json();
      if(tag!==check)return;
      if(res.status===409 && data.error==='polygon_unconfigured'){
        id('step').textContent='1단계 · 회원 계약 연결 전입니다. 이미 배포했다면 기존 거래 해시로 연결하세요.';
      }else if(res.status===409 && data.error==='root_setup'){
        id('invite').hidden=false;
        id('step').textContent='2단계 · 가입 화면에서 기본 추천인 지갑 0xfba4…22Cb로 전환하고 기본 추천인 1회 등록을 선택하세요.';
      }else if(res.ok && data.chainId===137 && ethers.isAddress(data.registry) && data.registry!==ethers.ZeroAddress && ethers.isHexString(data.signature,true) && data.signature!=='0x'){
        id('step').textContent='회원 계약과 기본 추천인 등록이 완료됐습니다. V2 납입 계약은 아래에서 별도로 확인하세요.';
        id('scan').href='https://polygonscan.com/address/'+data.registry;
        id('scan').hidden=false;
      }else throw Error('unavailable');
    }catch{
      if(tag===check)id('step').textContent='연결 상태를 확인하지 못했습니다. 배포를 반복하지 말고 상태를 다시 확인하세요.';
    }
  }
  window.addEventListener('aegora:account',progress);
  window.addEventListener('aegora:refresh',progress);
  void progress();
}
