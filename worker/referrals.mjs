import ethers from '../public/evm/ethers.umd.min.js';
import stakePolicy from '../closed-beta/referral-policy.json' with {type:'json'};
import {estimateJoin} from '../contracts/operator/membership-gas.mjs';
import {rpc,finalized} from './operating-settlement.mjs';

export const rootReferrer='0xfba46849FF30982b7cF1747780f4B13669f122Cb';
const registry='0x34b7b11AD27DDb2d0d0913838B6CBC974Ef65DF2';
// Preserve memberships already finalized before this access-policy change.
const existingMembersBlock='0x1f4568d';
const abi=new ethers.Interface([
  'function members(address) view returns(uint256 level,address referrer)',
  'function validInvite(address,bytes) view returns(bool)'
]);
const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}});
const signatureOk=s=>typeof s==='string' && /^0x(?:[0-9a-f]{2}){1,8192}$/i.test(s);
function entry(env,address,method='GET',signature,kind='invite'){
  const id=env.WALLET_ACCESS.idFromName('ilo-referral:'+kind+':677:'+registry+':'+address);
  return env.WALLET_ACCESS.get(id).fetch('https://internal/referrals/invite',{
    method,body:method==='POST'?JSON.stringify(signature):undefined
  }).then(r=>{if(!r.ok)throw Error('store');return r.json();});
}

export async function enrollmentInvite(env,ref,kind) {
  if (!ethers.isAddress(ref) || !['default','issued'].includes(kind)) return null;
  const who=ethers.getAddress(ref);
  if (kind==='default' && who!==rootReferrer) return null;
  return entry(env,who,'GET',undefined,kind==='default'?'default':'invite');
}

async function read(method,args,block,query){
  const data=abi.encodeFunctionData(method,args);
  return abi.decodeFunctionResult(method,await query('eth_call',[{to:registry,data},block.number]));
}
async function member(env,address,block,query){
  const [level,parent]=await read('members',[address],block,query);
  if(!level)return false;
  if(address===rootReferrer)return level===1n && parent===ethers.ZeroAddress;
  if(await entry(env,parent) || (parent===rootReferrer && await entry(env,parent,'GET',undefined,'default')))return true;
  if(BigInt(block.number)<BigInt(existingMembersBlock))return false;
  const [priorLevel,priorParent]=await read('members',[address],{number:existingMembersBlock},query);
  return priorLevel>0n && priorParent===parent;
}
export async function admitted(env,session,query=rpc){
  if(!session || !ethers.isAddress(session.address) || (session.chainId!=='677' && session.ownerKey!==true))return false;
  return member(env,session.address,await finalized(query),query);
}
export async function referralsRoute(req,env,readSession,eligibility,query=rpc){
  const url=new URL(req.url);
  const route=url.pathname.slice('/api/referrals/'.length);
  try{
    if(route==='resolve' && req.method==='GET'){
      const refs=url.searchParams.getAll('ref');
      if(refs.length>1 || (refs.length===1 && (!ethers.isAddress(refs[0]) || ethers.getAddress(refs[0])===ethers.ZeroAddress)))return reply({error:'invalid_ref'},400);
      const ref=refs.length?ethers.getAddress(refs[0]):rootReferrer;
      const signature=await enrollmentInvite(env,ref,refs.length?'issued':'default');
      if(!signature)return reply({ref,error:refs.length?'unissued':'root_setup'},409);
      return reply({ref,registry,signature});
    }
    if(req.method!=='POST' || req.headers.get('Origin')!==url.origin ||
       req.headers.get('Content-Type')?.split(';')[0]!=='application/json')return reply(null,403);
    const session=await readSession(req,env);
    if(!session)return reply(null,401);
    const who=session.address;
    if(route==='join-cost'){
      if(session.chainId!=='677')return reply({error:'wrong_network'},403);
      const raw=await req.text();
      if(raw.length>256)return reply(null,413);
      let input;
      try{input=JSON.parse(raw);}catch{return reply({error:'invalid_ref'},400);}
      const {ref,kind}=input||{};
      const signature=await enrollmentInvite(env,ref,kind);
      if(!signature || ethers.getAddress(ref)===who)return reply({error:'invalid_ref'},409);
      const [estimate,balance]=await Promise.all([
        estimateJoin({send:query},{payer:who,referrer:ref},signature),
        query('eth_getBalance',[who,'pending'])
      ]);
      return reply({gas:ethers.toQuantity(estimate.gas),gasPrice:ethers.toQuantity(estimate.gasPrice),balance:ethers.toQuantity(balance)});
    }
    const block=await finalized(query);
    const joined=(session.chainId==='677' || session.ownerKey===true) && await member(env,who,block,query);
    if(route==='status'){
      const canIssue=joined && session.chainId==='677' && await eligibility(who,block,query);
      const issued=joined && !!await entry(env,who);
      return reply({address:who,joined,registry,root:rootReferrer,canIssue,issued,stakeConfigured:Boolean(stakePolicy.sagrStaking),
        needsDefault:who===rootReferrer && joined && !await entry(env,who,'GET',undefined,'default')});
    }
    const bootstrap=route==='default';
    if(route!=='issue' && !bootstrap)return reply(null,404);
    if(bootstrap && who!==rootReferrer)return reply(null,403);
    if(!joined || session.chainId!=='677')return reply(null,403);
    const body=await req.text();
    if(body.length>17000)return reply(null,413);
    let signature;try{signature=JSON.parse(body).signature;}catch{return reply(null,400);}
    if(!signatureOk(signature))return reply(null,400);
    if(!bootstrap && !await eligibility(who,block,query))return reply({error:'lock_required'},403);
    const [valid]=await read('validInvite',[who,signature],block,query);
    if(!valid)return reply({error:'invalid_signature'},403);
    const issued=await entry(env,who,'POST',signature,bootstrap?'default':'invite');
    return reply({ref:who,registry,signature:issued});
  }catch(error){
    if(error?.code==='ineligible_invite')return reply({error:'ineligible_invite'},409);
    return reply({error:'verification_unavailable'},503);
  }
}
