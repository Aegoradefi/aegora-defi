import {oneTouchRoute,saveIntent} from './one-touch.mjs';
import {adminRoute} from './admin.mjs';
import {launchRoute,launchRecord} from './polygon-launch.mjs';
import {macroIndex} from './macro-index.mjs';
import {checkedGasDesk,gasRoute} from './membership-gas.mjs';
import {referralsRoute,admitted} from './referrals.mjs';
import {holdParent} from './lineage.mjs';
import {hasStake} from './referral-stake.mjs';
import {operator,chainId} from '../closed-beta/bot.mjs';
import {settlementRoute} from './operating-settlement.mjs';
import {aiRoute} from './ai.mjs';
export {AiTrial} from './ai.mjs';
import {commonFinalized} from './pol-ilo-finality.mjs';
import {sharedDashboardFiles,siteFiles} from './site-files.mjs';
import ethers from '../public/evm/ethers.umd.min.js';

const duration = 30*60*1000;
const challengeTTL = 5*60*1000;
const challengeCookie = '__Host-aegora_challenge';
const sessionCookie = '__Host-aegora_session';
const chainRPC = {1:'https://ethereum-rpc.publicnode.com',56:'https://bsc-dataseed.bnbchain.org',
  137:'https://polygon-bor-rpc.publicnode.com',677:'https://rpc.botchain.ai'};
const contractABI = new ethers.Interface(['function isValidSignature(bytes32,bytes) view returns (bytes4)']);
const random = n => ethers.hexlify(crypto.getRandomValues(new Uint8Array(n))).slice(2);
const cookie = (name,value,secs) => name+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+secs;
const noStore = {'Cache-Control':'private, no-store','Vary':'Cookie','X-Content-Type-Options':'nosniff'};
function json(body,status=200) { return Response.json(body,{status,headers:noStore}); }
function token(req,name) {
  const part=(req.headers.get('Cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(name+'='));
  const value=part?.slice(name.length+1);
  return /^[0-9a-f]{64}$/.test(value||'') ? value : null;
}
function record(env,key,method,body) {
  return env.WALLET_ACCESS.get(env.WALLET_ACCESS.idFromName(key)).fetch('https://internal/'+method,{
    method:'POST',body:JSON.stringify(body??null)});
}

// Each opaque challenge or session token has its own object. Taking a challenge is atomic.
export class WalletAccess {
  constructor(ctx,env){ this.storage=ctx.storage; this.env=env; }
  async fetch(req) {
    const op=new URL(req.url).pathname;
    if(op==='/polygon/read' || op==='/polygon/register')return launchRecord(this.storage,req);
    if(op==='/membership-gas')return checkedGasDesk(this.storage,this.env,await req.json());
    if(op==='/referrals/review')return json(await holdParent(this.storage,(await req.json()).ref));
    if(op==='/referrals/invite'){
      if(req.method==='POST'){
        const signature=await req.json();
        return json(await this.storage.transaction(async tx=>{
          const current=await tx.get('iloInvite');
          if(current)return current;
          await tx.put('iloInvite',signature);
          return signature;
        }));
      }
      return json(await this.storage.get('iloInvite') || null);
    }
    if(op==='/one-touch')return saveIntent(this.storage,req);
    if(op==='/settlement/read')return json(await this.storage.get('settlement') || null);
    if(op==='/settlement/register') {
      const entry=await req.json();
      const accepted=await this.storage.transaction(async tx=>{
        const registered=await tx.get('settlement');
        if(registered)return registered.deploymentTx===entry.deploymentTx;
        await tx.put('settlement',entry);
        return true;
      });
      return accepted?json(entry):json({error:'already_registered'},409);
    }
    if(op==='/put') {
      const data=await req.json();
      await this.storage.put('record',data);
      await this.storage.setAlarm(data.expiry);
      return json(true);
    }
    if(op==='/clear'){ await this.storage.delete('record');return json(true); }
    const value=op==='/take' ? await this.storage.transaction(async tx=>{
      const item=await tx.get('record');await tx.delete('record');return item;
    }) : await this.storage.get('record');
    return json(value?.expiry>Date.now()?value:null);
  }
  async alarm(){await this.storage.deleteAll();}
}

function message(p) {
  return new URL(p.origin).host+' wants you to sign in with your Ethereum account:\n'+p.address+
    '\n\nConfirm this account connection to Aegora.'+(p.oneTouchRef?' One-touch signup referrer: '+p.oneTouchRef+'. No asset transfer.':'')+'\n\nURI: '+p.origin+'\nVersion: 1\nChain ID: '+p.chainId+
    '\nNonce: '+p.nonce+'\nIssued At: '+new Date(p.issued).toISOString()+
    '\nExpiration Time: '+new Date(p.issued+duration).toISOString();
}
async function signed(p,sig) {
  if(typeof sig!=='string'||!ethers.isHexString(sig)||sig.length>16386)return false;
  const text=message(p);
  // ERC-1271 authority must be looked up on the signed chain using a server-chosen RPC.
  try { if(ethers.verifyMessage(text,sig)===p.address)return 'owner-key'; } catch {}
  const rpc=chainRPC[p.chainId];
  if(!rpc)return false;
  const data=contractABI.encodeFunctionData('isValidSignature',[ethers.hashMessage(text),sig]);
  const resp=await fetch(rpc,{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(6000),
    body:JSON.stringify({jsonrpc:'2.0',id:1,method:'eth_call',params:[{to:p.address,data},'latest']})});
  const result=await resp.json();
  return result.result?.toLowerCase()===contractABI.encodeFunctionResult('isValidSignature',['0x1626ba7e']);
}
class SessionUnavailable extends Error {}
async function readSession(req,env) {
  const key=token(req,sessionCookie);
  if(!key)return null;
  // An unsuccessful store response is not evidence of a missing (or valid)
  // session. Preserve the cookie and distinguish an outage from a 401.
  let item;
  try{
    const response=await record(env,key,'get');
    if(!response.ok)throw Error('Session store unavailable');
    item=await response.json();
  }catch{throw new SessionUnavailable('Session verification unavailable');}
  return item?.kind==='session' && item.origin===new URL(req.url).origin ? item : null;
}
async function auth(req,env,url) {
  if(req.method!=='POST'||req.headers.get('Origin')!==url.origin||
      req.headers.get('Content-Type')?.split(';')[0]!=='application/json')return json(null,403);
  const op=url.pathname.slice('/auth/'.length);
  if(op==='status') {
    const s=await readSession(req,env);
    return s?json({address:s.address,chainId:s.chainId,expiry:s.expiry}):json(null,401);
  }
  if(op==='logout'){
    const key=token(req,sessionCookie);if(key)await record(env,key,'clear');
    const res=json(true);res.headers.append('Set-Cookie',cookie(sessionCookie,'',0));return res;
  }
  if(!['challenge','verify'].includes(op))return json(null,404);
  if(Number(req.headers.get('Content-Length'))>20000)return json(null,413);
  const raw=await req.text();if(raw.length>20000)return json(null,413);
  let body;try{body=JSON.parse(raw);}catch{return json(null,400);}
  if(op==='challenge'){
    if(!ethers.isAddress(body?.address)||typeof body.chainId!=='string'||!/^[1-9]\d{0,19}$/.test(body.chainId))return json(null,400);
    const key=random(32),issued=Date.now();
    const p={address:ethers.getAddress(body.address),chainId:body.chainId,origin:url.origin,nonce:random(16),issued};
    if(body.oneTouchRef!=null){
      if(!['677','137'].includes(p.chainId) || !ethers.isAddress(body.oneTouchRef))return json(null,400);
      p.oneTouchRef=ethers.getAddress(body.oneTouchRef);
      if([p.address,ethers.ZeroAddress].includes(p.oneTouchRef))return json(null,400);
    }
    await record(env,key,'put',{...p,kind:'challenge',expiry:issued+challengeTTL});
    const res=json(p);res.headers.append('Set-Cookie',cookie(challengeCookie,key,challengeTTL/1000));return res;
  }
  const key=token(req,challengeCookie);if(!key)return json(null,401);
  const p=await (await record(env,key,'take')).json();
  if(p?.kind!=='challenge'||p.origin!==url.origin||p.nonce!==body?.nonce)return json(null,401);
  const authority=await signed(p,body.signature);
  if(!authority)return json(null,401);
  const session=random(32),expiry=p.issued+duration;
  await record(env,session,'put',{kind:'session',origin:p.origin,address:p.address,chainId:p.chainId,...(p.oneTouchRef?{oneTouchRef:p.oneTouchRef}:{}),ownerKey:authority==='owner-key',expiry});
  const previous=token(req,sessionCookie);if(previous)await record(env,previous,'clear');
  const res=json({address:p.address,chainId:p.chainId,expiry});
  res.headers.append('Set-Cookie',cookie(sessionCookie,session,Math.floor((expiry-Date.now())/1000)));
  res.headers.append('Set-Cookie',cookie(challengeCookie,'',0));return res;
}

const publicFiles = new Set([...sharedDashboardFiles,...siteFiles].map(path=>'/'+path).concat([
  '/dashboard/pol-ilo','/dashboard/pol-ilo/','/dashboard/pol-ilo/index.html','/one-touch/','/membership/','/ilo-access/','/ilo-access/wallet.mjs','/ilo-access/login.mjs','/bot.mjs','/operator.css',
  '/settlement','/settlement/','/whitepapers/terms','/whitepapers/terms/','/rwa-launch','/rwa-launch/','/dashboard','/dashboard/','/theme.css','/beta.css','/account.css','/access.js','/language.css','/language.js',
  '/mark.svg','/wallet.svg','/aegora-hex.png','/evm/ethers.umd.min.js','/chains.js','/ilo-config.json']));
const operatorResources=new Set(['/ilo-launch/operator.css','/ilo-launch/operator.mjs','/ilo-launch/transactions.mjs',
  '/ilo-launch/artifacts.json','/operator/rwa-launch.json','/settlement/contract.json']);
const localizedAsset = /^\/l\/(ko|fr|ja|ru|zh)\/(?:tokenpocket\.js|evm\/wallet-session\.js|ilo\.mjs|sale\.mjs|usdr\.mjs)$/;
const iloPage = /^\/(?:(?:ko|fr|ja|ru|zh)(?:\/|$))?(?:ilo(?:\/|$))?(?:index\.html)?$/;
const retryCopy = {
  ko: ['BOT 회원 확인이 지연되고 있습니다', '잠시 후 이 페이지를 새로고침해 주세요.', '다시 확인'],
  en: ['BOT membership check is temporarily unavailable', 'Refresh this page in a moment to try again.', 'Try again'],
  fr: ['La vérification de votre adhésion sur BOT est momentanément indisponible', 'Actualisez cette page dans un instant.', 'Réessayer'],
  ja: ['BOTの会員情報を一時的に確認できません', 'しばらくしてからこのページを更新してください。', '再確認'],
  ru: ['Проверка членства в сети BOT временно недоступна', 'Обновите страницу через некоторое время.', 'Повторить'],
  zh: ['暂时无法验证 BOT 会员身份', '请稍后刷新此页面重试。', '重新验证']
};
const sessionRetryTitles = {
  ko: '지갑 인증 상태를 일시적으로 확인할 수 없습니다',
  en: 'Wallet session verification is temporarily unavailable',
  fr: 'La vérification de votre session de portefeuille est momentanément indisponible',
  ja: 'ウォレットの認証状態を一時的に確認できません',
  ru: 'Проверка сеанса кошелька временно недоступна',
  zh: '暂时无法验证钱包会话'
};
// Only retry temporary failures of the read-only gate. A negative result
// or a different session must never become a successful retry.
class EntryTimeout extends Error {}
async function dashboardMember(req,env,polIlo){
  const deadline=Date.now()+15000;
  let timer;
  async function check(){
    const session=await readSession(req,env);
    if(!session || (polIlo && session.chainId!=='137'))return null;
    for(let attempt=0;attempt<2;attempt++){
      try{
        if(!await admitted(env,session))return null;
        if(Date.now()>=deadline)throw new EntryTimeout();
        if(session.expiry<=Date.now())return null;
        return session;
      }catch(error){
        if(attempt || error instanceof SessionUnavailable || Date.now()+500>=deadline)throw error;
        await new Promise(resolve=>setTimeout(resolve,500));
        if(Date.now()>=deadline || req.signal.aborted)throw error;
        const current=await readSession(req,env);
        if(!current || current.address!==session.address || current.chainId!==session.chainId ||
           current.expiry!==session.expiry || current.ownerKey!==session.ownerKey)return null;
      }
    }
  }
  try{
    return await Promise.race([check(),new Promise((_,reject)=>{
      timer=setTimeout(()=>reject(new EntryTimeout()),15000);
    })]);
  }finally{clearTimeout(timer);}
}
function verificationUnavailable(req, url, sessionFailure) {
  const html = req.headers.get('Accept')?.includes('text/html');
  const headers = {...noStore, Vary:'Cookie, Accept',
    'Content-Type':html ? 'text/html; charset=utf-8' : 'application/json'};
  const options = {status:503, headers};
  if (req.method === 'HEAD') return new Response(null, options);
  if (!html) return Response.json({error:sessionFailure?'session_verification_unavailable':'membership_verification_unavailable'}, options);
  const prefix = url.pathname.split('/')[1];
  const requested = Object.hasOwn(retryCopy, prefix) ? prefix : url.searchParams.get('lang');
  const lang = Object.hasOwn(retryCopy, requested) ? requested : 'ko';
  if(!sessionFailure && url.pathname.startsWith('/dashboard') && lang==='ko'){
    return new Response(`<!doctype html><html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>접속이 실패했습니다 · Aegora</title></head>
<body><main><h1>접속이 실패했습니다</h1><p role="status">지갑 인증 또는 회원 상태를 확인하지 못했습니다.</p>
<button type="button" onclick="location.replace(location.href)">재시도</button></main></body></html>`,options);
  }
  const [membershipTitle, hint, retry] = retryCopy[lang];
  const dashboard=url.pathname.startsWith('/dashboard');
  const title = sessionFailure ? sessionRetryTitles[lang] : dashboard?membershipTitle.replace(/BOT ?/,''):membershipTitle;
  return new Response(`<!doctype html><html lang="${lang}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · Aegora</title></head>
<body><main><h1>${title}</h1><p>${dashboard?retry:hint}</p>
<button type="button" hidden>${retry}</button></main>
<script>const button=document.querySelector('button');button.onclick=()=>location.reload();button.hidden=false;</script>
</body></html>`, options);
}
function memberDocument(html,session,url){
  const labels={
    ko:['지갑 연결을 확인하고 있습니다.','지갑 다시 연결'],
    fr:['Vérification du portefeuille…','Reconnecter le portefeuille'],
    ja:['ウォレットの接続を確認しています。','ウォレットを再接続'],
    ru:['Проверяем подключение кошелька…','Подключить кошелёк снова'],
    zh:['正在确认钱包连接…','重新连接钱包']
  };
  const language=url.pathname.split('/')[1];
  const code=Object.hasOwn(labels,language)?language:url.searchParams.get('lang');
  const [waiting,reconnect]=Object.hasOwn(labels,code)?labels[code]:labels.ko;
  const next=encodeURIComponent(url.pathname+url.search);
  const chainHint=['677','137'].includes(session.chainId) && !['chain','asset','ref','recommId','sig'].some(name=>url.searchParams.has(name))
    ?'&amp;chain='+session.chainId:'';
  const prompt='<section id="member-connection"><p role="status">'+waiting+'</p><a href="/membership/?next='+next+chainHint+'">'+reconnect+'</a></section>';
  return html.replace(/<html\b/i,'<html data-access data-member data-account="'+session.address+'" data-chain="'+session.chainId+'" data-expires="'+session.expiry+'"')
    .replace(/<body\b[^>]*>/i,match=>match+prompt+'<div id="member-content" hidden inert>')
    .replace(/<\/body>/i,'</div></body>');
}
async function route(req,env) {
  const url=new URL(req.url),path=url.pathname;
  if(path==='/admin' || path.startsWith('/admin/') || path.startsWith('/api/admin/'))
    return adminRoute(req,env,readSession);
  if(['/membership','/membership/','/membership/index.html'].includes(path) && url.searchParams.get('setup')==='1')
    return new Response(null,{status:303,headers:{...noStore,Location:'/admin/?chain=137'}});
  if(['/api/polygon/ilo-review','/api/polygon/status','/api/polygon/plan','/api/polygon/estimate','/api/polygon/register'].includes(path))
    return launchRoute(req,env,readSession);
  if(path==='/api/polygon/ilo-finalized'){
    if(req.method!=='POST' || req.headers.get('Origin')!==url.origin || url.search)return json(null,403);
    // Workers may represent an empty POST as a non-null stream. Reject any actual bytes.
    if(req.body){
      const reader=req.body.getReader();
      try{
        for(;;){
          const {done,value}=await reader.read();
          if(done)break;
          if(value.byteLength){void reader.cancel().catch(()=>{});return json(null,403);}
        }
      }catch{return json(null,403);}
      finally{reader.releaseLock();}
    }
    try{
      if(!await dashboardMember(req,env,true))return json(null,401);
    }catch{return json({stage:'membership'},503);}
    try{return json(await commonFinalized());}
    catch(error){
      const code=error?.diagnostic;
      const safe=typeof code==='string' && /^(disagreement|[PD]-(head|common)-([1-5][0-9]{2}|transport|timeout|upstream|rate_limit|rpc_response|network|block_response|freshness|unexpected))$/.test(code);
      return json({stage:'nodes',diagnostic:safe?code:'unknown'},503);
    }
  }
  if(path==='/api/macro-index')return macroIndex(req);
  if(path==='/api/one-touch')return oneTouchRoute(req,env,readSession);
  if(path==='/one-touch')return new Response(null,{status:303,headers:{...noStore,Location:'/one-touch/'+url.search}});
  if(path==='/membership')return new Response(null,{status:303,headers:{...noStore,Location:'/membership/'+url.search}});
  if (path.startsWith('/api/membership-gas/'))return gasRoute(req,env,readSession);
  if (path.startsWith('/api/referrals/'))return referralsRoute(req,env,readSession,hasStake);
  if (path==='/api/operating-settlement/status'||path==='/api/operating-settlement/register') return settlementRoute(req,env,readSession);
  if (path==='/api/ai/status' || path==='/api/ai/ask' || path==='/api/ai/payment') return aiRoute(req,env,readSession);
  if (/^\/auth\/(challenge|verify|status|logout)$/.test(path)) return auth(req,env,url);
  const operatorPage=['/ilo-launch','/ilo-launch/','/ilo-launch/index','/ilo-launch/index.html'].includes(path);
  if(operatorPage || operatorResources.has(path)){
    if(!['GET','HEAD'].includes(req.method))return json(null,405);
    const session=await readSession(req,env);
    if(session?.address!==operator || session.chainId!==String(chainId)){
      if(operatorPage)return new Response(null,{status:303,headers:{...noStore,Location:'/ilo-access/'}});
      return json(null,403);
    }
    const target=operatorPage ? new URL('/ilo-launch/',url) : url;
    const asset=await env.ASSETS.fetch(new Request(target,req));
    const result=new Response(req.method==='HEAD'?null:asset.body,asset);
    for(const [name,value] of Object.entries(noStore))result.headers.set(name,value);
    if(path.endsWith('.json'))result.headers.set('Content-Type','application/json');
    return result;
  }
  if (!iloPage.test(path) && !publicFiles.has(path) && !localizedAsset.test(path)) return json(null,404);
  if (!['GET','HEAD'].includes(req.method)) return json(null,405);
  if((path==='/' || path==='/index.html') && ['ref','recommId','sig'].some(key=>url.searchParams.has(key))){
    return new Response(null,{status:303,headers:{...noStore,Location:'/membership/'+url.search}});
  }
  const landing=path.match(/^\/(ko|fr|ja|ru|zh)(?:\/(?:index\.html)?)?$/);
  if(landing){
    const locale=landing[1];
    if(url.searchParams.has('asset')){
      return new Response(null,{status:303,headers:{...noStore,Location:'/'+locale+'/ilo/'+url.search}});
    }
    const entry=new URL('/',url);
    entry.search=url.search;
    entry.searchParams.set('lang',locale);
    return new Response(null,{status:303,headers:{...noStore,Location:entry.pathname+entry.search}});
  }
  // Bookmarks retain the original membership gate, never payment parameters.
  const polIlo=/^\/dashboard\/pol-ilo(?:\/(?:index\.html)?)?$/.test(path);
  const languages=url.searchParams.getAll('lang');
  const lang=languages.length===1 && ['ko','zh','ja','fr','ru'].includes(languages[0])?languages[0]:null;
  const oneTouch='/dashboard/?chain=137'+(lang?'&lang='+lang:'')+'#one-touch';
  const memberPage=polIlo || (iloPage.test(path) && !['/','/index.html'].includes(path)) ||
    /^\/(dashboard|settlement|rwa-launch)(?:\/|\/index\.html)?$/.test(path);
  if(memberPage){
    let session;
    try{
      const dashboard=path.startsWith('/dashboard') && req.method==='GET';
      session=dashboard?await dashboardMember(req,env,polIlo):await readSession(req,env);
      const allowed=dashboard?!!session:(!polIlo || session?.chainId==='137') && await admitted(env,session);
      if(!allowed){
        const gate=new URL('/membership/',url);
        gate.searchParams.set('next',polIlo?oneTouch:url.pathname+url.search);
        if(polIlo && lang)gate.searchParams.set('lang',lang);
        if(polIlo)gate.searchParams.set('chain','137');
        if(!polIlo)for(const name of ['ref','recommId','sig'])for(const value of url.searchParams.getAll(name))gate.searchParams.append(name,value);
        return new Response(null,{status:303,headers:{...noStore,Location:gate.pathname+gate.search}});
      }
    }catch(error){return verificationUnavailable(req,url,error instanceof SessionUnavailable);}
    if(polIlo)return new Response(null,{status:303,headers:{...noStore,Location:oneTouch}});
    const asset=await env.ASSETS.fetch(req);
    const headers=new Headers(asset.headers);
    for(const [key,value] of Object.entries(noStore))headers.set(key,value);
    headers.delete('Content-Length');headers.delete('Content-Encoding');headers.delete('ETag');
    if(req.method==='HEAD' || !asset.ok)return new Response(req.method==='HEAD'?null:asset.body,{status:asset.status,headers});
    return new Response(memberDocument(await asset.text(),session,url),{headers});
  }
  const response = await env.ASSETS.fetch(req);
  const result = new Response(response.body,response);
  result.headers.set('X-Content-Type-Options','nosniff');
  // A versioned, signed artifact. Keep other asset and wallet routes unchanged.
  if (result.ok && ['/downloads/aegora-ai-beta-v0.1.0.apk','/downloads/aegora-ai-beta-v0.2.1.apk','/downloads/aegora-ai-beta-v0.2.3.apk'].includes(path)) {
    result.headers.set('Content-Type','application/vnd.android.package-archive');
    result.headers.set('Content-Disposition','attachment; filename="'+path.slice('/downloads/'.length)+'"');
    result.headers.set('Cache-Control','public, max-age=3600');
  }
  if (path.startsWith('/one-touch/') || path.startsWith('/ilo-access/') || path.startsWith('/membership/') || iloPage.test(path) || path === '/dashboard' || path === '/dashboard/' || path === '/dashboard/index.html' || path === '/ilo-config.json') result.headers.set('Cache-Control','no-store');
  return result;
}
export default {async fetch(req,env) {
  try{return await route(req,env);}
  catch(error){
    // All other consumers of the shared session reader fail closed, rather
    // than reporting missing authorization or leaking an unhandled exception.
    if(!(error instanceof SessionUnavailable))throw error;
    if(req.method==='HEAD')return new Response(null,{status:503,headers:{...noStore,'Content-Type':'application/json'}});
    return json({error:'session_verification_unavailable'},503);
  }
}};
