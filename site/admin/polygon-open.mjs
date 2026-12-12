// Only the authenticated POL console imports this module. The server can
// simulate and verify. Only the operator's wallet can submit the one call.
import {operator} from '../bot.mjs';
import {candidate} from '../one-touch/preflight.mjs';

export function mountOpening(e,wallet,doc,storage,lookup){
  const el=name=>doc.getElementById('open-'+name);
  const key='aegora.open.137.'+candidate.sale;
  const active=()=>wallet.address===operator && wallet.chainId===137n && !!wallet.provider;
  const say=text=>{el('status').textContent=text;};
  const hash=()=>el('hash').value.trim();
  const valid=h=>e.isHexString(h,32) && h!==e.ZeroHash;
  let draft=null,busy=false,connected=false,uncertain=false,timeout;
  const now=()=>Math.floor(Date.now()/1000);
  function controls(){
    el('review').disabled=busy || connected || !active();
    el('sign').disabled=busy || connected || !active() || !draft || !!hash() || uncertain ||
      !el('tested').checked || !el('consent').checked;
    el('hash').disabled=busy || connected;
    el('confirm').disabled=busy || connected || !active() || !valid(hash());
    el('link').hidden=!valid(hash());
    if(valid(hash()))el('link').href='https://polygonscan.com/tx/'+hash();
  }
  function reset(){
    clearTimeout(timeout);draft=null;
    el('plan').hidden=true;
    el('tested').checked=el('consent').checked=false;
  }
  const messages={
    pending:'거래가 확정되지 않았습니다. 다시 보내지 말고 같은 해시로 확인하세요.',
    reverted:'개시 거래가 실패한 것으로 확정됐습니다. 지갑 내역과 판매 상태를 다시 확인하세요.',
    registration:'회원·결제·ILO 배포 등록을 확인하세요. 다시 배포하지 마세요.',
    pin:'등록된 계약과 온체인 설정이 일치하지 않습니다.',
    closed:'모집 기간이 끝났거나 남은 모집 한도가 부족합니다.',
    rate:'결제 시세가 만료되었습니다. 다시 확인하세요.',
    mismatch:'지정된 운영 지갑의 판매 개시 거래가 아닙니다.',
    unavailable:'Polygon 조회가 지연됩니다. 거래 내역과 상태를 다시 확인하세요.'
  };
  async function api(body){
    const res=await lookup('/api/polygon/opening',{method:'POST',credentials:'same-origin',cache:'no-store',
      headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(45000)});
    if(res.status===403)throw Error('Polygon 운영 지갑을 다시 인증하세요.');
    const result=await res.json();
    if(!res.ok){
      if(result?.error==='reverted' && body.action==='confirm' && body.hash===hash()){
        storage.removeItem(key);uncertain=false;
        el('hash').value='';
      }
      throw Error(messages[result?.error]||messages.unavailable);
    }
    if(!active())throw Error('Polygon 운영 지갑이 바뀌었습니다.');
    return result;
  }
  function connectedState(r){
    if(r.state!=='connected')return false;
    if(r.opening?.address!==candidate.sale || r.opening.chainId!==137 || !valid(r.opening.txHash))throw Error(messages.pin);
    connected=true;uncertain=false;reset();
    el('hash').value=r.opening.txHash;el('recovery').hidden=true;
    try{storage.removeItem(key);}catch{}
    say('판매 개시가 확정되어 원터치에 연결됐습니다. 실제 납입 가능 여부는 기간과 남은 한도에 따라 달라집니다.');
    return true;
  }
  async function check(){
    const [chain,accounts]=await Promise.all(['eth_chainId','eth_accounts'].map(method=>
      wallet.provider.request({method,params:[]})));
    if(!active() || BigInt(chain)!==137n || !accounts?.[0] || e.getAddress(accounts[0])!==operator)
      throw Error('운영 지갑과 Polygon 네트워크를 다시 확인하세요.');
  }
  function validate(r){
    const t=r.tx;
    if(r.state!=='review' || r.chainId!==137 || r.sale!==candidate.sale || r.startsAt!==0 || r.raised!=='0' ||
       t?.from!==operator || t.to!==candidate.sale || t.chainId!=='0x89' || t.value!=='0x0' ||
       t.data!==e.id('activate()').slice(0,10) || ![t.nonce,r.gas,r.price,r.balance].every(v=>/^0x[0-9a-f]{1,64}$/i.test(v)) ||
       !Number.isSafeInteger(r.expires) || r.expires<=now()+10 || BigInt(r.fee)<=0n)throw Error(messages.pin);
    const cost=BigInt(r.gas)*BigInt(r.price);
    if(cost<=0n || cost>BigInt(r.balance))throw Error('개시 가스비와 운영 지갑 잔액을 확인하세요.');
    return {cost,nonce:t.nonce,until:Math.min(now()+90,r.expires-10)};
  }
  async function run(fn){
    if(busy || connected || !active())return;
    busy=true;controls();
    try{await fn();}
    catch(err){reset();say(err?.name==='Error'?err.message:messages.unavailable);}
    finally{busy=false;controls();}
  }
  el('review').onclick=()=>run(async()=>{
    reset();say('계약과 개시 상태를 확인하고 있습니다. 거래를 보내지 않습니다.');
    const r=await api({action:'review'});
    if(connectedState(r))return;
    if(r.state==='opened')return say('온체인 판매가 개시됐습니다. 개시 거래 해시로 검증해 웹 납입을 연결하세요.');
    if(hash() || uncertain)return say('지갑에 제출한 거래를 확인하세요. 재전송하지 마세요.');
    await check();
    draft=validate(r);
    el('address').textContent=candidate.sale;
    el('gas').textContent=e.formatEther(draft.cost)+' POL';
    el('balance').textContent=e.formatEther(r.balance)+' POL';
    el('fee').textContent=e.formatEther(r.fee)+' POL';
    el('plan').hidden=false;
    timeout=setTimeout(()=>{reset();controls();say('견적이 만료됐습니다. 상태를 다시 확인하세요.');},(draft.until-now())*1000);
    say('판매가 닫혀 있습니다. 지갑에서 최종 가스비와 대상을 확인하세요.');
  });
  el('sign').onclick=()=>run(async()=>{
    if(!draft || hash() || uncertain || !el('tested').checked || !el('consent').checked)return;
    const prior=draft;reset();
    const r=await api({action:'review'});
    if(connectedState(r))return;
    if(r.state==='opened')return say('이미 개시됐습니다. 기존 개시 거래 해시로 검증하세요.');
    const {nonce}=validate(r);
    await check();
    if(prior.until<=now() || prior.nonce!==nonce || hash() || storage.getItem(key))
      throw Error('상태가 변경됐습니다. 지갑 내역과 가스비를 다시 확인하세요.');
    // Persist before prompting. Never retry a timeout, disconnect or ambiguous return.
    storage.setItem(key,'waiting');uncertain=true;
    say('지갑에서 개시 거래를 검토하세요. 응답이 끊기면 거래 내역부터 확인하세요.');
    let h;
    try{
      h=await wallet.provider.request({method:'eth_sendTransaction',params:[{
        from:operator,to:candidate.sale,chainId:'0x89',data:e.id('activate()').slice(0,10),value:'0x0',nonce
      }]});
    }catch(err){
      if(Number(err.code)===4001){
        storage.removeItem(key);uncertain=false;return say('개시 요청을 취소했습니다.');
      }
    }
    if(!valid(h))return say('결과를 받지 못했습니다. 재전송하지 말고 지갑에서 개시 거래 해시를 확인하세요.');
    el('hash').value=h;
    try{storage.setItem(key,h);}catch{}
    say('제출됐습니다. 거래 확정 후 같은 해시로 검증해 웹 납입을 연결하세요.');
  });
  el('confirm').onclick=()=>run(async()=>{
    if(!valid(hash()))return;
    reset();say('확정 블록에서 개시 거래와 계약 기록을 확인하고 있습니다.');
    const r=await api({action:'confirm',hash:hash()});
    if(!connectedState(r))throw Error(messages.mismatch);
  });
  el('tested').onchange=el('consent').onchange=controls;
  el('hash').oninput=()=>{reset();controls();};
  try{
    const saved=storage.getItem(key);
    uncertain=!!saved;
    if(valid(saved))el('hash').value=saved;
    if(saved)say('이전 개시 요청을 확인하세요. 거래를 다시 보내지 마세요.');
  }catch{uncertain=true;say('거래 복구 저장소를 사용할 수 없습니다. 기존 거래 확인만 가능합니다.');}
  reset();controls();
}

if(typeof window!=='undefined'){
  let storage;
  try{storage=window.localStorage;}catch{}
  mountOpening(window.ethers,window.AegoraAccount,document,storage,fetch);
}
