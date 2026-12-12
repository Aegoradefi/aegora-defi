import {checkGasParent} from './referrals.mjs';
import ethers from '../public/evm/ethers.umd.min.js';
import {operator} from '../closed-beta/bot.mjs';
import {enrollmentInvite} from './referrals.mjs';
import {deployment} from './polygon-launch.mjs';
import {currentQuote,cents,paused} from '../site/membership/checkout.mjs';
import {feeActions,gasFee,releaseOrder,waiveLegacy} from './gas-fees.mjs';
import {feeBps,registry,feeOrder,paymentRequest,estimateJoin,preparePayout,payoutSlot,paymentEvidence,verifyPayout,sourcePaymentAtNonce} from '../contracts/operator/membership-gas.mjs';

const urls={56:'https://bsc-dataseed.bnbchain.org',137:'https://polygon-bor-rpc.publicnode.com',677:'https://rpc.botchain.ai'};
const scale=10n**18n;
const result=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store',Vary:'Cookie'}});
// Check again on checkout using the saved order, including when a user
// resumes an older quote. Never interrupt evidence submission or recovery.
export async function checkedGasDesk(storage,env,request,check=checkGasParent){
  const {action,session,input}=request;
  if(action==='request' || action==='checkout'){
    const checkout=action==='checkout';
    const order=checkout?await gasDesk(storage,env,{...request,action:'order'}):null;
    if(order && !order.ok)return order;
    const saved=checkout?await order.json():null;
    if(checkout && (!saved || saved.payer!==session.address || saved.id!==input.id ||
        !['quoted','checkout'].includes(saved.stage)))return result({error:'Quote expired or changed'},409);
    const ref=checkout?saved.referrer:input.referrer;
    if(!ethers.isAddress(ref))return result({error:'Invalid source wallet'},400);
    const target=(checkout?saved:input).targetChainId??677;
    if(![677,137].includes(target))return result({error:'wrong_network'},400);
    try{
      const mismatch=await check(env,session.address,ethers.getAddress(ref),checkout,target);
      if(mismatch)return result({error:mismatch},409);
    }catch{return result({error:'verification_unavailable'},503);}
  }
  return gasDesk(storage,env,request);
}

export function quoteAmounts(gasWei,rateWei,priceE8) {
  if(gasWei<=0n || rateWei<=0n)throw Error('Invalid gas estimate or exchange rate');
  const cost=gasWei*rateWei;
  const base=(cost+scale-1n)/scale;
  const fee=cents(priceE8);
  return {baseWei:String(base),feeWei:String(fee),amountWei:String(base+fee)};
}
function chain(id) {
  return {send:async(method,params)=>{
    const r=await fetch(urls[id],{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(10000),
      body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});
    if(!r.ok)throw Error('Network unavailable');
    const data=await r.json();
    if(data.error || !Object.hasOwn(data,'result'))throw Error('RPC did not confirm the request');
    return data.result;
  }};
}
const allowedSource=id=>id==='56'||id==='137';
const isHash=s=>typeof s==='string' && /^0x[0-9a-f]{64}$/i.test(s);
const orderKey=id=>'gas-order:'+id;
const activeKey=payer=>'gas-active:'+payer;
const queueKey=id=>'gas-queue:'+id;
const isOperator=(s,target)=>s?.address===operator && s.chainId===String(target) &&
  (target===677 || (target===137 && s.ownerKey===true));
const protectedActions=new Set(['queue','quote','prepare','payout','accept-late','fee-report']);
const targetFor=input=>input.targetChainId===undefined?677:input.targetChainId;
// Each membership network has a separate queue, reserve balance and payout nonce space.
export const desk=(env,target)=>env.WALLET_ACCESS.get(env.WALLET_ACCESS.idFromName(
  target===677?'membership-gas-desk-v1':'membership-gas-desk:137:v1'));

export async function gasRoute(req,env,readSession){
  if(req.method!=='POST' || req.headers.get('Origin')!==new URL(req.url).origin ||
      req.headers.get('Content-Type')?.split(';')[0]!=='application/json')return result(null,403);
  const session=await readSession(req,env);
  if(!session || (!isOperator(session,677) && !(session.ownerKey===true && [ '56','137','677' ].includes(session.chainId))))return result(null,403);
  const raw=await req.text();if(raw.length>1800)return result(null,413);
  let input;try{input=JSON.parse(raw);}catch{return result(null,400);}
  if(!input || typeof input!=='object')return result(null,400);
  const action=new URL(req.url).pathname.split('/').pop();
  if(!feeActions.has(action) && !['order','request','queue','quote','checkout','payment','prepare','payout','accept-late','cancel'].includes(action))return result(null,404);
  const target=targetFor(input);
  if(![677,137].includes(target) || Object.hasOwn(input,'targetRegistry'))return result(null,400);
  if((protectedActions.has(action) || session.address===operator) && !isOperator(session,target))return result(null,403);
  return desk(env,target).fetch('https://internal/membership-gas',{method:'POST',body:JSON.stringify({action,input,session:{address:session.address,chainId:session.chainId,ownerKey:session.ownerKey===true}})});
}

export async function gasDesk(storage,env,{action,input,session},network=chain,inviteLookup=enrollmentInvite,now=()=>Math.floor(Date.now()/1000),getQuote=currentQuote){
  const target=targetFor(input);
  if(![677,137].includes(target))return result(null,400);
  const payer=session.address,admin=isOperator(session,target);
  const destination=network(target);
  async function estimate(order){
    const contract=target===677?registry:(await deployment(env))?.address;
    if(!contract || (order.targetRegistry && order.targetRegistry!==ethers.getAddress(contract)))return null;
    const targetRegistry=ethers.getAddress(contract);
    const invite=await inviteLookup(env,order.referrer,order.invitation,{chainId:target,registry:targetRegistry});
    if(!invite)return null;
    return {...await estimateJoin(destination,order,invite,{chainId:target,registryAddress:targetRegistry}),targetRegistry};
  }
  const problem=(error,status=409)=>result({error},status);
  async function update(o,expected,patch,txExtra){
    return storage.transaction(async tx=>{
      const current=await tx.get(orderKey(o.key));
      if(!current || current.stage!==expected || current.revision!==o.revision)return null;
      if(txExtra && !await txExtra(tx))return null;
      const next={...current,...patch,revision:current.revision+1};
      await tx.put(orderKey(o.key),next);
      if(next.stage==='funded'||next.stage==='cancelled')await tx.delete(queueKey(o.key));
      return next;
    });
  }
  async function finishPayout(o,hash) {
    await verifyPayout(destination,o,hash);
    const saved=await update(o,'paying',{stage:'funded',payoutHash:hash.toLowerCase()},async tx=>{
      const reserved=BigInt(await tx.get('gas-reserved')||0);
      await tx.put('gas-reserved',String(reserved-BigInt(o.reserveWei)));
      return true;
    });
    return saved;
  }
  try{
    if((protectedActions.has(action) || payer===operator) && !admin)return problem('Forbidden',403);
    if(feeActions.has(action) || action==='queue')await waiveLegacy(storage);
    if(feeActions.has(action))return gasFee(storage,env,{action,input,session,target},network);
    if(action==='queue'){
      const waiting=await storage.list({prefix:'gas-queue:',limit:50,startAfter:isHash(input.after)?queueKey(input.after):undefined});
      if(!waiting.size)return result([]);
      const rows=await storage.get([...waiting.values()]);
      return result([...waiting.values()].map(k=>releaseOrder(rows.get(k))));
    }
    const key=input.key || await storage.get(activeKey(payer));
    let o=isHash(key)?await storage.get(orderKey(key)):null;
    if(o && targetFor(o)!==target)return problem('Wrong membership chain',403);
    if(o && !admin && o.payer!==payer)return problem('Forbidden',403);
    if(o?.stage==='fee_due'){
      o=await storage.transaction(async tx=>{
        const current=await tx.get(orderKey(key)),released=releaseOrder(current);
        if(released!==current)await tx.put(orderKey(key),released);
        return released;
      });
    }
    if(action==='order')return result(o||null);
    if(target===677 && (action==='request'||action==='quote'||action==='checkout'))return problem(paused);
    if(action==='request'){
      if(!allowedSource(session.chainId) || Number(session.chainId)===target || !ethers.isAddress(input.referrer) || payer===operator)return problem('Invalid source wallet',400);
      const referrer=ethers.getAddress(input.referrer);
      const quote=await estimate({payer,referrer,invitation:input.invitation});
      if(!quote)return problem('A registered referral invitation is required');
      const newKey=ethers.hexlify(crypto.getRandomValues(new Uint8Array(32)));
      return result(await storage.transaction(async tx=>{
        const active=await tx.get(activeKey(payer)), previous=active?await tx.get(orderKey(active)):null;
        if(previous && previous.stage!=='cancelled')return previous;
        const next={key:newKey,payer,referrer,targetChainId:target,targetRegistry:quote.targetRegistry,invitation:input.invitation,chainId:Number(session.chainId),stage:'requested',revision:1};
        await tx.put(orderKey(newKey),next);await tx.put(activeKey(payer),newKey);await tx.put(queueKey(newKey),orderKey(newKey));
        return next;
      }));
    }
    if(!o)return problem('Order not found',404);
    const src=network(o.chainId);
    if(action==='cancel'){
      if(o.stage==='checkout'){
        const hash=await sourcePaymentAtNonce(src,o);
        if(hash)return result({error:'Source payment located',hash},409);
        const saved=await update(o,'checkout',{stage:'cancelled'},async tx=>{
          await tx.put('gas-reserved',String(BigInt(await tx.get('gas-reserved')||0)-BigInt(o.reserveWei)));return true;
        });
        return saved?result(saved):problem('Order changed');
      }
      if(o.stage!=='requested' && o.stage!=='quoted')return problem('Payment review required');
      return result(await update(o,o.stage,{stage:'cancelled'}) || o);
    }
    if(action==='quote'){
      if(o.stage!=='requested' && o.stage!=='quoted')return problem('Order already in payment');
      if(typeof input.rate!=='string' || !/^\d{1,15}(\.\d{1,18})?$/.test(input.rate))return problem('Invalid exchange rate',400);
      const checked=await estimate(o);
      if(!checked)return problem('Invitation unavailable');
      const {gas,gasPrice,estimatedWei}=checked;
      const rate=ethers.parseUnits(input.rate,18);
      const start=now();
      const price=await getQuote(ethers,(method,params)=>src.send(method,params),o.chainId,start);
      const amounts=quoteAmounts(estimatedWei,rate,price.priceE8);
      const q={...o,...amounts,...price,version:3,orderNonce:o.key,botWei:String(estimatedWei),validFrom:String(start),
        validUntil:String(Math.min(start+900,Number(price.validUntil))),sponsor:operator};
      delete q.feeBps;
      const order=feeOrder(q);
      const [sourceId,receiverCode,beneficiaryCode,balance,payoutGas]=await Promise.all([
        src.send('eth_chainId',[]),src.send('eth_getCode',[operator,'latest']),destination.send('eth_getCode',[o.payer,'latest']),
        destination.send('eth_getBalance',[operator,'pending']),destination.send('eth_estimateGas',[{from:operator,to:o.payer,value:ethers.toQuantity(estimatedWei),data:order.id}])
      ]);
      if(BigInt(sourceId)!==BigInt(o.chainId)||receiverCode!=='0x'||beneficiaryCode!=='0x')return problem('Unsupported native transfer account');
      if(BigInt(balance)<estimatedWei+BigInt(payoutGas)*gasPrice)return problem('Insufficient gas reserve');
      const saved=await update(o,o.stage,{...order,...amounts,feeBps:undefined,gas:String(gas),gasPrice:String(gasPrice),rate:input.rate,stage:'quoted'});
      return saved?result(saved):problem('Order changed');
    }
    if(action==='checkout'){
      if(o.version!==3)return problem('Quote expired or changed');
      const active=await getQuote(ethers,(method,params)=>src.send(method,params),o.chainId,now(),o.round);
      if(active.collector!==o.collector || active.feeWei!==o.feeWei || active.round!==o.round ||
         Number(o.validUntil)>Number(active.validUntil))return problem('Quote expired or changed');
      if(payer!==o.payer || String(o.chainId)!==session.chainId || input.id!==o.id || now()>=Number(o.validUntil))return problem('Quote expired or changed');
      if(o.stage==='checkout'){
        const pending=await src.send('eth_getTransactionCount',[payer,'pending']);
        if(BigInt(pending)!==BigInt(o.sourceNonce))return problem('Check the original payment hash before retrying');
        return result({order:o,tx:paymentRequest(o)});
      }
      if(o.stage!=='quoted')return problem('Quote expired or changed');
      const checked=await estimate(o);
      if(!checked)return problem('Invitation unavailable');
      const {estimatedWei,gasPrice}=checked;
      if(estimatedWei>BigInt(o.botWei))return problem('Gas estimate increased; request an updated quote');
      const gasLimit=BigInt(await destination.send('eth_estimateGas',[{from:operator,to:o.payer,value:ethers.toQuantity(BigInt(o.botWei)),data:o.id}]));
      const balance=BigInt(await destination.send('eth_getBalance',[operator,'pending']));
      const reserve=BigInt(o.botWei)+gasLimit*gasPrice;
      const [sourceHead,sourceNonce]=await Promise.all([src.send('eth_getBlockByNumber',['finalized',false]),src.send('eth_getTransactionCount',[o.payer,'pending'])]);
      if(!sourceHead?.hash || Number(BigInt(sourceHead.timestamp))>=Number(o.validUntil))return problem('Quote expired');
      const saved=await update(o,'quoted',{stage:'checkout',acceptedAt:now(),reserveWei:String(reserve),sourceBlock:sourceHead.number,sourceNonce:String(BigInt(sourceNonce))},async tx=>{
        const held=BigInt(await tx.get('gas-reserved')||0);
        if(held+reserve>balance)return false;
        await tx.put('gas-reserved',String(held+reserve));return true;
      });
      return saved?result({order:saved,tx:paymentRequest(saved)}):problem('Quote changed or gas reserve unavailable');
    }
    if(action==='payment'){
      if(o.stage!=='checkout' && !(o.stage==='cancelled' && o.acceptedAt))return o.paymentHash===input.hash?result(o):problem('Order is not awaiting payment');
      const {late}=await paymentEvidence(src,o,input.hash);
      const saved=await update(o,o.stage,{stage:late?'late':'paid',feeWaived:o.feeBps===feeBps,late,paymentHash:input.hash.toLowerCase(),reserveWei:o.stage==='cancelled'?'0':o.reserveWei},async tx=>{await tx.put(queueKey(o.key),orderKey(o.key));return true;});
      return saved?result(saved):problem('Order changed');
    }
    if(action==='accept-late'){
      if(o.stage!=='late'||input.hash!==o.paymentHash)return problem('Late payment not found');
      await paymentEvidence(src,o,o.paymentHash);
      const saved=await update(o,'late',{stage:'paid',reviewedLateHash:o.paymentHash});
      return saved?result(saved):problem('Order changed');
    }
    if(action==='prepare'){
      if(o.feeBps===feeBps && !o.feeHash && !o.feeWaived)return problem('Service fee not confirmed');
      if(!['paid','paying'].includes(o.stage))return problem('No finalized payment');
      const slot=await payoutSlot(destination,o);
      if(slot.hash){
        const saved=await finishPayout(o,slot.hash);
        return saved?result({order:saved}):problem('Order changed');
      }
      const tx=await preparePayout(src,destination,{...o,...slot},o.paymentHash);
      if(o.botNonce===slot.botNonce)return result({order:o,tx});
      const saved=await update(o,o.stage,{stage:'paying',...slot},async store=>{
        const lock='gas-nonce:'+slot.botNonce;
        if(await store.get(lock))return false;
        await store.put(lock,o.key);return true;
      });
      return saved?result({order:saved,tx}):problem('Another payout holds this payout nonce');
    }
    if(action==='payout'){
      if(o.stage!=='paying')return o.payoutHash===input.hash?result(o):problem('Payout not prepared');
      const saved=await finishPayout(o,input.hash);
      return saved?result(saved):problem('Order changed');
    }
    return problem('Unknown action',404);
  }catch(error){return problem(error.shortMessage || error.message || 'Verification unavailable',422);}
}
