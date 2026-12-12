// The worker never signs or sends. The release record can only be written
// after the operator explicitly requests verification of a finalized opening.
import e from '../public/evm/ethers.umd.min.js';
import {operator} from '../closed-beta/bot.mjs';
import {deployment} from './polygon-launch.mjs';
import {finalized} from './operating-settlement.mjs';
import {candidate,collector,hashes,checkQuote,feeAbi,revenue} from '../site/one-touch/preflight.mjs';

const tx=Object.freeze({chainId:'0x89',from:operator,to:candidate.sale,value:'0x0',data:e.id('activate()').slice(0,10)});
const closing=1801785600n;
const abi=new e.Interface([...feeAbi,'event Opened(uint256 start,uint256 end,uint256 cap)',
  'function revenue() view returns(address)','function members(address) view returns(uint256,address)',
  'function subscriptionReady() view returns(bool)','function finalized() view returns(bool)',
  'function balanceOf(address) view returns(uint256)',
  ...['startsAt','endsAt','HARD_CAP','MIN_PER_CALL','MAX_PER_ADDRESS','totalRaised','totalSupply','decimals']
    .map(name=>'function '+name+'() view returns(uint256)')]);
const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store',Vary:'Cookie'}});
const valid=x=>e.isHexString(x,32) && x!==e.ZeroHash;
const hex=x=>typeof x==='string' && /^0x[0-9a-f]{1,64}$/i.test(x);
const fail=error=>reply({error},409);
const key='polygon-launch:137:opening:v1';
export async function openingRecord(env){
  const r=await deployment(env,'opening');
  if(!r)return null;
  if(r.kind!=='opening' || r.chainId!==137 || r.address!==candidate.sale ||
     r.codeHash!==hashes.sale || !valid(r.txHash) || !valid(r.blockHash) || !hex(r.blockNumber))
    throw Error('Invalid opening');
  return r;
}
export async function releaseStatus(req,env){
  if(req.method!=='GET')return reply(null,405);
  try{
    const r=await openingRecord(env);
    return reply({opening:r?.txHash??null,sale:r?.address??null});
  }catch{return reply({error:'unavailable'},503);}
}

// Group fixed reads for the Worker subrequest limit. No public proxy. Each
// logical read is tied to its ID, regardless of the RPC response order.
export function openingReads(fetcher=fetch){
  let queue=[];
  async function flush(){
    const next=queue;queue=[];
    for(let i=0;i<next.length;i+=8){
      const part=next.slice(i,i+8);
      void (async()=>{
        const payload=part.map(({method,params},id)=>({jsonrpc:'2.0',id,method,params}));
        const res=await fetcher('https://polygon-bor-rpc.publicnode.com',{method:'POST',
          headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(12000)});
        if(!res.ok)throw Error('rpc');
        const results=await res.json();
        if(!Array.isArray(results) || results.length!==part.length)throw Error('rpc');
        const byId=new Map(results.map(r=>[r.id,r]));
        const values=payload.map(({id})=>{
          const r=byId.get(id);
          if(r?.jsonrpc!=='2.0' || r.error || !Object.hasOwn(r,'result'))throw Error('rpc');
          return r.result;
        });
        part.forEach(({resolve},index)=>resolve(values[index]));
      })().catch(err=>part.forEach(({reject})=>reject(err)));
    }
  }
  return (method,params)=>new Promise((resolve,reject)=>{
    queue.push({method,params,resolve,reject});
    if(queue.length===1)queueMicrotask(flush);
  });
}

async function inspect(query,clock){
  const block=await finalized(query,137n),at=block.number;
  const read=async(to,name,...args)=>{
    const data=abi.encodeFunctionData(name,args);
    const output=abi.decodeFunctionResult(name,await query('eth_call',[{to,data},at]));
    return output.length===1?output[0]:output;
  };
  const {registry,root,sale,stable,agrToken,usdrToken,gsAGR}=candidate;
  const [start,end,cap,min,max,raised,ready,settled,decimals,[level,parent],quote,recipient,usdr,agr,gs,backing]=await Promise.all([
    ...['startsAt','endsAt','HARD_CAP','MIN_PER_CALL','MAX_PER_ADDRESS','totalRaised','subscriptionReady','finalized'].map(k=>read(sale,k)),
    read(stable,'decimals'),read(registry,'members',root),read(collector,'quote',0n),read(collector,'revenue'),
    ...[usdrToken,agrToken,gsAGR].map(a=>read(a,'totalSupply')),read(agrToken,'balanceOf',gsAGR),
    ...Object.entries(hashes).map(async ([k,h])=>{
      const address=k==='collector'?collector:candidate[k];
      if(e.keccak256(await query('eth_getCode',[address,at]))!==h)throw Error('pin');
    })
  ]);
  const stamp=BigInt(block.timestamp),now=BigInt(clock());
  if(stamp<now-180n || stamp>now+30n || end!==closing || cap!==BigInt(candidate.cap) ||
     min!==100000000n || max!==50000000000n || decimals!==6n || level!==1n || parent!==e.ZeroAddress ||
     recipient!==revenue || backing<gs || raised>cap || start>stamp || (!start && (raised || usdr || agr || gs || ready)))
    throw Error('pin');
  if(settled || end<=now || (start && !ready))throw Error('closed');
  const {fee,validUntil}=checkQuote(quote,now);
  return {block,start,raised,info:{chainId:137,sale,fee:String(fee),expires:Number(validUntil),height:at,
    startsAt:Number(start),raised:String(raised)}};
}

async function confirm(query,hash,head,start){
  const [sent,receipt]=await Promise.all([query('eth_getTransactionByHash',[hash]),query('eth_getTransactionReceipt',[hash])]);
  if(!sent || !receipt || BigInt(receipt.blockNumber)>BigInt(head.number))return {error:'pending'};
  if(sent.hash?.toLowerCase()!==hash || receipt.transactionHash?.toLowerCase()!==hash ||
    BigInt(sent.chainId)!==137n || e.getAddress(sent.from)!==operator || e.getAddress(receipt.from)!==operator ||
    e.getAddress(sent.to)!==tx.to || e.getAddress(receipt.to)!==tx.to || BigInt(sent.value)!==0n ||
    sent.input?.toLowerCase()!==tx.data || !valid(receipt.blockHash) || sent.blockHash!==receipt.blockHash ||
    sent.blockNumber!==receipt.blockNumber)return {error:'mismatch'};
  const canonical=await query('eth_getBlockByNumber',[receipt.blockNumber,false]);
  if(canonical?.hash!==receipt.blockHash || canonical.number!==receipt.blockNumber)return {error:'mismatch'};
  if(receipt.status==='0x0')return {error:'reverted'};
  if(receipt.status!=='0x1')return {error:'mismatch'};
  const logs=receipt.logs.filter(x=>!x.removed && x.address?.toLowerCase()===tx.to.toLowerCase() &&
    x.topics?.[0]===abi.getEvent('Opened').topicHash);
  if(logs.length!==1 || start===0n || start!==BigInt(canonical.timestamp))return {error:'mismatch'};
  const event=abi.parseLog(logs[0]).args;
  if(event.start!==start || event.end!==closing || event.cap!==BigInt(candidate.cap))return {error:'mismatch'};
  return {kind:'opening',chainId:137,txHash:hash,address:tx.to,codeHash:hashes.sale,
    blockHash:canonical.hash,blockNumber:canonical.number,startsAt:Number(start)};
}

export async function openingRoute(req,env,readSession,query=openingReads(),clock=()=>Math.floor(Date.now()/1000)){
  if(req.method!=='POST' || req.headers.get('Origin')!==new URL(req.url).origin ||
     req.headers.get('Content-Type')?.split(';')[0]!=='application/json')return reply(null,403);
  const session=await readSession(req,env);
  if(session?.address!==operator || session.chainId!=='137' || session.ownerKey!==true)return reply(null,403);
  const raw=await req.text();
  if(raw.length>160)return reply(null,413);
  let input;
  try{input=JSON.parse(raw);}catch{return reply(null,400);}
  const publish=input?.action==='confirm';
  if(!input || (!publish && input.action!=='review') || Object.keys(input).length!==(publish?2:1) ||
     (publish && !valid(input.hash)))return reply(null,400);
  try{
    const [existing,membership,payment,ilo]=await Promise.all(['opening','membership','checkout','receipts'].map(
      k=>k==='opening'?openingRecord(env):deployment(env,k)));
    if(membership?.address!==candidate.registry || payment?.address!==collector || payment.codeHash!==hashes.collector ||
       ilo?.address!==candidate.sale || ilo.codeHash!==hashes.sale)return fail('registration');
    if(existing)return reply({state:'connected',opening:existing});
    const {block,start,info}=await inspect(query,clock);
    if(publish){
      const proof=await confirm(query,input.hash.toLowerCase(),block,start);
      if(proof.error)return fail(proof.error);
      const store=env.WALLET_ACCESS.get(env.WALLET_ACCESS.idFromName(key));
      const saved=await store.fetch('https://internal/polygon/register',{method:'POST',body:JSON.stringify(proof)});
      if(!saved.ok || (await saved.json()).txHash!==proof.txHash)throw Error('record');
      return reply({state:'connected',opening:proof});
    }
    if(start)return reply({...info,state:'opened'});
    const request={from:operator,to:tx.to,value:tx.value,data:tx.data};
    const [result,gas,price,balance,nonce,latest]=await Promise.all([
      query('eth_call',[request,block.number]),query('eth_estimateGas',[request]),query('eth_gasPrice',[]),
      query('eth_getBalance',[operator,'latest']),query('eth_getTransactionCount',[operator,'pending']),
      query('eth_getTransactionCount',[operator,'latest'])
    ]);
    if(result!=='0x' || ![gas,price,balance,nonce,latest].every(hex) || BigInt(gas)*BigInt(price)<=0n)throw Error('gas');
    if(BigInt(nonce)!==BigInt(latest))return fail('pending');
    return reply({...info,state:'review',gas,price,balance,tx:{...tx,nonce}});
  }catch(err){
    return ['rate','pin','closed'].includes(err.message)?fail(err.message):reply({error:'unavailable'},503);
  }
}
