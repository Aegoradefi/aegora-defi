import ethers from '../public/evm/ethers.umd.min.js';
import config from '../closed-beta/ilo-config.json' with {type:'json'};
import {operator} from '../closed-beta/bot.mjs';
import {registry} from '../contracts/operator/membership-gas.mjs';
import {rpc,finalized} from './operating-settlement.mjs';
import {deployment,polygonRPC,checkContract,rootReferrer} from './polygon-launch.mjs';
import {joinReceipts} from './join-receipts.mjs';
import {enrollmentInvite} from './referrals.mjs';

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
// Keep the whole overview below the console's 30s timeout, even on failover.
// Each read is independent. In particular a missing record (null) is distinct
// from an unreachable store (undefined), and a real zero balance stays "0".
async function optional(read,ms=6000){
  let timer;
  try{
    return await Promise.race([read,new Promise(resolve=>{timer=setTimeout(resolve,ms);})]);
  }catch{return undefined;}
  finally{clearTimeout(timer);}
}
const backupPolygon=(method,params)=>rpc(method,params,'https://polygon.drpc.org');
async function polygonSnapshot(query,address){
  const block=await optional(finalized(query,137n));
  if(!block)return null;
  const [gas,verified]=await Promise.all([
    optional(balance(query,block.number)),
    address?optional(checkContract('membership',address,block.number,query)):undefined
  ]);
  return {gas:gas??null,block:block.number,verified};
}
async function polygonState(env,query,backup){
  const record=await optional(deployment(env),1500);
  const address=ethers.isAddress(record?.address)?ethers.getAddress(record.address):null;
  const valid=address!==null && address!==ethers.ZeroAddress;
  let state=await polygonSnapshot(query,valid?address:null);
  let mismatch=state?.verified===false;
  if(backup && (state?.gas==null || (valid && state.verified===undefined))){
    // Repeat the entire chain check. Never mix a gas reading from one block
    // with a registry verification from another or mask a contract mismatch.
    const other=await polygonSnapshot(backup,valid?address:null);
    mismatch ||= other?.verified===false;
    if(!state || (other?.gas!=null && (state.gas==null || other.verified===true)))state=other;
  }
  if(!state)return null;
  const result={gas:state.gas,block:state.block};
  if(mismatch)return {...result,stage:'mismatch'};
  if(record===null)return {...result,stage:'unconfigured'};
  if(!state.verified)return {...result,stage:'registry_error'};
  const signed=await optional(enrollmentInvite(env,rootReferrer,'default',{chainId:137,registry:address}),1500);
  return {...result,registry:address,stage:signed===undefined?'invite_error':signed?'ready':'root_setup'};
}
// Only fixed contracts and the designated signer can be queried. No user-controlled RPC targets.
export async function overview(env,bot=rpc,pol=polygonRPC,backup=pol===polygonRPC?backupPolygon:null){
  const [botStateNow,polStateNow]=await Promise.all([
    optional(botState(bot),24000).then(value=>value??null),polygonState(env,pol,backup).catch(()=>null)
  ]);
  return {bot:botStateNow,polygon:polStateNow};
}
export async function adminRoute(req,env,readSession){
  const url=new URL(req.url),path=url.pathname,doc=pages.has(path);
  if(!doc && !assets.has(path) && path!=='/api/admin/overview' && path!=='/api/admin/joins')return json(null,404);
  if(!['GET','HEAD'].includes(req.method))return json(null,405);
  const session=await readSession(req,env);
  const requested=url.searchParams.get('chain');
  const target=['137','677'].includes(requested)?requested:null;
  // POL needs an owner-key proof. BOT keeps its existing designated-signer policy.
  const authorized=session?.address===operator && (session.chainId==='677' || (session.chainId==='137' && session.ownerKey===true));
  if(!authorized || (doc && target && session.chainId!==target))
    return doc?redirect('/ilo-access/'+(target?'?chain='+target:'')):json(null,403);
  if(path.startsWith('/admin/polygon-') && session.chainId!=='137')return json(null,403);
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
