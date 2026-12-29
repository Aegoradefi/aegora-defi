import ethers from '../public/evm/ethers.umd.min.js';
import config from '../closed-beta/ilo-config.json' with {type:'json'};
import {operator} from '../closed-beta/bot.mjs';
import {registry} from '../contracts/operator/membership-gas.mjs';
import {rpc,finalized} from './operating-settlement.mjs';
import {deployment,polygonRPC,checkContract,rootReferrer} from './polygon-launch.mjs';
import {joinReceipts} from './join-receipts.mjs';
import {enrollmentInvite} from './referrals.mjs';
import {adminPlan,reviewV2} from '../site/admin/polygon-v2-review.mjs';

const noCache={'Cache-Control':'private, no-store',Vary:'Cookie','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY'};
const redirect=path=>new Response(null,{status:303,headers:{...noCache,Location:path}});
const json=(data,status=200)=>Response.json(data,{status,headers:noCache});
const assets=new Set(['/admin/console.mjs','/admin/console.css','/admin/polygon-setup.mjs','/admin/polygon-ilo.mjs','/admin/polygon-v2.mjs','/admin/polygon-v2-review.mjs','/admin/polygon-v2-plan.mjs','/admin/gas-admin.mjs']);
const pages=new Set(['/admin','/admin/','/admin/index','/admin/index.html']);
const readAbi=new ethers.Interface(['function gsAGR() view returns(address)','function settlement() view returns(address)',
  'function sale() view returns(address)','function totalRaised() view returns(uint256)']);
async function balance(query,number) {
  const raw=await query('eth_getBalance',[operator,number]);
  if(!/^0x[0-9a-f]+$/i.test(raw))throw Error('Invalid balance');
  return BigInt(raw).toString();
}
async function botState(query){
  const {sale,gsAGR}=config['bot-usdt'];
  const block=await finalized(query);
  const result={block:block.number,registry,sale,gsAGR};
  async function read(to,method){
    const data=readAbi.encodeFunctionData(method,[]);
    return readAbi.decodeFunctionResult(method,await query('eth_call',[{to,data},block.number]))[0];
  }
  const [gas,code,info]=await Promise.all([
    balance(query,block.number).catch(()=>null),
    query('eth_getCode',[registry,block.number]).catch(()=>null),
    (async()=>{
      if(!sale || !gsAGR)return null;
      const [receipt,settlement,raised]=await Promise.all([read(sale,'gsAGR'),read(sale,'settlement'),read(sale,'totalRaised')]);
      if(receipt!==gsAGR || await read(settlement,'sale')!==sale)return null;
      return {settlement,raised:raised.toString()};
    })().catch(()=>null)
  ]);
  return {...result,gas,memberVerified:!!code && code!=='0x',info};
}
async function polygonState(env,query){
  const [record,block]=await Promise.all([deployment(env),finalized(query,137n)]);
  const gas=await balance(query,block.number).catch(()=>null);
  if(!record)return {gas,block:block.number,stage:'unconfigured'};
  const address=ethers.getAddress(record.address);
  if(!await checkContract('membership',address,block.number,query))throw Error('Registry mismatch');
  const signed=await enrollmentInvite(env,rootReferrer,'default',{chainId:137,registry:address});
  return {gas,block:block.number,registry:address,stage:signed?'ready':'root_setup'};
}
// Only fixed contracts and the designated signer can be queried. No user-controlled RPC targets.
export async function overview(env,bot=rpc,pol=polygonRPC){
  const [botStateNow,polStateNow]=await Promise.all([botState(bot).catch(()=>null),polygonState(env,pol).catch(()=>null)]);
  return {bot:botStateNow,polygon:polStateNow};
}
// Diagnostic only. The server's pending view cannot stand in for the
// operator wallet's own nonce checks. Never return a signable transaction.
const estimateReads=new Set(['eth_chainId','eth_getTransactionCount','eth_getBlockByNumber',
  'eth_getCode','eth_estimateGas','eth_gasPrice','eth_getBalance']);
async function estimateV2(session){
  if(adminPlan?.mode!=='custody-only' || adminPlan.action!=='deploy')return json({error:'unavailable'},503);
  const provider={async request({method,params}){
    if(method==='eth_accounts')return [session.address];
    if(!estimateReads.has(method))throw Error('Unsupported estimate request');
    return polygonRPC(method,params);
  }};
  let stage;
  try{
    const {sale,hash,gasWei}=await reviewV2(ethers,provider,adminPlan,undefined,next=>{stage=next;});
    const checkedAt=Date.now();
    if(checkedAt>=session.expiry)return json(null,403);
    return json({chainId:137,operator,sale,nonce:adminPlan.nonce,hash,gasWei:gasWei.toString(),checkedAt});
  }catch{
    return stage==='nonce'?json({error:'nonce'},409):json({error:'unavailable'},503);
  }
}
export async function adminRoute(req,env,readSession){
  const url=new URL(req.url),path=url.pathname,doc=pages.has(path);
  const estimate=path==='/api/admin/v2-estimate';
  if(!doc && !assets.has(path) && path!=='/api/admin/overview' && path!=='/api/admin/joins' && !estimate)return json(null,404);
  if(!['GET','HEAD'].includes(req.method))return json(null,405);
  const session=await readSession(req,env);
  const requested=url.searchParams.get('chain');
  const target=['137','677'].includes(requested)?requested:null;
  // POL needs an owner-key proof. BOT keeps its existing designated-signer policy.
  const authorized=session?.address===operator && (session.chainId==='677' || (session.chainId==='137' && session.ownerKey===true));
  if(!authorized || (doc && target && session.chainId!==target))
    return doc?redirect('/ilo-access/'+(target?'?chain='+target:'')):json(null,403);
  if((path.startsWith('/admin/polygon-') || estimate) && session.chainId!=='137')return json(null,403);
  if(estimate){
    if(url.search || req.body!==null)return json(null,400);
    if(req.method==='HEAD')return new Response(null,{headers:noCache});
    return estimateV2(session);
  }
  if(path==='/api/admin/joins'){
    if(requested!==session.chainId)return json(null,403);
    if(req.method==='HEAD')return new Response(null,{headers:noCache});
    try{
      const report=await joinReceipts(env,Number(session.chainId),url.searchParams);
      return json(report,report.error?409:200);
    }catch{return json({error:'unavailable'},503);}
  }
  if(path==='/api/admin/overview')return req.method==='HEAD'?new Response(null,{headers:noCache}):json(await overview(env));
  const asset=await env.ASSETS.fetch(new Request(new URL(doc?'/admin/':path,url),req));
  const headers=new Headers(asset.headers);
  for(const [key,value] of Object.entries(noCache))headers.set(key,value);
  return new Response(req.method==='HEAD'?null:asset.body,{status:asset.status,headers});
}
