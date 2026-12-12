import ethers from '../public/evm/ethers.umd.min.js';
import sales from '../closed-beta/ilo-config.json' with {type:'json'};
import {USDT} from '../closed-beta/bot.mjs';
import {registry,finalizedTx,transactionAtNonce} from '../contracts/operator/membership-gas.mjs';
import {rpc,finalized} from './operating-settlement.mjs';
import {polygonRPC,deployment} from './polygon-launch.mjs';
import {rootReferrer,enrollmentInvite,referralsRoute} from './referrals.mjs';
import {gasRoute} from './membership-gas.mjs';
import {orders,route,legacyRoute,outputs,readAmount} from '../site/one-touch/flow.mjs';

const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store',Vary:'Cookie'}});
const fail=(error,status=409)=>reply({error},status);
const {transaction,verify,orderId}=orders(ethers);
const receiptMode=route.receiptVersion===1;
const releaseFields=receiptMode?{sale:route.sale}:{};
const abi=new ethers.Interface([
  'function members(address) view returns(uint256,address)','function validInvite(address,bytes) view returns(bool)',
  'function allowance(address,address) view returns(uint256)','function balanceOf(address) view returns(uint256)',
  'function contributed(address) view returns(uint256)','function usedOrder(address,bytes32) view returns(bool)',
  ...['gsAGR','issuer','previousSale','rootReferrer','referralRegistry','paymentToken','subscriptionUSDR','settlement','agr','sale','usdr'].map(x=>'function '+x+'() view returns(address)'),
  ...['receiptVersion','MIN_PER_CALL','MAX_PER_ADDRESS','HARD_CAP','totalRaised','startsAt','endsAt','gsAgrPerLot','usdtPerLot','decimals'].map(x=>'function '+x+'() view returns(uint256)'),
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
  if(query!==rpc){
    const call=reader(query,block);
    return Promise.all(reads.map(async args=>(await call(...args))[0]));
  }
  const batch=reads.map(([to,name,...args],id)=>({jsonrpc:'2.0',id,method:'eth_call',
    params:[{to,data:abi.encodeFunctionData(name,args)},block.number]}));
  const response=await fetch('https://rpc.botchain.ai',{method:'POST',headers:{'Content-Type':'application/json'},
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
async function inspect(query,block,p){
  const {sale,stable,settlement,agrToken,usdrToken}=route;
  if(sale!==sales['bot-usdt'].sale || stable!==USDT || registry!==route.registry)return null;
  const tests=[
    [sale,'referralRegistry',registry],[sale,'settlement',settlement],[sale,'paymentToken',stable],
    [sale,'subscriptionUSDR',usdrToken],[settlement,'sale',sale],[settlement,'agr',agrToken],
    [settlement,'usdr',usdrToken],[stable,'decimals',6n],[usdrToken,'decimals',6n],[agrToken,'decimals',9n],
    [sale,'subscriptionReady',true],[sale,'regularOpen',false],[sale,'finalized',false],
    [sale,'gsAgrPerLot',4000000000n],[sale,'usdtPerLot',24000000n],
    [agrToken,'paused',false]
  ];
  if(receiptMode){
    if(route.gsAGR!==sales['bot-usdt'].gsAGR || route.previousSale!==legacyRoute.sale ||
        sales['bot-usdt'].receiptVersion!==1)return null;
    tests.push([sale,'receiptVersion',1n],[sale,'gsAGR',route.gsAGR],
      [sale,'previousSale',legacyRoute.sale],[settlement,'previousSale',legacyRoute.sale],
      [route.gsAGR,'issuer',sale],[route.gsAGR,'agr',agrToken],[route.gsAGR,'decimals',9n]);
  }
  const values=await snapshot(query,block,[
    ...tests.map(([to,name])=>[to,name]),
    ...['startsAt','endsAt','MIN_PER_CALL','MAX_PER_ADDRESS','HARD_CAP','totalRaised'].map(name=>[sale,name]),
    [sale,'contributed',p.owner],[stable,'balanceOf',p.owner],[stable,'allowance',p.owner,settlement],
    [sale,'usedOrder',p.owner,orderId(p)],
    ...(receiptMode?[[legacyRoute.sale,'totalRaised'],[legacyRoute.sale,'contributed',p.owner]]:[])
  ]);
  if(tests.some(([,,expected],i)=>expected!==values[i]))return null;
  const [start,end,min,limit,cap,raised,prior,balance,allowance,used,oldRaised=0n,oldPaid=0n]=values.slice(tests.length);
  const walletRoom=limit-prior-oldPaid,saleRoom=cap-raised-oldRaised;
  const now=BigInt(block.timestamp),max=walletRoom<saleRoom?walletRoom:saleRoom;
  if(now<start || now>=end || used || prior!==BigInt(p.order) || min>max)return null;
  return {min:String(min),max:String(max),balance:String(balance),allowance:String(allowance)};
}

async function feeStage(env,session,hash){
  const url=new URL('/api/membership-gas/fee-review',session.origin);
  const request=new Request(url,{method:'POST',headers:{Origin:url.origin,'Content-Type':'application/json'},
    body:JSON.stringify({targetChainId:677,hash})});
  const res=await gasRoute(request,env,async()=>session);
  if(!res.ok)throw Error('fee');
  return (await res.json()).stage;
}
export async function oneTouchRoute(req,env,readSession,bot=rpc,polygon=polygonRPC,fee=feeStage){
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
  if(!session?.ownerKey || !session.oneTouchRef || session.oneTouchRef!==input.ref || session.address!==input.owner ||
    session.address===input.ref || !['137','677'].includes(session.chainId) || Number(session.chainId)!==input.chainId)return fail('signin',403);
  if(session.chainId!=='677')return fail('polygon');
  // Never let a browser with cached AGR-only calldata advance a receipt order.
  if((receiptMode || input.sale!=null) && input.sale!==route.sale)return fail('changed');
  const owner=session.address,ref=session.oneTouchRef;
  try{
    const stub=env.WALLET_ACCESS.get(env.WALLET_ACCESS.idFromName('one-touch:ilo:v1:'+owner));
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
    if(p?.completed)return fail('member');

    const block=await finalized(bot),call=reader(bot,block);
    const network={send:bot};
    // A rejected wallet prompt must not permanently bind a nonmember.
    // Keep a short review lease, then allow a fresh signed referral only
    // before any join, with no broadcast pending for the reserved nonce.
    let priorVersion;
    if(p && p.ref!==ref){
      if(p.joined || (p.slot && (p.slot.step!=='join' || Date.now()<p.slot.until ||
         BigInt(await bot('eth_getTransactionCount',[owner,'pending']))!==BigInt(p.slot.nonce))))return fail('original');
      priorVersion=p.version;
      p=null;
    }
    // Recover an already broadcast transaction even if TokenPocket closed or
    // its hash changed on repricing. Never advance on an unrelated transaction.
    if(p?.slot){
      const {step,nonce,first}=p.slot;
      const found=await transactionAtNonce(network,owner,BigInt(nonce),first,block);
      if(found){
        const tx=found.tx,wanted=transaction(p,step);
        if(!found.success || tx.to?.toLowerCase()!==wanted.to.toLowerCase() ||
           tx.input?.toLowerCase()!==wanted.data || BigInt(tx.value)!==0n){
          await save({...p,slot:null});
          return fail('recheck');
        }
        const {receipt,tx:confirmed}=await finalizedTx(network,677,tx.hash);
        if(ethers.getAddress(confirmed.from)!==owner || BigInt(confirmed.nonce)!==BigInt(nonce) ||
          !verify(p,step,receipt.logs))return fail('evidence');
        const stage=await fee(env,session,tx.hash);
        if(!['free','paid','included'].includes(stage))return reply({...releaseFields,fee:tx.hash,step,amount:p.amount});
        await save({...p,slot:null,joined:p.joined || step==='join',completed:step==='subscribe',last:tx.hash});
        if(p.completed)return reply({...releaseFields,completed:true,hash:p.last,amount:p.amount,...outputs(BigInt(p.amount))});
      }
    }
    const [[level,parent],other]=await Promise.all([call(registry,'members',owner),existingPolygon(env,owner,polygon)]);
    if(other || (level && !p?.joined))return fail('member');
    if(p?.joined && (!level || parent!==ref))return fail('evidence');
    if(!p?.joined){
      const issued=await enrollmentInvite(env,ref,'issued');
      const signature=issued ||
        (ref===rootReferrer && await enrollmentInvite(env,ref,'default'));
      if(!signature || (input.signature && signature.toLowerCase()!==input.signature.toLowerCase()) ||
        (p && p.signature!==signature) || !(await call(registry,'validInvite',ref,signature))[0])return fail('invite');
      p??={owner,ref,signature,version:priorVersion,kind:issued?'issued':'default',sale:route.sale,order:'0',joined:false};
    }
    const view=await inspect(bot,block,p);
    if(!view)return fail('closed');
    const pending=await bot('eth_getTransactionCount',[owner,'pending']);
    if(p.slot && BigInt(p.slot.nonce)!==BigInt(pending))return fail('pending');
    if(!amount)return reply({...releaseFields,...view,amount:p.joined?p.amount:undefined,joined:p.joined,signature:p.signature});
    if(p.joined && p.amount!==String(amount))return fail('changed');
    if(amount<BigInt(view.min) || amount>BigInt(view.max) || amount>BigInt(view.balance))return fail('amount');
    const allowed=BigInt(view.allowance);
    const step=!p.joined?'join':allowed>=amount?'subscribe':allowed?'reset':'approve';
    if(p.slot && p.slot.step!==step)return fail('changed');
    if(step==='join'){
      // Use the same parent reservation, invite and gas checks as ordinary
      // registration. This also guards against conflicting cross-chain orders.
      const url=new URL('/api/referrals/join-cost',session.origin);
      const request=new Request(url,{method:'POST',headers:{Origin:url.origin,'Content-Type':'application/json'},
        body:JSON.stringify({ref,kind:p.kind,who:owner,inviteHash:ethers.keccak256(p.signature)})});
      const result=await referralsRoute(request,env,async()=>session,null,bot,polygon);
      if(!result.ok)return fail('parent');
      const {gas,gasPrice,balance}=await result.json();
      if(BigInt(balance)<BigInt(gas)*BigInt(gasPrice))return fail('gas');
    }
    // The signup call carries no amount. A user can correct the amount
    // before signing it, never once registration is finalized.
    if(!p.slot || p.amount!==String(amount))await save({...p,amount:String(amount),slot:{nonce:pending,step,first:block.number,until:Date.now()+120000}});
    return reply({...releaseFields,step,nonce:p.slot.nonce,order:p.order,signature:p.signature,amount:p.amount});
  }catch(err){
    return err.message==='changed'?fail('changed'):fail('unavailable',503);
  }
}
