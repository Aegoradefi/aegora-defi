import ethers from '../public/evm/ethers.umd.min.js';

const developer = '0x585f1cb1b07e76cb012fe36e9f75c96467005aac';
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
  constructor(ctx){ this.storage=ctx.storage; }
  async fetch(req) {
    const op=new URL(req.url).pathname;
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
    '\n\nConfirm this account connection to Aegora.\n\nURI: '+p.origin+'\nVersion: 1\nChain ID: '+p.chainId+
    '\nNonce: '+p.nonce+'\nIssued At: '+new Date(p.issued).toISOString()+
    '\nExpiration Time: '+new Date(p.issued+duration).toISOString();
}
async function signed(p,sig) {
  if(typeof sig!=='string'||!ethers.isHexString(sig)||sig.length>16386)return false;
  const text=message(p);
  // ERC-1271 authority must be looked up on the signed chain using a server-chosen RPC.
  try { if(ethers.verifyMessage(text,sig)===p.address)return true; } catch {}
  const rpc=chainRPC[p.chainId];
  if(!rpc)return false;
  const data=contractABI.encodeFunctionData('isValidSignature',[ethers.hashMessage(text),sig]);
  const resp=await fetch(rpc,{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(6000),
    body:JSON.stringify({jsonrpc:'2.0',id:1,method:'eth_call',params:[{to:p.address,data},'latest']})});
  const result=await resp.json();
  return result.result?.toLowerCase()===contractABI.encodeFunctionResult('isValidSignature',['0x1626ba7e']);
}
async function readSession(req,env) {
  const key=token(req,sessionCookie);
  if(!key)return null;
  const item=await (await record(env,key,'get')).json();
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
    await record(env,key,'put',{...p,kind:'challenge',expiry:issued+challengeTTL});
    const res=json(p);res.headers.append('Set-Cookie',cookie(challengeCookie,key,challengeTTL/1000));return res;
  }
  const key=token(req,challengeCookie);if(!key)return json(null,401);
  const p=await (await record(env,key,'take')).json();
  if(p?.kind!=='challenge'||p.origin!==url.origin||p.nonce!==body?.nonce||!await signed(p,body.signature))return json(null,401);
  const session=random(32),expiry=p.issued+duration;
  await record(env,session,'put',{kind:'session',origin:p.origin,address:p.address,chainId:p.chainId,expiry});
  const previous=token(req,sessionCookie);if(previous)await record(env,previous,'clear');
  const res=json({address:p.address,chainId:p.chainId,expiry});
  res.headers.append('Set-Cookie',cookie(sessionCookie,session,Math.floor((expiry-Date.now())/1000)));
  res.headers.append('Set-Cookie',cookie(challengeCookie,'',0));return res;
}

const publicFiles=new Set(['/theme.css','/account.css','/language.css','/access.css','/access.js','/language.js',
  '/mark.svg','/wallet.svg','/aegora-hex.png','/evm/ethers.umd.min.js','/chains.js']);
function publicFile(path) {
  return publicFiles.has(path)||/^\/l\/(ko|fr|ja|ru|zh)\/(tokenpocket\.js|evm\/wallet-session\.js)$/.test(path);
}
function devPath(path){
  return /(?:^|\/)(?:operator|developer|scenarios|lab|contract|regression|bot-test|console|bottest)(?:[./]|$)/i.test(path);
}
function privateResponse(response) {
  const res=new Response(response.body,response);
  for(const [k,v] of Object.entries(noStore))res.headers.set(k,v);
  res.headers.delete('ETag');res.headers.delete('Last-Modified');return res;
}
export default {async fetch(req,env) {
  const url=new URL(req.url),path=url.pathname;
  if(path.includes('%')||path.includes('//')||path.includes('\\'))return json(null,404);
  if(path.startsWith('/auth/'))return auth(req,env,url);
  if(!['GET','HEAD'].includes(req.method))return json(null,405);
  if(/^\/(?:ko\/|zh\/|ja\/|fr\/|ru\/)?core\/?$/.test(path)) {
    if(!path.endsWith('/')) { url.pathname += '/'; return Response.redirect(url.href,302); }
    return env.ASSETS.fetch(req);
  }
  if(path==='/core/core.css' || /^\/l\/(ko|zh|ja|fr|ru)\/core\/(guide|invite)\.mjs$/.test(path)) return env.ASSETS.fetch(req);
  if(publicFile(path))return env.ASSETS.fetch(req);
  const locale=path.match(/^\/(ko|zh|ja|fr|ru)(?:\/|$)/)?.[1]||'ko';
  const session=await readSession(req,env);
  if(!session){
    if(/\.(?!html?$)[a-z0-9]+$/i.test(path))return json(null,401);
    // Serve the login document at the requested URL to preserve deep links and fragments.
    const gate=await env.ASSETS.fetch(new Request(new URL('/'+locale+'/signin/',url),{method:req.method}));
    return privateResponse(gate);
  }
  if(/^\/(?:ko|zh|ja|fr|ru)\/signin\/?$/.test(path))
    return privateResponse(await env.ASSETS.fetch(new Request(new URL('/'+locale+'/signin/',url),{method:req.method})));
  const dev=session.address.toLowerCase()===developer;
  if(!dev&&devPath(path)){
    if(req.headers.get('Accept')?.includes('text/html')&&!/\.(?:m?js|css|json)$/i.test(path))
      return Response.redirect(url.origin+'/'+locale+'/dashboard/#dashboard',302);
    return json(null,403);
  }
  const resp=await env.ASSETS.fetch(new Request(url,{method:req.method}));
  if(!resp.headers.get('Content-Type')?.startsWith('text/html'))return privateResponse(resp);
  const rewrite=new HTMLRewriter().on('html',{element(el){
    el.setAttribute('data-access',dev?'developer':'member');el.setAttribute('data-account',session.address);
    el.setAttribute('data-chain',session.chainId);el.setAttribute('data-expires',String(session.expiry));
  }}).on('body',{element(el){el.setAttribute('hidden','');el.setAttribute('inert','');}});
  if(!dev)rewrite.on('[data-developer]',{element(el){el.remove();}});
  return privateResponse(rewrite.transform(resp));
}};
