import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';
import worker from '../worker/access.mjs';
import {rootReferrer} from '../worker/referrals.mjs';
import {registry as botRegistry} from '../contracts/operator/membership-gas.mjs';
import {participationStatus} from '../site/one-touch/flow.mjs';
import {memberRoute} from '../site/one-touch/workspace.mjs';
import {readMembershipStatus} from '../site/membership/status.mjs';

const origin='https://example.test';
const member='0x'+'1'.repeat(40), stranger='0x'+'2'.repeat(40), polMember='0x'+'3'.repeat(40);
const polRegistry='0x'+'4'.repeat(40), key='a'.repeat(64);
const registryKey='polygon-launch:137:membership:v1', legacyBlock='0x1f4568d', finalBlock='0x2000000';
const abi=new ethers.Interface(['function members(address) view returns(uint256,address)',
  'function rootReferrer() view returns(address)']);
const final={hash:ethers.ZeroHash,number:finalBlock,timestamp:'0x20'};

function fixture(t){
  const live={registry:'http',botDown:false,botMember:true,polMember:false};
  const session={kind:'session',origin,address:member,chainId:'137',ownerKey:true,expiry:Date.now()+60000};
  const storageReads=[], rpcReads=[], assets=[];
  const env={
    WALLET_ACCESS:{idFromName:k=>k,get:k=>({fetch:async(url,init)=>{
      const path=new URL(url).pathname;
      storageReads.push({k,path,method:init.method});
      if(k===key){
        assert.equal(path,'/get');
        return Response.json(session);
      }
      if(k===registryKey){
        assert.equal(path,'/polygon/read');
        assert.equal(init.method,'GET');
        if(live.discovery)await live.discovery;
        if(live.registry==='http')return new Response(null,{status:503});
        if(live.registry==='throw')throw Error('simulated registry transport outage');
        return Response.json({address:polRegistry});
      }
      assert.equal(path,'/referrals/invite');
      assert.equal(init.method,'GET','no writes or signature submissions');
      // Confirm ordinary Polygon membership with the ordinary default proof.
      if(k==='ilo-referral:default:137:'+polRegistry+':'+rootReferrer)return Response.json('0x1234');
      // Legacy BOT member predates the invitation policy.
      return Response.json(null);
    }})},
    ASSETS:{fetch:async req=>{
      const path=new URL(req.url).pathname;
      assets.push(path+new URL(req.url).search);
      return new Response(await readFile(new URL('../dist'+path+'index.html',import.meta.url),'utf8'),
        {headers:{'Content-Type':'text/html','Cache-Control':'max-age=3600'}});
    }}
  };
  t.mock.method(globalThis,'fetch',async(endpoint,options)=>{
    const id=endpoint==='https://rpc.botchain.ai'?677:endpoint==='https://polygon-bor-rpc.publicnode.com'?137:null;
    assert.ok(id,'only the two mocked registry RPCs');
    const {method,params}=JSON.parse(options.body);
    rpcReads.push({id,method,params});
    if(id===677 && live.botWait)await live.botWait;
    if(id===677 && live.botDown)return new Response(null,{status:503});
    let result;
    if(method==='eth_chainId')result=ethers.toQuantity(id);
    else if(method==='eth_getBlockByNumber')result=final;
    else {
      assert.equal(method,'eth_call','no wallet approval, signature or transaction requests');
      assert.equal(params[0].to,id===677?botRegistry:polRegistry);
      const call=abi.parseTransaction({data:params[0].data});
      if(call.name==='rootReferrer'){
        assert.equal(id,137);
        result=abi.encodeFunctionResult(call.name,[rootReferrer]);
      }else{
        assert.equal(call.name,'members');
        assert.ok([finalBlock,legacyBlock].includes(params[1]));
        if(id===137)assert.equal(params[1],finalBlock);
        const who=call.args[0], exists=id===677?live.botMember && who===member:live.polMember && who===polMember;
        result=abi.encodeFunctionResult(call.name,exists?[2n,rootReferrer]:[0n,ethers.ZeroAddress]);
      }
    }
    return Response.json({jsonrpc:'2.0',id:1,result});
  });
  const headers={Cookie:'__Host-aegora_session='+key,Accept:'text/html'};
  const request=(path,init={})=>worker.fetch(new Request(origin+path,{headers,...init}),env);
  const api=(path,body={})=>request('/api/referrals/'+path,{method:'POST',
    headers:{...headers,Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)});
  return {live,session,assets,storageReads,rpcReads,request,api};
}

test('verified legacy BOT owner reconnects on POL even when POL registry storage is unavailable',async t=>{
  const f=fixture(t);
  for(const registry of ['http','throw']){
    f.live.registry=registry;
    const path='/dashboard/?lang=fr&view=stake';
    const ilo='/ja/ilo/?asset=bot-usdt&ref='+encodeURIComponent(member);
    for(const next of [path,ilo]){
      const res=await f.request(next);
      assert.equal(res.status,200,'the signed owner still has independently verified BOT membership: '+registry);
      assert.equal(res.headers.get('Cache-Control'),'private, no-store');
      const html=await res.text();
      assert.match(html,/<html[^>]*\bdata-member\b[^>]*data-chain="137"/);
      assert.match(html,/<div id="member-content" hidden inert>/,'browser must still verify the session before revealing content');
      const link=html.match(/id="member-connection"[^>]*>.*?<a href="([^"]+)"/s);
      assert.ok(link);
      assert.equal(new URL(link[1].replaceAll('&amp;','&'),origin).searchParams.get('next'),next);
    }
    const r=await f.api('status');
    assert.equal(r.status,200);
    const s=await r.json();
    assert.deepEqual({address:s.address,chainId:s.chainId,joined:s.joined,localMember:s.localMember,
      registry:s.registry,compare:s.compare,canIssue:s.canIssue,issued:s.issued,sharedLink:s.sharedLink,needsDefault:s.needsDefault},
      {address:member,chainId:'137',joined:true,localMember:false,registry:null,compare:false,
        canIssue:false,issued:false,sharedLink:false,needsDefault:false});
    assert.equal((await f.api('issue',{signature:'0x1234'})).status,403);
    assert.equal((await f.api('default',{signature:'0x1234'})).status,403);
    assert.equal((await f.api('lineage')).status,503);
    assert.equal((await f.api('join-cost',{ref:rootReferrer,kind:'default'})).status,503);
    assert.equal((await f.request('/api/referrals/resolve?chain=137')).status,503);
  }
  assert.ok(f.rpcReads.some(r=>r.id===677 && r.method==='eth_call' && r.params[1]===legacyBlock),
    'legacy membership was established at its historical block, not inferred from the failure');
  assert.ok(f.rpcReads.every(r=>r.id===677),'unavailable POL registry must not be replaced with a guessed address');
});

const tick=()=>new Promise(resolve=>setImmediate(resolve));

test('stalled POL discovery does not block a proven legacy owner on status, dashboard or existing ILO',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const f=fixture(t),gate=Promise.withResolvers();
  f.live.discovery=gate.promise;
  const results=[];
  const pending=Promise.all([f.api('status'),f.request('/dashboard/?lang=ja'),
    f.request('/fr/ilo/?asset=pol-usdc&lang=fr',{method:'HEAD',headers:{Cookie:'__Host-aegora_session='+key}})])
    .then(res=>results.push(...res));
  await tick();
  assert.equal(f.storageReads.filter(x=>x.k===registryKey).length,3);
  t.mock.timers.tick(3999);
  await tick();
  assert.equal(f.rpcReads.length,0);
  t.mock.timers.tick(1);
  await tick();
  assert.ok(f.rpcReads.some(r=>r.id===677 && r.params[1]===legacyBlock),'historical BOT proof must run while discovery is pending');
  assert.ok(f.rpcReads.every(r=>r.id===677));
  await pending;
  assert.deepEqual(results.map(r=>r.status),[200,200,200]);
  const status=await results[0].json();
  assert.equal(status.joined,true);
  assert.equal(status.registry,null);
  for(const field of ['localMember','compare','issued','canIssue','sharedLink','needsDefault'])assert.equal(status[field],false);
  assert.match(await results[1].text(),/id="member-content" hidden inert/);
  gate.resolve();
  f.live.registry='ready';
  const next=await (await f.api('status')).json();
  assert.equal(next.registry,polRegistry);
  assert.equal(next.localMember,false);
});

test('slow discovery never starts an early BOT check for contract sessions, dedicated POL ILO or invite writes',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const f=fixture(t);
  for(const path of ['contract','pol-ilo','issue','default']){
    const gate=Promise.withResolvers();
    f.live.discovery=gate.promise;
    f.session.ownerKey=path!=='contract';
    const pending=path==='contract'?f.api('status'):path==='pol-ilo'?f.request('/dashboard/pol-ilo/?chain=137'):f.api(path);
    await tick();
    t.mock.timers.tick(15000);
    await tick();
    assert.equal(f.rpcReads.length,0,path);
    gate.resolve();
    assert.equal((await pending).status,['issue','default'].includes(path)?403:503);
    f.rpcReads.length=0;
  }
  assert.deepEqual(f.assets,[]);
});

test('missing or failed BOT proof keeps waiting for a slow local POL member without a second BOT check',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const f=fixture(t);
  f.session.address=polMember;
  f.live.registry='ready';
  for(const botDown of [false,true]){
    const gate=Promise.withResolvers();
    f.live.discovery=gate.promise;
    f.live.botDown=botDown;
    f.live.polMember=!botDown;
    f.rpcReads.length=0;
    let result;
    const pending=f.api('status').then(res=>{result=res;});
    await tick();
    t.mock.timers.tick(4000);
    await tick();
    assert.ok(f.rpcReads.some(r=>r.id===677));
    assert.equal(result,undefined);
    gate.resolve();
    await pending;
    assert.equal(result.status,botDown?503:200);
    if(!botDown)assert.equal((await result.json()).localMember,true);
    assert.equal(f.rpcReads.filter(r=>r.id===677 && r.method==='eth_chainId').length,1);
  }
});

test('POL recovery can finish while the early BOT read is still pending',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const f=fixture(t),registry=Promise.withResolvers(),bot=Promise.withResolvers();
  f.session.address=polMember;
  Object.assign(f.live,{registry:'ready',polMember:true,discovery:registry.promise,botWait:bot.promise});
  const status=f.api('status');
  await tick();
  t.mock.timers.tick(4000);
  await tick();
  assert.ok(f.rpcReads.some(r=>r.id===677));
  registry.resolve();
  const local=await (await status).json();
  assert.equal(local.localMember,true);
  assert.equal(local.registry,polRegistry);
  bot.resolve();
  await tick();
  assert.equal(f.rpcReads.filter(r=>r.id===677 && r.method==='eth_chainId').length,1);
});

test('registry discovery outage keeps the dedicated Polygon ILO at its existing retry screen',async t=>{
  const f=fixture(t),path='/dashboard/pol-ilo/?chain=137';
  const head=await f.request(path,{method:'HEAD'});
  assert.equal(head.status,503);
  assert.equal(head.headers.get('Location'),null);
  assert.equal(await head.text(),'');
  const registryReads=()=>f.storageReads.filter(x=>x.k===registryKey).length;
  assert.equal(registryReads(),1,'HEAD does not retry');
  const blocked=await f.request(path);
  assert.equal(blocked.status,503);
  assert.equal(blocked.headers.get('Location'),null);
  assert.equal(registryReads(),3,'GET retries the dedicated check once');
  assert.doesNotMatch(await blocked.text(),/id="member-content"/);
  assert.deepEqual(f.rpcReads,[]);
  assert.deepEqual(f.assets,[]);

  f.live.registry='normal';
  f.live.polMember=true;
  f.session.address=polMember;
  const recovered=await f.request(path);
  assert.equal(recovered.status,200);
  assert.match(await recovered.text(),/<div id="member-content" hidden inert>/);
  assert.deepEqual(f.assets,[path]);
});

test('dashboard retry stops when the owner session changes during a registry outage',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const f=fixture(t);
  f.live.botDown=true;
  const pending=f.request('/dashboard/?lang=ja');
  await tick();
  assert.equal(f.storageReads.filter(x=>x.k===registryKey).length,1);
  f.session.address=polMember;
  f.live.registry='normal';
  f.live.polMember=true;
  t.mock.timers.tick(500);
  const response=await pending;
  assert.equal(response.status,303);
  assert.equal(new URL(response.headers.get('Location'),origin).searchParams.get('next'),'/dashboard/?lang=ja');
  assert.equal(f.storageReads.filter(x=>x.k===key).length,2);
  assert.equal(f.storageReads.filter(x=>x.k===registryKey).length,1);
  assert.deepEqual(f.assets,[]);
});

test('registry outage cannot admit an ERC-1271 POL session or an unverified owner',async t=>{
  const f=fixture(t);
  f.session.ownerKey=false;
  const blocked=await f.request('/dashboard/?lang=fr');
  assert.equal(blocked.status,503);
  assert.doesNotMatch(await blocked.text(),/id="member-content"/);
  assert.equal((await f.api('status')).status,503);
  assert.equal(f.rpcReads.length,0,'same address on other chain does not authorize contract wallets');
  f.session.ownerKey=true;
  f.session.address=stranger;
  assert.equal((await f.request('/ilo/?asset=pol-usdc')).status,503,'unknown local membership is not a confirmed nonmember');
  assert.equal((await f.api('status')).status,503);
  assert.ok(f.rpcReads.some(r=>r.id===677 && r.method==='eth_call'));
  f.session.address=member;
  f.live.botDown=true;
  assert.equal((await f.request('/dashboard/')).status,503);
  assert.equal((await f.api('status')).status,503);
  assert.equal(f.assets.length,0);
  const before=f.storageReads.length;
  const path='/fr/ilo/?asset=pol-usdc&ref='+encodeURIComponent('０x\u200b'+member.slice(2));
  const anonymous=await f.request(path,{headers:{Accept:'text/html'}});
  assert.equal(anonymous.status,303);
  const gate=new URL(anonymous.headers.get('Location'),origin);
  assert.equal(gate.searchParams.get('next'),path);
  assert.equal(gate.searchParams.get('ref'),'０x\u200b'+member.slice(2));
  assert.equal(f.storageReads.length,before,'no unverified request reaches membership storage');
});

test('normal registry recovery keeps local POL registration distinct and direct BOT unaffected',async t=>{
  const f=fixture(t);
  f.session.chainId='677';
  assert.equal((await f.request('/dashboard/')).status,200);
  assert.equal(f.storageReads.filter(x=>x.k===registryKey).length,0,'verified local BOT membership needs no POL registry');
  f.live.registry='ready';
  f.session.chainId='137';
  const peer=await (await f.api('status')).json();
  assert.equal(peer.joined,true);
  assert.equal(peer.localMember,false);
  assert.equal(peer.registry,polRegistry);
  assert.equal(peer.compare,true);
  f.session.ownerKey=false;
  f.session.address=polMember;
  f.live.polMember=true;
  const local=await (await f.api('status')).json();
  assert.equal(local.joined,true);
  assert.equal(local.localMember,true);
  assert.equal(local.registry,polRegistry);
  assert.equal((await f.request('/fr/ilo/?asset=pol-usdc')).status,200);
  f.session.address=stranger;
  const nonmember=await (await f.api('status')).json();
  assert.equal(nonmember.joined,false);
  assert.equal((await f.request('/dashboard/')).status,303);
});

test('mock membership screen returns to the original URL and never enables POL registration or payment',async t=>{
  const f=fixture(t);
  const next='/fr/ilo/?asset=pol-usdc&lang=fr#terms';
  const url=new URL('/membership/?chain=137&next='+encodeURIComponent(next),origin);
  let replaced;url.replace=value=>{replaced=value;};
  const nodes=new Map(),el=id=>{
    if(!nodes.has(id))nodes.set(id,{querySelectorAll:()=>[]});
    return nodes.get(id);
  };
  const window=new EventTarget(),calls=[];
  window.AegoraAccount={address:member,chainId:137n,signReferral:assert.fail,provider:{request:assert.fail}};
  const source=(await readFile(new URL('../dist/membership/member.mjs',import.meta.url),'utf8')).replace(/^import [^;]+;/gm,'');
  vm.runInNewContext(source,{document:{getElementById:el},window,location:url,URL,ethers,AbortSignal,
    fetch:async path=>{calls.push(path);assert.equal(path,'/api/referrals/status');return f.api('status');},
    readMembershipStatus,refreshGas:async()=>null,setGasInvite(){}});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(el('enter').hidden,false);
  assert.equal(el('enter').href,origin+next);
  assert.equal(el('enrollment').hidden,true);
  assert.equal(el('bootstrap').hidden,true);
  await el('bootstrap').onclick();
  el('enter').onclick({button:0,preventDefault(){}});
  assert.equal(replaced,origin+next);
  assert.deepEqual(calls,['/api/referrals/status']);
  const state=await participationStatus(window.AegoraAccount,137,path=>{
    assert.equal(path,'/api/referrals/status');return f.api('status');
  });
  // Even a hypothetical configured release must not bypass local registry membership.
  assert.deepEqual(memberRoute(state,member,137,{chainId:137,sale:polRegistry,registry:polRegistry},'fr'),
    {network:'POL',local:false,url:null});
});
