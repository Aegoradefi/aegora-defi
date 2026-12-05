import {answerFee,gptReference} from './ai-pricing.mjs';
import {askGemini} from './gemini.mjs';
import {readAiPayment} from './ai-payments.mjs';
import {revenueVault} from './ai-deployment.mjs';

const languages={ko:'Korean',en:'English',zh:'Chinese',ja:'Japanese',fr:'French',ru:'Russian'};
const dayMs=86400000;
const response=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}});
const failure=(error,status)=>response({error},status);
const remaining=(paid,used)=>String(BigInt(paid)>BigInt(used)?BigInt(paid)-BigInt(used):0n);

export class AiTrial {
  constructor(ctx,env) { this.storage=ctx.storage;this.env=env; }
  async fetch(req) {
    const body=await req.json(),storage=this.storage;
    const path=new URL(req.url).pathname;
    if (path==='/capacity') {
      return storage.transaction(async tx=>{
        const used=await tx.get('attempts')||0;
        if(used>=100)return failure('capacity',429);
        await tx.put('attempts',used+1);
        await tx.setAlarm((body.day+2)*dayMs);
        return response(true);
      });
    }
    if(path==='/credit')return storage.transaction(async tx=>{
      const receipt='receipt:'+body.hash;
      const purchased=BigInt(await tx.get('purchased')||'0');
      const duplicate=await tx.get(receipt);
      const total=duplicate ? purchased : purchased+1n;
      if(!duplicate){await tx.put(receipt,true);await tx.put('purchased',String(total));}
      return response({remaining:remaining(total,await tx.get('used')||'0')});
    });
    const {id,prompt,language}=body;
    const purchased=await storage.get('purchased')||'0';
    if(path==='/balance')return response({remaining:remaining(purchased,(await storage.get('used'))||'0')});
    const requestKey='answered:'+id;
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(language+'\n'+prompt));
    const digest=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
    const token=crypto.randomUUID();
    const decision=await storage.transaction(async tx=>{
      const used=await tx.get('used')||'0', done=await tx.get(requestKey);
      if (done) {
        if (done!==digest)return failure('conflict',409);
        const last=await tx.get('last');
        return last?.id===id ? response({answer:last.answer,remaining:remaining(purchased,used)}) : failure('already_used',409);
      }
      if((await tx.get('pending'))?.until>Date.now())return failure('busy',409);
      if(BigInt(purchased)<=BigInt(used))return failure('payment',402);
      await tx.put('pending',{token,until:Date.now()+60000});
      return null;
    });
    if(decision)return decision;
    let answer,error='provider';
    try {
      const day=Math.floor(Date.now()/dayMs);
      const bucket=this.env.AI_TRIAL.get(this.env.AI_TRIAL.idFromName('capacity:'+day));
      const permit=await bucket.fetch('https://internal/capacity',{method:'POST',body:JSON.stringify({day})});
      if (permit.ok) answer=await askGemini(this.env,prompt,language);
      else error='capacity';
    } catch { /* An unanswered question leaves the prepaid credit available. */ }
    return storage.transaction(async tx=>{
      if((await tx.get('pending'))?.token!==token)return failure('expired',409);
      await tx.delete('pending');
      if(!answer)return failure(error,error==='capacity'?429:502);
      const used=BigInt((await tx.get('used'))||'0')+1n;
      await tx.put('used',String(used));
      await tx.put(requestKey,digest);
      await tx.put('last',{id,answer,expires:Date.now()+2*dayMs});
      await tx.setAlarm(Date.now()+2*dayMs);
      return response({answer,remaining:remaining(await tx.get('purchased'),used)});
    });
  }
  async alarm() {
    if(await this.storage.get('purchased')===undefined){await this.storage.deleteAll();return;}
    await this.storage.transaction(async tx=>{
      const last=await tx.get('last');
      if(last?.expires<=Date.now())await tx.delete('last');
      else if(last)await tx.setAlarm(last.expires);
    });
  }
}

export async function aiRoute(req,env,readSession,readPayment=readAiPayment) {
  const url=new URL(req.url),status=url.pathname==='/api/ai/status',credit=url.pathname==='/api/ai/payment';
  if(req.method!==(status?'GET':'POST'))return failure('method',405);
  if(!status && (req.headers.get('Origin')!==url.origin || req.headers.get('Content-Type')?.split(';')[0]!=='application/json'))return failure('origin',403);
  let body;
  if(!status){
    if(Number(req.headers.get('Content-Length'))>8192)return failure('input',413);
    try { const text=await req.text();if(text.length>8192)return failure('input',413);body=JSON.parse(text); }
    catch{return failure('input',400);}
    if(credit){
      if(!/^0x[0-9a-f]{64}$/i.test(body?.hash))return failure('input',400);
    }else if(typeof body?.prompt!=='string' || !body.prompt.trim() || body.prompt.length>1500 ||
       !Object.hasOwn(languages,body.language) || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(body.id))return failure('input',400);
  }
  const session=await readSession(req,env);
  if(!status && (!session || session.address!==body.address || session.chainId!=='677'))return failure('wallet',401);
  const payer=session?.chainId==='677'?session.address:null;
  let payment;
  try { payment=await readPayment(credit?{address:payer,hash:body.hash}:{}); }
  catch { if(!status)return failure('network',503); }
  if(payment?.error)return failure(payment.error,payment.error==='confirming'?409:422);
  const ready=Boolean(payment && env.GEMINI_API_KEY);
  const ledger=()=>env.AI_TRIAL.get(env.AI_TRIAL.idFromName('paid:677:'+payment.agr+':'+payment.revenueVault+':'+payer));
  const internal=(path,data)=>ledger().fetch('https://internal/'+path,{method:'POST',body:JSON.stringify(data)});
  if(status){
    let balance={remaining:null};
    if(payment && payer)balance=await (await internal('balance',{})).json();
    return response({mode:'paid-agr',ready,fee:answerFee,gpt:gptReference,payment:payment||null,
      revenueVault,providerConfigured:Boolean(env.GEMINI_API_KEY),address:payer,...balance});
  }
  if(credit && payment)return internal('credit',{hash:body.hash.toLowerCase()});
  if(!ready)return failure('unavailable',503);
  return internal('ask',{id:body.id,prompt:body.prompt.trim(),language:languages[body.language]});
}
