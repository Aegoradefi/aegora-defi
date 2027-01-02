import {test} from 'node:test';
import assert from 'node:assert/strict';
import e from '../public/evm/ethers.umd.min.js';
import {polIloQuote,polIloExitQuote} from '../site/one-touch/pol-ilo-chain.mjs';
import {mountPolIloMember} from '../site/one-touch/pol-ilo-member.mjs';

const owner=e.getAddress('0x'+'1'.repeat(40)),other='0x'+'2'.repeat(40);
const sale='0x16F831A1195469a26efe49bAd0A3Fb1f5F623Cf1',stable='0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359';
const id=e.id('ilo order'),hash=e.id('transaction'),unit=1000000n,paid=120n*unit;
const abi=new e.Interface(['function approve(address,uint256)','function subscribe(bytes32,uint256)','function withdraw(bytes32,uint256,uint256)']);
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function tab(){
  const events=new Map();
  return {
    addEventListener(k,fn){events.set(k,fn);},removeEventListener(k){events.delete(k);},
    emit(k,args={}){events.get(k)?.(args);}
  };
}
function fixture(){
  const records=new Map(),sends=[],requests=[],verified=[];
  const state={owner,sale,stable,member:true,ready:true,paused:false,finalized:false,custody:true,block:'0x5f4a100',
    balance:1000n*unit,allowance:0n,cap:80000n*unit,max:20000n*unit,min:100n*unit,raised:0n,contributed:0n,
    commonReserve:0n,usdrBalance:0n,agrBalance:0n,nextOrderId:id,position:null,usdr:other,agr:e.ZeroAddress};
  const store={getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v)};
  let locked=false;
  const locks={async request(k,opts,fn){
    assert.equal(opts.ifAvailable,true);
    if(locked)return fn(null);
    locked=true;try{return await fn({name:k});}finally{locked=false;}
  }};
  const f={state,store,locks,sends,requests,records,verified,approved:true,chainId:'0x89',payer:owner,
    ack:async()=>hash,receipt:true,read:()=>JSON.parse([...records.values()][0])};
  const provider={async request({method,params}){
    requests.push(method);
    if(method==='eth_chainId')return f.chainId;
    if(method==='eth_accounts')return [f.payer];
    if(method==='eth_blockNumber')return '0x5f4a101';
    assert.equal(method,'eth_sendTransaction');
    assert.equal(f.read().pending.hash,null);
    sends.push(params[0]);return f.ack();
  }};
  const chain={owner,sale,
    async snapshot(order){
      if(f.snapshot)return f.snapshot(order);
      return {...state,position:order===state.position?.id?state.position:null};
    },
    async prepare(q){
      if(f.before)await f.before(q);
      const approval=['approve','reset'].includes(q.step);
      const quote=q.step==='withdraw'?polIloExitQuote(state.position,q.amount):q.paid?polIloQuote(q.paid):{};
      const tx={from:owner,to:approval?stable:sale,value:'0x0',data:approval?abi.encodeFunctionData('approve',[sale,q.amount]):
        q.step==='subscribe'?abi.encodeFunctionData('subscribe',[q.id,q.amount]):
        abi.encodeFunctionData('withdraw',[q.id,q.amount,q.net])};
      return {...quote,tx,...f.alter};
    },
    async verify(p,h){
      verified.push({p,h});
      if(f.receipt instanceof Error)throw f.receipt;
      return f.receipt;
    }
  };
  function mount(options={}){
    const nodes={},win={...tab(),localStorage:store,navigator:{locks}};
    const doc={...tab(),defaultView:win,createElement:()=>({})};
    const box={ownerDocument:doc,replaceChildren(){this.innerHTML='';},querySelectorAll(){return Object.values(nodes);},
      querySelector(selector){
        const key=selector.match(/data-ilo="(\w+)"/)[1];
        return nodes[key]??={disabled:false,hidden:false,checked:false,value:'',textContent:'',
          setAttribute(name,value){this[name]=value;},replaceChildren(...children){this.children=children;}};
      }};
    const handle=mountPolIloMember({box,e,provider,account:owner,chain,authorize:async()=>f.approved,...options});
    const ui=new Proxy(nodes,{get:(obj,k)=>obj[k]??box.querySelector('[data-ilo="'+k+'"]')});
    return {ui,box,doc,win,...handle};
  }
  return Object.assign(f,{provider,chain,mount});
}
async function load(f){const v=f.mount();await v.ready;return v;}
function choose(v,raw='120'){
  const u=v.ui;
  u.amount.value=raw;u.amount.oninput();u.review.onclick();
  assert.equal(u.reviewed.hidden,false,u.status.textContent);
  assert.ok(u.send.disabled&&!u.accept.checked);
  u.accept.checked=true;u.accept.onchange();assert.equal(u.send.disabled,false);
  return u;
}

test('block lookup failure names the recovery action and keeps the payment form closed',async()=>{
  const f=fixture();
  f.snapshot=async()=>{throw Object.assign(Error('private detail'),{code:'network',stage:'blockRead'});};
  const v=await load(f);
  assert.equal(v.ui.status.textContent,'블록 정보를 확인하지 못했습니다. 지갑과 네트워크 연결을 확인한 뒤 다시 조회해 주세요.');
  assert.ok(v.ui.body.hidden && v.ui.send.disabled);
  assert.match(v.box.innerHTML,/<h2>ILO<\/h2>/);
  assert.doesNotMatch(v.box.innerHTML,/Polygon|폴리곤/);
  f.snapshot=null;
  await v.refresh();
  assert.equal(v.ui.body.hidden,false);
  assert.match(v.ui.identity.textContent,/137/);
  assert.doesNotMatch(v.ui.identity.textContent,/Polygon|폴리곤/);
  assert.ok(v.ui.send.disabled && !v.ui.accept.checked);
  assert.deepEqual(f.requests,[]);
});

test('member ILO is inert on mount, fails closed on unauthorized identities and inaccessible storage',async()=>{
  const f=fixture();
  assert.throws(()=>f.mount({account:other}),/wallet/);
  assert.throws(()=>f.mount({chain:{...f.chain,sale:other}}),/wallet/);
  f.approved=false;
  const v=await load(f);assert.ok(v.ui.body.hidden);f.approved=true;
  for(const patch of [{member:false},{owner:other},{sale:other},{stable:other},{custody:false}]){
    f.snapshot=async()=>({...f.state,...patch});await v.refresh();assert.ok(v.ui.body.hidden);
  }
  f.snapshot=null;f.store.getItem=()=>{throw Error();};
  await v.refresh();assert.equal(v.ui.body.hidden,false);
  assert.ok(v.ui.entry.hidden);assert.match(v.ui.status.textContent,/조회만/);
  assert.deepEqual(f.requests,[]);assert.equal(f.sends.length,0);
});

test('One Touch uses the single dashboard amount, invalidates consent and keeps the draft on a failed block read',async()=>{
  const f=fixture(),amount={value:'120',setAttribute(){}},buttons=[{}],form={hidden:false};
  let displayed;
  const editor={amount,buttons,form,update:()=>{displayed=amount.value;}};
  const v=f.mount({editor}),u=v.ui;
  await v.ready;
  assert.equal(u.field.hidden,true);
  u.review.onclick();
  assert.match(u.quote.textContent,/108 USDR \+ 20 AGR/);
  u.accept.checked=true;u.accept.onchange();assert.equal(u.send.disabled,false);
  amount.value='300';amount.oninput();
  assert.equal(displayed,'300');assert.ok(u.send.disabled && u.reviewed.hidden && !u.accept.checked);
  f.snapshot=async()=>{throw Object.assign(Error('network'),{code:'network',stage:'blockRead'});};
  await v.refresh();
  assert.ok(u.body.hidden && u.send.disabled);
  assert.match(u.status.textContent,/블록 정보를 확인하지 못했습니다/);
  amount.value='120';amount.oninput();
  assert.match(u.status.textContent,/블록 정보를 확인하지 못했습니다/);
  f.snapshot=null;await u.refresh.onclick();
  assert.equal(amount.value,'120');assert.ok(!u.accept.checked && u.send.disabled);
  await u.exit.onclick();assert.ok(form.hidden && !u.field.hidden);
  u.amount.value='1.08';
  f.snapshot=async()=>{throw Error('network');};await v.refresh();
  assert.ok(u.body.hidden && !u.back.hidden);
  f.snapshot=null;await u.back.onclick();
  assert.ok(!form.hidden && u.field.hidden);
  assert.equal(amount.value,'120');
  u.review.onclick();assert.match(u.quote.textContent,/108 USDR/);
  assert.equal(f.sends.length,0);
  v.dispose();assert.equal(amount.oninput,editor.update);
});

test('only whole USDC within the available room, balance and caps; changed amount discards consent',async()=>{
  const f=fixture(),v=await load(f),u=v.ui;
  for(const invalid of ['','-100','0','99','120.0','120.1','120,50','1e2',' 120','1001','20001','0120','1 2 0']){
    u.amount.value=invalid;u.review.onclick();assert.ok(u.reviewed.hidden&&u.send.disabled,invalid);
  }
  choose(v);assert.match(u.quote.textContent,/108 USDR \+ 20 AGR/);assert.match(u.quote.textContent,/12 USDC/);
  u.amount.value='121';u.amount.oninput();assert.ok(u.send.disabled&&u.reviewed.hidden);
  await u.send.onclick();assert.equal(f.sends.length,0);
  for(const patch of [{contributed:19900n*unit},{raised:79900n*unit},{balance:119n*unit}]){
    f.snapshot=async()=>({...f.state,...patch});await v.refresh();u.amount.value='120';u.review.onclick();
    assert.ok(u.reviewed.hidden&&u.send.disabled);
  }
});

test('each exact approval and deposit needs a separate consent and finalized receipt, no auto-submit',async()=>{
  const f=fixture(),v=await load(f),u=choose(v);
  await u.send.onclick();assert.equal(f.sends.length,1);assert.equal(f.read().pending.hash,hash);
  assert.deepEqual(f.sends[0],{from:owner,to:stable,data:abi.encodeFunctionData('approve',[sale,paid]),value:'0x0',chainId:'0x89'});
  assert.ok(u.normal.hidden&&!u.pending.hidden&&u.hash.readOnly);
  f.state.allowance=paid;
  await u.verify.onclick();
  assert.equal(f.sends.length,1);assert.ok(u.send.disabled&&!u.accept.checked);
  assert.equal(f.read().pending,null);assert.deepEqual(f.read().orders,[]);
  assert.equal(u.amount.value,'120');assert.match(u.proof.textContent,/승인/);
  choose(v);assert.match(u.heading.textContent,/납입/);
  await u.send.onclick();
  assert.equal(f.sends.length,2);assert.equal(f.sends[1].to,sale);
  assert.equal(f.sends[1].data,abi.encodeFunctionData('subscribe',[id,paid]));
  Object.assign(f.state,{nextOrderId:e.id('next'),balance:880n*unit,raised:paid,contributed:paid,
    usdrBalance:108n*unit,agrBalance:20000000000n,commonReserve:12n*unit,allowance:0n});
  await u.verify.onclick();assert.deepEqual(f.read().orders,[id]);
  assert.equal(u.amount.value,'');assert.equal(u.usdr.textContent,'108');
  assert.equal(u.agr.textContent,'20');assert.equal(u.cash.textContent,'880');
  assert.equal(u.scan.href,'https://polygonscan.com/tx/'+hash);
  assert.equal(f.verified[1].p.after,BigInt('0x5f4a101'));assert.match(u.proof.textContent,/108 USDR/);
});

test('non-exact approvals are reset to zero only, revocation remains available when closed',async()=>{
  for(const closed of [false,true]){
    const f=fixture();
    Object.assign(f.state,{allowance:2n**256n-1n,ready:!closed,paused:closed});
    const v=await load(f),u=v.ui;
    if(closed){
      assert.ok(u.entry.hidden);u.revoke.onclick();u.accept.checked=true;u.accept.onchange();
    }else choose(v);
    await u.send.onclick();
    assert.equal(f.sends[0].data,abi.encodeFunctionData('approve',[sale,0n]));
    assert.equal(f.read().pending.step,'reset');
    f.state.allowance=0n;await u.verify.onclick();assert.equal(f.sends.length,1);
  }
});

test('wrong wallet, substituted transaction, changed quote, stale auth or loss of storage cannot create a request',async()=>{
  for(const change of [f=>f.chainId='0x38',f=>f.payer=other,f=>f.alter={agr:1n},f=>f.alter={tx:{from:owner,to:stable,value:'0x0',data:'0x'}},
    f=>f.store.setItem=()=>{},f=>f.before=()=>{f.approved=false;},(f,v)=>f.before=()=>v.doc.emit('visibilitychange')]){
    const f=fixture(),v=await load(f),u=choose(v);
    change(f,v);await u.send.onclick();assert.equal(f.sends.length,0);assert.ok(u.send.disabled);
  }
});

test('a second tab and duplicate clicks cannot submit a pending or stale order',async()=>{
  const f=fixture(),a=await load(f),b=await load(f);
  const u=choose(a),otherUi=choose(b),request=Promise.withResolvers();
  f.ack=()=>request.promise;
  const waiting=u.send.onclick();await tick();
  assert.equal(f.sends.length,1);assert.equal(f.read().pending.hash,null);
  await u.send.onclick();await otherUi.send.onclick();assert.equal(f.sends.length,1);
  request.resolve(hash);await waiting;assert.ok(otherUi.normal.hidden);
  await b.refresh();assert.equal(otherUi.hash.value,hash);
  assert.equal(f.sends.length,1);
  const g=fixture(),first=await load(g),second=await load(g);
  choose(first);choose(second);await first.ui.send.onclick();await first.ui.verify.onclick();
  await second.ui.send.onclick();assert.equal(g.sends.length,1);
});

test('lost or contradictory wallet results remain locked across reload, manual hash must verify',async()=>{
  for(const answer of [()=>null,()=>e.ZeroHash,()=>{throw Object.assign(Error('timeout'),{code:'NETWORK_ERROR',info:{error:{code:4001}}});},
    ...[{txHash:hash},{transaction:{hash}},{message:'Broadcast transaction '+hash},{response:{hash}},
        {cause:{txHash:hash}},{info:{error:{txHash:hash}}},{data:hash},{shortMessage:hash},{transactionHash:hash}]
      .map(evidence=>()=>{throw Object.assign(Error('conflict'),{code:4001},evidence);}),
    ()=>{throw Object.assign(Error('conflict'),{code:4001,data:{receipt:{transactionHash:hash}}});}]){
    const f=fixture(),v=await load(f);f.ack=answer;await choose(v).send.onclick();
    assert.equal(f.read().pending.hash,null);v.dispose();
    const u=(await load(f)).ui;assert.equal(u.hash.readOnly,false);
    u.hash.value='0x123';await u.verify.onclick();assert.ok(f.read().pending);assert.equal(f.verified.length,0);
    f.receipt=false;u.hash.value=hash;await u.verify.onclick();assert.ok(f.read().pending);
    assert.equal(u.hash.value,hash);
    f.receipt=Error('reverted');await u.verify.onclick();assert.ok(f.read().pending);
    f.receipt=true;u.hash.value=hash;await u.verify.onclick();
    assert.equal(f.read().pending,null);assert.equal(f.read().last.hash,hash);assert.equal(f.sends.length,1);
  }
});

test('a saved hash cannot be replaced, only a matched finalized revert or a direct wallet rejection lets the member review again',async()=>{
  const f=fixture(),v=await load(f),u=choose(v);
  f.ack=()=>{throw Object.assign(Error('reject'),{code:4001});};await u.send.onclick();
  assert.equal(f.read().pending,null);assert.ok(u.send.disabled);
  f.ack=()=>hash;await choose(v).send.onclick();
  u.hash.value=e.id('different');await u.verify.onclick();
  assert.ok(f.read().pending);assert.equal(f.verified.length,0);
  f.receipt=Object.assign(Error('reverted'),{code:'reverted'});await u.verify.onclick();
  assert.equal(f.read().pending,null);assert.equal(f.sends.length,2);assert.ok(u.send.disabled);
});

test('order redemption is disabled until settlement and binds six-place gross, net, fee and AGR burn',async()=>{
  const f=fixture();
  Object.assign(f.state,{ready:false,usdrBalance:108n*unit,agrBalance:20000000000n,contributed:paid,raised:paid,
    position:{id,paid,principal:108n*unit,reserve:12n*unit,issued:20000000000n,remaining:108n*unit,
      redeemed:0n,feeCredit:0n,grossLimit:1080000n,limit:1080000n}});
  const v=await load(f),u=v.ui;await u.exit.onclick();u.order.value=id;await u.find.onclick();
  assert.ok(u.entry.hidden);assert.match(u.position.textContent,/정산 후/);
  f.state.finalized=true;await v.refresh();assert.equal(u.entry.hidden,false);
  for(const invalid of ['0','1.080001','1.0000001','1.08e1','.5']){
    u.amount.value=invalid;u.review.onclick();assert.ok(u.send.disabled&&u.reviewed.hidden);
  }
  choose(v,'1.08');assert.match(u.quote.textContent,/0.054 USDC/);assert.match(u.quote.textContent,/1.026 USDC/);
  f.alter={burn:1n};await u.send.onclick();assert.equal(f.sends.length,0);
  f.alter={};await choose(v,'1.08').send.onclick();
  assert.equal(f.sends[0].data,abi.encodeFunctionData('withdraw',[id,1080000n,1026000n]));
  await u.verify.onclick();assert.equal(f.verified[0].p.burn,200000000n);assert.match(u.proof.textContent,/실수령 1.026/);
});

test('member display fallback works without AbortSignal.timeout and still cancels at 30 seconds',async t=>{
  const native=AbortSignal.timeout;
  AbortSignal.timeout=undefined;
  t.after(()=>{AbortSignal.timeout=native;});
  t.mock.timers.enable({apis:['setTimeout']});
  const f=fixture(),v=await load(f),signals=[];
  f.chain.snapshot=async(order,fallback)=>{
    try{await fallback();}
    catch(err){throw Object.assign(Error('network'),{code:'network',stage:err.stage});}
    return f.state;
  };
  v.win.fetch=async(path,opts)=>{
    assert.equal(path,'/api/polygon/ilo-finalized');
    assert.equal(opts.method,'POST');
    signals.push(opts.signal);
    return {ok:true,status:200,json:async()=>({})};
  };
  await v.refresh();
  assert.equal(signals.length,1);
  assert.equal(v.ui.body.hidden,false);

  for(const [status,stage,code] of [[401,null,'F2-S'],[403,null,'F2-A'],[503,'nodes','F2-N'],[503,'membership','F2-S']]){
    v.win.fetch=async()=>({ok:false,status,json:async()=>({stage})});
    await v.refresh();
    assert.ok(v.ui.body.hidden && v.ui.status.textContent.includes(code),code);
  }

  let stalled;
  v.win.fetch=async(path,{signal})=>{
    stalled=signal;
    return new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(Error('private detail'))));
  };
  const waiting=v.refresh();
  await tick();
  t.mock.timers.tick(29999);
  assert.equal(stalled.aborted,false);
  t.mock.timers.tick(1);
  await waiting;
  assert.equal(stalled.aborted,true);
  assert.equal(signals[0].aborted,false);
  assert.match(v.ui.status.textContent,/F2-T.*다시 조회/);
  assert.doesNotMatch(v.ui.status.textContent,/private detail/);
  assert.ok(v.ui.body.hidden && v.ui.send.disabled);
  assert.deepEqual(f.requests,[]);
});

test('display block disagreement before amount entry explains the retry without a review warning',async()=>{
  const f=fixture();
  f.snapshot=async()=>{throw Object.assign(Error('private detail'),{code:'finalityMismatch'});};
  const v=await load(f),u=v.ui;
  assert.ok(u.body.hidden && u.send.disabled);
  assert.match(u.status.textContent,/지갑.*서버.*확정 블록.*다시 조회/);
  assert.doesNotMatch(u.status.textContent,/검토|금액|private detail/);
  f.snapshot=null;
  await v.refresh();
  assert.equal(u.body.hidden,false);
  assert.ok(u.send.disabled && !u.accept.checked);
  assert.deepEqual(f.requests,[]);
});

test('disposal during a signing recheck prevents submission and late results from repopulating the page',async()=>{
  const f=fixture(),v=await load(f),u=choose(v),check=Promise.withResolvers();
  f.before=()=>check.promise;
  const action=u.send.onclick();await tick();v.dispose();check.resolve();await action;
  assert.equal(f.sends.length,0);assert.equal(v.box.innerHTML,'');assert.ok(v.box.hidden);
});

test('read failures keep payment controls hidden and expose only the stage until fresh validation',async()=>{
  const f=fixture(),v=await load(f);
  for(const [stage,label] of Object.entries({wrongChain:'137',finalityRead:'확정 블록',finalityServer:'F2-N',proofRead:'개시 거래',
    registryRead:'회원 등록',balanceRead:'잔액',allowanceRead:'승인액',vaultRead:'금고',queueTimeout:'90초'})){
    f.snapshot=async()=>{throw Object.assign(Error('private detail'),{code:'network',stage});};
    await v.refresh();
    assert.ok(v.ui.body.hidden && v.ui.send.disabled);
    assert.ok(v.ui.status.textContent.includes(label));
    assert.doesNotMatch(v.ui.status.textContent,/private detail|Polygon|폴리곤/);
  }
  f.snapshot=null;await v.refresh();assert.equal(v.ui.body.hidden,false);
  const blocked=f.mount({authorize:async()=>{throw Error('private detail');}});
  await blocked.ready;
  assert.ok(blocked.ui.body.hidden);assert.match(blocked.ui.status.textContent,/회원 인증 상태/);
});

test('failed reads do not hide the local calculator on either return from order lookup',async()=>{
  for(const back of [false,true]){
    const f=fixture(),amount={value:'120',setAttribute(){}},buttons=[{}],form={hidden:false};
    let displayed;
    const editor={amount,buttons,form,update:()=>{displayed=amount.value;}};
    const v=f.mount({editor}),u=v.ui;
    await v.ready;
    await u.exit.onclick();
    assert.ok(form.hidden);
    u.amount.value='1.08';
    f.snapshot=async()=>{throw Object.assign(Error('network'),{code:'network',stage:'blockRead'});};
    if(back){await v.refresh();assert.ok(!u.back.hidden);}
    await (back?u.back:u.deposit).onclick();
    assert.equal(form.hidden,false);
    assert.ok(!amount.disabled && !buttons[0].disabled && u.body.hidden && u.send.disabled && !u.accept.checked);
    assert.equal(amount.value,'120');
    amount.value='300';amount.oninput();
    assert.equal(displayed,'300');
    assert.match(u.status.textContent,/블록 정보를 확인하지 못했습니다/);
    f.snapshot=null;await v.refresh();
    assert.equal(amount.value,'300');assert.ok(!u.body.hidden && !u.accept.checked && u.send.disabled);
    assert.equal(f.sends.length,0);
  }
});

test('block read detail is allowlisted, local and never enables payment',async()=>{
  const f=fixture(),v=await load(f);
  for(const phase of ['F3-F','F3-A','F3-R','private']){
    f.snapshot=async()=>{throw Object.assign(Error('private'),{code:'network',stage:'blockRead',phase,
      outcome:'rejected',rpcCode:phase==='F3-R'?'private':-32602,elapsedMs:37});};
    await v.refresh();
    const text=v.ui.status.textContent;
    assert.doesNotMatch(text,/private/);
    if(phase!=='private')assert.ok(text.startsWith('['+phase+' · 요청 거절 · '+(phase==='F3-R'?'':'-32602 · ')+'37ms]'));
    assert.ok(v.ui.body.hidden && v.ui.send.disabled);
  }
  assert.deepEqual(f.sends,[]);
});
