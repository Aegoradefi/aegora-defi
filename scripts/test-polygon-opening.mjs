import assert from 'node:assert/strict';
import test from 'node:test';
import e from '../public/evm/ethers.umd.min.js';
import {operator} from '../closed-beta/bot.mjs';
import {candidate,activeSale} from '../site/one-touch/preflight.mjs';
import {mountOpening} from '../dist/admin/polygon-open.mjs';
import {openingReads,openingRoute,releaseStatus} from '../worker/polygon-opening.mjs';
import worker from '../worker/access.mjs';

const origin='https://example.test',hash=e.id('opening');
const user={address:operator,chainId:'137',ownerKey:true};
const request=(input={action:'review'},site=origin)=>new Request(origin+'/api/polygon/opening',{
  method:'POST',headers:{Origin:site,'Content-Type':'application/json'},body:JSON.stringify(input)
});
test('only a signed POL owner may inspect a pinned launch or confirm a transaction',async()=>{
  const env={};
  for(const session of [null,{...user,chainId:'677'},{...user,ownerKey:false},{...user,address:candidate.root}])
    assert.equal((await openingRoute(request(),env,()=>session,assert.fail)).status,403);
  assert.equal((await worker.fetch(request(),env)).status,403);
  assert.equal((await worker.fetch(new Request(origin+'/admin/polygon-open.mjs'),env)).status,403);
  assert.equal((await openingRoute(request({},'https://example.net'),env,()=>user,assert.fail)).status,403);
  for(const body of [{action:'send'},{action:'review',to:operator},{action:'confirm',hash:e.ZeroHash},{action:'confirm',hash,nonce:1}])
    assert.equal((await openingRoute(request(body),env,()=>user,assert.fail)).status,400);
  assert.equal((await releaseStatus(request(),env)).status,405);
});
test('activation reads reject duplicate batch indices and never mix reordered responses',async()=>{
  for(const bad of [true,false]){
    const read=openingReads(async(url,{body})=>{
      const replies=JSON.parse(body).map(({id,method})=>({id:bad?0:id,jsonrpc:'2.0',result:method})).reverse();
      return Response.json(replies);
    });
    const result=Promise.all(['eth_call','eth_getCode'].map(m=>read(m,[])));
    if(bad)await assert.rejects(result);else assert.deepEqual(await result,['eth_call','eth_getCode']);
  }
});
test('checkout stays closed until a confirmed hash matches the single reviewed sale',async()=>{
  const lookup=value=>async()=>Response.json(value);
  assert.equal(await activeSale(lookup({sale:null,opening:null})),null);
  for(const reply of [{sale:candidate.sale,opening:e.ZeroHash},{sale:candidate.root,opening:hash},{},null])
    assert.equal(await activeSale(lookup(reply)),undefined);
  assert.equal(await activeSale(lookup({sale:candidate.sale,opening:hash})),candidate);
});
const tx={chainId:'0x89',from:operator,to:candidate.sale,data:e.id('activate()').slice(0,10),value:'0x0',nonce:'0x3'};
function screen(){
  const data={state:'review',height:'0x123',chainId:137,sale:candidate.sale,startsAt:0,raised:'0',tx:{...tx},
    price:'0x123',gas:'0xbece',balance:'0xffffffffffff',fee:'8000000000000000000',expires:Math.floor(Date.now()/1000)+300};
  const prompts=[],actions=[],cache=new Map(),nodes=new Map();
  const el=k=>{if(!nodes.has(k))nodes.set(k,{value:'',checked:false,hidden:true});return nodes.get(k);};
  const storage={setItem:(k,v)=>cache.set(k,v),getItem:k=>cache.get(k),removeItem:k=>cache.delete(k)};
  const wallet={address:operator,chainId:137n,provider:{request:async({method,params})=>{
    if(method==='eth_accounts')return [operator];
    if(method==='eth_chainId')return '0x89';
    assert.equal(method,'eth_sendTransaction');prompts.push(params[0]);
    if(data.fail)throw Object.assign(Error('test'),{code:data.fail});
    return hash;
  }}};
  const mount=()=>mountOpening(e,wallet,{getElementById:id=>el(id.slice(5))},storage,async(path,{body})=>{
    const input=JSON.parse(body);
    actions.push(input);
    if(input.action==='confirm')return Response.json({state:'connected',opening:{address:candidate.sale,chainId:137,txHash:hash}});
    return Response.json(data);
  });
  mount();
  const check=()=>{el('tested').checked=el('consent').checked=true;el('consent').onchange();};
  return {el,prompts,actions,check,data,wallet,cache,mount};
}
test('separate consent and final confirmation never rebroadcast or request a transfer',async()=>{
  const {el,check,prompts,actions,mount}=screen();
  await el('review').onclick();
  await el('sign').onclick();
  assert.equal(prompts.length,0);check();
  await Promise.all([el('sign').onclick(),el('sign').onclick()]);
  assert.deepEqual(prompts,[tx]);
  assert.equal(el('hash').value,hash);
  mount();await el('review').onclick();
  assert.equal(el('sign').disabled,true);
  await el('confirm').onclick();
  assert.deepEqual(actions.at(-1),{action:'confirm',hash});
  assert.equal(el('recovery').hidden,true);
  assert.equal(prompts.length,1);
});
test('changed terms, expired quote, insufficient gas and wrong chain all stop before opening',async()=>{
  for(const change of [{state:'opened'},{expires:0},{balance:'0x0'},{chainId:677},{startsAt:10},
    {tx:{...tx,value:'0x1'}},{tx:{...tx,data:'0x'}},{tx:{...tx,nonce:'0x4'}},{tx:{...tx,to:operator}}]){
    const {el,check,data,prompts}=screen();
    await el('review').onclick();check();Object.assign(data,change);
    await el('sign').onclick();
    assert.equal(prompts.length,0);
  }
});
test('only explicit cancellation clears an uncertain wallet submission',async()=>{
  for(const code of [4001,-32002,4900]){
    const {data,el,check,cache,prompts,mount}=screen();
    data.fail=code;await el('review').onclick();check();await el('sign').onclick();
    assert.equal(cache.size,code===4001?0:1);
    assert.equal(prompts.length,1);
    if(code!==4001){
      mount();await el('review').onclick();check();await el('sign').onclick();
      assert.equal(prompts.length,1);
    }
  }
});
