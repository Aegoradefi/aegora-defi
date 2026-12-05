import test from 'node:test';
import assert from 'node:assert/strict';
import {AiTrial,aiRoute} from '../worker/ai.mjs';
import {readAiPayment} from '../worker/ai-payments.mjs';
import {revenueVault} from '../worker/ai-deployment.mjs';
import ethers from '../public/evm/ethers.umd.min.js';

const origin='https://aegora-defi.com';
const address='0x'+'1'.repeat(40), agr='0x'+'2'.repeat(40), sale='0x'+'3'.repeat(40), settlement='0x'+'4'.repeat(40);
const hash='0x'+'1'.repeat(64), blockHash='0x'+'a'.repeat(64);
const quote={agr,revenueVault,units:'8333333',priceMicros:'12000000'};
const session=async()=>({address,chainId:'677'});
const payload=()=>({address,id:crypto.randomUUID(),prompt:'안녕하세요',language:'ko'});
const request=(path,body)=>new Request(origin+'/api/ai/'+path,body?{method:'POST',
  headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
function setup(){
  const objects=new Map();
  const env={GEMINI_API_KEY:'test-only',AI_TRIAL:{idFromName:name=>name,get(name){
    if(!objects.has(name)){
      const values=new Map();
      let tail=Promise.resolve();
      const storage={get:key=>structuredClone(values.get(key)),put:(k,v)=>values.set(k,structuredClone(v)),
        delete:key=>values.delete(key),deleteAll:()=>values.clear(),setAlarm(){},
        transaction(fn){const p=tail.then(()=>fn(this));tail=p.catch(()=>{});return p;}};
      const obj=new AiTrial({storage},env);
      objects.set(name,{fetch:(url,opts)=>obj.fetch(new Request(url,opts))});
    }
    return objects.get(name);
  }}};
  return env;
}
test('paid AI requires a verified deployment, provider, origin and signed BOT account',async()=>{
  const env=setup(), ask=()=>request('ask',payload());
  const call=(req,s=session)=>aiRoute(req,env,s,async()=>quote);
  assert.equal((await aiRoute(ask(),env,session,async()=>null)).status,503);
  assert.equal((await aiRoute(ask(),{...env,GEMINI_API_KEY:''},session,async()=>quote)).status,503);
  assert.equal((await call(ask(),async()=>null)).status,401);
  assert.equal((await call(ask(),async()=>({address,chainId:'137'}))).status,401);
  assert.equal((await call(request('payment',{address:'other',hash}))).status,401);
  const req=ask();req.headers.set('Origin','https://other.test');assert.equal((await call(req)).status,403);
  assert.equal((await call(request('ask',{...payload(),prompt:' '}))).status,400);
  assert.equal((await call(request('ask',{...payload(),purchased:999}))).status,402);
  const info=await (await call(request('status'),async()=>null)).json();
  assert.equal(info.mode,'paid-agr');assert.equal(info.revenueVault,revenueVault);
  assert.equal(info.remaining,null);assert.ok(!JSON.stringify(info).includes('test-only'));
  assert.deepEqual(info.fee,{usdCents:10,agrPriceCents:1200,agrUnits:8333333});
  assert.deepEqual(info.gpt.models.map(m=>[100000/m.input,100000/m.output]),[[50000,10000],[12500,2500]]);
});
test('each verified transfer credits once and each successful reply consumes once, including concurrent retries',async t=>{
  const env=setup(), first=payload();
  const route=(path,body)=>aiRoute(request(path,body),env,session,async()=>quote);
  const pay=()=>route('payment',{address,hash});
  const duplicated=await Promise.all([pay(),pay()]);
  for(const r of duplicated)assert.deepEqual(await r.json(),{remaining:'1'});
  let fail=true,calls=0,resume,started;
  const hold=new Promise(r=>resume=r), waiting=new Promise(r=>started=r);
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    assert.match(url,/generativelanguage\.googleapis\.com/);
    assert.equal(options.headers['x-goog-api-key'],'test-only');assert(!options.body.includes(address));
    calls++;
    if(fail)return new Response(null,{status:503});
    started();await hold;
    return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:'반갑습니다'}]}}]});
  });
  assert.equal((await route('ask',first)).status,502);
  assert.equal((await (await route('status')).json()).remaining,'1');
  fail=false;
  const answering=route('ask',first);await waiting;
  assert.equal((await route('ask',first)).status,409);resume();
  const expected={answer:'반갑습니다',remaining:'0'};
  assert.deepEqual(await (await answering).json(),expected);
  assert.deepEqual(await (await route('ask',first)).json(),expected);
  assert.deepEqual(await (await pay()).json(),{remaining:'0'});
  assert.equal((await route('ask',payload())).status,402);
  assert.equal(calls,2);
});
test('BOT receipts require the configured AGR, full exact fee, payer, revenue vault and canonical finalized block',async()=>{
  const abi=new ethers.Interface(['function agr() view returns(address)','function settlement() view returns(address)',
    'function decimals() view returns(uint8)','function usdtPerAgr() view returns(uint256)','event Transfer(address indexed from,address indexed to,uint256 value)']);
  const transfer=(from=address,to=revenueVault,n=8333333n)=>({...abi.encodeEventLog('Transfer',[from,to,n]),address:agr});
  const receipt={transactionHash:hash,blockHash,blockNumber:'0x64',status:'0x1',logs:[transfer()]};
  let current=receipt, chain='0x2a5';
  async function query(method,params){
    if(method==='eth_chainId')return chain;
    if(method==='eth_getBlockByNumber')return {number:'0x64',hash:blockHash};
    if(method==='eth_getTransactionReceipt')return current;
    assert.equal(method,'eth_call');assert.equal(params[1],'0x64');
    const fn=abi.getFunction(params[0].data).name;
    return abi.encodeFunctionResult(fn,[{agr,settlement,decimals:9,usdtPerAgr:12000000}[fn]]);
  }
  const verify=()=>readAiPayment({address,hash},sale,query);
  assert.deepEqual(await verify(),quote);
  assert.equal(await readAiPayment({},null,query),null);
  for(const logs of [[transfer(sale)],[transfer(address,sale)],[transfer(address,revenueVault,8333332n)],
    [{...transfer(),address:sale}],[{...transfer(),removed:true}],[transfer(),transfer()]]){
    current={...receipt,logs};assert.deepEqual(await verify(),{error:'invalid_payment'});
  }
  current={...receipt,status:'0x0'};assert.deepEqual(await verify(),{error:'invalid_payment'});
  for(current of [null,{...receipt,blockNumber:'0x65'},{...receipt,blockHash:hash}])assert.deepEqual(await verify(),{error:'confirming'});
  current=receipt;chain='0x89';await assert.rejects(verify,/chain/);
});
