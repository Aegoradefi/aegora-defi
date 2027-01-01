import {readMembershipStatus} from '../site/membership/status.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';

const source=(await readFile(new URL('../dist/membership/member.mjs',import.meta.url),'utf8')).replace(/^import [^;]+;/gm,'');
const addr=n=>ethers.getAddress(ethers.toBeHex(n,20));
const [owner,registry,parent,root]=[12,20,33,48].map(addr);
const tick=()=>new Promise(resolve=>setImmediate(resolve));
async function mount(id=137,search='',state='link',savedStorage,shared=new Map(),initial={}){
  const nodes=new Map(),sent=[],storage=savedStorage??new Map(),calls=[];
  const el=k=>{
    if(!nodes.has(k))nodes.set(k,{querySelectorAll:()=>[]});
    return nodes.get(k);
  };
  const session={address:owner,chainId:String(id),registry};
  const live={active:owner,chain:id,local:state==='shared',state,wait:false,quoteError:null,statusReads:0,...(typeof initial==='function'?{statusReply:initial}:initial)};
  const window=new EventTarget();
  window.confirm=()=>live.confirmRetry;
  window.AegoraGasFees={track(){}};
  window.AegoraAccount={address:owner,chainId:BigInt(id),provider:{request:async({method,params})=>{
    if(method==='eth_chainId')return ethers.toQuantity(live.chain);
    if(method==='eth_accounts')return [live.active];
    if(method==='eth_getTransactionReceipt'){
      if(live.receiptError)throw live.receiptError;
      live.onReceipt?.();
      return live.receipt ?? null;
    }
    assert.equal(method,'eth_sendTransaction');
    sent.push(params[0]);
    if(live.onSend)await live.onSend();
    if(live.sendError)throw live.sendError;
    if(!live.wait)live.local=true;
    return ethers.id('pending');
  }}};
  const fetch=async(path,{body})=>{
    calls.push(path);
    if(path==='/api/referrals/status'){
      live.statusReads++;
      if(live.statusError)return Response.json({error:live.statusError},{status:503});
      return live.statusReply?.(live.statusReads) ?? Response.json({...session,joined:live.local || state!=='new',localMember:live.local,compare:true,root});
    }
    if(path==='/api/referrals/lineage')return Response.json({...session,state:live.local?'shared':live.state,ref:parent,
      local:live.local,peer:true,kind:'issued'});
    if(path.startsWith('/api/referrals/resolve?') && live.resolveFailure)return live.resolveFailure();
    if(path.startsWith('/api/referrals/resolve?') && live.resolveError)
      return Response.json({error:live.resolveError},{status:503});
    if(path==='/api/referrals/resolve?chain=137' && id===137)
      return Response.json({chainId:id,registry,ref:root,signature:'0x1234'});
    if(path==='/api/referrals/resolve?chain='+id+'&ref='+parent)
      return Response.json({chainId:id,registry,ref:parent,signature:'0x1234'});
    assert.equal(path,'/api/referrals/join-cost');
    assert.deepEqual(JSON.parse(body),{who:owner,ref:parent,kind:'issued',chainId:id,registry,inviteHash:ethers.keccak256('0x1234')});
    const failure=live.quoteFailure?.();
    if(failure)return failure;
    if(live.quoteError)return Response.json({error:live.quoteError},{status:409});
    return Response.json({gas:'0x5000',gasPrice:'0x1',balance:'0x6000'});
  };
  const location=new URL('https://example.test/membership/?chain='+id+search);
  const context=vm.createContext({location,window,document:{getElementById:el},fetch,ethers,URL,AbortSignal,
    readMembershipStatus,refreshGas:async()=>null,setGasInvite(){},setTimeout:fn=>{live.onDelay?.();fn();},
    localStorage:{getItem:k=>shared.get(k),setItem:(k,v)=>shared.set(k,v),removeItem:k=>shared.delete(k)},
    sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}});
  vm.runInContext(source,context);await tick();
  return {el,live,sent,storage,calls,window};
}
for(const id of [137,677]){
  test('optional registration on '+id+' never replaces dashboard access or sends more than one join',async()=>{
    const {el,live,sent,storage}=await mount(id);
    assert.equal(el('enter').hidden,false);
    assert.equal(el('parent').textContent,parent);
    assert.equal(el('join').disabled,false);
    assert.equal(sent.length,0);
    live.wait=true;
    await el('join').onclick();
    assert.equal(sent.length,1);
    const [tx]=sent;
    assert.equal(tx.to,registry);assert.equal(tx.from,owner);assert.equal(+tx.chainId,id);assert.equal(tx.value,undefined);
    assert.deepEqual([...new ethers.Interface(['function join(address,bytes)']).decodeFunctionData('join',tx.data)],[parent,'0x1234']);
    assert.equal(storage.size,1);
    assert.match(el('join').textContent,/상태 확인/);
    await el('join').onclick();
    assert.equal(sent.length,1);
    live.local=true;
    await el('join').onclick();
    assert.equal(sent.length,1);
    assert.equal(storage.size,0);
    assert.equal(el('enrollment').hidden,true);
    assert.match(el('lineage-state').textContent,/같은 추천 관계/);
    assert.equal(el('enter').hidden,false);
  });
}
test('different or stale invite, missing parents and conflicts leave no usable registration button',async()=>{
  for(const [search,state] of [['&ref='+root,'link'],['&ref='+parent+'&sig=0xabcd','link'],['','parent_missing'],
    ['','invite_missing'],['','root_setup'],['','conflict'],['','shared']]){
    const {el,sent,calls}=await mount(137,search,state);
    assert.equal(el('enter').hidden,false);
    assert.ok(el('enrollment').hidden || el('join').disabled);
    assert.equal(el('join').disabled,true);
    await el('join').onclick();
    assert.equal(calls.includes('/api/referrals/join-cost'),false);
    assert.equal(sent.length,0);
  }
});
test('late account switch or a changed parent at quote time stops the wallet transaction',async()=>{
  const {el,live,sent}=await mount();
  live.active=parent;
  await el('join').onclick();
  assert.match(el('join-status').textContent,/지갑이 바뀌었습니다/);
  live.active=owner;live.quoteError='lineage_conflict';
  await el('join').onclick();
  assert.match(el('join-status').textContent,/추천 관계가 다릅니다/);
  assert.equal(sent.length,0);
});

test('a lost direct join response blocks duplicate submission until the wallet history is checked',async()=>{
  const {el,live,sent,storage}=await mount();
  live.sendError=Object.assign(new Error('provider timeout'),{name:'TimeoutError'});
  await el('join').onclick();
  assert.equal(sent.length,1);
  assert.equal([...storage.values()].includes('1'),true);
  assert.match(el('join-status').textContent,/전송 여부가 미확정.*다시 전송하지 말고/);
  assert.match(el('join').textContent,/전송 여부 확인/);

  const restored=await mount(137,'','link',storage);
  assert.match(restored.el('join').textContent,/전송 여부 확인/);
  restored.live.confirmRetry=false;
  await restored.el('join').onclick();
  assert.equal(restored.sent.length,0);
  assert.match(restored.el('join-status').textContent,/다시 전송하지 말고/);

  restored.live.confirmRetry=true;
  await restored.el('join').onclick();
  assert.equal(restored.sent.length,0);
  assert.equal(storage.size,0);
  assert.match(restored.el('join-status').textContent,/미전송을 확인/);
  assert.match(restored.el('join').textContent,/POL에 같은 추천인으로 등록/);
  await restored.el('join').onclick();
  assert.equal(restored.sent.length,1);
});

test('an explicit wallet rejection keeps direct join immediately retryable',async()=>{
  const {el,live,sent,storage}=await mount();
  live.sendError=Object.assign(new Error('rejected'),{code:4001});
  await el('join').onclick();
  assert.equal(sent.length,1);
  assert.equal(storage.size,0);
  assert.match(el('join-status').textContent,/취소/);
  assert.match(el('join').textContent,/POL에 같은 추천인으로 등록/);
});

test('direct BOT and POL join keep uncertain submissions locked even with nested rejection',async()=>{
  for(const id of [677,137]){
    for(const failure of [
      ...['WALLET_TIMEOUT','TIMEOUT','NETWORK_ERROR',-32002].map(code=>
        Object.assign(Error('wallet request uncertain'),{code,info:{error:{code:4001}}})),
      Object.assign(Error('transport timeout'),{name:'TimeoutError',error:{code:4001}}),
      Object.assign(Error('conflicting nested errors'),{code:'UNKNOWN_ERROR',info:{error:{code:4001}},error:{code:-32002}})
    ]){
      const search='&ref='+parent+'&next='+encodeURIComponent('/dashboard/?lang=ja#one-touch');
      const shared=new Map(),first=await mount(id,search,'new',new Map(),shared);
      first.live.sendError=failure;
      await first.el('join').onclick();
      const label=id+' / '+(failure.code??failure.name);
      assert.equal(first.sent.length,1,label);
      assert.equal(first.storage.get('aegora.membership.uncertain.'+id+'.'+owner),'1',label);
      assert.equal(shared.get('aegora.membership.uncertain.'+id+'.'+owner),'1',label);
      assert.match(first.el('join-status').textContent,/전송 여부가 미확정/);
      assert.match(first.el('join').textContent,/전송 여부 확인/);
      assert.equal(first.el('enter').hidden,true);
      await first.el('join').onclick();
      assert.equal(first.sent.length,1);
      assert.equal(first.calls.filter(path=>path.includes('join-cost')).length,1);
      const restored=await mount(id,search,'new',new Map(),shared);
      assert.match(restored.el('join').textContent,/전송 여부 확인/);
      await restored.el('join').onclick();
      assert.equal(restored.sent.length,0);
      assert.equal(restored.el('enter').hidden,true);
      assert.equal(restored.el('enter').href,'https://example.test/dashboard/?lang=ja#one-touch');
    }
  }
});

test('direct join recognizes unambiguous nested rejections without blocking explicit retries',async()=>{
  for(const id of [677,137]){
    for(const code of [undefined,'UNKNOWN_ERROR']){
      for(const nested of ['4001','ACTION_REJECTED']){
        const shared=new Map(),result=await mount(id,'','link',new Map(),shared);
        result.live.sendError=Object.assign(Error('user rejected'),{code,data:{originalError:{code:nested}}});
        await result.el('join').onclick();
        assert.equal(result.sent.length,1);
        assert.equal(result.storage.size,0);
        assert.equal(shared.size,0);
        assert.match(result.el('join-status').textContent,/취소/);
        assert.match(result.el('join').textContent,/같은 추천인으로 등록/);
        assert.equal(result.el('enter').hidden,false);
        result.live.sendError=null;
        await result.el('join').onclick();
        assert.equal(result.sent.length,2);
      }
    }
  }
});

test('a pending direct join asks users to check the existing approval and transaction history',async()=>{
  for(const failure of [
    Object.assign(Error('pending'),{code:-32002}),
    Object.assign(Error('pending'),{code:'UNKNOWN_ERROR',error:{code:'-32002'}})
  ]){
    const shared=new Map(),first=await mount(677,'','link',new Map(),shared);
    first.live.sendError=failure;
    await first.el('join').onclick();
    assert.match(first.el('join-status').textContent,/대기 중.*기존 승인창.*전송 여부가 미확정/);
    const restored=await mount(677,'','link',new Map(),shared);
    restored.window.confirm=message=>{
      assert.match(message,/대기 중인 승인 요청이 없고.*제출된 가입 거래가 없는/);
      return false;
    };
    await restored.el('join').onclick();
    assert.equal(restored.sent.length,0);
    assert.match(restored.el('join-status').textContent,/승인창과 거래내역/);
    assert.equal(shared.get('aegora.membership.uncertain.677.'+owner),'1');
    assert.equal(restored.el('enter').hidden,false);
  }
});

test('a receipt lookup timeout keeps the submitted join hash and never resends',async()=>{
  const {el,live,sent,storage}=await mount();
  live.wait=true;
  await el('join').onclick();
  assert.equal(sent.length,1);
  assert.equal(storage.size,1);
  live.receiptError=Object.assign(new Error('receipt timeout'),{name:'TimeoutError'});
  await el('join').onclick();
  assert.equal(sent.length,1);
  assert.equal(storage.size,1);
  assert.match(el('join-status').textContent,/이미 제출.*완료 상태를 확인하지 못했습니다.*다시 전송하지 말고/);
  assert.match(el('join-status').textContent,new RegExp(ethers.id('pending')));
  assert.match(el('join').textContent,/가입 거래 상태 확인/);

  const restored=await mount(137,'','link',storage);
  restored.live.local=true;
  await restored.el('join').onclick();
  assert.equal(restored.sent.length,0);
  assert.equal(storage.size,0);
});

for(const [id,state,dest] of [[677,'new','/ko/ilo/?lang=ko#terms'],[137,'link','/dashboard/#one-touch']]){
  test('a confirmed join receipt on '+id+' keeps the original return path while membership verification catches up',async()=>{
    const hash=ethers.id('pending');
    const key='aegora.membership.'+id+'.'+owner;
    const next='&next='+encodeURIComponent(dest);
    const {el,live,sent,storage,calls,window}=await mount(id,'&ref='+parent+'&sig=0x1234'+next,state,new Map([[key,hash]]));
    window.AegoraGasFees.track=()=>assert.fail('Checking a known join must not track another fee');
    assert.equal(el('enter').hidden,state==='new');
    await el('join').onclick();
    assert.match(el('join-status').textContent,/가입 확정을 기다리고 있습니다/);

    live.receipt={status:'0x1',transactionHash:hash};
    await el('join').onclick();
    assert.match(el('join-status').textContent,/가입 거래가 성공했습니다.*회원 등록을 확인.*다시 전송하지 말고/);
    assert.ok(el('join-status').textContent.includes(hash));
    assert.equal(storage.get(key),hash);
    assert.equal(el('enter').hidden,state==='new');
    assert.match(el('join').textContent,/가입 거래 상태 확인/);
    assert.equal(sent.length,0);
    assert.equal(calls.includes('/api/referrals/join-cost'),false);

    live.local=true;
    await el('join').onclick();
    assert.equal(storage.has(key),false);
    assert.equal(el('enrollment').hidden,true);
    assert.equal(el('enter').hidden,false);
    assert.equal(el('enter').href,'https://example.test'+dest);
    assert.equal(sent.length,0);
  });
}

test('the invitation field and QR on Polygon switch to the common BOT URL only when both signatures are ready',async()=>{
  const invitation=await readFile(new URL('../site/invitation/invite.js',import.meta.url),'utf8');
  const nodes={},location=new URL('https://example.test/invitation/');
  const panel={dataset:{},querySelector:k=>nodes[k]??={}};
  const document={getElementById:id=>id==='invite-panel'?panel:null,querySelectorAll:()=>[],addEventListener(){}};
  const wallet={address:owner,chainId:137n};
  const data={address:owner,canIssue:true,joined:true,issued:true,stakeConfigured:true,sharedLink:false};
  const window={AegoraAccount:wallet,addEventListener(){},AegoraInviteQR:{draw:(canvas,url)=>canvas.url=url}};
  vm.runInNewContext(invitation,{document,window,location,ethers,URL,navigator:{},fetch:async()=>Response.json(data)});
  async function check(expected){
    window.AegoraInvite.sync();await tick();
    assert.equal(nodes['[data-link-field]'].value,expected);
    assert.equal(nodes.canvas.url,expected);
  }
  const common=location.origin+'/membership/?ref='+owner;
  await check(common+'&chain=137');
  data.sharedLink=true;
  await check(common);
  wallet.chainId=677n;
  await check(common);
  wallet.chainId=56n;
  window.AegoraInvite.sync();await tick();
  assert.equal(nodes['[data-link-field]'].value,'');
  assert.equal(nodes['[data-eligibility]'].textContent,'Polygon 또는 BOT 메인넷에서 지갑을 연결해 주세요.');
});

test('the unsupported-network invitation guidance is translated in every shipped locale',async()=>{
  const source=await readFile(new URL('../site/invitation/strings.js',import.meta.url),'utf8');
  const window={};
  vm.runInNewContext(source,{window});
  const key='Polygon 또는 BOT 메인넷에서 지갑을 연결해 주세요.';
  for(const locale of ['zh','ja','fr','ru']){
    assert.equal(typeof window.AegoraInviteStrings[locale][key],'string');
    assert.notEqual(window.AegoraInviteStrings[locale][key],key);
  }
});

test('changing wallets while invitation signing is open clears the stale signing prompt',async()=>{
  const invitation=await readFile(new URL('../site/invitation/invite.js',import.meta.url),'utf8');
  const nodes={},listeners={},location=new URL('https://example.test/invitation/');
  const panel={dataset:{},isConnected:true,querySelector:k=>nodes[k]??={}};
  const issue=panel.querySelector('[data-invite-action="issue"]');
  issue.dataset={inviteAction:'issue'};
  issue.closest=selector=>selector==='#invite-panel'?panel:null;
  const document={
    getElementById:id=>id==='invite-panel'?panel:null,
    querySelectorAll:()=>[],
    addEventListener:(type,handler)=>{listeners[type]=handler;}
  };
  const window=new EventTarget();
  let resolveSignature;
  window.AegoraAccount={address:owner,chainId:137n,signReferral:()=>new Promise(resolve=>{resolveSignature=resolve;})};
  window.AegoraInviteQR={draw(){}};
  const fetch=async path=>{
    assert.equal(path,'/api/referrals/status');
    return Response.json({address:window.AegoraAccount.address,registry,canIssue:true,joined:true,issued:false,stakeConfigured:true});
  };
  vm.runInNewContext(invitation,{document,window,location,ethers,URL,navigator:{},fetch});
  window.AegoraInvite.sync();await tick();
  const pending=listeners.click({target:{closest:selector=>selector==='[data-invite-action]'?issue:null}});
  await tick();
  assert.equal(nodes['[data-message]'].textContent,'TokenPocket에서 초대 서명을 확인해 주세요.');
  window.AegoraAccount.address=parent;
  window.dispatchEvent(new Event('aegora:account'));
  await tick();
  assert.equal(nodes['[data-message]'].textContent,'');
  assert.equal(nodes['[data-eligibility]'].textContent,'sAGR 스테이킹 계약에 예치한 잔액이 있으면 추천 코드를 발급할 수 있습니다.');
  resolveSignature('0x1234');
  await pending;
  assert.equal(nodes['[data-message]'].textContent,'');
});

test('localized ILO navigation keeps one invitation and restores its original route',async()=>{
  const invitation=await readFile(new URL('../site/invitation/invite.js',import.meta.url),'utf8');
  const anchors=[];
  const link=href=>{
    const anchor={href:new URL(href,'https://example.test').href,dataset:{},
      setAttribute(name,value){
        if(name==='href')this.href=new URL(value,'https://example.test').href;
      },
      removeAttribute(name){if(name==='data-invite-ilo')delete this.dataset.inviteIlo;}};
    anchors.push(anchor);return anchor;
  };
  const routes=['/ilo/','/ko/ilo/','/zh/ilo/','/ja/ilo/','/fr/ilo/','/ru/ilo/'];
  for(const route of routes)link(route+'?asset=pol-usdc');
  const unrelated=link('/whitepapers/terms/');
  const external=link('https://outside.example/ilo/');
  const location=new URL('https://example.test/dashboard/?lang=fr&ref='+parent);
  const document={getElementById:()=>null,querySelector:()=>null,addEventListener(){},querySelectorAll(selector){
    if(selector==='a[href]')return anchors;
    if(selector==='a[data-invite-ilo]')return anchors.filter(anchor=>Object.hasOwn(anchor.dataset,'inviteIlo'));
    return [];
  }};
  const window={AegoraAccount:{address:owner,chainId:677n},addEventListener(){}};
  vm.runInNewContext(invitation,{document,window,location,ethers,URL,navigator:{},fetch:async()=>Response.json({})});
  window.AegoraInvite.sync();
  for(const [index,route] of routes.entries()){
    const url=new URL(anchors[index].href);
    assert.equal(url.pathname,route);
    assert.equal(url.searchParams.get('asset'),'pol-usdc');
    assert.deepEqual(url.searchParams.getAll('ref'),[parent]);
  }
  assert.equal(new URL(unrelated.href).searchParams.has('ref'),false);
  assert.equal(new URL(external.href).searchParams.has('ref'),false);

  location.search='?lang=fr';
  window.AegoraInvite.sync();
  for(const [index,route] of routes.entries()){
    const url=new URL(anchors[index].href);
    assert.equal(url.pathname,route);
    assert.equal(url.searchParams.get('asset'),'pol-usdc');
    assert.equal(url.searchParams.has('ref'),false);
  }
});

const unavailable=()=>Response.json({error:'verification_unavailable'},{status:503});
const quotes=calls=>calls.filter(path=>path==='/api/referrals/join-cost').length;
for(const state of ['new','link']){
  test('a temporary quote failure on '+state+' registration retries only the estimate and sends once',async()=>{
    const {el,live,sent,calls}=await mount(137,'&ref='+parent,state);
    live.quoteFailure=()=>quotes(calls)===1?unavailable():null;
    await el('join').onclick();
    assert.equal(quotes(calls),2);
    assert.equal(sent.length,1);
    assert.equal(sent[0].to,registry);
    assert.equal(el('enrollment').hidden,true);
  });
}

test('a second failed quote stops before the wallet and permits a fresh attempt',async()=>{
  const {el,live,sent,calls}=await mount();
  live.quoteFailure=unavailable;
  await el('join').onclick();
  assert.equal(quotes(calls),2);
  assert.equal(sent.length,0);
  assert.equal(el('join').disabled,false);
  assert.match(el('join-status').textContent,/거래는 전송되지 않았습니다/);
});

test('switching the wallet or chain during quote backoff suppresses retry and transfer',async()=>{
  for(const update of [{address:parent},{chainId:677n}]){
    const {el,live,sent,window,calls}=await mount();
    live.quoteFailure=unavailable;
    let delayed=false;
    live.onDelay=()=>{delayed=true;Object.assign(window.AegoraAccount,update);};
    await el('join').onclick();
    assert.equal(delayed,true);
    assert.equal(quotes(calls),1);
    assert.equal(sent.length,0);
  }
});

test('rejected invitations, mismatched lineage and unrelated errors never trigger a quote retry',async()=>{
  for(const [status,error] of [[409,'invalid_ref'],[409,'lineage_conflict'],[403,'wrong_network'],[503,'unexpected']]){
    const {el,live,sent,calls}=await mount();
    live.quoteFailure=()=>Response.json({error},{status});
    await el('join').onclick();
    assert.equal(quotes(calls),1);
    assert.equal(sent.length,0);
  }
});

test('malformed invitation keys cannot silently select the default parent',async()=>{
  for(const suffix of ['&r%E2%80%8Bef='+parent,'&ref%00='+parent,'&recomm%EF%BB%BFId='+parent,
    '&ref='+parent+'&s%D1%96g=0x1234','&ref='+parent+'%E2%80%8B']){
    const {el,calls,sent}=await mount(137,suffix,'new');
    assert.match(el('notice').textContent,/추천 링크 형식/);
    assert.equal(el('join').disabled,true);
    assert.ok(!calls.some(path=>path.includes('/resolve')));
    assert.equal(sent.length,0);
  }
  const clean=await mount(137,'&ref='+parent+'&utm_source='+encodeURIComponent('เมืองไทย'),'new');
  assert.equal(clean.el('parent').textContent,parent);
  assert.equal(clean.el('join').disabled,false);
});
test('one-touch POL handoff preserves the root or issued referral, locale and does not auto-join',async()=>{
  for(const who of [parent,root]){
    const {el,calls,sent}=await mount(137,'&from=one-touch&lang=ja&ref='+who+'&sig=0x1234','new');
    assert.equal(el('one-touch-entry').hidden,true);
    assert.equal(el('enter').href,'/dashboard/?lang=ja#one-touch');
    assert.equal(el('parent').textContent,who);
    assert(calls.includes('/api/referrals/resolve?chain=137'+(who===root?'':'&ref='+who)));
    assert.equal(el('join').disabled,false);
    assert.equal(sent.length,0);
  }
  const {el,sent}=await mount(137,'&from=one-touch&ref='+root+'&sig=0xdead','new');
  assert.equal(el('join').disabled,true);
  assert.equal(sent.length,0);
});

test('one-touch gives members a referral-free path and never requests another join',async()=>{
  for(const state of ['link','shared']){
    const {el,sent,calls}=await mount(137,'&from=one-touch&lang=fr&ref='+parent+'&sig=0x1234',state);
    assert.equal(el('one-touch-entry').hidden,false);
    assert.equal(el('one-touch-link').href,'/dashboard/?lang=fr#one-touch');
    assert.equal(el('regular-entry').hidden,false);
    assert.equal(el('enter').hidden,false);
    assert.equal(el('enrollment').hidden,true);
    assert.match(el('notice').textContent,/재가입 없이 원터치/);
    await el('join').onclick();
    assert(!calls.some(path=>path.includes('join-cost') || path.includes('resolve')));
    assert.equal(sent.length,0);
  }
  for(const id of [137,677]){
    const {el}=await mount(id,'&ref='+parent+'&sig=0x1234','new');
    assert.equal(el('one-touch-entry').hidden,false);
    assert.match(el('one-touch-link').textContent,/원터치/);
    assert.equal(new URL(el('one-touch-link').href).searchParams.get('chain'),String(id));
  }
});

test('a new tab sees a direct join still waiting inside the wallet before any reply',async()=>{
  const shared=new Map(),first=await mount(137,'','link',new Map(),shared);
  let release;
  first.live.onSend=()=>new Promise(resolve=>{release=resolve;});
  first.live.sendError=Object.assign(Error('cancel'),{code:4001});
  const pending=first.el('join').onclick();
  await tick();
  assert.equal(first.sent.length,1);
  assert.equal([...shared.values()].includes('1'),true);
  const second=await mount(137,'','link',new Map(),shared);
  await second.el('join').onclick();
  assert.equal(second.sent.length,0);
  assert.match(second.el('join-status').textContent,/다시 전송하지 말고/);
  release();await pending;
  assert.equal(shared.size,0);
});

for(const id of [137,677]){
  test('direct join recovery on '+id+' does not depend on the current invitation',async()=>{
    const first=await mount(id);
    first.live.wait=true;
    await first.el('join').onclick();
    assert.equal(first.sent.length,1);
    const hash=ethers.id('pending');
    assert.equal(first.storage.get('aegora.membership.'+id+'.'+owner),hash);
    // The member returns without an available referral (or with a stale/malformed link).
    for(const [search,state,initial] of [
      ['', 'invite_missing',{}],
      ['&lang=ja&ref='+encodeURIComponent(parent+'\u200b'),'link',{}],
      ['&lang=ru&ref='+encodeURIComponent(parent.replace('0x','０x')),'link',{}],
      ['&lang=fr&ref='+parent,'link',{resolveError:'verification_unavailable'}]
    ]){
      const restored=await mount(id,search,state,new Map(first.storage),new Map(),initial);
      assert.equal(restored.el('enter').hidden,false,'existing peer member retains dashboard access');
      assert.equal(restored.el('parent-row').hidden,true);
      assert.equal(restored.el('enrollment').hidden,false,'submitted join must be visible without a usable invitation');
      assert.equal(restored.el('join').disabled,false);
      assert.match(restored.el('join-status').textContent,new RegExp(hash));
      restored.live.receipt={status:'0x1',transactionHash:hash};
      await restored.el('join').onclick();
      assert.equal(restored.sent.length,0);
      assert.match(restored.el('join-status').textContent,/가입 거래가 성공.*회원 등록을 확인 중/);
      assert(!restored.calls.some(path=>path.includes('join-cost')));
      restored.live.local=true;
      await restored.el('join').onclick();
      assert.equal(restored.storage.size,0);
      assert.equal(restored.el('enrollment').hidden,true);
      assert.equal(restored.el('enter').hidden,false);
    }
  });

  test('uncertain direct join on '+id+' is recoverable after an invalid invite without opening member access',async()=>{
    const first=await mount(id,'&ref='+parent,'new');
    first.live.sendError=Object.assign(Error('wallet timeout'),{name:'TimeoutError'});
    await first.el('join').onclick();
    assert.equal(first.sent.length,1);
    const key='aegora.membership.uncertain.'+id+'.'+owner;
    assert.equal(first.storage.get(key),'1');
    const invalid='&lang=ja&ref='+encodeURIComponent(parent+'\u200b');
    const restored=await mount(id,invalid,'new',new Map(first.storage));
    assert.equal(restored.el('enter').hidden,true);
    assert.equal(restored.el('parent-row').hidden,true);
    assert.equal(restored.el('enrollment').hidden,false);
    assert.equal(restored.el('join').disabled,false);
    assert.match(restored.el('join-status').textContent,/전송 여부가 미확정/);
    restored.live.confirmRetry=false;
    await restored.el('join').onclick();
    assert.equal(restored.storage.get(key),'1');
    assert.equal(restored.sent.length,0);
    restored.live.confirmRetry=true;
    await restored.el('join').onclick();
    assert.equal(restored.storage.has(key),false);
    assert.equal(restored.el('join').disabled,true,'invalid invitation must still block any new join');
    assert.equal(restored.el('enter').hidden,true);
    assert.equal(restored.sent.length,0);
    assert(!restored.calls.some(path=>path.includes('join-cost')));
    // Without a marker, same invalid input does not expose a recovery action.
    const fresh=await mount(id,invalid,'new');
    assert.equal(fresh.el('join').disabled,true);
    assert.equal(fresh.el('enrollment').hidden,true);
    assert.equal(fresh.el('enter').hidden,true);
  });
}

test('direct join recovery remains scoped to authenticated wallet and chain',async()=>{
  const hash=ethers.id('pending');
  for(const id of [137,677]){
    const other=id===137?677:137;
    const wrong=new Map([
      ['aegora.membership.'+other+'.'+owner,hash],
      ['aegora.membership.uncertain.'+id+'.'+parent,'1']
    ]);
    const foreign=await mount(id,'&ref=invalid','new',wrong);
    assert.equal(foreign.el('enrollment').hidden,true);
    assert.equal(foreign.el('join').disabled,true);
    assert.equal(foreign.el('enter').hidden,true);
    assert.equal(wrong.size,2);
    const key='aegora.membership.'+id+'.'+owner;
    const record=new Map([[key,hash]]);
    const noStatus=await mount(id,'&ref=invalid','new',record,new Map(),{statusError:'verification_unavailable'});
    assert.equal(noStatus.el('enrollment').hidden,true);
    assert.equal(noStatus.el('join').disabled,true);
    assert.equal(noStatus.el('enter').hidden,true);
    assert.equal(record.get(key),hash);
    const reverted=await mount(id,'&ref=invalid','new',record,new Map());
    assert.equal(reverted.el('join').disabled,false);
    reverted.live.receipt={status:'0x0',transactionHash:hash};
    await reverted.el('join').onclick();
    assert.equal(record.has(key),false);
    assert.equal(reverted.el('join').disabled,true);
    assert.match(reverted.el('join-status').textContent,/가입 화면을 다시 열어 추천인을 확인/);
    assert.equal(reverted.el('enter').hidden,true);
    assert.equal(reverted.sent.length,0);
  }
  const handoff=new Map([['aegora.membership.137.'+owner,hash]]);
  const member=await mount(137,'&from=one-touch','link',handoff);
  assert.equal(member.el('enter').hidden,false);
  assert.equal(member.el('enrollment').hidden,true);
  await member.el('join').onclick();
  assert.equal(member.sent.length,0);
  assert.equal(handoff.size,1);
});

test('direct join holds the saved hash when the receipt identity or status is unverified',async()=>{
  const hash=ethers.id('pending');
  const wrongHash=ethers.id('another transaction');
  for(const id of [137,677]){
    const key='aegora.membership.'+id+'.'+owner;
    for(const receipt of [
      {status:'0x0',transactionHash:wrongHash},
      {status:'0x1',transactionHash:wrongHash},
      {status:'0x0'},
      {status:'0x0',transactionHash:hash+'\u200b'},
      {status:'0x0',transactionHash:'０'+hash.slice(1)},
      ...['', ' ', false, '0x2', 'invalid', null].map(status=>({status,transactionHash:hash}))
    ]){
      const shared=new Map([[key,hash]]);
      const {el,live,sent,calls}=await mount(id,'&ref='+parent+'&sig=0x1234&lang=ja','new',new Map(),shared);
      live.receipt=receipt;
      await el('join').onclick();
      assert.equal(shared.get(key),hash,JSON.stringify(receipt));
      assert.match(el('join-status').textContent,/영수증.*확인할 수 없습니다.*다시 전송하지 말고/);
      assert.equal(el('join').textContent,'가입 거래 상태 확인');
      assert.equal(el('enter').hidden,true);
      await el('join').onclick();
      assert.equal(sent.length,0);
      assert.equal(calls.includes('/api/referrals/join-cost'),false);
    }
  }
});

test('direct join does not clear a saved hash when the wallet reports a different identity during receipt recovery',async()=>{
  for(const id of [137,677]){
    const hash=ethers.id('pending'),key='aegora.membership.'+id+'.'+owner;
    for(const change of ['chain-before','chain-during','account-during']){
      const shared=new Map([[key,hash]]);
      const {el,live,sent,calls}=await mount(id,'&lang=fr','link',new Map(),shared);
      live.receipt={status:'0x0',transactionHash:hash};
      if(change==='chain-before')live.chain=id===137?677:137;
      if(change==='chain-during')live.onReceipt=()=>{live.chain=id===137?677:137;};
      if(change==='account-during')live.onReceipt=()=>{live.active=parent;};
      await el('join').onclick();
      assert.equal(shared.get(key),hash,change);
      assert.match(el('join-status').textContent,/지갑.*네트워크.*다시 전송하지 말고/);
      assert.equal(el('join').textContent,'가입 거래 상태 확인');
      assert.equal(el('enter').hidden,false);
      assert.equal(sent.length,0);
      assert.equal(calls.includes('/api/referrals/join-cost'),false);
    }
  }
});

test('only a matching failed direct join receipt unlocks a later explicit retry',async()=>{
  for(const id of [137,677]){
    const hash=ethers.id('pending'),key='aegora.membership.'+id+'.'+owner;
    const shared=new Map([[key,hash]]);
    const {el,live,sent}=await mount(id,'&lang=ru','link',new Map(),shared);
    live.receipt={status:'0x0',transactionHash:'0x'+hash.slice(2).toUpperCase()};
    await el('join').onclick();
    assert.equal(shared.has(key),false);
    assert.match(el('join-status').textContent,/이전 가입 거래가 실패/);
    assert.equal(sent.length,0);
    assert.match(el('join').textContent,/같은 추천인으로 등록/);
    await el('join').onclick();
    assert.equal(sent.length,1);
  }
});

test('member status 503 recovers on the same wallet without opening a join or another signature',async()=>{
  for(const id of [677,137]){
    const target='/fr/ilo/?lang=fr&asset='+(id===677?'bot-usdt':'pol-usdc')+'#terms';
    const t=await mount(id,'&next='+encodeURIComponent(target),'shared',undefined,undefined,n=>n===1?unavailable():null);
    await new Promise(resolve=>setTimeout(resolve,600));
    assert.equal(t.live.statusReads,2);
    assert.equal(t.el('enter').hidden,false);
    assert.equal(t.el('enter').href,'https://example.test'+target);
    assert.equal(t.el('member-refresh').hidden,true);
    assert.equal(t.sent.length,0);
    assert.ok(!t.calls.includes('/api/referrals/join-cost'));
  }
});

test('persistent member status outage leaves gated content closed and gives a read-only retry action',async()=>{
  const t=await mount(137,'&lang=ja&ref='+parent+'&sig=0x1234','shared',undefined,undefined,unavailable);
  await new Promise(resolve=>setTimeout(resolve,600));
  assert.equal(t.live.statusReads,2);
  assert.equal(t.el('enter').hidden,true);
  assert.equal(t.el('enrollment').hidden,true);
  assert.equal(t.el('join').disabled,true);
  assert.equal(t.el('member-refresh').hidden,false);
  assert.match(t.el('notice').textContent,/다시 확인/);
  t.live.statusReply=null;
  await t.el('member-refresh').onclick();
  assert.equal(t.live.statusReads,3);
  assert.equal(t.el('enter').hidden,false);
  assert.equal(t.el('member-refresh').hidden,true);
  assert.equal(t.sent.length,0);
});

test('an unavailable referral read can be retried without a signature or a new order',async()=>{
  const t=await mount(137,'&ref='+parent+'&sig=0x1234','new');
  t.live.resolveFailure=unavailable;
  t.window.dispatchEvent(new Event('aegora:account'));await tick();
  assert.equal(t.el('enter').hidden,true);
  assert.equal(t.el('join').disabled,true);
  assert.equal(t.el('member-refresh').hidden,false);
  t.live.resolveFailure=null;
  await t.el('member-refresh').onclick();
  assert.equal(t.el('parent').textContent,parent);
  assert.equal(t.el('join').disabled,false);
  assert.equal(t.sent.length,0);
});
