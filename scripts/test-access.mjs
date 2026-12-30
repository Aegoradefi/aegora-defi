import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ethers from '../public/evm/ethers.umd.min.js';
import worker,{WalletAccess} from '../worker/access.mjs';

const origin='https://aegora-defi.com';
const developer='0x585f1Cb1b07e76Cb012Fe36E9f75c96467005AaC';
const file=path=>readFile(new URL('../dist/'+path,import.meta.url),'utf8');
function fixture(){
  const objects=new Map(), calls=[];
  const binding={idFromName:id=>id,get(id){
    if(!objects.has(id)){
      const data=new Map();
      const storage={get:k=>data.get(k),put:(k,v)=>data.set(k,v),delete:k=>data.delete(k),
        setAlarm(){},transaction:fn=>fn(storage),deleteAll:()=>data.clear()};
      const obj=new WalletAccess({storage});objects.set(id,{fetch:(url,init)=>obj.fetch(new Request(url,init))});
    }
    return objects.get(id);
  }};
  const env={WALLET_ACCESS:binding,ASSETS:{async fetch(req){
    const path=new URL(req.url).pathname;calls.push(path);
    return new Response(await file(path.slice(1)+(path.endsWith('/')?'index.html':'')),{headers:{'Content-Type':path.endsWith('/')?'text/html':'application/javascript'}});
  }}};
  const request=(path,init)=>worker.fetch(new Request(origin+path,init),env);
  const api=(route,body,cookie='',from=origin)=>request('/auth/'+route,{method:'POST',headers:{
    Origin:from,'Content-Type':'application/json',Cookie:cookie},body:JSON.stringify(body)});
  return {binding,calls,request,api};
}
const firstCookie=res=>res.headers.getSetCookie()[0].split(';')[0];
const message=p=>new URL(p.origin).host+' wants you to sign in with your Ethereum account:\n'+p.address+
  '\n\nConfirm this account connection to Aegora.\n\nURI: '+p.origin+'\nVersion: 1\nChain ID: '+p.chainId+
  '\nNonce: '+p.nonce+'\nIssued At: '+new Date(p.issued).toISOString()+
  '\nExpiration Time: '+new Date(p.issued+1800000).toISOString();
async function challenge(t,w){
  const r=await t.api('challenge',{address:w.address,chainId:'677'}),cookie=firstCookie(r),p=await r.json();
  return {p,cookie,body:{nonce:p.nonce,signature:await w.signMessage(message(p))}};
}

test('previews bind wallet sessions to their own WalletAccess namespace', async () => {
  const config = JSON.parse(await readFile(new URL('../wrangler.jsonc', import.meta.url), 'utf8'));
  const binding = config.previews?.durable_objects?.bindings?.find(item => item.name === 'WALLET_ACCESS');
  assert.ok(binding, 'Declare WALLET_ACCESS in previews.durable_objects.bindings');
  assert.equal(binding.class_name, WalletAccess.name);
  assert.equal(binding.script_name, undefined, 'The Preview must use its own Worker class');
  assert.ok(config.migrations.some(step => step.new_sqlite_classes?.includes(binding.class_name)));
});

test('public introduction, signup and gated member entry points',async()=>{
  const t=fixture();
  const home=await t.request('/');
  assert.equal(home.status,200);
  assert.match(await home.text(),/href="\/dashboard\/"/);
  for(const path of ['/dashboard/','/fr/ilo/','/ilo/','/settlement/','/rwa-launch/']){
    const response=await t.request(path+'?ref=bad');
    assert.equal(response.status,303);
    const dest=new URL(response.headers.get('Location'),origin);
    assert.equal(dest.pathname,'/membership/');
    assert.equal(dest.searchParams.get('ref'),'bad');
    assert.match(response.headers.get('Cache-Control'),/no-store/);
  }
  const signup=await t.request('/membership/');
  assert.equal(signup.status,200);
  assert.equal(signup.headers.get('Cache-Control'),'no-store');
  const html=await signup.text();
  assert.match(html,/id="join"/);
  const memberScript=html.match(/src="(\/membership\/member\.mjs(?:\?[^"]*)?)"/)?.[1];
  assert.ok(memberScript);
  // The deployed module is always fresh, even when its URL version is unchanged.
  const script=await t.request(memberScript);
  assert.equal(script.status,200);
  assert.equal(script.headers.get('Cache-Control'),'no-store');
  assert.equal(await script.text(),await file('membership/member.mjs'));
  const before=t.calls.length;
  for(const path of ['/ko/signin/','/core','/staking','/operator/','/ru/operator/','/contract.html',
    '/l/ko/app.js','/lab.js','/scenarios.js','/operator/deploy-artifacts.json','/l/fr/developer.js','/nonexistent','/ko/ilo/private/']){
    assert.equal((await t.request(path)).status,404);
  }
  assert.equal(t.calls.length,before);
});
test('ambiguous keys stop before the home or member redirect without echoing the query',async()=>{
  const t=fixture(),headers={Accept:'text/html'};
  for(const [path,lang] of [['/','ko'],['/index.html','ko'],['/ja/','ja'],['/fr/ilo/','fr'],['/dashboard/','ko'],['/dashboard/index.html','ko']]){
    const target=path+'?r%E2%80%8Bef='+developer+'&lang=ko&sig=secret&campaign=private';
    const res=await t.request(target,{headers});
    assert.equal(res.status,400);
    assert.equal(res.headers.has('Location'),false);
    assert.match(res.headers.get('Cache-Control'),/no-store/);
    const html=await res.text();
    assert.ok(html.includes('<html lang="'+lang+'">'));
    if(lang==='ko')assert.match(html,/새 초대 링크/);
    assert.doesNotMatch(html,/secret|private|name="ref"|<script/);
    assert.ok(!html.includes(developer));
    const head=await t.request(target,{headers,method:'HEAD'});
    assert.equal(head.status,400);
    assert.equal(await head.text(),'');
  }
  for(const lang of ['ko','zh','fr','ru','ja','en']){
    const res=await t.request('/dashboard/?lang='+lang+'&recomm%EF%BB%BFId='+developer,{headers});
    assert.ok((await res.text()).includes('<html lang="'+lang+'">'));
  }
  for(const path of ['/','/dashboard/']){
    const only=await t.request(path+'?r%E2%80%8Bef='+developer);
    assert.equal(only.status,400);
    assert.equal(only.headers.has('Location'),false);
  }
  const api=await t.request('/?ref='+developer+'&s%D1%96g=secret');
  assert.equal(api.status,400);
  assert.deepEqual(await api.json(),{error:'invalid_ref'});
  assert.equal(t.calls.length,0);
  assert.equal((await t.request('/?utm_source='+encodeURIComponent('태국'))).status,200);
  const valid=await t.request('/dashboard/?lang=ko&ref='+developer);
  assert.equal(valid.status,303);
  assert.equal(new URL(valid.headers.get('Location'),origin).searchParams.get('ref'),developer);
});

test('localized entries open the introduction, keep invitation parameters and preserve asset deep links',async()=>{
  const t=fixture();
  for(const lang of ['ko','fr','ja','ru','zh']){
    for(const suffix of ['','/','/index.html']){
      for(const search of ['','?utm_source=tokenpocket','?ref=abc&sig=123','?recommId=abc']){
        const response=await t.request('/'+lang+suffix+search);
        assert.equal(response.status,303);
        const home=new URL(response.headers.get('Location'),origin);
        assert.equal(home.pathname,'/');
        const expected=new URLSearchParams(search);
        expected.set('lang',lang);
        assert.equal(home.searchParams.toString(),expected.toString());
        const result=await t.request(home.pathname+home.search);
        if(expected.has('ref')||expected.has('recommId')){
          assert.equal(result.headers.get('Location'),'/membership/'+home.search);
        }else{
          assert.equal(result.status,200);
          assert.match(await result.text(),/class="hero-actions"/);
        }
      }
      const assetLink='/'+lang+'/ilo/?asset=pol-usdc&ref=abc';
      const asset=await t.request('/'+lang+suffix+'?asset=pol-usdc&ref=abc');
      assert.equal(asset.headers.get('Location'),assetLink);
      const gate=new URL((await t.request(assetLink)).headers.get('Location'),origin);
      assert.equal(gate.pathname,'/membership/');
      assert.equal(gate.searchParams.get('next'),assetLink);
      assert.equal(gate.searchParams.get('ref'),'abc');
    }
  }
  const ilo='/ilo/?lang=fr&asset=pol-usdc&ref=abc&sig=123';
  const iloGate=await t.request(ilo);
  assert.equal(iloGate.status,303);
  const iloDest=new URL(iloGate.headers.get('Location'),origin);
  assert.equal(iloDest.pathname,'/membership/');
  assert.equal(iloDest.searchParams.get('next'),ilo);
  assert.equal(iloDest.searchParams.get('ref'),'abc');
  assert.equal(iloDest.searchParams.get('sig'),'123');
  const dashboard='/dashboard/?lang=ko&view=invite';
  const gate=await t.request(dashboard);
  assert.equal(gate.status,303);
  assert.equal(new URL(gate.headers.get('Location'),origin).searchParams.get('next'),dashboard);
});

test('domain-bound challenge, real wallet signature, session expiry and logout',async()=>{
  const t=fixture(),w=ethers.Wallet.createRandom(),c=await challenge(t,w);
  assert.equal((await t.api('verify',c.body,'')).status,401);
  assert.equal((await t.api('verify',c.body,c.cookie,'https://other.example')).status,403);
  const login=await t.api('verify',c.body,c.cookie);assert.equal(login.status,200);
  const cookie=firstCookie(login);
  assert.match(login.headers.getSetCookie()[0],/Secure; HttpOnly; SameSite=Lax/);
  assert.equal((await (await t.api('status',{},cookie)).json()).address,w.address);
  assert.equal((await t.api('verify',c.body,c.cookie)).status,401);
  assert.equal((await t.request('/ilo-config.json',{headers:{Cookie:cookie}})).status,200);
  for(const path of ['/operator/','/ja/operator/index.html','/operator/deploy-artifacts.json','/l/ko/lab.js','/l/fr/developer.js','/contract.html','/regression'])
    assert.equal((await t.request(path,{headers:{Cookie:cookie}})).status,404);
  await t.api('logout',{},cookie);assert.equal((await t.api('status',{},cookie)).status,401);
  const expired='0'.repeat(64);
  await t.binding.get(expired).fetch('https://internal/put',{method:'POST',body:JSON.stringify({kind:'session',origin,address:developer,chainId:'677',expiry:Date.now()-1})});
  assert.equal((await t.api('status',{},'__Host-aegora_session='+expired)).status,401);
});
test('an invalid signature never grants access; private resources stay unavailable for every account',async()=>{
  const t=fixture(),w=ethers.Wallet.createRandom(),c=await challenge(t,w);
  assert.equal((await t.api('verify',{...c.body,signature:null,address:developer},c.cookie)).status,401);
  const challengeOther=await t.api('challenge',{address:developer,chainId:'9999999'});
  const other=await challengeOther.json();
  assert.equal((await t.api('verify',{nonce:other.nonce,signature:await w.signMessage(message(other))},firstCookie(challengeOther))).status,401);
  const key='b'.repeat(64); // Seed a verified role fixture without using the production wallet.
  await t.binding.get(key).fetch('https://internal/put',{method:'POST',body:JSON.stringify({kind:'session',origin,address:developer,chainId:'677',expiry:Date.now()+10000})});
  const path='/l/ja/developer.js';
  assert.equal((await t.request(path,{headers:{Cookie:'__Host-aegora_session='+key}})).status,404);
  assert.equal((await t.request(path,{headers:{'X-Wallet-Address':developer}})).status,404);
});

test('BOT RWA signing page serves deployment bytecode only to its signed BOT operator',async()=>{
  const t=fixture();
  assert.equal((await t.request('/rwa-launch/')).status,303);
  const path='/operator/rwa-launch.json';
  assert.equal((await t.request('/settlement/contract.json')).status,403);
  assert.equal((await t.request(path)).status,403);
  const operator='0x4697F6d7f01E04D2Ae066C3f8183415cAFe10D0C', key='c'.repeat(64);
  const headers={Cookie:'__Host-aegora_session='+key};
  async function identify(address,chainId){
    await t.binding.get(key).fetch('https://internal/put',{method:'POST',body:JSON.stringify({
      kind:'session',origin,address,chainId,expiry:Date.now()+10000})});
  }
  await identify(developer,'677');assert.equal((await t.request(path,{headers})).status,403);
  await identify(operator,'137');assert.equal((await t.request(path,{headers})).status,403);
  await identify(operator,'677');
  const signed=await t.request(path,{headers});
  assert.equal(signed.status,200);
  assert.match(signed.headers.get('Cache-Control'),/private, no-store/);
  assert.match((await signed.json()).bytecode,/^0x[0-9a-f]+$/);
  const ilo='/ilo-launch/artifacts.json';
  assert.match(await (await t.request('/ilo-launch/',{headers})).text(),/id="operating"/);
  assert.equal((await t.request(ilo)).status,403);
  await identify(developer,'677');assert.equal((await t.request(ilo,{headers})).status,403);
  await identify(operator,'137');assert.equal((await t.request(ilo,{headers})).status,403);
  await identify(operator,'677');
  const release=await t.request(ilo,{headers});
  assert.equal(release.status,200);
  assert.match(release.headers.get('Cache-Control'),/no-store/);
  assert.ok((await release.json()).ClosedBetaLaunch.bytecode.startsWith('0x'));
});

test('current public terms are reachable and superseded documents stay unpublished',async()=>{
  const t=fixture();
  for (const path of ['/','/whitepapers/terms/']) {
    const response=await t.request(path);
    assert.equal(response.status,200,path);
    const html=await response.text();
    assert.match(html,/class="[^"]*\binvestment-notice\b[^"]*"/,path);
    // Allow the explicit V2 restriction while still excluding obsolete refund copy.
    const copy=path==='/whitepapers/terms/'?
      html.replace('모집 정산이 완료되기 전에는 중도 출금이나 납입금 환불이 불가능합니다.',''):html;
    assert.doesNotMatch(copy,/환불|모집 실패|退款|返金|Aegora_Whitepaper_KO_v0\./iu,path);
  }
  for (const v of ['0.2','0.3','0.4','0.5','0.6','0.7','0.8','0.9','0.10']) {
    const name='Aegora_Whitepaper';
    assert.equal((await t.request('/whitepapers/'+name+'_KO_v'+v+'.pdf')).status,404);
  }
});

test('settlement is readable before deployment and registration requires the signed BOT operator', async()=>{
  const t=fixture();
  const state=await t.request('/api/operating-settlement/status');
  assert.equal(state.status,200);assert.equal((await state.json()).status,'awaiting_deployment');
  assert.equal((await t.request('/api/operating-settlement/status?after=xyz')).status,400);
  assert.equal((await t.request('/api/operating-settlement/register',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:'{}'})).status,403);
  assert.equal((await t.request('/settlement/')).status,303);
});

test('only the BOT deployment signer can read the operator page and its release resources',async()=>{
  const t=fixture(), key='d'.repeat(64), cookie='__Host-aegora_session='+key;
  const signer='0x4697F6d7f01E04D2Ae066C3f8183415cAFe10D0C';
  const pages=['/ilo-launch','/ilo-launch/','/ilo-launch/index','/ilo-launch/index.html?via=wallet'];
  const assets=['/ilo-launch/operator.mjs?v=3','/ilo-launch/operator.css','/ilo-launch/transactions.mjs','/ilo-launch/artifacts.json'];
  const gate=await t.request('/ilo-access/');
  assert.match(await gate.clone().text(),/운영 지갑 인증/);
  assert.doesNotMatch(await gate.text(),/AGR 정산 계약|id="review"|id="operating"/);
  for(const shared of ['/ilo-access/login.mjs','/ilo-access/wallet.mjs','/bot.mjs','/operator.css'])
    assert.equal((await t.request(shared)).status,200,shared);
  for(const [address,chainId,expiry,allowed] of [
    [null,'677',0,false],
    ['0x1fb7376BE2fCf9c02D4F59f6A8f46D023ba66489','677',Date.now()+60000,false],
    [signer,'137',Date.now()+60000,false],[signer,'677',Date.now()-1,false],
    [signer,'677',Date.now()+60000,true]
  ]){
    if(address)await t.binding.get(key).fetch('https://internal/put',{method:'POST',body:JSON.stringify({
      kind:'session',origin,address,chainId,expiry})});
    const headers=address?{Cookie:cookie}:{};
    for(const path of [...pages,...assets]){
      const response=await t.request(path,{headers});
      assert.match(response.headers.get('Cache-Control'),/private, no-store/);
      assert.equal(response.headers.get('Vary'),'Cookie');
      assert.equal(response.status,allowed?200:pages.includes(path)?303:403,path);
      if(!allowed && pages.includes(path)){
        assert.equal(response.headers.get('Location'),'/ilo-access/');
        assert.equal(await response.text(),'');
      }
    }
  }
  await t.api('logout',{},cookie);
  assert.equal((await t.request('/ilo-launch/',{headers:{Cookie:cookie},method:'HEAD'})).status,303);
});

test('signup has no admin tools, setup bookmarks resolve only through the operator gate',async()=>{
  const t=fixture();
  const signup=await (await t.request('/membership/?chain=137')).text();
  assert.doesNotMatch(signup,/pol-setup|pol-prepare|pol-progress|gas-queue|gas-admin|polygon-setup/);
  assert.match(signup,/id="bootstrap"/);
  assert.equal((await t.request('/membership/polygon-setup.mjs')).status,404);
  for(const path of ['/membership/','/membership','/membership/index.html']){
    const r=await t.request(path+'?chain=137&setup=1&next=https://example.com');
    assert.equal(r.status,303);assert.equal(r.headers.get('Location'),'/admin/?chain=137');
    assert.equal((await t.request(r.headers.get('Location'))).headers.get('Location'),'/ilo-access/?chain=137');
  }
  assert.equal((await t.request('/api/admin/overview')).status,403);
  assert.equal((await t.request('/admin/',{method:'POST'})).status,405);
});

test('admin HTML, scripts and tools require the signed operator on their own network',async()=>{
  const t=fixture(),key='8'.repeat(64),headers={Cookie:'__Host-aegora_session='+key};
  const signer='0x4697F6d7f01E04D2Ae066C3f8183415cAFe10D0C';
  for(const [address,chainId,ownerKey,valid,allow] of [
    [null,'677',false,true,false],[developer,'677',true,true,false],[developer,'137',true,true,false],
    [signer,'56',true,true,false],[signer,'137',false,true,false],[signer,'137',true,false,false],
    [signer,'137',true,true,true],[signer,'677',true,true,true]
  ]){
    if(address)await t.binding.get(key).fetch('https://internal/put',{method:'POST',body:JSON.stringify({
      kind:'session',origin,address,chainId,ownerKey,expiry:Date.now()+(valid?60000:-1000)})});
    for(const path of ['/admin','/admin/','/admin/index.html']){
      const r=await t.request(path,{headers});
      assert.equal(r.status,allow?200:303);
      assert.match(r.headers.get('Cache-Control'),/private, no-store/);
      assert.equal(r.headers.get('Vary'),'Cookie');
      if(allow)assert.match(await r.text(),/운영 대시보드/);
      else assert.equal(await r.text(),'');
    }
    for(const name of ['console.mjs','console.css','gas-admin.mjs','polygon-setup.mjs','polygon-ilo.mjs','polygon-v2.mjs','polygon-v2-plan.mjs','polygon-v2-review.mjs']){
      const allowed=allow && !(name.startsWith('polygon-') && chainId!=='137');
      for(const suffix of ['','?v=0123456789ab']){
        const response=await t.request('/admin/'+name+suffix,{headers});
        assert.equal(response.status,allowed?200:403);
        assert.match(response.headers.get('Cache-Control'),/private, no-store/);
      }
    }
    assert.equal((await t.request('/api/admin/overview',{headers,method:'HEAD'})).status,allow?200:403);
    const estimate=await t.request('/api/admin/v2-estimate',{headers,method:'HEAD'});
    assert.equal(estimate.status,allow && chainId==='137'?200:403);
    assert.match(estimate.headers.get('Cache-Control'),/private, no-store/);
    assert.equal(estimate.headers.get('Vary'),'Cookie');
    if(!allow || chainId!=='137')assert.equal((await t.request('/api/admin/v2-estimate',{headers})).status,403);
    for(const target of ['137','677']){
      const r=await t.request('/api/admin/joins?chain='+target,{headers,method:'HEAD'});
      assert.equal(r.status,allow && target===chainId?200:403);
    }
    if(allow){
      const other=chainId==='137'?'677':'137';
      assert.equal((await t.request('/admin/?chain='+other,{headers})).headers.get('Location'),'/ilo-access/?chain='+other);
    }
  }
});

test('V2 estimate is pinned, read-only and never returns a transaction or upstream errors',async context=>{
  const {adminPlan,operator}=await import('../site/admin/polygon-v2-review.mjs');
  const {polygon}=await import('../site/one-touch/polygon.mjs');
  const t=fixture(),key='a'.repeat(64),headers={Cookie:'__Host-aegora_session='+key};
  const now=1798200000000;
  context.mock.method(Date,'now',()=>now);
  await t.binding.get(key).fetch('https://internal/put',{method:'POST',body:JSON.stringify({
    kind:'session',origin,address:operator,chainId:'137',ownerKey:true,expiry:now+60000})});
  const request=(suffix='',method='GET')=>t.request('/api/admin/v2-estimate'+suffix,{headers,method});
  const calls=[],hash=ethers.keccak256;
  // Substitute only the two reference contract bytecodes in this fixture.
  context.mock.method(ethers,'keccak256',code=>code==='0x11'?'0x7dbf0ee7d6d69b563891ceb7056cf0ff0fa09d21a48e5f812d89981c2ef95944':
    code==='0x22'?'0xe50bcdfc687268a61230b0adc7db730a1165b175b093b2c49dd8141bd02778e7':hash(code));
  const main='https://polygon-bor-rpc.publicnode.com',backup='https://polygon.drpc.org';
  const identity=['eth_chainId','eth_getTransactionCount','eth_getTransactionCount'];
  const batches=[identity,['eth_getBlockByNumber','eth_getCode'],['eth_getCode','eth_getCode'],
    ['eth_estimateGas','eth_gasPrice','eth_getBalance','eth_getBlockByNumber'],identity];
  let mode='ok';
  context.mock.method(globalThis,'fetch',async (endpoint,opts)=>{
    const batch=JSON.parse(opts.body);
    const index=calls.filter(c=>c.endpoint===endpoint).length;
    calls.push({endpoint,batch,verb:opts.method,redirect:opts.redirect});
    const second=endpoint===backup,number=second?'0x81':'0x80';
    // Fail the primary only after the gas read. Its quote must be discarded.
    const restart=!second && index===4;
    if(mode==='outage'||(restart && mode==='retry-network'))throw TypeError('private upstream failure');
    if(mode==='rate'||(restart && mode==='retry-rate'))return new Response('private',{status:429});
    if(restart && mode==='retry-5xx')return new Response('private',{status:502});
    if(mode==='redirect')return Response.redirect('https://untrusted.invalid/',307);
    if(mode==='malformed')return new Response('{');
    const replies=batch.map(({method,params,id})=>{
      const tag=params[1];
      if(mode==='revert' && method==='eth_estimateGas')
        return {jsonrpc:'2.0',id,error:{code:3,message:'private upstream revert'}};
      const result={
        eth_chainId:mode==='chain'?'0x1':'0x89',
        eth_getTransactionCount:mode===tag || (mode==='late-nonce' && index===4 && tag==='pending')?'0xff':adminPlan.nonce,
        eth_getBlockByNumber:{hash:ethers.id(number),number,timestamp:ethers.toQuantity(now/1000)},
        eth_getCode:params[0]===polygon.registry?(mode==='code'?'0x33':'0x22'):params[0]===polygon.stable?'0x11':'0x',
        eth_estimateGas:'0x64',eth_gasPrice:second?'0x7':'0x5',eth_getBalance:'0x1000'
      }[method];
      return {jsonrpc:'2.0',id,result};
    });
    if(mode==='missing')replies.pop();
    if(mode==='duplicate')replies[1].id=replies[0].id;
    if(mode==='unknown-id')replies[0].id='unexpected';
    if(mode==='ambiguous')replies[0].error={code:3,message:'private'};
    // The server may respond out of order, even to adjacent calls of the same method.
    return Response.json(replies.reverse());
  });
  assert.equal((await request('?chain=137')).status,400);
  assert.equal((await request('?method=eth_sendTransaction')).status,400);
  assert.equal((await request('','POST')).status,405);
  assert.equal((await request('','HEAD')).status,200);
  assert.equal(calls.length,0);
  if(adminPlan?.mode!=='custody-only'||adminPlan.action!=='deploy'){
    assert.equal((await request()).status,503);assert.equal(calls.length,0);return;
  }
  async function run(scenario){
    calls.length=0;mode=scenario;
    const response=await request();
    assert.match(response.headers.get('Cache-Control'),/private, no-store/);
    for(const {endpoint,batch,verb,redirect} of calls){
      assert.ok([main,backup].includes(endpoint));
      assert.equal(verb,'POST');
      // The pinned workerd version supports manual redirects. Never follow one.
      assert.equal(redirect,'manual');
      assert.ok(Array.isArray(batch));
      assert.equal(new Set(batch.map(c=>c.id)).size,batch.length);
      assert.ok(batch.every(c=>c.jsonrpc==='2.0' && c.id!=null && batches.flat().includes(c.method)));
    }
    return {status:response.status,body:await response.json()};
  }
  await context.test('unordered batches and full restart on transport, rate limit or gateway failure',async()=>{
    for(const scenario of ['ok','retry-network','retry-rate','retry-5xx']){
      const {status,body}=await run(scenario);
      const nodes=scenario==='ok'?[main]:[main,backup];
      assert.equal(status,200,scenario);
      assert.deepEqual(body,{chainId:137,operator,sale:adminPlan.sale,nonce:adminPlan.nonce,
        hash:adminPlan.hash,gasWei:scenario==='ok'?'600':'840',checkedAt:now});
      assert.deepEqual(calls.map(c=>c.endpoint),nodes.flatMap(node=>batches.map(()=>node)));
      for(const node of nodes){
        const requests=calls.filter(c=>c.endpoint===node).map(c=>c.batch);
        assert.deepEqual(requests.map(batch=>batch.map(c=>c.method).sort()),batches.map(batch=>[...batch].sort()));
        const all=requests.flat(),params=method=>all.filter(c=>c.method===method).map(c=>c.params);
        const number=node===main?'0x80':'0x81';
        assert.deepEqual(params('eth_getTransactionCount'),['pending','latest','pending','latest'].map(tag=>[operator,tag]));
        assert.deepEqual(params('eth_getBlockByNumber'),[['finalized',false],[number,false]]);
        assert.deepEqual(params('eth_getCode'),[[adminPlan.sale,'latest'],[polygon.registry,number],[polygon.stable,number]]);
        const [[tx]]=params('eth_estimateGas');
        assert.equal(tx.from,operator);assert.equal(tx.data,adminPlan.init);assert.equal(tx.nonce,adminPlan.nonce);
      }
    }
  });
  await context.test('fail closed on an invalid reply, nonce drift, bad code or execution revert',async()=>{
    const failures=[
      ['pending'],['latest'],['late-nonce'],['chain','network','validation'],['code','contract','validation'],
      ['revert','gas','rpc'],['redirect','wallet','upstream'],['malformed','wallet','invalid'],
      ...['missing','duplicate','unknown-id','ambiguous'].map(scenario=>[scenario,'wallet','invalid'])
    ];
    for(const [scenario,stage,reason] of failures){
      const {status,body}=await run(scenario);
      assert.ok(calls.length>0 && calls.every(c=>c.endpoint===main),scenario);
      if(!stage){
        assert.equal(status,409,scenario);assert.deepEqual(body,{error:'nonce'});
      }else{
        assert.equal(status,503,scenario);
        assert.deepEqual(body,{error:'unavailable',stage,reason},scenario);
      }
    }
  });
  await context.test('only one fallback, with bounded diagnostics for both failed nodes',async()=>{
    for(const [scenario,reason] of [['rate','rate_limit'],['outage','transport']]){
      const {status,body}=await run(scenario);
      assert.deepEqual(calls.map(c=>c.endpoint),[main,backup]);
      assert.equal(status,503);
      assert.deepEqual(body,{error:'unavailable',stage:'wallet',reason});
    }
  });
});

test('admin overview verifies BOT sale, preserves zero, separates POL and isolates endpoint failures',async()=>{
  const {overview}=await import('../worker/admin.mjs');
  const config=JSON.parse(await file('ilo-config.json'))['bot-usdt'];
  const settlement='0x'+'1'.repeat(40);
  const env={WALLET_ACCESS:{idFromName:key=>key,get:()=>({fetch:async()=>Response.json(null)})}};
  const block={hash:'0x'+'d'.repeat(64),number:'0x45',timestamp:'0x1'};
  const encoded=addr=>ethers.zeroPadValue(addr,32);
  const network=(id,reverse=config.sale)=>async(method,params)=>{
    if(method==='eth_chainId')return ethers.toQuantity(id);
    if(method==='eth_getBlockByNumber'){assert.equal(params[0],'finalized');return block;}
    assert.equal(params.at(-1),block.number);
    if(method==='eth_getBalance')return id===137?'0xa':'0x0';
    if(method==='eth_getCode')return '0x1234';
    if(method==='eth_call'){
      const {data,to}=params[0];
      if(data===ethers.id('sale()').slice(0,10)){assert.equal(to,settlement);return encoded(reverse);}
      assert.equal(to,config.sale);
      if(data===ethers.id('settlement()').slice(0,10))return encoded(settlement);
      if(data===ethers.id('gsAGR()').slice(0,10))return encoded(config.gsAGR);
      if(data===ethers.id('totalRaised()').slice(0,10))return ethers.ZeroHash;
    }
    assert.fail(method);
  };
  const data=await overview(env,network(677),network(137));
  assert.equal(data.bot.gas,'0');assert.equal(data.bot.info.raised,'0');
  assert.equal(data.bot.info.settlement,settlement);
  assert.equal(data.polygon.gas,'10');assert.equal(data.polygon.stage,'unconfigured');
  const wrong=await overview(env,network(677,ethers.ZeroAddress),network(677));
  assert.equal(wrong.bot.info,null);assert.equal(wrong.polygon,null);
  const outage=await overview(env,async()=>{throw Error('timeout');},network(137));
  assert.equal(outage.bot,null);assert.deepEqual(outage.polygon,data.polygon);
});

test('member and operator gas controls reference only their own page elements',async()=>{
  for(const [doc,script] of [['membership/index.html','membership/gas.mjs'],['admin/index.html','admin/gas-admin.mjs']]){
    const html=await file(doc),code=await file(script);
    const ids=new Set([...html.matchAll(/id="([^"]+)"/g)].map(match=>match[1]));
    for(const [,id] of code.matchAll(/(?:get|button)\('(gas-[^']+)'/g))assert.ok(ids.has(id),script+' missing '+id);
    if(doc.startsWith('membership/'))assert.doesNotMatch(code,/queueCursor|gas-orders|gas-queue|gas-admin/);
  }
});

test('challenge refuses zero wallets and hidden or confusable address fields before issuing a cookie',async()=>{
  const t=fixture(),address=developer,chainId='137',ref='0x'+'1'.repeat(40);
  for(const fields of [{address:ethers.ZeroAddress},{address:address+'\u200b'},
    {oneTouchRef:ref+'\uFEFF'},{oneTouchRef:ref.replace('1','１')},{'oneTouch\u200BRef':ref}]){
    const res=await t.api('challenge',{address,chainId,...fields});
    assert.equal(res.status,400);
    assert.equal(res.headers.has('Set-Cookie'),false);
  }
  assert.equal((await t.api('challenge',{address,chainId,oneTouchRef:ref})).status,200);
});
test('public one-touch page and signup still require an invitation-bound challenge for new registration',async context=>{
  context.mock.method(globalThis,'fetch',async()=>Response.json({result:'0x'}));
  const t=fixture(),w=ethers.Wallet.createRandom(),ref=ethers.Wallet.createRandom().address;
  for(const path of ['/one-touch/','/one-touch/entry.mjs','/one-touch/connect-v2.mjs','/one-touch/v2-release.mjs','/one-touch/v2-chain.mjs','/one-touch/deposit-v2.css','/one-touch/deposit-v2.mjs','/one-touch/flow.mjs','/one-touch/polygon.mjs','/one-touch/style.css','/one-touch/workspace.mjs','/one-touch/workspace.css']){
    const r=await t.request(path);
    assert.equal(r.status,200);
    assert.equal(r.headers.get('cache-control'),'no-store');
  }
  const redirected=await t.request('/one-touch?ref='+ref);
  assert.equal(redirected.headers.get('location'),'/one-touch/?ref='+ref);
  const data={address:w.address,chainId:'677',oneTouchRef:ref};
  for(const bad of [{chainId:'56'},{oneTouchRef:w.address},{oneTouchRef:ethers.ZeroAddress}]){
    assert.equal((await t.api('challenge',{...data,...bad})).status,400);
  }
  const submit=(cookie,chainId=677)=>t.request('/api/one-touch',{method:'POST',headers:{
    Origin:origin,'Content-Type':'application/json',Cookie:cookie},
    body:JSON.stringify({action:'review',owner:w.address,ref,chainId})});
  const ordinary=await challenge(t,w);
  const auth=await t.api('verify',ordinary.body,ordinary.cookie);
  assert.equal((await submit(firstCookie(auth))).status,403);
  const attempt=await t.api('challenge',data);
  const challengeData=await attempt.json();
  assert.equal(challengeData.oneTouchRef,ref);
  const proof={nonce:challengeData.nonce,signature:await w.signMessage(message(challengeData))};
  assert.equal((await t.api('verify',proof,firstCookie(attempt))).status,401);
  const signed=await t.api('challenge',{...data,chainId:'137'});
  const p=await signed.json();
  const text=message(p).replace('to Aegora.','to Aegora. One-touch signup referrer: '+ref+'. No asset transfer.');
  const accepted=await t.api('verify',{nonce:p.nonce,signature:await w.signMessage(text)},firstCookie(signed));
  assert.equal(accepted.status,200);
  assert.equal((await submit(firstCookie(accepted))).status,403);
  assert.deepEqual(await (await submit(firstCookie(accepted),137)).json(),{error:'polygon'});
});

test('member navigation offers a localized retry during a BOT lookup outage', async t => {
  const site = fixture();
  const key = 'e'.repeat(64);
  await site.binding.get(key).fetch('https://internal/put', {method:'POST', body:JSON.stringify({
    kind:'session', origin, address:developer, chainId:'677', expiry:Date.now()+60000
  })});
  t.mock.method(globalThis, 'fetch', async () => { throw Error('simulated RPC outage'); });
  const headers = {Cookie:'__Host-aegora_session='+key, Accept:'text/html'};
  for (const [path, lang] of [['/dashboard/?lang=en','en'], ['/fr/ilo/?lang=ko','fr'], ['/ilo/','ko']]) {
    const response = await site.request(path, {headers});
    assert.equal(response.status, 503);
    assert.match(response.headers.get('content-type'), /text\/html/);
    assert.match(response.headers.get('cache-control'), /no-store/);
    const html = await response.text();
    assert.ok(html.includes('<html lang="'+lang+'">'));
    assert.match(html, /<button\b/);
  }
  const head = await site.request('/dashboard/', {method:'HEAD', headers});
  assert.equal(head.status, 503);
  assert.equal(await head.text(), '');
  const api = await site.request('/dashboard/', {headers:{...headers, Accept:'application/json'}});
  assert.deepEqual(await api.json(), {error:'membership_verification_unavailable'});
  assert.equal(site.calls.length, 0);
});
