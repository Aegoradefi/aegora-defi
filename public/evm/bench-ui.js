'use strict';
(() => {
  const $=id=>document.getElementById(id), all=q=>Array.from(document.querySelectorAll(q));
  const B=AegoraBench, names=['A','B','C','D'];
  const fields={usdc:'USDC',agr:'AGR',sagr:'sAGR',gs:'gsAGR',staking:'스테이킹',router:'라우터',pair:'USDC·AGR 풀'};
  for(const [key,label] of Object.entries(fields)){
    const l=document.createElement('label'), input=document.createElement('input');
    l.textContent=label+' 계약';input.id='addr-'+key;input.placeholder='0x…';input.spellcheck=false;l.append(input);$('contracts').append(l);
  }
  const inputs=all('#live-settings input');
  const profile=()=>B.networks[$('network').value];
  const storageKey=net=>net.id===137n?'aegora.polygon137.usdc.accounts-contracts.v1':'aegora.network.'+net.id+'.accounts-contracts.v1';
  function loadProfile() {
    const net=profile();
    let saved={};
    try {
      let raw=localStorage.getItem(storageKey(net));
      if(!raw && net.id===137n){
        saved=JSON.parse(localStorage.getItem('aegora.polygon137.accounts-contracts.v1')||'{}');
        delete saved['addr-pair'];
      } else saved=JSON.parse(raw||'{}');
    } catch {}
    for(const input of inputs) input.value=saved?.[input.id]||'';
    $('usdc-label').textContent=net.stable.name || 'USDC';
    $('addr-usdc').parentElement.firstChild.textContent=(net.stable.name || 'USDC')+' 계약';
    $('addr-usdc').value=net.stable.address||'';
    $('addr-usdc').readOnly=true;
    $('addr-usdc').placeholder=net.stable?'0x…':'확인된 계약 없음';
    $('network-note').textContent=net.gas ? net.name+' · 체인 '+net.id+' · 가스 '+net.gas+' · '+
      net.stable.name+' ('+net.stable.decimals+'자리)' : '';
    $('gas-balance').textContent='';
  }
  let mode='unit', index=0, busy=false, revision=0, pending=null, account='', liveProvider=null;
  let records=0;
  const locals=new Map();
  const isLive=()=>$('network').value!=='local';
  const status=(msg,type='')=>{$('status').textContent=msg;$('light').className='light '+type;};
  function errorText(e){return e.info?.error?.message || e.reason || e.shortMessage || e.message || String(e);}
  function clearReview(){pending=null;$('review').hidden=true;}
  function invalidate(){revision++;clearReview();}
  function save(){try{localStorage.setItem(storageKey(profile()),JSON.stringify(Object.fromEntries(inputs.map(el=>[el.id,el.value.trim()]))));}catch{}}
  function config(){
    const cfg=Object.fromEntries(Object.keys(fields).map(k=>[k,$('addr-'+k).value.trim()]));
    if(profile().stable.symbol==='USDT'){cfg.usdt=cfg.usdc; delete cfg.usdc;}
    return cfg;
  }
  function drawBalances(v={},addr=''){$('wallet-address').textContent=addr?'지갑 '+names[index]+' · '+addr:'';for(const k of Object.keys(B.tokens)) $('bal-'+k).textContent=v[k==='usdc' && profile().stable.symbol==='USDT'?'usdt':k]??'—';}
  function controls(){
    for(const button of all('button'))button.disabled=busy;
    if(profile().readOnly){
      for(const button of all('[data-op], [data-mode]')) button.disabled=true;
    }
    for(const el of [$('network'),...inputs])el.disabled=busy;
    $('amount').disabled=busy || Boolean(profile().readOnly);
    for(const el of all('.operations,.amount-row,.path-note,#trading-address-note')) el.hidden=Boolean(profile().readOnly);
    for(const key of ['staking','router','pair']) $('addr-'+key).parentElement.hidden=Boolean(profile().readOnly);
    for(const b of all('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
    for(const b of all('[data-wallet]'))b.setAttribute('aria-pressed',String(Number(b.dataset.wallet)===index));
    document.querySelector('[data-op=deposit]').textContent='지갑 '+names[index]+'에 입금';
    names.forEach((_,i)=>{$('slot-'+i).parentElement.hidden=i!==index;});
    $('live-settings').hidden=!isLive();
    $('mode-note').textContent=profile().readOnly ? '조회 전용 · 지갑 A~D와 잔액을 확인할 수 있습니다. 이 체인의 Aegora 계약 검증 후 거래 테스트가 열립니다.' : isLive()
      ? (mode==='unit'?'실제 계약을 서명 없이 시뮬레이션합니다.':'지갑에서 서명하면 Polygon 메인넷의 잔액이 변경됩니다.')
      : (mode==='unit'?'매번 동일한 초기 잔액에서 한 동작을 검사합니다.':'선택한 지갑의 잔액에 거래 결과를 누적합니다.');
  }
  async function local(which){
    if(!locals.has(which)){
      const build=async()=>{
        const sess=await AegoraEVM.createSession();
        try {await sess.setup();return await sess.bench();}
        catch(err){await sess.close();throw err;}
      };
      locals.set(which,build().catch(err=>{locals.delete(which);throw err;}));
    }
    return locals.get(which);
  }
  function slotAddress(required=true){
    const addr=$('slot-'+index).value.trim();
    if(!addr && !required)return '';
    if(!ethers.isAddress(addr)||ethers.getAddress(addr)===ethers.ZeroAddress)throw Error('지갑 '+names[index]+'의 공개 주소를 설정하세요.');
    const same=names.some((_,i)=>i!==index && $('slot-'+i).value.trim().toLowerCase()===addr.toLowerCase());
    if(same)throw Error('A·B·C·D에는 서로 다른 지갑 주소를 지정하세요.');
    return ethers.getAddress(addr);
  }
  async function refresh(announce=true){
    const started=revision;
    $('gas-balance').textContent='';
    let provider,cfg,addr;
    try {
      if(isLive()){
        if(!liveProvider || !slotAddress(false)){drawBalances();if(announce)status('메인넷 설정에서 지갑을 연결하고 주소를 지정하세요.');return;}
        await liveGuard();provider=liveProvider;cfg=config();addr=slotAddress();
        const net=profile(), native=await provider.getBalance(addr);
        if(started!==revision)return;
        $('gas-balance').textContent='지갑 '+names[index]+' · 가스 잔액 '+B.fmt(native,18)+' '+net.gas;
      } else {
        if(!locals.has(mode) && announce)status('네 지갑과 테스트 계약을 준비하고 있습니다.','busy');
        const b=await local(mode);provider=b.provider;cfg=b.config;addr=b.addresses[index];
      }
      const v=await B.balances(provider,cfg,addr);
      if(started!==revision)return;
      drawBalances(v,addr);
      if(announce)status('지갑 '+names[index]+' 준비됨');
    } catch(e){if(started===revision){drawBalances();if(announce)status(errorText(e),'error');}}
  }
  async function liveGuard(){
    const eth=globalThis.ethereum;
    if(!liveProvider||!eth || !account)throw Error('먼저 메인넷 지갑을 연결하세요.');
    const [chain,accounts]=await Promise.all([eth.request({method:'eth_chainId'}),eth.request({method:'eth_accounts'})]);
    if(BigInt(chain)!==profile().id)throw Error('지갑 앱에서 '+profile().name+' ('+profile().id+')로 변경하고 다시 연결하세요.');
    if(!accounts[0] || ethers.getAddress(accounts[0])!==account)throw Error('연결 계정이 변경됐습니다. 다시 연결하세요.');
  }
  async function connect(){
    if(!globalThis.ethereum)throw Error('TokenPocket 또는 MetaMask의 DApp 브라우저에서 이 페이지를 열어 주세요.');
    const eth=globalThis.ethereum;
    await B.switchNetwork(eth,profile());
    const accounts=await eth.request({method:'eth_requestAccounts'});
    if(!accounts[0])throw Error('지갑 계정을 선택하세요.');
    liveProvider=new ethers.BrowserProvider(eth,'any',{cacheTimeout:-1});account=ethers.getAddress(accounts[0]);await liveGuard();
    $('connected').textContent='서명 계정 · '+account;
    if(!slotAddress(false))status('연결됨 · 선택한 지갑에 공개 주소를 지정하세요.');else await refresh();
  }
  function resetConnection(){
    invalidate();account='';liveProvider=null;$('gas-balance').textContent='';$('connected').textContent='지갑 연결 전';
    if(isLive()){drawBalances();status('지갑 또는 네트워크가 변경됐습니다. 다시 연결하세요.');}
  }
  globalThis.ethereum?.on?.('accountsChanged',resetConnection);globalThis.ethereum?.on?.('chainChanged',resetConnection);
  function record(label,info,hash,live){
    $('empty')?.remove();const row=document.createElement('li'),detail=document.createElement('small');
    row.textContent=label;detail.textContent=info;
    if(hash){
      detail.append(' · ');
      const link=document.createElement(live?'a':'code');link.textContent=hash;
      if(live){link.href=live.explorer+'/tx/'+hash;link.target='_blank';link.rel='noopener noreferrer';}
      detail.append(link);
    }
    row.append(detail);$('history').prepend(row);$('count').textContent=String(++records);
  }
  function context(op){return '지갑 '+names[index]+' · '+document.querySelector('[data-op="'+op+'"]').textContent;}
  function showReview(p,stamp){
    pending={p,stamp,expires:Date.now()+90000};
    $('review-copy').textContent=profile().name+' ('+profile().id+') · 지갑 '+names[index]+'\n서명 계정 '+p.sender+'\n수령 지갑 '+p.holder+
      '\n입력 '+B.fmt(p.amount,p.input.d)+' '+B.tokens[p.inputKey || 'usdc']+' · 예상 수령 '+B.fmt(p.expected,p.output.d)+' '+B.tokens[p.outputKey]+
      (p.swap?' · 최소 '+B.fmt(p.minimum,p.output.d):'');
    const list=$('steps');list.replaceChildren();for(const c of p.calls){
      const li=document.createElement('li');li.textContent=c.label+' · '+c.to+(c.allowance?' → 사용 권한 '+c.allowance.spender:'');list.append(li);
    }
    $('review').hidden=false;status('거래 내용과 계약 주소를 확인하고 서명하세요.');
  }
  async function run(op){
    clearReview();const text=$('amount').value.trim(),stamp=revision;
    if(isLive()){
      await liveGuard();
      const p=await B.plan({provider:liveProvider,config:config(),holder:slotAddress(),sender:mode==='unit' && op!=='deposit'?slotAddress():account,operation:op,text,chainId:profile().id});
      await liveGuard();if(revision!==stamp)throw Error('설정이 변경됐습니다. 다시 선택하세요.');
      if(mode==='flow'){showReview(p,stamp);return;}
      const msg=await B.simulate(p);status(msg);record(context(op),'메인넷 단위 테스트 · '+msg);return;
    }
    const b=await local(mode),signer=op==='deposit'?b.funder:b.wallets[index];
    const label=context(op);
    const action=async()=>{
      const p=await B.plan({provider:b.provider,config:b.config,holder:b.addresses[index],sender:await signer.getAddress(),operation:op,text,chainId:31337n});
      const result=await B.execute(p,signer,async()=>{},(step,hash,mined)=>{if(mined)record(label,step,hash,false);});
      return result+' '+B.tokens[p.outputKey]+' 수령';
    };
    const msg=mode==='unit'?await B.isolated(b.provider,action):await action();
    const summary=(mode==='unit'?'단위 테스트':'기능 테스트')+' · 입력 '+text+' '+B.tokens[B.operations[op][0] || 'usdc']+' · '+msg;
    record(label,summary);await refresh(false);status(label+' · '+msg+(mode==='unit'?' · 초기 잔액 복원':''));
  }
  async function confirm(){
    const q=pending;clearReview();
    if(!q||q.stamp!==revision||Date.now()>q.expires)throw Error('견적이 만료됐습니다. 거래를 다시 선택하세요.');
    const p=q.p,label=context(p.operation),network=profile();await liveGuard();
    const provider=liveProvider, signer=await provider.getSigner(p.sender);
    const completed=[],submitted=[];
    try {
      const received=await B.execute(p,signer,async()=>{
        if(q.stamp!==revision)throw Error('지갑 연결이 변경됐습니다.');
        await liveGuard();
      },(step,hash,mined)=>{
        if(mined)completed.push(step);else submitted.push({step,hash});
        record(label,(mined?'체결 · ':'제출 · ')+step,hash,network);
        status(step+(mined?' 체결됨':' 확인 대기 중'),'busy');
      });
      await refresh(false);status(label+' · '+received+' '+B.tokens[p.outputKey]+' 수령');
    } catch(e){
      await refresh(false);
      const pendingTx=submitted.find(s=>!completed.includes(s.step));
      const msg=(completed.length?'완료된 단계 · '+completed.join(', ')+'. ':'')+
        (p.operation==='reverse'&&completed.includes('gsAGR 상환 → AGR')&&!completed.includes('수령 AGR 재예치 → sAGR')?'상환한 AGR의 재예치 상태를 확인하세요. ':'')+
        (pendingTx?'제출된 거래의 영수증을 확인하세요. ':'')+errorText(e);
      throw Error(msg);
    }
  }
  async function task(fn){
    if(busy)return;busy=true;controls();status('계약을 확인하고 있습니다.','busy');
    try{await fn();}catch(e){status(errorText(e),'error');}finally{busy=false;controls();}
  }
  function change(){invalidate();drawBalances();controls();void refresh();}
  for(const b of all('[data-mode]'))b.onclick=()=>{mode=b.dataset.mode;change();};
  for(const b of all('[data-wallet]'))b.onclick=()=>{index=Number(b.dataset.wallet);change();};
  for(const b of all('[data-op]'))b.onclick=()=>task(()=>run(b.dataset.op));
  $('network').onchange=()=>{resetConnection();loadProfile();$('live-settings').open=isLive();change();};
  $('amount').oninput=()=>{invalidate();};
  for(const input of inputs)input.oninput=()=>{invalidate();save();drawBalances();status('설정 변경됨 · 잔액을 다시 조회하세요.');};
  $('connect').onclick=()=>task(connect);
  $('bind').onclick=()=>task(async()=>{await liveGuard();if(names.some((_,i)=>i!==index && $('slot-'+i).value.trim().toLowerCase()===account.toLowerCase()))throw Error('다른 지갑에 이미 지정된 주소입니다.');
    $('slot-'+index).value=account;save();invalidate();await refresh();});
  $('refresh').onclick=()=>task(()=>refresh());$('confirm').onclick=()=>task(confirm);
  $('cancel').onclick=()=>{clearReview();status('서명 요청을 취소했습니다.');};
  loadProfile();controls();void refresh();
})();
