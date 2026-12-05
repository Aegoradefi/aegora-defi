import test from 'node:test';
import assert from 'node:assert/strict';
import {AiTrial,aiRoute} from '../worker/ai.mjs';

const origin='https://aegora-defi.com';
const address='0x'+'1'.repeat(40);
const session=async()=>({address});
const headers={Origin:origin,'Content-Type':'application/json'};
const day=Math.floor(Date.now()/86400000);
const payload=()=>({address,id:crypto.randomUUID(),day,prompt:'안녕하세요',language:'ko'});
const ask=body=>new Request(origin+'/api/ai/ask',{method:'POST',headers,body:JSON.stringify(body)});
function setup() {
  const values=new Map();
  let tail=Promise.resolve();
  const storage={
    get:k=>structuredClone(values.get(k)), put:(k,v)=>values.set(k,structuredClone(v)), setAlarm(){},
    transaction(fn){const p=tail.then(()=>fn(this));tail=p.catch(()=>{});return p;}
  };
  const env={GEMINI_API_KEY:'test-only',AI_TRIAL_MODE:'test-agr'};
  const obj=new AiTrial({storage},env);
  env.AI_TRIAL={idFromName:n=>n,get:()=>({fetch:(url,opts)=>obj.fetch(new Request(url,opts))})};
  return env;
}
test('AI checks fee configuration, wallet authentication, origin and input before contacting Google',async()=>{
  const env=setup();
  for (const [key,mode] of [['','test-agr'],['test-only','pending'],['test-only','free']]) {
    const config={...env,GEMINI_API_KEY:key,AI_TRIAL_MODE:mode};
    assert.equal((await aiRoute(ask(payload()),config,session)).status,503);
  }
  assert.equal((await aiRoute(ask(payload()),env,async()=>null)).status,401);
  assert.equal((await aiRoute(ask({...payload(),address:'someone-else'}),env,session)).status,401);
  const req=ask(payload());req.headers.set('Origin','https://other.test');
  assert.equal((await aiRoute(req,env,session)).status,403);
  assert.equal((await aiRoute(ask({...payload(),prompt:'  '}),env,session)).status,400);
  const info=await (await aiRoute(new Request(origin+'/api/ai/status'),env,async()=>null)).json();
  assert.equal(info.remaining,null);assert.equal(info.ready,true);assert.equal(info.mode,'test-agr');
  assert.deepEqual(info.fee,{usdCents:10,agrPriceCents:1200,agrUnits:8333333});
  assert.deepEqual(info.gpt.models.map(m=>[(info.fee.usdCents*10000)/m.input,(info.fee.usdCents*10000)/m.output]),[[50000,10000],[12500,2500]]);
  assert.ok(!JSON.stringify(info).includes('test-only'));
});
test('trial charges once per completed answer, including retry and simultaneous requests',async t=>{
  const env=setup(); const first=payload();
  let resume,started;
  const waiting=new Promise(r=>started=r);
  const hold=new Promise(r=>resume=r);
  let fail=false, requests=0;
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    requests++;started();await hold;
    assert.match(url,/generativelanguage\.googleapis\.com/);
    assert.equal(options.headers['x-goog-api-key'],'test-only');
    assert(!options.body.includes(address));
    if(fail)return new Response(null,{status:503});
    return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:'반갑습니다'}]}}]});
  });
  const call=body=>aiRoute(ask(body),env,session);
  const firstRequest=call(first);await waiting;
  assert.equal((await call(first)).status,409);resume();
  assert.deepEqual(await (await firstRequest).json(),{answer:'반갑습니다',remaining:2,trialBalanceCents:20,charged:{usdCents:10,agrPriceCents:1200,agrUnits:8333333}});
  assert.deepEqual(await (await call(first)).json(),{answer:'반갑습니다',remaining:2,trialBalanceCents:20,charged:{usdCents:10,agrPriceCents:1200,agrUnits:8333333}});
  assert.equal(requests,1);
  assert.equal((await call({...first,prompt:'changed'})).status,409);
  fail=true;assert.equal((await call(payload())).status,502);
  fail=false;assert.equal((await (await call(payload())).json()).remaining,1);
  assert.equal((await (await call(payload())).json()).remaining,0);
  assert.equal((await call(payload())).status,429);
  assert.equal(requests,4);
});
