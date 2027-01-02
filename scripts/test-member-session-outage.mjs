import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';
import worker,{WalletAccess} from '../worker/access.mjs';
import {rootReferrer} from '../worker/referrals.mjs';
import {registry as botRegistry} from '../contracts/operator/membership-gas.mjs';

const origin='https://example.test',key='a'.repeat(64);
const sessionCookie='__Host-aegora_session='+key;
const polRegistry='0x'+'4'.repeat(40);
const abi=new ethers.Interface(['function members(address) view returns(uint256,address)',
  'function rootReferrer() view returns(address)']);
const titles={
  ko:'지갑 인증 상태를 일시적으로 확인할 수 없습니다',
  en:'Wallet session verification is temporarily unavailable',
  fr:'La vérification de votre session de portefeuille est momentanément indisponible',
  ja:'ウォレットの認証状態を一時的に確認できません',
  ru:'Проверка сеанса кошелька временно недоступна',
  zh:'暂时无法验证钱包会话'
};
const faults=['reject','http','http-session','invalid-json'];

function fixture(t){
  // Use the actual Durable Object session expiry logic with an in-memory store.
  // Never ask a wallet to sign and never contact a real RPC endpoint.
  const state={fault:null,member:true,rpcDown:false},assets=[],rpcCalls=[],storeCalls=[];
  const session={kind:'session',origin,address:rootReferrer,chainId:'677',ownerKey:false,expiry:Date.now()+60000};
  const data=new Map([['record',session]]);
  const obj=new WalletAccess({storage:{
    get:k=>data.get(k),put:(k,v)=>data.set(k,v),delete:k=>data.delete(k),
    setAlarm(){},transaction(fn){return fn(this);}
  }});
  const env={POLYGON_MEMBERSHIP:polRegistry,WALLET_ACCESS:{
    idFromName:k=>k,get:k=>({fetch:async(url,init)=>{
      assert.equal(k,key);
      const path=new URL(url).pathname;
      storeCalls.push(path);
      assert.equal(path,'/get','session verification must never write or clear a cookie record');
      if(state.fault==='reject')throw Error('mock session storage outage');
      if(state.fault==='http')return Response.json({error:'store'}, {status:503});
      if(state.fault==='http-session')return Response.json(session,{status:502});
      if(state.fault==='invalid-json')return new Response('<html>error</html>',{status:200});
      return obj.fetch(new Request(url,init));
    }})
  },ASSETS:{fetch:async req=>{
    const url=new URL(req.url);assets.push(url.pathname+url.search);
    return new Response(await readFile(new URL('../dist'+url.pathname+'index.html',import.meta.url),'utf8'),
      {headers:{'Content-Type':'text/html','Cache-Control':'public, max-age=3600'}});
  }}};
  t.mock.method(globalThis,'fetch',async(endpoint,options)=>{
    const id=endpoint==='https://rpc.botchain.ai'?677:endpoint==='https://polygon-bor-rpc.publicnode.com'?137:null;
    assert.ok(id,'only mocked BOT/POL RPC');
    const {method,params}=JSON.parse(options.body);
    rpcCalls.push({id,method});
    assert.ok(['eth_chainId','eth_getBlockByNumber','eth_call'].includes(method),'read only');
    if(state.rpcDown)return new Response(null,{status:503});
    let result;
    if(method==='eth_chainId')result=ethers.toQuantity(id);
    else if(method==='eth_getBlockByNumber')result={hash:ethers.ZeroHash,number:'0x2000000',timestamp:'0x20'};
    else{
      assert.equal(params[0].to,id===677?botRegistry:polRegistry);
      const call=abi.parseTransaction({data:params[0].data});
      if(call.name==='rootReferrer')result=abi.encodeFunctionResult(call.name,[rootReferrer]);
      else{
        assert.equal(call.name,'members');
        assert.equal(call.args[0],rootReferrer);
        result=abi.encodeFunctionResult(call.name,[state.member?1n:0n,ethers.ZeroAddress]);
      }
    }
    return Response.json({jsonrpc:'2.0',id:1,result});
  });
  const headers={Cookie:sessionCookie,Accept:'text/html'};
  const request=(path,init={})=>worker.fetch(new Request(origin+path,{headers,...init}),env);
  const api=(path='/auth/status',cookie=sessionCookie,body={})=>request(path,{
    method:'POST',headers:{Origin:origin,'Content-Type':'application/json',Cookie:cookie},body:JSON.stringify(body)
  });
  return {state,session,data,request,api,headers,assets,rpcCalls,storeCalls};
}

function outageHeaders(res,vary='Cookie, Accept'){
  assert.equal(res.status,503);
  assert.equal(res.headers.get('Cache-Control'),'private, no-store');
  assert.equal(res.headers.get('Vary'),vary);
  assert.equal(res.headers.get('Location'),null);
  assert.equal(res.headers.get('Set-Cookie'),null,'must not clear or replace the current session');
}

for(const fault of faults)test('session '+fault+' retains a localized retry, without reading membership or protected assets',async t=>{
  const f=fixture(t);f.state.fault=fault;
  for(const [lang,title] of Object.entries(titles)){
    const paths=['/dashboard/?lang='+lang+'&view=reward',
      lang==='en'?'/ilo/?lang=en&asset=pol-usdc':'/'+lang+'/ilo/?lang=en&asset=pol-usdc'];
    for(const path of paths){
      const res=await f.request(path);
      outageHeaders(res);
      assert.match(res.headers.get('Content-Type'),/^text\/html/);
      const html=await res.text();
      assert.ok(html.includes('<html lang="'+lang+'">'));
      assert.equal(html.match(/<title>([^<]+)<\/title>/)?.[1],title+' · Aegora');
      assert.equal(html.match(/<h1>([^<]+)<\/h1>/)?.[1],title);
      assert.match(html,/<button\b/);
      assert.doesNotMatch(html,/id="member-content"|data-member|href="\/membership\//);
    }
  }
  for(const path of ['/settlement/?lang=ja','/rwa-launch/?lang=zh']){
    const res=await f.request(path);
    outageHeaders(res);
    assert.equal((await res.text()).match(/<h1>([^<]+)<\/h1>/)?.[1],titles[new URL(origin+path).searchParams.get('lang')]);
  }
  for(const lang of ['', 'xx', 'f\u200br','ｆｒ']){
    const res=await f.request('/dashboard/?lang='+encodeURIComponent(lang));
    outageHeaders(res);
    assert.equal((await res.text()).match(/<h1>([^<]+)<\/h1>/)?.[1],titles.ko);
  }
  const path='/fr/ilo/?lang=ko';
  const head=await f.request(path,{method:'HEAD'});
  outageHeaders(head);
  assert.match(head.headers.get('Content-Type'),/^text\/html/);
  assert.equal(await head.text(),'');
  const json=await f.request(path,{headers:{...f.headers,Accept:'application/json'}});
  outageHeaders(json);
  assert.deepEqual(await json.json(),{error:'session_verification_unavailable'});
  const status=await f.api();
  outageHeaders(status,'Cookie');
  assert.deepEqual(await status.json(),{error:'session_verification_unavailable'});
  assert.deepEqual(f.rpcCalls,[]);
  assert.deepEqual(f.assets,[]);
  assert.equal(f.data.get('record'),f.session);
});

test('session retry reloads the exact URL then rechecks BOT/POL membership before admitting',async t=>{
  const f=fixture(t),path='/fr/ilo/?asset=pol-usdc&lang=fr&ref='+encodeURIComponent('０x\u200b'+'1'.repeat(40));
  f.state.fault='reject';
  const res=await f.request(path);
  outageHeaders(res);
  const html=await res.text(),button={hidden:true},href=origin+path+'#terms';
  let reloads=0;
  const location={href,reload(){reloads++;}};
  vm.runInNewContext(html.match(/<script>([^]*?)<\/script>/)[1],{
    document:{querySelector:s=>{assert.equal(s,'button');return button;}},location
  });
  button.onclick();
  assert.equal(button.hidden,false);
  assert.equal(reloads,1);
  assert.equal(location.href,href);
  assert.equal(f.assets.length,0);
  f.state.fault=null;
  for(const chain of ['677','137']){
    f.session.chainId=chain;
    const status=await f.api();
    assert.equal(status.status,200);
    assert.deepEqual(await status.json(),{address:f.session.address,chainId:chain,expiry:f.session.expiry});
    const recovered=await f.request(path);
    assert.equal(recovered.status,200);
    assert.match(await recovered.text(),/<div id="member-content" hidden inert>/);
    assert.ok(f.rpcCalls.some(r=>r.id===Number(chain) && r.method==='eth_call'));
    f.state.rpcDown=true;
    const membershipFailure=await f.request(path,{headers:{...f.headers,Accept:'application/json'}});
    outageHeaders(membershipFailure);
    assert.deepEqual(await membershipFailure.json(),{error:'membership_verification_unavailable'});
    f.state.rpcDown=false;
    f.state.member=false;
    const nonmember=await f.request(path);
    assert.equal(nonmember.status,303);
    assert.equal(new URL(nonmember.headers.get('Location'),origin).searchParams.get('next'),path);
    f.state.member=true;
  }
  assert.deepEqual(f.assets,[path,path]);
  assert.equal(f.data.get('record'),f.session);
});

test('missing, malformed, expired, wrong-origin and non-session records still require authentication',async t=>{
  const f=fixture(t),path='/dashboard/?lang=fr&view=reward&ref=abc';
  // Bad tokens do not query the store, even if the store is unavailable.
  f.state.fault='reject';
  for(const cookie of ['', '__Host-aegora_session='+'a'.repeat(63),
    '__Host-aegora_session='+'a'.repeat(31)+'%E2%80%8B'+'a'.repeat(33),
    '__Host-aegora_session='+encodeURIComponent('ａ'.repeat(64)),
    '__Host-aegora_session='+'a'.repeat(31)+'\xad'+'a'.repeat(32)]){
    const page=await f.request(path,{headers:{Cookie:cookie,Accept:'text/html'}});
    assert.equal(page.status,303);
    assert.equal(new URL(page.headers.get('Location'),origin).searchParams.get('next'),path);
    const status=await f.api('/auth/status',cookie);
    assert.equal(status.status,401);
  }
  assert.deepEqual(f.storeCalls,[]);
  f.state.fault=null;
  for(const record of [null,{...f.session,expiry:Date.now()-1},{...f.session,origin:'https://other.test'},{...f.session,kind:'challenge'}]){
    f.data.set('record',record);
    const page=await f.request(path);
    assert.equal(page.status,303);
    const redirect=new URL(page.headers.get('Location'),origin);
    assert.equal(redirect.pathname,'/membership/');
    assert.equal(redirect.searchParams.get('next'),path);
    assert.equal(redirect.searchParams.get('ref'),'abc');
    assert.equal((await f.api()).status,401);
  }
  assert.deepEqual(f.rpcCalls,[]);
  assert.deepEqual(f.assets,[]);
});

test('session status errors also remain fail-closed for other session-based routes',async t=>{
  const f=fixture(t);
  for(const fault of faults){
    f.state.fault=fault;
    for(const res of [await f.api('/api/one-touch',sessionCookie,{action:'review'}),
      await f.request('/ilo-launch/'),await f.request('/api/admin/overview'),
      await f.api('/api/membership-gas/order'),await f.api('/api/polygon/status'),
      await f.request('/api/ai/status')]){
      outageHeaders(res,'Cookie');
      assert.deepEqual(await res.json(),{error:'session_verification_unavailable'});
    }
    const head=await f.request('/ilo-launch/',{method:'HEAD'});
    outageHeaders(head,'Cookie');
    assert.equal(await head.text(),'');
    // These APIs already have their own error contracts.
    const referrals=await f.api('/api/referrals/status');
    outageHeaders(referrals,'Cookie');
    assert.deepEqual(await referrals.json(),{error:'verification_unavailable'});
    const settlement=await f.api('/api/operating-settlement/register');
    assert.equal(settlement.status,503);
    assert.equal(settlement.headers.get('Set-Cookie'),null);
    assert.deepEqual(await settlement.json(),{status:'unavailable'});
  }
  assert.deepEqual(f.assets,[]);
  assert.deepEqual(f.rpcCalls,[]);
});

test('POL dashboard automatically recovers once, without a BOT lookup or an auth bypass',async t=>{
  const f=fixture(t);
  f.session.chainId='137';
  const path='/dashboard/pol-ilo/?chain=137';
  f.state.rpcDown=true;
  const request=f.request(path);
  setTimeout(()=>{f.state.rpcDown=false;},150);
  const admitted=await request;
  assert.equal(admitted.status,303);
  assert.equal(admitted.headers.get('location'),'/dashboard/?chain=137#one-touch');
  assert.equal(f.storeCalls.length,2);
  assert.deepEqual(f.assets,[]);
  assert.ok(f.rpcCalls.every(call=>call.id===137));
  f.state.member=false;
  assert.equal((await f.request(path)).status,303);
  assert.equal(f.storeCalls.length,3);
  f.state.rpcDown=true;
  const failed=await f.request(path);
  assert.equal(failed.status,503);
  assert.match(await failed.text(),/접속이 실패했습니다[^]*재시도/);
  assert.equal(f.storeCalls.length,5);
  assert.deepEqual(f.assets,[]);
});

test('only admitted Polygon sessions may request a common finalized header',async t=>{
  const f=fixture(t),normal=globalThis.fetch,seen=[];
  let deny=false;
  const header={number:'0x6000000',timestamp:ethers.toQuantity(Math.floor(Date.now()/1000)),hash:ethers.id('test block')};
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    const jobs=JSON.parse(options.body);
    if(!Array.isArray(jobs))return normal(url,options);
    seen.push(url);
    if(deny && url==='https://polygon.drpc.org')return new Response('private',{status:403});
    assert.deepEqual(jobs.map(x=>[x.method,x.params]),[['eth_chainId',[]],['eth_getBlockByNumber',['finalized',false]]]);
    return Response.json([{jsonrpc:'2.0',id:1,result:'0x89'},{jsonrpc:'2.0',id:2,result:{...header,transactions:[]}}]);
  });
  const read=()=>f.request('/api/polygon/ilo-finalized',{method:'POST',headers:{...f.headers,Origin:origin}});
  assert.equal((await read()).status,401);
  f.session.chainId='137';f.state.member=false;
  assert.equal((await read()).status,401);assert.deepEqual(seen,[]);
  f.state.member=true;
  const res=await read();
  assert.equal(res.status,200);assert.deepEqual(await res.json(),header);
  assert.equal(new Set(seen).size,2);assert.equal(res.headers.get('set-cookie'),null);
  deny=true;
  const denied=await read();
  assert.equal(denied.status,503);
  assert.deepEqual(await denied.json(),{stage:'nodes',diagnostic:'D-head-403'});
  assert.match(res.headers.get('cache-control'),/no-store/);
});
