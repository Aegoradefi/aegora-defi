import {answerFee,gptReference} from './ai-pricing.mjs';
import {askGemini} from './gemini.mjs';

const languages = {ko:'Korean',en:'English',zh:'Chinese',ja:'Japanese',fr:'French',ru:'Russian'};
const dayMs = 86400000;
const dailyWalletAllowance = 3;
const dailyTrialCents = dailyWalletAllowance*answerFee.usdCents;

function trialBalance(wallet) {
  // Entries created before USD metering only recorded the number of answers.
  return wallet?.trialBalanceCents ?? Math.max(0,dailyTrialCents-(wallet?.used||0)*answerFee.usdCents);
}
function available(wallet) {
  const trialBalanceCents=trialBalance(wallet);
  return {remaining:Math.floor(trialBalanceCents/answerFee.usdCents),trialBalanceCents};
}
const dailyServiceLimit = 100;
const response = (body,status=200) => Response.json(body,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}});
const failure = (error,status) => response({error},status);

// One trial ledger per UTC day. A pending reservation is not a completed answer.
export class AiTrial {
  constructor(ctx, env) { this.storage=ctx.storage; this.env=env; }
  async fetch(req) {
    const {address,id,prompt,language,day} = await req.json();
    const walletKey = 'wallet:'+address;
    const receiptKey = walletKey+':'+id;
    const storage = this.storage;
    const now = Date.now();
    if (!id) {
      const wallet=await storage.get(walletKey);
      return response(available(wallet));
    }
    const fingerprint = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(language+'\n'+prompt));
    const digest = Array.from(new Uint8Array(fingerprint),n=>n.toString(16).padStart(2,'0')).join('');
    const token = crypto.randomUUID();
    const decision = await storage.transaction(async tx=>{
      const wallet = await tx.get(walletKey) || {used:0};
      const receipt = await tx.get(receiptKey);
      if (receipt) {
        if (receipt.digest!==digest) return {error:'conflict',status:409};
        return {answer:receipt.answer,charged:receipt.charged??null,...available(wallet)};
      }
      if (Math.floor(now/dayMs)!==day) return {error:'expired',status:409};
      if (wallet.pending?.until>now) return {error:'busy',status:409};
      if (trialBalance(wallet)<answerFee.usdCents) return {error:'limit',status:429};
      const attempts=await tx.get('attempts')||0;
      if (attempts>=dailyServiceLimit) return {error:'capacity',status:429};
      await tx.put('attempts',attempts+1);
      wallet.pending={token,until:now+60000};
      await tx.put(walletKey,wallet);
      await tx.setAlarm((day+2)*dayMs);
      return null;
    });
    if (decision) return response(decision,decision.status||200);
    let answer;
    try { answer=await askGemini(this.env,prompt,language); }
    catch { /* Release the reservation when Google cannot return an answer. */ }
    return storage.transaction(async tx=>{
      const wallet=await tx.get(walletKey);
      if (wallet?.pending?.token!==token) return failure('expired',409);
      delete wallet.pending;
      if (answer) {
        wallet.trialBalanceCents=trialBalance(wallet)-answerFee.usdCents;
        wallet.used+=1;
        await tx.put(receiptKey,{digest,answer,charged:answerFee});
      }
      await tx.put(walletKey,wallet);
      return answer ? response({answer,charged:answerFee,...available(wallet)}) : failure('provider',502);
    });
  }
  async alarm() { await this.storage.deleteAll(); }
}

export async function aiRoute(req,env,readSession) {
  const url=new URL(req.url);
  const status=url.pathname==='/api/ai/status';
  if ((status && req.method!=='GET') || (!status && req.method!=='POST')) return failure('method',405);
  if (!status && (req.headers.get('Origin')!==url.origin || req.headers.get('Content-Type')?.split(';')[0]!=='application/json')) return failure('origin',403);
  const mode=env.AI_TRIAL_MODE || 'pending';
  const ready=Boolean(env.GEMINI_API_KEY) && mode==='test-agr';
  const day=Math.floor(Date.now()/dayMs);
  const session=await readSession(req,env);
  const ledger = index=>env.AI_TRIAL.get(env.AI_TRIAL.idFromName(String(index)));
  if (status) {
    let balance={remaining:null,trialBalanceCents:null};
    if (session && mode==='test-agr') {
      const info=await ledger(day).fetch('https://internal/balance',{method:'POST',body:JSON.stringify({address:session.address})});
      balance=await info.json();
    }
    return response({ready,mode,fee:answerFee,gpt:gptReference,address:session?.address||null,day,...balance});
  }
  if (!ready) return failure('unavailable',503);
  if (!session) return failure('wallet',401);
  if (Number(req.headers.get('Content-Length'))>8192) return failure('input',413);
  let body;
  try {
    const text=await req.text();
    if (text.length>8192) return failure('input',413);
    body=JSON.parse(text);
  } catch {return failure('input',400);}
  if (body?.address!==session.address) return failure('wallet',401);
  const prompt=typeof body.prompt==='string'?body.prompt.trim():'';
  if (!prompt || prompt.length>1500 || !Object.hasOwn(languages,body.language) ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(body.id) ||
      !Number.isInteger(body.day) || ![day,day-1].includes(body.day)) return failure('input',400);
  return ledger(body.day).fetch('https://internal/answer',{method:'POST',body:JSON.stringify({
    address:session.address,prompt,id:body.id,day:body.day,language:languages[body.language]
  })});
}
