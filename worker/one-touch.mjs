import ethers from '../public/evm/ethers.umd.min.js';
import sales from '../closed-beta/ilo-config.json' with {type:'json'};
import {USDT} from '../closed-beta/bot.mjs';
import {registry as botRegistry,finalizedTx,transactionAtNonce} from '../contracts/operator/membership-gas.mjs';
import {rpc,finalized} from './operating-settlement.mjs';
import {polygonRPC,deployment} from './polygon-launch.mjs';
import {rootReferrer,enrollmentInvite,referralsRoute,verifiedMember} from './referrals.mjs';
import {collector,feeAbi,hashes,matchesRelease,stepsFor} from '../site/one-touch/preflight.mjs';
import {gasRoute} from './membership-gas.mjs';
import {polygon as polygonInfo,polygonRoute} from '../site/one-touch/polygon.mjs';
import {orders,route as botRoute,outputs,readAmount} from '../site/one-touch/flow.mjs';

const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store',Vary:'Cookie'}});
const fail=(error,status=409)=>reply({error},status);

const abi=new ethers.Interface([
  'function members(address) view returns(uint256,address)','function validInvite(address,bytes) view returns(bool)',
  'function allowance(address,address) view returns(uint256)','function balanceOf(address) view returns(uint256)',
  'function contributed(address) view returns(uint256)','function usedOrder(address,bytes32) view returns(bool)',
  ...['issuer','gsAGR','rootReferrer','referralRegistry','paymentToken','subscriptionUSDR','settlement','agr','sale','usdr'].map(x=>'function '+x+'() view returns(address)'),
  ...['usdcPerLot','receiptVersion','MIN_PER_CALL','MAX_PER_ADDRESS','HARD_CAP','totalRaised','startsAt','endsAt','gsAgrPerLot','usdtPerLot','decimals'].map(x=>'function '+x+'() view returns(uint256)'),
  ...['subscriptionReady','regularOpen','finalized','paused'].map(x=>'function '+x+'() view returns(bool)')
]);
const reader=(query,block)=>async(to,name,...args)=>{
  const data=abi.encodeFunctionData(name,args);
  return abi.decodeFunctionResult(name,await query('eth_call',[{to,data},block.number]));
};

// One record per wallet, independent of the session or browser tab. A stale
// reader cannot replace the reserved nonce, join proof or completed order.
export async function saveIntent(storage,req){
  if(req.method==='GET')return reply(await storage.get('intent')??null);
  const {version,next}=await req.json();
  const saved=await storage.transaction(async db=>{
    if(((await db.get('intent'))?.version??0)!==version)return false;
    await db.put('intent',{...next,version:version+1});
    return true;
  });
  return saved?reply(true):fail('changed');
}
async function existingPolygon(env,owner,query){
  const info=await deployment(env);
  if(!info)return false;
  const block=await finalized(query,137n),call=reader(query,block);
  const [[root],[level]]=await Promise.all([call(info.address,'rootReferrer'),call(info.address,'members',owner)]);
  if(root!==rootReferrer)throw Error('registry');
  return level>0n;
}

// All metadata and limits are read from the same finalized BOT block.
// JSON-RPC batches may be returned out of order. Never infer asset identity
// from response position or fall back to a different block.
async function snapshot(query,block,reads){
  if(query!==rpc && query!==polygonRPC){
    const call=reader(query,block);
    return Promise.all(reads.map(async args=>(await call(...args))[0]));
  }
  const batch=reads.map(([to,name,...args],id)=>({jsonrpc:'2.0',id,method:'eth_call',
    params:[{to,data:abi.encodeFunctionData(name,args)},block.number]}));
  const response=await fetch(query===polygonRPC?'https://polygon-bor-rpc.publicnode.com':'https://rpc.botchain.ai',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify(batch),signal:AbortSignal.timeout(10000)});
  if(!response.ok)throw Error('rpc');
  const results=await response.json();
  if(!Array.isArray(results) || results.length!==reads.length)throw Error('batch');
  const byId=new Map(results.map(item=>[item.id,item]));
  return reads.map(([,name],id)=>{
    const item=byId.get(id);
    if(!item || item.error || item.jsonrpc!=='2.0')throw Error('batch');
    return abi.decodeFunctionResult(name,item.result)[0];
  });
}
async function inspect(query,block,p,route,orderId){
  const {sale,stable,settlement,agrToken,usdrToken,registry,gsAGR}=route;
  const pol=route.chainId===137;
  if(!pol && (sale!==sales['bot-usdt'].sale || stable!==USDT || registry!==botRegistry))return null;
  const tests=[
    [sale,'referralRegistry',registry],[sale,'paymentToken',stable],[sale,'agr',agrToken],
    [stable,'decimals',6n],[usdrToken,'decimals',6n],[agrToken,'decimals',9n],
    [sale,'subscriptionReady',true],[sale,'finalized',false],[sale,'gsAgrPerLot',4000000000n],
    ...(pol?[
      [registry,'rootReferrer',rootReferrer],[sale,'receiptVersion',1n],[sale,'usdcPerLot',24000000n],
      [sale,'usdr',usdrToken],[sale,'gsAGR',gsAGR],[gsAGR,'issuer',sale],[gsAGR,'agr',agrToken],
      [gsAGR,'decimals',9n],[usdrToken,'issuer',sale],[agrToken,'issuer',sale]
    ]:[
      [sale,'settlement',settlement],[sale,'subscriptionUSDR',usdrToken],[settlement,'sale',sale],
      [settlement,'agr',agrToken],[settlement,'usdr',usdrToken],[sale,'regularOpen',false],
      [sale,'usdtPerLot',24000000n],[agrToken,'paused',false]
    ])
  ];
  const values=await snapshot(query,block,[
    ...tests.map(([to,name])=>[to,name]),
    ...['startsAt','endsAt','MIN_PER_CALL','MAX_PER_ADDRESS','HARD_CAP','totalRaised'].map(name=>[sale,name]),
    [sale,'contributed',p.owner],[stable,'balanceOf',p.owner],[stable,'allowance',p.owner,settlement],
    [sale,'usedOrder',p.owner,orderId(p)]
  ]);
  if(tests.some(([,,expected],i)=>expected!==values[i]))return null;
  const [start,end,min,limit,cap,raised,prior,balance,allowance,used]=values.slice(tests.length);
  if(pol && (!start || cap!==BigInt(route.cap) || min!==100000000n || limit!==50000000000n))return null;
  const now=BigInt(block.timestamp),max=limit-prior<cap-raised?limit-prior:cap-raised;
  if(now<start || now>=end || used || prior!==BigInt(p.order) || min>max)return null;
  return {min:String(min),max:String(max),balance:String(balance),allowance:String(allowance)};
}

async function feeStage(env,session,hash){
  const url=new URL('/api/membership-gas/fee-review',session.origin);
  const request=new Request(url,{method:'POST',headers:{Origin:url.origin,'Content-Type':'application/json'},
    body:JSON.stringify({targetChainId:Number(session.chainId),hash})});
  const res=await gasRoute(request,env,async()=>session);
  if(!res.ok)throw Error('fee');
  return (await res.json()).stage;
}
const payments=new ethers.Interface(feeAbi);
// Smart accounts can have a different transaction origin. Require the same
// finalized transaction for the exact action and its unique checkout event.
async function bundled(query,block,p,verify,proof){
  const {step,first,charge}=p.slot;
  if(charge.collector!==collector || !ethers.isHexString(charge.id,32))return 'evidence';
  const topics=payments.encodeFilterTopics('Charged',[p.owner,charge.id]);
  let hash=proof?.id===charge.id?proof.hash:null;
  if(!hash){
    const data=payments.encodeFunctionData('used',[p.owner,charge.id]);
    const result=await query('eth_call',[{to:collector,data},'latest']);
    if(!payments.decodeFunctionResult('used',result)[0])return null;
    // A checkout deadline is at most 15 minutes after reservation. Limit
    // historical recovery even when the wallet comes back days later.
    const bound=BigInt(first)+4096n;
    const toBlock=BigInt(block.number)<bound?block.number:ethers.toQuantity(bound);
    const logs=await query('eth_getLogs',[{address:collector,fromBlock:first,toBlock,topics}]);
    if(!logs.length)return 'pending';
    if(logs.length!==1 || logs[0].removed)return 'evidence';
    hash=logs[0].transactionHash;
  }
  if(!ethers.isHexString(hash,32))return 'evidence';
  const tx=await query('eth_getTransactionReceipt',[hash]);
  if(!tx || BigInt(tx.blockNumber)>BigInt(block.number))return 'pending';
  const {receipt}=await finalizedTx({send:query},137,hash);
  if(BigInt(receipt.blockNumber)<BigInt(first))return 'evidence';
  const code=await query('eth_getCode',[collector,receipt.blockNumber]);
  if(ethers.keccak256(code)!==hashes.collector)return 'evidence';
  const events=receipt.logs.filter(l=>!l.removed && l.address.toLowerCase()===collector.toLowerCase() &&
    l.topics[0]===topics[0] && l.topics[1]===topics[1]);
  const ids=charge.ids??[charge.id];
  const steps=charge.steps??[step];
  if(events.length!==ids.length)return 'evidence';
  if(charge.steps){
    // A transfer may emit another zero Approval. Match each action only
    // within its own log range, ending at its corresponding charge.
    let start=0;
    for(const [i,event] of events.entries()){
      const end=receipt.logs.indexOf(event,start);
      if(end<start || !verify(p,steps[i],receipt.logs.slice(start,end)))return 'evidence';
      start=end+1;
    }
  }else if(!verify(p,step,receipt.logs))return 'evidence';
  // All per-action fees must be in this receipt at the same price.
  const paid=events.map(log=>payments.parseLog(log).args);
  if(paid.some((v,i)=>v.referenceId!==ids[i] || v.principal!==0n || !v.fee || !v.round ||
      v.round!==paid[0].round || v.fee!==paid[0].fee))return 'evidence';
  return hash;
}

export async function oneTouchRoute(req,env,readSession,bot=rpc,polygon=polygonRPC,fee=feeStage,polRelease=polygonRoute,botDepositsPaused=true){
  if(req.method!=='POST'||req.headers.get('Origin')!==new URL(req.url).origin ||
      req.headers.get('Content-Type')?.split(';')[0]!=='application/json')return fail('origin',403);
  const raw=await req.text();
  if(raw.length>18000)return fail('input',413);
  let input,amount;
  try{
    input=JSON.parse(raw);
    if(!['review','next'].includes(input.action))throw Error();
    if(input.action==='next')amount=readAmount(input.amount);
  }catch{return fail('input',400);}
  const session=await readSession(req,env);
  const member=input.mode==='member';
  if(session?.ownerKey!==true || session.address!==input.owner ||
    !['137','677'].includes(session.chainId) || Number(session.chainId)!==input.chainId)return fail('signin',403);
  // Ordinary wallet authentication can authorize a member lookup only.
  // New enrollment continues to require a signature bound to the invite.
  if(member){
    if('ref' in input || 'signature' in input)return fail('signin',403);
    if(session.chainId==='677')return fail('paused');
  }else if(input.mode!==undefined || !session.oneTouchRef || session.oneTouchRef!==input.ref ||
      session.address===input.ref)return fail('signin',403);
  const isPol=session.chainId==='137';
  const route=isPol?polRelease:botRoute;
  if(!route)return fail('polygon');
  const combined=isPol && matchesRelease(route);
  if(isPol && !combined && route===polygonRoute)return fail('polygon');
  if((isPol || input.sale!=null) && input.sale!==route.sale)return fail('changed');
  const {registry,chainId}=route,query=isPol?polygon:bot;
  const {transaction,verify,orderId}=orders(ethers,route);
  let memberInfo;
  const response=body=>reply(isPol?{...body,sale:route.sale,...memberInfo}:body);
  const networkRef={registry,chainId};
  const owner=session.address;
  let ref=session.oneTouchRef;
  try{
    if(isPol && (chainId!==137 || registry!==polygonInfo.registry || route.stable!==polygonInfo.stable ||
      route.settlement!==route.sale || (await deployment(env))?.address!==registry))return fail('closed');
    const prefix=isPol?'one-touch:ilo:137:v1:':'one-touch:ilo:v1:';
    const stub=env.WALLET_ACCESS.get(env.WALLET_ACCESS.idFromName(prefix+owner));
    const url='https://internal/one-touch';
    const stored=await stub.fetch(url);
    if(!stored.ok)throw Error('store');
    let p=await stored.json();
    const save=async next=>{
      const version=p?.version??0;
      const result=await stub.fetch(url,{method:'POST',body:JSON.stringify({version,next})});
      if(!result.ok)throw Error('changed');
      p={...next,version:version+1};
    };
    if(p && (p.owner!==owner || p.sale!==route.sale))return fail('original');
    if(!member && (p?.completed || p?.kind==='member'))return fail('member');

    const block=await finalized(query,BigInt(chainId)),call=reader(query,block);
    const network={send:query};
    if(member){
      // Use the payment chain's registry and the same admission rules as the
      // dashboard. Peer-only access cannot satisfy the sale's members() check.
      const record=await call(registry,'members',owner);
      const [level,parent]=record;
      if(!level)return fail('local');
      if((owner!==rootReferrer && (level<2n || parent===ethers.ZeroAddress || parent===owner)) ||
         !await verifiedMember(env,owner,{...networkRef,query},block,record))return fail('evidence');
      ref=parent;
      if(p && p.ref!==ref)return fail('original');
      // A pending signup and a member purchase share the same per-wallet
      // reservation. Do not discard an unverified approval or subscription.
      if(!p || p.completed){
        const [prior]=await call(route.sale,'contributed',owner);
        if(p && prior<BigInt(p.order)+BigInt(p.amount))return fail('evidence');
        p={owner,ref,version:p?.version,kind:'member',sale:route.sale,order:String(prior),joined:true};
      }
      memberInfo={member:true,order:p.order,ref};
      if(amount && input.order!==p.order)return fail('changed');
    }
    // A rejected wallet prompt must not permanently bind a nonmember.
    // Keep a short review lease, then allow a fresh signed referral only
    // before any join, with no broadcast pending for the reserved nonce.
    let priorVersion;
    if(p && p.ref!==ref){
      if(p.slot?.charge){
        // No new parent while the signed checkout could still be executed.
        if(BigInt(block.timestamp)<=BigInt(p.slot.expires) ||
           await bundled(query,block,p,verify,input.proof))return fail('original');
      }
      if(p.joined || (p.slot && (p.slot.step!=='join' || Date.now()<p.slot.until ||
         BigInt(await query('eth_getTransactionCount',[owner,'pending']))!==BigInt(p.slot.nonce))))return fail('original');
      priorVersion=p.version;
      p=null;
    }
    // Recover an already broadcast transaction even if TokenPocket closed or
    // its hash changed on repricing. Never advance on an unrelated transaction.
    if(p?.slot?.charge){
      if(!combined)return fail('evidence');
      const {step}=p.slot;
      const result=await bundled(query,block,p,verify,input.proof);
      if(result && !ethers.isHexString(result,32))return fail(result);
      if(!result && BigInt(block.timestamp)>BigInt(p.slot.expires)){
        // The old charge is both unused and no longer executable. Let a
        // buyer correct the amount on the first unexecuted reservation.
        await save({...p,slot:null,amount:p.last?p.amount:undefined});
      }else if(result){
        await save({...p,slot:null,joined:p.joined || step==='join',completed:!!p.slot.charge.steps || step==='subscribe',last:result});
        if(p.completed)return response({completed:true,hash:result,amount:p.amount,...outputs(BigInt(p.amount),route)});
      }
    }else if(p?.slot){
      if(combined)return fail('evidence');
      const {step,nonce,first}=p.slot;
      const found=await transactionAtNonce(network,owner,BigInt(nonce),first,block);
      if(found){
        const tx=found.tx,wanted=transaction(p,step);
        if(!found.success || tx.to?.toLowerCase()!==wanted.to.toLowerCase() ||
           tx.input?.toLowerCase()!==wanted.data || BigInt(tx.value)!==0n){
          await save({...p,slot:null});
          return fail('recheck');
        }
        const {receipt,tx:confirmed}=await finalizedTx(network,chainId,tx.hash);
        if(ethers.getAddress(confirmed.from)!==owner || BigInt(confirmed.nonce)!==BigInt(nonce) ||
          !verify(p,step,receipt.logs))return fail('evidence');
        const stage=await fee(env,session,tx.hash);
        if(!['free','paid','included'].includes(stage))return response({fee:tx.hash,step:member?undefined:step,amount:p.amount});
        await save({...p,slot:null,joined:p.joined || step==='join',completed:step==='subscribe',last:tx.hash});
        if(p.completed)return response({completed:true,hash:p.last,amount:p.amount,...outputs(BigInt(p.amount),route)});
      }
    }
    if(member){
      if(!p.joined)return fail('pending');
    }else{
      const [[level,parent],other]=await Promise.all([call(registry,'members',owner),
        isPol?finalized(bot).then(async b=>(await reader(bot,b)(botRegistry,'members',owner))[0]>0n):existingPolygon(env,owner,polygon)]);
      if(other || (level && !p?.joined))return fail('member');
      if(p?.joined && (!level || parent!==ref))return fail('evidence');
    }
    if(!p?.joined){
      const issued=await enrollmentInvite(env,ref,'issued',networkRef);
      const signature=issued ||
        (ref===rootReferrer && await enrollmentInvite(env,ref,'default',networkRef));
      if(!signature || (input.signature && signature.toLowerCase()!==input.signature.toLowerCase()) ||
        (p && p.signature!==signature) || !(await call(registry,'validInvite',ref,signature))[0])return fail('invite');
      p??={owner,ref,signature,version:priorVersion,kind:issued?'issued':'default',sale:route.sale,order:'0',joined:false};
    }
    // Keep registration and verification of already submitted transactions intact.
    if(!isPol && botDepositsPaused && p?.joined)return fail('paused');
    const view=await inspect(query,block,p,route,orderId);
    if(!view)return fail('closed');
    const pending=await query('eth_getTransactionCount',[owner,'pending']);
    if(p.slot && !p.slot.charge && BigInt(p.slot.nonce)!==BigInt(pending))return fail('pending');
    if(!amount)return response({...view,amount:(p.joined || p.slot?.charge?.steps)?p.amount:undefined,joined:p.joined,signature:member?undefined:p.signature});
    if(p.joined && p.amount!=null && p.amount!==String(amount))return fail('changed');
    // Only new manually selected amounts must be whole units. Preserve the
    // precise amount of an existing, still-bound order after receipt recovery
    // and expiry checks; never let an expired or unrelated intent exempt a
    // fresh fractional reservation. Review/receipt paths return above.
    if(!/^\d+$/.test(String(input.amount).trim()) &&
       !(p.amount===String(amount) && (p.joined || p.slot)))return fail('amount');
    if(amount<BigInt(view.min) || amount>BigInt(view.max) || amount>BigInt(view.balance))return fail('amount');
    const allowed=BigInt(view.allowance);
    const step=!p.joined?'join':allowed>=amount?'subscribe':allowed?'reset':'approve';
    if(p.slot && p.slot.step!==step)return fail('changed');
    if(step==='join'){
      // Use the same parent reservation, invite and gas checks as ordinary
      // registration. This also guards against conflicting cross-chain orders.
      const url=new URL('/api/referrals/join-cost',session.origin);
      const request=new Request(url,{method:'POST',headers:{Origin:url.origin,'Content-Type':'application/json'},
        body:JSON.stringify({ref,kind:p.kind,who:owner,chainId,registry,inviteHash:ethers.keccak256(p.signature)})});
      const result=await referralsRoute(request,env,async()=>session,null,bot,polygon);
      if(!result.ok)return fail('parent');
      const {gas,gasPrice,balance}=await result.json();
      if(BigInt(balance)<BigInt(gas)*BigInt(gasPrice))return fail('gas');
    }
    // A combined reservation binds the amount until expiry or settlement.
    if(combined){
      if(p.slot && p.amount!==String(amount))return fail('changed');
      const steps=stepsFor(amount,allowed,p.joined);
      if(p.slot && (Boolean(p.slot.charge?.steps)!==(input.atomic===true) ||
         (input.atomic && p.slot.charge.steps.join()!==steps.join())))return fail('changed');
      if(!p.slot){
        const charge={collector,id:ethers.hexlify(ethers.randomBytes(32)),deadline:String(BigInt(block.timestamp)+900n)};
        if(input.atomic===true){
          charge.steps=steps;
          charge.ids=steps.map((_,i)=>i?ethers.hexlify(ethers.randomBytes(32)):charge.id);
        }
        await save({...p,amount:String(amount),slot:{nonce:pending,step,first:block.number,
          until:Date.now()+120000,expires:charge.deadline,charge}});
      }
      return response({step,charge:p.slot.charge,order:p.order,signature:member?undefined:p.signature,amount:p.amount});
    }
    if(!p.slot || p.amount!==String(amount))await save({...p,amount:String(amount),slot:{nonce:pending,step,first:block.number,until:Date.now()+120000}});
    return response({step,nonce:p.slot.nonce,order:p.order,signature:member?undefined:p.signature,amount:p.amount});
  }catch(err){
    return err.message==='changed'?fail('changed'):fail('unavailable',503);
  }
}
