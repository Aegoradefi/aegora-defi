import ethers from '../public/evm/ethers.umd.min.js';
import {v2Release} from '../site/one-touch/v2-release.mjs';
import {polygon,polygonRoute} from '../site/one-touch/polygon.mjs';
import config from '../closed-beta/ilo-config.json' with {type:'json'};
import {readAiPayment} from './ai-payments.mjs';
import {USDT,operator} from '../closed-beta/bot.mjs';
import {revenueVault} from './ai-deployment.mjs';
import {registry,feeBps,serviceFee,finalizedReceipt,transactionAtNonce,paymentRequest} from '../contracts/operator/membership-gas.mjs';
import {deployment} from './polygon-launch.mjs';

export const feeActions=new Set(['fee-pending','fee-review','fee-prepare','fee-confirm','fee-report']);
const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store',Vary:'Cookie'}});
const problem=(error,status=409)=>reply({error},status);
const hash=x=>typeof x==='string' && ethers.isHexString(x,32);
const hex=x=>typeof x==='string' && /^0x[0-9a-f]{1,64}$/i.test(x);
const keyFor=(chain,tx)=>'gas-fee:'+chain+':'+tx;
const join=new ethers.Interface(['function join(address,bytes)']);
const currencies=[56,137,677];
const approval=new ethers.Interface(['function approve(address,uint256)']);
const pendingKey=(payer,chainId)=>'fee-open:'+chainId+':'+payer+':';
const v2Paid=new ethers.Interface(['function subscribe(bytes32,uint256)','function withdraw(bytes32,uint256,uint256)']);
export function ordinaryPayment(target,tx,release=v2Release){
  if(target!==137 || release?.chainId!==137 || !release.sale || release.sale===ethers.ZeroAddress)return false;
  try{
    const to=ethers.getAddress(tx.to),data=tx.input.toLowerCase();
    if(BigInt(tx.value)!==0n)return false;
    const token=to===polygon.stable;
    if(!token && to!==release.sale)return false;
    const iface=token?approval:v2Paid;
    const call=iface.parseTransaction({data});
    if(!call || iface.encodeFunctionData(call.name,call.args)!==data)return false;
    return token?call.args[0]===release.sale:call.args[0]!==ethers.ZeroHash && call.args[1]>0n;
  }catch{return false;}
}
async function isMemberCall(target,tx,original,payer,rpc){
  const route=config[target===677?'bot-usdt':'pol-usdc'];
  const receiptSale=target===137?polygonRoute?.sale:null;
  const to=ethers.getAddress(tx.to);
  if(BigInt(tx.value)!==0n || !tx.input || tx.input==='0x')return false;
  if(ordinaryPayment(target,tx) || [route.sale,route.vault,receiptSale].includes(to))return true;
  const asset=target===677?USDT:'0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359'.toLowerCase();
  if(to.toLowerCase()===asset.toLowerCase() && tx.input.startsWith(approval.getFunction('approve').selector)){
    const [spender]=approval.decodeFunctionData('approve',tx.input);
    if([route.sale,route.vault,receiptSale].includes(spender))return true;
    if(!route.sale)return false;
    const sale=new ethers.Interface(['function settlement() view returns(address)']);
    const result=await rpc.send('eth_call',[{to:route.sale,data:sale.encodeFunctionData('settlement')},tx.blockNumber]);
    return spender!==ethers.ZeroAddress && sale.decodeFunctionResult('settlement',result)[0]===spender;
  }
  if(target===677 && tx.input.startsWith('0xa9059cbb')){
    const ai=await readAiPayment({address:payer,hash:original},route.sale,(method,args)=>rpc.send(method,args));
    return ai?.agr===to;
  }
  return false;
}
function receiptCost(r,tx){
  const price=r.effectiveGasPrice??(BigInt(tx.type??0)<=1n?tx.gasPrice:null);
  if(!hex(price) || !hex(r.gasUsed) || BigInt(r.gasUsed)<=0n)throw Error('Missing transaction cost');
  return BigInt(price)*BigInt(r.gasUsed);
}
const transfer=b=>({from:b.payer,to:revenueVault,chainId:ethers.toQuantity(b.chainId),
  value:ethers.toQuantity(BigInt(b.feeWei)),data:b.id,nonce:ethers.toQuantity(BigInt(b.nonce))});
function matches(tx,b){
  const req=transfer(b);
  return ethers.getAddress(tx.from)===req.from && ethers.getAddress(tx.to)===req.to &&
    BigInt(tx.value)===BigInt(req.value) && tx.input?.toLowerCase()===req.data && BigInt(tx.nonce)===BigInt(req.nonce);
}
// Each payment is tied to one finalized, signed app transaction. Never add a fee to the fee transfer.
export async function gasFee(storage,env,{action,input,session,target},network){
  try{
    if(action==='fee-report'){
      if(session.address!==operator || Number(session.chainId)!==target || (target===137 && !session.ownerKey))return problem('Forbidden',403);
      const totals=await storage.get('fee-totals')||{},due=await storage.get('fee-due')||{};
      const recent=await storage.list({prefix:'fee-event:',reverse:true,limit:10});
      const failures=await storage.list({prefix:'fee-failure:',reverse:true,limit:10});
      return reply({target,revenueVault,totals,due,rows:[...recent.values()],failures:[...failures.values()]});
    }
    const chainId=Number(session.chainId),payer=session.address;
    if(!currencies.includes(chainId) || payer===operator || !session.ownerKey && chainId!==target)return problem('Forbidden',403);
    const prefix=pendingKey(payer,chainId);
    if(action==='fee-pending'){
      const open=await storage.list({prefix,limit:25});
      return reply([...open.values()]);
    }
    if(!hash(input.hash))return problem('Invalid transaction hash',400);
    const original=input.hash.toLowerCase(),key=keyFor(chainId,original);
    const rpc=network(chainId);
    let bill=await storage.get(key);
    if(!bill){
      const {tx,receipt}=await finalizedReceipt(rpc,chainId,original);
      if(BigInt(receipt.status)===0n)return reply({stage:'reverted'});
      if(ethers.getAddress(tx.from)!==payer || !tx.to || ethers.getAddress(tx.to)===revenueVault)return problem('Not a billable transaction');
      let orderKey=null,extra=0n;
      if(input.key){
        if(!hash(input.key))return problem('Invalid order');
        orderKey='gas-order:'+input.key;
        const order=await storage.get(orderKey);
        if(!order || order.payer!==payer || order.chainId!==chainId || order.targetChainId!==target ||
          order.stage!=='fee_due' || order.feeBps!==feeBps || order.paymentHash!==original)
          return problem('Check payment evidence first');
        const expected=paymentRequest(order);
        if(tx.input!==expected.data || ethers.getAddress(tx.to)!==operator || BigInt(tx.value)!==BigInt(expected.value))
          return problem('Wrong gas payment');
        extra=serviceFee(BigInt(order.baseWei));
      }else{
        if(chainId!==target || ethers.getAddress(tx.to)===operator)return problem('Wrong transaction network');
        // A funded order already collected the signup surcharge on the source chain.
        if(tx.input?.startsWith(join.getFunction('join').selector)){
          if(BigInt(tx.value)!==0n)return problem('Unexpected membership amount');
          const address=target===137?(await deployment(env))?.address:registry;
          if(!address || ethers.getAddress(tx.to)!==ethers.getAddress(address))return problem('Wrong membership registry');
          const active=await storage.get('gas-active:'+payer);
          const order=active && await storage.get('gas-order:'+active);
          if(order?.stage==='funded' && order.payer===payer && order.referrer===join.decodeFunctionData('join',tx.input)[0] &&
            (!order.targetRegistry || order.targetRegistry===ethers.getAddress(address)))return reply({stage:'included'});
        }else if(!await isMemberCall(target,tx,original,payer,rpc))return problem('Not an Aegora transaction');
      }
      const gas=receiptCost(receipt,tx),amount=serviceFee(gas)+extra;
      if(!amount)return reply({stage:'free'});
      const id=ethers.solidityPackedKeccak256(['string','uint256','uint256','address','address','bytes32','uint256'],
        ['Aegora gas fee v1',target,chainId,payer,revenueVault,original,amount]);
      bill=await storage.transaction(async db=>{
        const old=await db.get(key);
        if(old)return old;
        const entry={payer,original,chainId,target,orderKey,id,revenueVault,feeBps,gasWei:String(gas),
          orderFeeWei:String(extra),feeWei:String(amount),stage:'due'};
        const due=await db.get('fee-due')||{};
        due[chainId]=String(BigInt(due[chainId]||0)+amount);
        await db.put('fee-due',due);
        await db.put(prefix+original,{payer,chainId,target,hash:original,orderKey:input.key,orderFeeWei:String(extra)});
        await db.put(key,entry);
        return entry;
      });
    }
    if(bill.payer!==payer || bill.target!==target || bill.revenueVault!==revenueVault)return problem('Forbidden',403);
    if(bill.stage!=='due' || (action==='fee-review' && bill.nonce==null))return reply(bill);
    async function confirm(paymentHash){
      const {tx,receipt}=await finalizedReceipt(rpc,chainId,paymentHash);
      if(!matches(tx,bill))return problem('Transfer does not match the fee');
      const saved=await storage.transaction(async db=>{
        const current=await db.get(key);
        if(current.stage!=='due')return current;
        if(current.nonce!==bill.nonce)return null;
        const order=bill.orderKey && await db.get(bill.orderKey);
        if(bill.orderKey && (order?.stage!=='fee_due' || order.paymentHash!==original))return null;
        if(BigInt(receipt.status)===0n){
          // The original succeeded. Preserve the outstanding balance, but never
          // renew this transfer, mark it paid or authorize a sponsored payout.
          const failed={...current,stage:'transfer_failed',paymentHash};
          if(order)await db.put(bill.orderKey,{...order,stage:'fee_failed',feeFailureHash:paymentHash,revision:order.revision+1});
          // Archive the evidence outside the actionable queue so an unrelated
          // future transaction cannot bring up this failed payment again.
          await db.delete(prefix+original);
          await db.put('fee-failure:'+Date.now()+':'+original,failed);
          await db.put(key,failed);
          return failed;
        }
        if(order)await db.put(bill.orderKey,{...order,stage:order.late?'late':'paid',feeHash:paymentHash,revision:order.revision+1});
        const totals=await db.get('fee-totals')||{};
        totals[chainId]=String(BigInt(totals[chainId]||0)+BigInt(bill.feeWei));
        const paid={...current,stage:'paid',paymentHash};
        await db.delete(prefix+original);
        await db.put(key,paid);
        const due=await db.get('fee-due')||{};
        due[chainId]=String(BigInt(due[chainId])-BigInt(bill.feeWei));
        await db.put('fee-due',due);
        await db.put('fee-totals',totals);
        await db.put('fee-event:'+Date.now()+':'+original,paid);
        return paid;
      });
      return saved?reply(saved):problem('Fee changed');
    }
    if(action==='fee-confirm'){
      if(!hash(input.paymentHash) || bill.nonce==null)return problem('Check the fee transfer');
      try{return await confirm(input.paymentHash.toLowerCase());}
      catch(error){
        if(error.message!=='Awaiting a successful finalized transaction')throw error;
        // A wallet speed-up may have replaced the original hash. Only the
        // transaction at the existing reservation can complete this bill.
      }
    }else if(action!=='fee-prepare' && action!=='fee-review')return problem('Unknown fee operation',400);
    const [id,head]=await Promise.all([rpc.send('eth_chainId',[]),rpc.send('eth_getBlockByNumber',['finalized',false])]);
    if(BigInt(id)!==BigInt(chainId) || !hash(head?.hash) || !hex(head.number))return problem('Check network or revenue wallet');
    if(bill.nonce!=null){
      const found=await transactionAtNonce(rpc,payer,BigInt(bill.nonce),bill.block,head);
      if(found){
        if(!matches(found.tx,bill))return reply({stage:'transfer_unverified'});
        return await confirm(found.tx.hash.toLowerCase());
      }
      if(action==='fee-confirm')return problem('Awaiting a successful finalized transaction',422);
      // An empty lookup is not evidence that the wallet never signed. Only a
      // known pre-signature cancellation may reopen the same unused nonce.
      if(!bill.attempt || input.unsignedAttempt!==bill.attempt)return reply({stage:'transfer_pending'});
    }
    const [pending,code]=await Promise.all([rpc.send('eth_getTransactionCount',[payer,'pending']),rpc.send('eth_getCode',[revenueVault,'latest'])]);
    if(!hex(pending) || code!=='0x')return problem('Check network or revenue wallet');
    if(bill.nonce!=null && BigInt(pending)!==BigInt(bill.nonce))return reply({stage:'transfer_pending'});
    if(action==='fee-review')return reply(bill);
    // The initiating tab can identify its own interrupted preparation even
    // if the response is lost before any wallet prompt. Never reuse its ID.
    const attempt=typeof input.attempt==='string' && /^[0-9a-f-]{36}$/i.test(input.attempt) &&
      input.attempt!==bill.attempt?input.attempt:crypto.randomUUID();
    const draft=await storage.transaction(async db=>{
      const current=await db.get(key);
      if(current.stage!=='due' || current.nonce!==bill.nonce || current.attempt!==bill.attempt)return null;
      const next={...current,nonce:String(BigInt(pending)),block:current.block??head.number,attempt};
      await db.put(key,next);
      return next;
    });
    return draft?reply({...draft,tx:transfer(draft)}):problem('Fee changed');
  }catch(e){
    return problem(e.message==='Awaiting a successful finalized transaction'?e.message:'Fee verification unavailable',422);
  }
}
