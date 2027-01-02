import ethers from '../public/evm/ethers.umd.min.js';
import {compareLineage,reserveParent} from './lineage.mjs';
import stakePolicy from '../closed-beta/referral-policy.json' with {type:'json'};
import {estimateJoin, registry as botRegistry} from '../contracts/operator/membership-gas.mjs';
import {rpc,finalized} from './operating-settlement.mjs';

import {rootReferrer,polygonRPC as polygonRpc,deployment} from './polygon-launch.mjs';
export {rootReferrer,member as verifiedMember};
const bot={chainId:677,registry:botRegistry};
const existingMembersBlock='0x1f4568d';
const abi=new ethers.Interface([
  'function members(address) view returns(uint256 level,address referrer)',
  'function rootReferrer() view returns(address)',
  'function validInvite(address,bytes) view returns(bool)'
]);
const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}});
const signatureOk=s=>typeof s==='string' && /^0x(?:[0-9a-f]{2}){1,8192}$/i.test(s);

async function polygon(env,query){
  const info=await deployment(env);
  if(!info)return null;
  const registry=ethers.getAddress(info.address);
  if(registry===ethers.ZeroAddress)throw Error('Invalid Polygon membership registry');
  return {chainId:137,registry,query};
}

function entry(env,address,network,kind='invite',signature){
  const id=env.WALLET_ACCESS.idFromName('ilo-referral:'+kind+':'+network.chainId+':'+network.registry+':'+address);
  return env.WALLET_ACCESS.get(id).fetch('https://internal/referrals/invite',{
    method:signature?'POST':'GET',body:signature?JSON.stringify(signature):undefined
  }).then(r=>{if(!r.ok)throw Error('store');return r.json();});
}

// The original BOT registry remains the default for legacy orders.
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

async function member(env,address,network,block,record){
  const [level,parent]=record ?? await read(network,block,'members',[address]);
  if(!level)return false;
  if(address===rootReferrer)return level===1n && parent===ethers.ZeroAddress;
  if(await entry(env,parent,network) || (parent===rootReferrer && await entry(env,parent,network,'default')))return true;
  // Only the original BOT registry has registrations from before the invitation policy.
  if(network.chainId!==677 || BigInt(block.number)<BigInt(existingMembersBlock))return false;
  const [priorLevel,priorParent]=await read(network,{number:existingMembersBlock},'members',[address]);
  return priorLevel>0n && priorParent===parent;
}

// Leave time for an independent BOT read inside the 15s one-touch window.
// A missing or failed BOT proof must not preempt a slower local registration.
const verifiedBot=Symbol('verified BOT membership');
async function discoverForOwner(registry,checkBot){
  let timer;
  try{
    const slow=new Promise(resolve=>{timer=setTimeout(resolve,4000);});
    const fallback=slow.then(checkBot).then(joined=>joined?verifiedBot:registry,()=>registry);
    return await Promise.race([registry,fallback]);
  }finally{clearTimeout(timer);}
}

async function membership(env,session,query,polQuery,{allowRegistryFallback=true,earlyBot=false}={}){
  const owner=session.ownerKey===true;
  let primary=null, block, failure, botProof;
  const network={...bot,query};
  // Reuse in-flight and completed reads only within this membership check.
  function checkBot(){
    botProof??=checkedBlock(network).then(at=>member(env,session.address,network,at));
    return botProof;
  }
  try{
    // Registry discovery is also a local membership read. If it fails, keep
    // the registry unknown and let a verified owner key check the other chain.
    if(session.chainId==='137'){
      const registry=polygon(env,polQuery);
      primary=owner && allowRegistryFallback && earlyBot
        ?await discoverForOwner(registry,checkBot)
        :await registry;
      if(primary===verifiedBot)return {joined:true,primary:null,local:false};
    }else primary=network;
  }catch(error){
    if(!allowRegistryFallback)throw error;
    failure=error;
  }
  const localSession=primary && String(primary.chainId)===session.chainId;
  if(primary && (owner || localSession)){
    try{
      block=await checkedBlock(primary);
      if(await member(env,session.address,primary,block))return {joined:true,primary,block,local:localSession};
    }catch(error){failure=error;}
  }
  // An ERC-1271 contract at the same address on another chain has a different authority.
  if(owner && session.chainId==='137' && await checkBot())return {joined:true,primary,local:false};
  if(owner && session.chainId==='677'){
    const other=await polygon(env,polQuery);
    if(other && await member(env,session.address,other,await checkedBlock(other)))
      return {joined:true,primary,local:false};
  }
  if(failure)throw failure;
  return {joined:false,primary,local:false};
}

export async function admitted(env,session,query=rpc,polQuery=polygonRpc,allowRegistryFallback=true){
  if(!session || !ethers.isAddress(session.address))return false;
  return (await membership(env,session,query,polQuery,{allowRegistryFallback,earlyBot:true})).joined;
}

export function admittedPolIlo(env,session){
  return session?.chainId==='137' && admitted(env,session,rpc,polygonRpc,false);
}

// Access checks stay independent: a slow peer must never lock out a local member.
// Only a session with a verified owner-key proof can link across networks.
async function inspect(env,who,target,query,polQuery,ref=null){
  const pol=target.chainId===137?target:await polygon(env,polQuery);
  if(!pol)return {state:'single'};
  const peer=target.chainId===137?{...bot,query}:pol;
  const [localBlock,peerBlock]=await Promise.all([checkedBlock(target),checkedBlock(peer)]);
  function reader(network,block){
    const cache=new Map();
    return address=>{
      if(!cache.has(address))cache.set(address,read(network,block,'members',[address]));
      return cache.get(address);
    };
  }
  const here=reader(target,localBlock),there=reader(peer,peerBlock);
  const path=await compareLineage(who,here,there,ref);
  if(path.state==='conflict')return path;
  if((path.peer && !await member(env,who,peer,peerBlock,await there(who))) ||
     (path.local && !await member(env,who,target,localBlock,await here(who))))
    return {...path,state:'unverified',ref:null};
  return {...path,polygonRegistry:pol.registry};
}

function blocked(path){
  if(path.local)return 'already_registered';
  if(path.state==='parent_missing')return 'parent_missing';
  if(path.state==='conflict' || path.state==='unverified')return 'lineage_conflict';
  return null;
}

// Check the enrollment destination, not the chain paying for gas.
export async function checkGasParent(env,who,ref,checkout,targetId=677,query=rpc,polQuery=polygonRpc){
  const target=targetId===137?await polygon(env,polQuery):{...bot,query};
  if(!target)return 'polygon_unconfigured';
  const path=await inspect(env,who,target,query,polQuery,ref);
  const error=blocked(path);
  if(error)return error;
  if(checkout && path.polygonRegistry && !await reserveParent(env,who,path.polygonRegistry,ref))return 'parent_pending';
  return null;
}

async function lineage(env,session,query,polQuery){
  if(!session.ownerKey || !['677','137'].includes(session.chainId))return reply(null,403);
  const target=session.chainId==='137'?await polygon(env,polQuery):{...bot,query};
  if(!target)return reply({error:'polygon_unconfigured'},409);
  const who=session.address;
  const {state,ref,local,peer}=await inspect(env,who,target,query,polQuery);
  const result={address:who,chainId:session.chainId,registry:target.registry,state,ref,local,peer};
  if(state!=='link')return reply(result);
  // A default invite is valid only for the actual root. No fallback to the
  // root if the original parent has not signed on the destination.
  const kind=ref===rootReferrer?'default':'issued';
  const sig=await enrollmentInvite(env,ref,kind,target);
  if(!sig)return reply({...result,state:kind==='default'?'root_setup':'invite_missing'});
  return reply({...result,kind});
}

// One shared retry budget across both networks for a POL quote. Never
// replay a contract revert, registry write, order or wallet request.
const quoteReads=new Set(['eth_chainId','eth_getBlockByNumber','eth_call','eth_estimateGas','eth_gasPrice','eth_getBalance']);
function quoteReader(signal){
  const start=Date.now();
  let retried=false;
  return (chain,send)=>async(method,params)=>{
    if(!quoteReads.has(method))throw Error('Unexpected quote method');
    for(;;){
      try{return await send(method,params);}
      catch(error){
        const http=error?.rpcHttpStatus;
        // The RPC timeout is 10s. Leave room for the UI's own bounded retry.
        if(!retried && !signal.aborted && Date.now()-start<4000 && [502,503,504].includes(http)){
          retried=true;
          await new Promise(resolve=>setTimeout(resolve,250));
          if(!signal.aborted)continue;
        }
        // Never include RPC arguments, response bodies or error text.
        const reason=Number.isInteger(http)?'http_'+http:error?.name==='TimeoutError'?'timeout':'rpc';
        throw Object.assign(Error('Quote read failed'),{quoteRead:{chain,method,reason,retried}});
      }
    }
  };
}

export async function referralsRoute(req,env,readSession,eligibility,query=rpc,polQuery=polygonRpc){
  const url=new URL(req.url);
  const route=url.pathname.slice('/api/referrals/'.length);
  let quoteStage;
  try{
    if(route==='resolve' && req.method==='GET'){
      const chain=url.searchParams.get('chain')??'677';
      if(!['137','677'].includes(chain) || url.searchParams.getAll('chain').length>1)return reply({error:'wrong_network'},400);
      const network=chain==='137'?await polygon(env,polQuery):bot;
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
    if(route==='lineage')return await lineage(env,session,query,polQuery);
    if(route==='join-cost'){
      if(!['677','137'].includes(session.chainId))return reply({error:'wrong_network'},403);
      const polQuote=session.chainId==='137';
      if(polQuote){
        quoteStage='registry';
        const reader=quoteReader(req.signal);
        query=reader(677,query);
        polQuery=reader(137,polQuery);
      }
      const network=polQuote?await polygon(env,polQuery):{...bot,query};
      if(!network)return reply({error:'polygon_unconfigured'},409);
      const raw=await req.text();
      if(raw.length>350)return reply(null,413);
      let input;
      try{input=JSON.parse(raw);}catch{return reply({error:'invalid_ref'},400);}
      const {ref,kind}=input||{};
      if(input?.who!=null && input.who!==who)return reply({error:'wrong_account'},409);
      // Existing BOT clients omit the network fields. Polygon always supplies both.
      if(network.chainId===137 || input?.chainId!=null || input?.registry!=null){
        if(input?.chainId!==network.chainId || input?.registry!==network.registry)return reply({error:'wrong_network'},409);
      }
      if(polQuote)quoteStage='invitation';
      const signature=await enrollmentInvite(env,ref,kind,network);
      if(!signature || ethers.getAddress(ref)===who)return reply({error:'invalid_ref'},409);
      const parent=ethers.getAddress(ref);
      if(input.inviteHash!=null && input.inviteHash!==ethers.keccak256(signature))return reply({error:'invalid_ref'},409);
      if(polQuote)quoteStage='lineage';
      const path=session.ownerKey?await inspect(env,who,network,query,polQuery,parent):null;
      const error=path && blocked(path);
      if(error)return reply({error},409);
      if(!path && network.chainId===137)await checkedBlock(network);
      if(polQuote)quoteStage='estimate';
      const [estimate,balance]=await Promise.all([
        estimateJoin({send:network.query},{payer:who,referrer:ref},signature,{chainId:network.chainId,registryAddress:network.registry}),
        network.query('eth_getBalance',[who,'pending'])
      ]);
      if(path?.polygonRegistry){
        if(polQuote)quoteStage='gas_order';
        const desk=env.WALLET_ACCESS.get(env.WALLET_ACCESS.idFromName('membership-gas-desk-v1'));
        const active=await desk.fetch('https://internal/membership-gas',{method:'POST',body:JSON.stringify({
          action:'order',input:{},session:{address:who,chainId:session.chainId}
        })});
        if(!active.ok)throw Error('Gas order unavailable');
        const order=await active.json();
        if(order && !['requested','quoted','cancelled'].includes(order.stage) && order.referrer!==parent)
          return reply({error:'gas_parent_conflict'},409);
        if(polQuote)quoteStage='referrer_check';
        if(!await reserveParent(env,who,path.polygonRegistry,parent))return reply({error:'parent_pending'},409);
      }
      return reply({gas:ethers.toQuantity(estimate.gas),gasPrice:ethers.toQuantity(estimate.gasPrice),balance:ethers.toQuantity(balance)});
    }
    const {joined,primary,local,block}=await membership(env,session,query,polQuery,{earlyBot:route==='status'});
    // The canonical staking position is on BOT. A Polygon login needs an owner-key proof to use it.
    async function eligible(){
      if(!local)return false;
      if(primary.chainId===677)return eligibility(who,block,query);
      if(!session.ownerKey || !stakePolicy.sagrStaking)return false;
      return eligibility(who,await finalized(query),query);
    }
    if(route==='status'){
      let canIssue=await eligible();
      const issued=local && !!await entry(env,who,primary);
      let sharedLink=false;
      if(canIssue && session.ownerKey){
        try{
          const path=await inspect(env,who,primary,query,polQuery);
          canIssue=['single','local','shared'].includes(path.state);
          if(issued && path.state==='shared'){
            const peer=primary.chainId===137?bot:{chainId:137,registry:path.polygonRegistry};
            sharedLink=!!await entry(env,who,peer);
          }
        }catch{canIssue=false;}
      }
      return reply({address:who,chainId:session.chainId,joined,localMember:local,
        compare:!!session.ownerKey && !!primary && ['677','137'].includes(session.chainId),registry:primary?.registry??null,root:rootReferrer,
        canIssue,issued,sharedLink,stakeConfigured:Boolean(stakePolicy.sagrStaking),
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
    if(!bootstrap && session.ownerKey){
      const path=await inspect(env,who,primary,query,polQuery);
      if(!['single','shared','local'].includes(path.state))return reply({error:'lineage_conflict'},409);
    }
    const [valid]=await read(primary,block,'validInvite',[who,signature]);
    if(!valid)return reply({error:'invalid_signature'},403);
    const issued=await entry(env,who,primary,bootstrap?'default':'invite',signature);
    return reply({ref:who,registry:primary.registry,signature:issued});
  }catch(error){
    if(error?.code==='ineligible_invite')return reply({error:'ineligible_invite'},409);
    if(quoteStage)console.warn('POL join-cost unavailable',{stage:quoteStage,...error?.quoteRead});
    return reply({error:'verification_unavailable'},503);
  }
}
