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
  assert.match(await (await t.request('/membership/')).text(),/id="join"/);
  const before=t.calls.length;
  for(const path of ['/ko/signin/','/core','/staking','/operator/','/ru/operator/','/contract.html',
    '/l/ko/app.js','/lab.js','/scenarios.js','/operator/deploy-artifacts.json','/l/fr/developer.js','/nonexistent','/ko/ilo/private/']){
    assert.equal((await t.request(path)).status,404);
  }
  assert.equal(t.calls.length,before);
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
    assert.doesNotMatch(html,/환불|모집 실패|退款|返金|Aegora_Whitepaper_KO_v0\./iu,path);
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
