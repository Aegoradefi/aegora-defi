import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';
import {admitted,referralsRoute,rootReferrer as root} from '../worker/referrals.mjs';
import {readMembershipStatus} from '../dist/membership/status.mjs';
import {participationStatus} from '../site/one-touch/flow.mjs';
import {registry as bot} from '../contracts/operator/membership-gas.mjs';

const origin='https://example.test';
const owner=ethers.getAddress('0x'+'1'.repeat(40)), stranger=ethers.getAddress('0x'+'2'.repeat(40));
const pol=ethers.getAddress('0x'+'3'.repeat(40));
const abi=new ethers.Interface(['function members(address) view returns(uint256,address)',
  'function rootReferrer() view returns(address)']);
const registries={677:bot,137:pol};
const key=(kind,id,who)=>'ilo-referral:'+kind+':'+id+':'+registries[id]+':'+who;
const tick=()=>new Promise(resolve=>setImmediate(resolve));

function fixture(delays=new Map()){
  const records=new Map(), unavailable=new Set(), reads=[];
  for(const id of [677,137]){
    records.set(key('default',id,root),'0x1234');
    records.set(key('invite',id,owner),'0x1234');
  }
  const env={POLYGON_MEMBERSHIP:pol,WALLET_ACCESS:{idFromName:k=>k,get:k=>({fetch:async(_url,{method})=>{
    assert.equal(method,'GET','no registry write during status verification');
    reads.push(k);
    if(delays.has(k))await delays.get(k);
    if(unavailable.has(k))return Response.json(null,{status:503});
    return Response.json(records.get(k)??null);
  }})}};
  const query=id=>async(method,params)=>{
    if(id===137 && method==='eth_chainId' && delays.has('peer'))await delays.get('peer');
    if(method==='eth_chainId')return ethers.toQuantity(id);
    if(method==='eth_getBlockByNumber')return {hash:ethers.ZeroHash,number:'0x100',timestamp:'0x10'};
    assert.equal(method,'eth_call');
    assert.equal(params[0].to,registries[id]);
    const call=abi.parseTransaction({data:params[0].data});
    if(call.name==='rootReferrer')return abi.encodeFunctionResult(call.name,[root]);
    const who=call.args[0];
    return abi.encodeFunctionResult(call.name,who===root?[1n,ethers.ZeroAddress]:who===owner?[2n,root]:[0n,ethers.ZeroAddress]);
  };
  const live={stakeError:false,canIssue:false};
  const eligibility=async()=>{if(live.stakeError)throw Error('stake lookup failed');return live.canIssue;};
  const rpc=query(677),polygon=query(137);
  const session=(id,who)=>({address:who,chainId:String(id),ownerKey:false});
  const status=login=>referralsRoute(new Request(origin+'/api/referrals/status',{
    method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:'{}'
  }),env,async()=>login,eligibility,rpc,polygon);
  return {unavailable,reads,live,status,session,admitted:login=>admitted(env,login,rpc,polygon)};
}

test('confirmed BOT and Polygon members keep membership status when their own optional invite lookup fails',async()=>{
  for(const id of [677,137]){
    const f=fixture(),login=f.session(id,owner);
    f.live.canIssue=true;
    assert.equal(await f.admitted(login),true);
    const before=await (await f.status(login)).json();
    assert.equal(before.joined,true);
    assert.equal(before.issued,true);
    assert.equal(before.canIssue,id===677);
    const own=key('invite',id,owner);
    f.unavailable.add(own);
    const result=await f.status(login);
    assert.equal(result.status,200,'optional own invite storage is not the membership record, chain='+id);
    const data=await result.json();
    assert.deepEqual([data.address,data.chainId,data.registry,data.joined,data.localMember],
      [owner,String(id),registries[id],true,true]);
    assert.equal(data.inviteStatusUnavailable,true);
    assert.deepEqual([data.canIssue,data.issued,data.sharedLink,data.needsDefault],[false,false,false,false]);
    assert.equal(await f.admitted(login),true);
    f.unavailable.delete(own);
    const after=await (await f.status(login)).json();
    assert.equal(after.issued,true);
    assert.equal(after.canIssue,id===677);
    assert.notEqual(after.inviteStatusUnavailable,true);
  }
});

test('slow own invite and Polygon comparison share one deadline after BOT proof, then recover',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const own=key('invite',677,owner);
  for(const compare of [false,true]){
    const first=Promise.withResolvers(),peer=Promise.withResolvers();
    const delays=new Map([[own,first.promise],['peer',peer.promise]]);
    const f=fixture(delays),login={...f.session(677,owner),ownerKey:compare};
    f.live.canIssue=true;
    let response;
    const pending=f.status(login).then(r=>{response=r;});
    await tick();
    assert.ok(f.reads.includes(own));
    t.mock.timers.tick(6000);
    if(compare){first.resolve();await tick();}
    assert.equal(response,undefined);
    t.mock.timers.tick(4000);
    await tick();
    assert.equal(response?.status,200,'optional reads cannot consume the whole browser timeout');
    const data=await response.json();
    assert.equal(data.joined,true);
    assert.equal(data.localMember,true);
    assert.equal(data.registry,bot);
    assert.equal(data.inviteStatusUnavailable,true);
    for(const field of ['canIssue','issued','sharedLink','needsDefault'])assert.equal(data[field],false);
    first.resolve();peer.resolve();
    await pending;
    const fresh=await (await f.status(login)).json();
    assert.equal(fresh.issued,true);
    assert.equal(fresh.canIssue,true);
    assert.equal(fresh.sharedLink,compare);
    assert.notEqual(fresh.inviteStatusUnavailable,true);
  }
});

test('a slow mandatory parent proof cannot time out into membership',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const proof=key('default',677,root),gate=Promise.withResolvers();
  const f=fixture(new Map([[proof,gate.promise]]));
  f.unavailable.add(proof);
  let response;
  const pending=f.status(f.session(677,owner)).then(r=>{response=r;});
  await tick();
  assert.ok(f.reads.includes(proof));
  t.mock.timers.tick(30000);
  await tick();
  assert.equal(response,undefined);
  gate.resolve();
  await pending;
  assert.equal(response.status,503);
  assert.equal(f.reads.includes(key('invite',677,owner)),false);
});

test('root remains admitted when its optional default invite cannot be read, but membership proof failures still fail closed',async()=>{
  for(const id of [677,137]){
    const f=fixture(),login=f.session(id,root);
    f.unavailable.add(key('default',id,root));
    assert.equal(await f.admitted(login),true);
    const result=await f.status(login);
    assert.equal(result.status,200,'root membership has already been verified');
    const data=await result.json();
    assert.equal(data.joined,true);
    assert.equal(data.localMember,true);
    assert.equal(data.inviteStatusUnavailable,true);
    assert.equal(data.needsDefault,false);
    assert.equal(data.canIssue,false);
    // The very same unavailable record is essential when it is the member's parent proof.
    assert.equal((await f.status(f.session(id,owner))).status,503);
    await assert.rejects(f.admitted(f.session(id,owner)));
    const external=await f.status(f.session(id,stranger));
    assert.equal(external.status,200);
    assert.equal((await external.json()).joined,false);
    assert.equal(await f.admitted(f.session(id,stranger)),false);
    assert.equal((await f.status(null)).status,401);
  }
});

test('optional staking eligibility outage cannot replace confirmed membership with a failed response',async()=>{
  const f=fixture(),login=f.session(677,owner);
  f.live.stakeError=true;
  const r=await f.status(login);
  assert.equal(r.status,200);
  const state=await r.json();
  assert.equal(state.joined,true);
  assert.equal(state.inviteStatusUnavailable,true);
  assert.equal(state.canIssue,false);
});

const memberSource=(await readFile(new URL('../dist/membership/member.mjs',import.meta.url),'utf8')).replace(/^import [^;]+;/gm,'');
test('membership return keeps original locale, asset and anchor while optional invite status is unavailable',async()=>{
  for(const [id,who,next] of [
    [677,root,'/fr/ilo/?asset=bot-usdt&lang=fr#terms'],
    [137,owner,'/dashboard/?lang=ja#reward']
  ]){
    const url=new URL('/membership/?chain='+id+'&next='+encodeURIComponent(next),origin);
    const nodes=new Map(),window=new EventTarget(),calls=[];
    const el=k=>{if(!nodes.has(k))nodes.set(k,{querySelectorAll:()=>[],replaceChildren(){}});return nodes.get(k);};
    let replaced;
    url.replace=value=>{replaced=value;};
    window.AegoraAccount={address:who,chainId:BigInt(id),signReferral:assert.fail,
      provider:{request:assert.fail}};
    // Exercise the actual Worker response, not a guessed client response.
    const f=fixture(),login=f.session(id,who);
    f.unavailable.add(key(who===root?'default':'invite',id,who));
    const fetch=async path=>{calls.push(path);assert.equal(path,'/api/referrals/status');return f.status(login);};
    vm.runInNewContext(memberSource,{document:{getElementById:el},window,location:url,URL,ethers,AbortSignal,fetch,
      readMembershipStatus,refreshGas:async()=>null,setGasInvite(){}});
    await tick();
    assert.equal(el('enter').hidden,false);
    assert.equal(el('enter').href,origin+next);
    assert.equal(el('bootstrap').hidden,true);
    assert.match(el('notice').textContent,/초대.*확인.*지연/);
    assert.doesNotMatch(el('notice').textContent,/등록되어 있습니다/);
    await el('bootstrap').onclick(); // stale tap must not sign
    el('enter').onclick({button:0,preventDefault(){}});
    assert.equal(replaced,origin+next);
    assert.deepEqual(calls,['/api/referrals/status']);
  }
});

test('an unavailable optional invite status hides previously issued links and displays the existing unavailable guidance',async()=>{
  const source=await readFile(new URL('../site/invitation/invite.js',import.meta.url),'utf8');
  const nodes={},panel={dataset:{},querySelector:k=>nodes[k]??={}},window=new EventTarget();
  const document={getElementById:id=>id==='invite-panel'?panel:null,querySelectorAll:()=>[],addEventListener(){}};
  window.AegoraAccount={address:owner,chainId:137n,signReferral:assert.fail};
  window.AegoraInviteQR={draw(){}};
  const data={address:owner,chainId:'137',joined:true,canIssue:true,issued:true,stakeConfigured:true};
  vm.runInNewContext(source,{document,window,location:new URL('/dashboard/#invitation',origin),ethers,URL,
    navigator:{},fetch:async()=>Response.json(data)});
  window.AegoraInvite.sync();await tick();
  assert.match(nodes['[data-link-field]'].value,/ref=/);
  Object.assign(data,{inviteStatusUnavailable:true,canIssue:false,issued:false,stakeConfigured:false});
  window.AegoraInvite.sync();await tick();
  assert.equal(nodes['[data-link-field]'].value,'');
  assert.equal(nodes['[data-own-link]'].hidden,true);
  assert.equal(nodes['[data-invite-action="issue"]'].hidden,true);
  assert.equal(nodes['[data-eligibility]'].textContent,'발급 상태를 확인하지 못했습니다. 다시 시도해 주세요.');
  Object.assign(data,{inviteStatusUnavailable:false,canIssue:true,issued:true,stakeConfigured:true});
  window.AegoraInvite.sync();await tick();
  assert.match(nodes['[data-link-field]'].value,/ref=/);
});

test('one-touch distinguishes confirmed membership from unavailable required proof with the real status endpoint',async()=>{
  for(const id of [677,137]){
    const f=fixture(),login=f.session(id,owner);
    const wallet={address:owner,chainId:BigInt(id)};
    f.unavailable.add(key('invite',id,owner));
    const lookup=(url)=>{assert.equal(url,'/api/referrals/status');return f.status(login);};
    const data=await participationStatus(wallet,id,lookup);
    assert.equal(data.joined,true);
    assert.equal(data.inviteStatusUnavailable,true);
    f.unavailable.add(key('default',id,root));
    await assert.rejects(participationStatus(wallet,id,lookup),/unavailable/);
  }
});
