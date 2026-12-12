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
async function mount(id=137,search='',state='link',statusFailure,inviteFailure){
  const nodes=new Map(),sent=[],storage=new Map(),calls=[];
  const el=k=>{
    if(!nodes.has(k))nodes.set(k,{querySelectorAll:()=>[]});
    return nodes.get(k);
  };
  const session={address:owner,chainId:String(id),registry};
  const live={active:owner,local:state==='shared',state,wait:false,quoteError:null};
  const window=new EventTarget();
  window.AegoraGasFees={track(){}};
  window.AegoraAccount={address:owner,chainId:BigInt(id),provider:{request:async({method,params})=>{
    if(method==='eth_chainId')return ethers.toQuantity(id);
    if(method==='eth_accounts')return [live.active];
    if(method==='eth_getTransactionReceipt')return null;
    assert.equal(method,'eth_sendTransaction');
    sent.push(params[0]);if(!live.wait)live.local=true;
    return ethers.id('pending');
  }}};
  const fetch=async(path,{body})=>{
    calls.push(path);
    if(path==='/api/referrals/status')return statusFailure?.() ?? Response.json({...session,joined:live.local || state!=='new',localMember:live.local,compare:true,root});
    if(path==='/api/referrals/lineage')return Response.json({...session,state:live.local?'shared':live.state,ref:parent,
      local:live.local,peer:true,kind:'issued'});
    if(path.startsWith('/api/referrals/resolve?') && inviteFailure){
      const failure=inviteFailure();if(failure)return failure;
    }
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
  const context=vm.createContext({readMembershipStatus,location,window,document:{getElementById:el},fetch,ethers,URL,AbortSignal,
    refreshGas:async()=>null,setGasInvite(){},setTimeout:fn=>{live.onDelay?.();fn();},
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

test('one-touch POL handoff preserves the root or issued referral and does not auto-join',async()=>{
  for(const who of [parent,root]){
    const {el,calls,sent}=await mount(137,'&from=one-touch&ref='+who+'&sig=0x1234','new');
    assert.equal(el('one-touch-entry').hidden,true);
    assert.equal(el('enter').href,'/dashboard/#one-touch');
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
    const {el,sent,calls}=await mount(137,'&from=one-touch&ref='+parent+'&sig=0x1234',state);
    assert.equal(el('one-touch-entry').hidden,false);
    assert.equal(el('one-touch-link').href,'/dashboard/#one-touch');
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

test('POL handoff can recheck membership after two unavailable reads without a new signature or join',async()=>{
  let attempts=0;
  const failure=()=>++attempts<=2?Response.json({error:'verification_unavailable'},{status:503}):null;
  const {el,calls,sent}=await mount(137,'&from=one-touch&ref='+root+'&sig=0x1234','new',failure);
  assert.equal(el('join').disabled,true);
  await new Promise(resolve=>setTimeout(resolve,550));
  assert.equal(attempts,2);
  assert.equal(el('member-refresh').hidden,false);
  assert.equal(el('enrollment').hidden,true);
  assert.equal(el('join').disabled,true);
  assert.equal(el('enter').hidden,true);
  await Promise.all([el('member-refresh').onclick(),el('member-refresh').onclick()]);
  assert.equal(attempts,3);
  assert.equal(el('member-refresh').hidden,true);
  assert.equal(el('join').disabled,false);
  assert.equal(el('parent').textContent,root);
  assert.equal(quotes(calls),0);
  assert.equal(sent.length,0);
});

test('POL referral lookup outage offers a single manual recheck with the original signed link',async()=>{
  for(const fail of [()=>Response.json({error:'verification_unavailable'},{status:503}),
    ()=>new Response('unavailable',{status:502}),()=>{throw TypeError('offline');}]){
    let count=0;
    const {el,calls,sent}=await mount(137,'&from=one-touch&ref='+parent+'&sig=0x1234','new',null,()=>++count===1?fail():null);
    assert.equal(el('member-refresh').hidden,false);
    assert.equal(el('enrollment').hidden,true);
    assert.equal(el('join').disabled,true);
    assert.match(el('notice').textContent,/추천인 확인/);
    await Promise.all([el('member-refresh').onclick(),el('member-refresh').onclick()]);
    assert.equal(el('member-refresh').hidden,true);
    assert.equal(el('join').disabled,false);
    assert.equal(el('parent').textContent,parent);
    assert.deepEqual(calls,Array(2).fill(['/api/referrals/status','/api/referrals/resolve?chain=137&ref='+parent]).flat());
    assert.equal(sent.length,0);
  }
});
test('a registration confirmed during a referral outage bypasses enrollment on recheck',async()=>{
  let count=0;
  const {el,calls,sent}=await mount(137,'&from=one-touch&ref='+root+'&sig=0x1234','new',
    ()=>++count===1?null:Response.json({address:owner,chainId:'137',registry,joined:true,localMember:true,root}),
    ()=>Response.json({error:'verification_unavailable'},{status:503}));
  await el('member-refresh').onclick();
  assert.equal(el('enter').hidden,false);
  assert.equal(el('enrollment').hidden,true);
  assert.equal(el('member-refresh').hidden,true);
  assert.equal(calls.filter(c=>c.includes('resolve')).length,1);
  assert.equal(sent.length,0);
});
test('rechecking an invite never accepts a mismatched signature or a rejected referral',async()=>{
  for(const reject of [true,false]){
    let count=0;
    const {el,calls,sent}=await mount(137,'&from=one-touch&ref='+parent+'&sig=0xabcd','new',null,
      ()=>++count===1?Response.json({error:'verification_unavailable'},{status:503}):
        reject?Response.json({error:'unissued'},{status:409}):null);
    await el('member-refresh').onclick();
    assert.equal(el('member-refresh').hidden,true);
    assert.equal(el('join').disabled,true);
    assert.equal(el('enter').hidden,true);
    assert.equal(quotes(calls),0);
    assert.equal(sent.length,0);
  }
});
test('an optional cross-chain referral outage keeps membership access and the existing lineage refresh',async()=>{
  const {el,calls,sent}=await mount(137,'','link',null,()=>new Response('gateway',{status:504}));
  assert.equal(el('enter').hidden,false);
  assert.equal(el('lineage-refresh').hidden,false);
  assert.equal(el('member-refresh').hidden,true);
  assert.equal(el('join').disabled,true);
  assert.equal(quotes(calls),0);
  assert.equal(sent.length,0);
});
