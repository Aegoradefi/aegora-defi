import ethers from '../public/evm/ethers.umd.min.js';
import stakePolicy from '../closed-beta/referral-policy.json' with {type:'json'};
import {estimateJoin, registry as botRegistry} from '../contracts/operator/membership-gas.mjs';
import {rpc,finalized} from './operating-settlement.mjs';

export const rootReferrer='0xfba46849FF30982b7cF1747780f4B13669f122Cb';
const bot={chainId:677,registry:botRegistry};
const polygonRpc=(method,params)=>rpc(method,params,'https://polygon-bor-rpc.publicnode.com');
const existingMembersBlock='0x1f4568d';
const abi=new ethers.Interface([
  'function members(address) view returns(uint256 level,address referrer)',
  'function rootReferrer() view returns(address)',
  'function validInvite(address,bytes) view returns(bool)'
]);
const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}});
const signatureOk=s=>typeof s==='string' && /^0x(?:[0-9a-f]{2}){1,8192}$/i.test(s);

function polygon(env,query){
  if(!env.POLYGON_MEMBERSHIP)return null;
  const registry=ethers.getAddress(env.POLYGON_MEMBERSHIP);
  if(registry===ethers.ZeroAddress)throw Error('Invalid Polygon membership registry');
  return {chainId:137,registry,query};
}

function entry(env,address,network,kind='invite',signature){
  const id=env.WALLET_ACCESS.idFromName('ilo-referral:'+kind+':'+network.chainId+':'+network.registry+':'+address);
  return env.WALLET_ACCESS.get(id).fetch('https://internal/referrals/invite',{
    method:signature?'POST':'GET',body:signature?JSON.stringify(signature):undefined
  }).then(r=>{if(!r.ok)throw Error('store');return r.json();});
}

// Gas sponsorship orders always refer to the BOT registry.
export async function enrollmentInvite(env,ref,kind,network=bot) {
  if (!ethers.isAddress(ref) || !['default','issued'].includes(kind)) return null;
  const who=ethers.getAddress(ref);
  if (kind==='default' && who!==rootReferrer) return null;
  return entry(env,who,network,kind==='default'?'default':'invite');
}

async function read(network,block,method,args){
  const data=abi.encodeFunctionData(method,args);
  return abi.decodeFunctionResult(method,await network.query('eth_call',[{to:network.registry,data},block.number]));
}

async function checkedBlock(network){
  const block=await finalized(network.query,BigInt(network.chainId));
  if(network.chainId===137){
    const [root]=await read(network,block,'rootReferrer',[]);
    if(root!==rootReferrer)throw Error('Unexpected Polygon registry');
  }
  return block;
}

async function member(env,address,network,block){
  const [level,parent]=await read(network,block,'members',[address]);
  if(!level)return false;
  if(address===rootReferrer)return level===1n && parent===ethers.ZeroAddress;
  if(await entry(env,parent,network) || (parent===rootReferrer && await entry(env,parent,network,'default')))return true;
  // Only the original BOT registry has registrations from before the invitation policy.
  if(network.chainId!==677 || BigInt(block.number)<BigInt(existingMembersBlock))return false;
  const [priorLevel,priorParent]=await read(network,{number:existingMembersBlock},'members',[address]);
  return priorLevel>0n && priorParent===parent;
}

async function membership(env,session,query,polQuery){
  const primary=session.chainId==='137'?polygon(env,polQuery):{...bot,query};
  const owner=session.ownerKey===true;
  const localSession=primary && String(primary.chainId)===session.chainId;
  let block, failure;
  if(primary && (owner || localSession)){
    try{
      block=await checkedBlock(primary);
      if(await member(env,session.address,primary,block))return {joined:true,primary,block,local:localSession};
    }catch(error){failure=error;}
  }
  // An ERC-1271 contract at the same address on another chain has a different authority.
  if(owner && ['677','137'].includes(session.chainId)){
    const other=session.chainId==='137'?{...bot,query}:polygon(env,polQuery);
    if(other && await member(env,session.address,other,await checkedBlock(other)))
      return {joined:true,primary,local:false};
  }
  if(failure)throw failure;
  return {joined:false,primary,local:false};
}

export async function admitted(env,session,query=rpc,polQuery=polygonRpc){
  if(!session || !ethers.isAddress(session.address))return false;
  return (await membership(env,session,query,polQuery)).joined;
}

export async function referralsRoute(req,env,readSession,eligibility,query=rpc,polQuery=polygonRpc){
  const url=new URL(req.url);
  const route=url.pathname.slice('/api/referrals/'.length);
  try{
    if(route==='resolve' && req.method==='GET'){
      const chain=url.searchParams.get('chain')??'677';
      if(!['137','677'].includes(chain) || url.searchParams.getAll('chain').length>1)return reply({error:'wrong_network'},400);
      const network=chain==='137'?polygon(env,polQuery):bot;
      if(!network)return reply({error:'polygon_unconfigured'},409);
      const refs=url.searchParams.getAll('ref');
      if(refs.length>1 || (refs.length===1 && (!ethers.isAddress(refs[0]) || ethers.getAddress(refs[0])===ethers.ZeroAddress)))return reply({error:'invalid_ref'},400);
      const ref=refs.length?ethers.getAddress(refs[0]):rootReferrer;
      const signature=await enrollmentInvite(env,ref,refs.length?'issued':'default',network);
      if(!signature)return reply({ref,error:refs.length?'unissued':'root_setup'},409);
      return reply({ref,registry:network.registry,signature,chainId:network.chainId});
    }
    if(req.method!=='POST' || req.headers.get('Origin')!==url.origin ||
       req.headers.get('Content-Type')?.split(';')[0]!=='application/json')return reply(null,403);
    const session=await readSession(req,env);
    if(!session)return reply(null,401);
    const who=session.address;
    if(route==='join-cost'){
      if(!['677','137'].includes(session.chainId))return reply({error:'wrong_network'},403);
      const network=session.chainId==='137'?polygon(env,polQuery):{...bot,query};
      if(!network)return reply({error:'polygon_unconfigured'},409);
      const raw=await req.text();
      if(raw.length>256)return reply(null,413);
      let input;
      try{input=JSON.parse(raw);}catch{return reply({error:'invalid_ref'},400);}
      const {ref,kind}=input||{};
      // Existing BOT clients omit the network fields. Polygon always supplies both.
      if(network.chainId===137 || input?.chainId!=null || input?.registry!=null){
        if(input?.chainId!==network.chainId || input?.registry!==network.registry)return reply({error:'wrong_network'},409);
      }
      const signature=await enrollmentInvite(env,ref,kind,network);
      if(!signature || ethers.getAddress(ref)===who)return reply({error:'invalid_ref'},409);
      if(network.chainId===137)await checkedBlock(network);
      const [estimate,balance]=await Promise.all([
        estimateJoin({send:network.query},{payer:who,referrer:ref},signature,{chainId:network.chainId,registryAddress:network.registry}),
        network.query('eth_getBalance',[who,'pending'])
      ]);
      return reply({gas:ethers.toQuantity(estimate.gas),gasPrice:ethers.toQuantity(estimate.gasPrice),balance:ethers.toQuantity(balance)});
    }
    const {joined,primary,local,block}=await membership(env,session,query,polQuery);
    // The canonical staking position is on BOT. A Polygon login needs an owner-key proof to use it.
    async function eligible(){
      if(!local)return false;
      if(primary.chainId===677)return eligibility(who,block,query);
      if(!session.ownerKey || !stakePolicy.sagrStaking)return false;
      return eligibility(who,await finalized(query),query);
    }
    if(route==='status'){
      const canIssue=await eligible();
      const issued=local && !!await entry(env,who,primary);
      return reply({address:who,chainId:session.chainId,joined,registry:primary?.registry??null,root:rootReferrer,
        canIssue,issued,stakeConfigured:Boolean(stakePolicy.sagrStaking),
        needsDefault:who===rootReferrer && local && !await entry(env,who,primary,'default')});
    }
    const bootstrap=route==='default';
    if(route!=='issue' && !bootstrap)return reply(null,404);
    if(!local || (bootstrap && who!==rootReferrer))return reply(null,403);
    const body=await req.text();
    if(body.length>17000)return reply(null,413);
    let signature;try{signature=JSON.parse(body).signature;}catch{return reply(null,400);}
    if(!signatureOk(signature))return reply(null,400);
    if(!bootstrap && !await eligible())return reply({error:'lock_required'},403);
    const [valid]=await read(primary,block,'validInvite',[who,signature]);
    if(!valid)return reply({error:'invalid_signature'},403);
    const issued=await entry(env,who,primary,bootstrap?'default':'invite',signature);
    return reply({ref:who,registry:primary.registry,signature:issued});
  }catch(error){
    if(error?.code==='ineligible_invite')return reply({error:'ineligible_invite'},409);
    return reply({error:'verification_unavailable'},503);
  }
}
