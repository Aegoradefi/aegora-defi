// Historical records are never collected again. Keep paid receipts intact,
// including a transfer that was already sent before the cutover.
import ethers from '../public/evm/ethers.umd.min.js';
import {operator} from '../closed-beta/bot.mjs';
import {revenueVault} from './ai-deployment.mjs';
import {finalizedTx} from '../contracts/operator/membership-gas.mjs';

export const feeActions=new Set(['fee-pending','fee-review','fee-prepare','fee-confirm','fee-report']);
const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store',Vary:'Cookie'}});
const fail=(status=409)=>reply({error:'Invalid historical receipt'},status);
const waived={stage:'free',waived:true};
export const releaseOrder=o=>o?.stage==='fee_due' && o.paymentHash && o.feeBps===5000 && !o.feeHash ?
  {...o,stage:o.late?'late':'paid',feeWaived:true,revision:o.revision+1}:o;

// Migrate in bounded batches. Both desks also apply the waiver on reads
// before a migration reaches that wallet. Never mark a waiver as revenue.
export async function waiveLegacy(storage){
  if(await storage.get('fees-v3-done'))return;
  await storage.transaction(async db=>{
    const entries=await db.list({prefix:'fee-open:',limit:40});
    for(const [key,record] of entries){
      const id='gas-fee:'+record.chainId+':'+record.hash;
      const bill=await db.get(id);
      if(bill?.stage==='due')await db.put(id,{...bill,stage:'waived'});
      if(bill?.orderKey){
        const o=await db.get(bill.orderKey),released=releaseOrder(o);
        if(o!==released)await db.put(bill.orderKey,released);
      }
      await db.delete(key);
    }
    if(!await db.get('fee-waiver-v3')){
      await db.put('fee-waiver-v3',{amounts:(await db.get('fee-due'))||{},at:Date.now()});
      await db.put('fee-due',{});
    }
    if(entries.size<40)await db.put('fees-v3-done',true);
  });
}
export async function gasFee(storage,env,{action,input,session,target},network){
  const payer=session.address,chainId=Number(session.chainId);
  if(action==='fee-report'){
    if(payer!==operator || chainId!==target || (target===137&&!session.ownerKey))return fail(403);
    const rows=await storage.list({prefix:'fee-event:',reverse:true,limit:10});
    return reply({target,revenueVault,waiversComplete:!!await storage.get('fees-v3-done'),totals:await storage.get('fee-totals')||{},due:{},rows:[...rows.values()]});
  }
  if(![56,137,677].includes(chainId)||payer===operator||(!session.ownerKey&&chainId!==target))return fail(403);
  if(action==='fee-pending')return reply([]);
  if(!ethers.isHexString(input.hash,32))return fail(400);
  const key='gas-fee:'+chainId+':'+input.hash.toLowerCase();
  const bill=await storage.get(key);
  if(!bill)return reply(waived);
  if(bill.payer!==payer || bill.target!==target || bill.revenueVault!==revenueVault)return fail(403);
  if(bill.stage==='paid')return reply(bill);
  if(action!=='fee-confirm')return reply(waived);
  if(bill.nonce==null || !ethers.isHexString(input.paymentHash,32))return fail();
  const paymentHash=input.paymentHash.toLowerCase();
  const {tx}=await finalizedTx(network(chainId),chainId,paymentHash);
  if(ethers.getAddress(tx.from)!==payer || ethers.getAddress(tx.to)!==revenueVault ||
    BigInt(tx.value)!==BigInt(bill.feeWei)||tx.input.toLowerCase()!==bill.id||BigInt(tx.nonce)!==BigInt(bill.nonce))return fail();
  return reply(await storage.transaction(async db=>{
    const current=await db.get(key);
    if(current.stage==='paid')return current;
    const paid={...current,stage:'paid',paymentHash};
    if(current.orderKey){
      const o=await db.get(current.orderKey);
      if(o && o.paymentHash===current.original){
        const released=releaseOrder(o);
        await db.put(current.orderKey,{...released,feeHash:paymentHash,feeWaived:false,revision:o.revision+1});
      }
    }
    const totals=await db.get('fee-totals')||{};
    totals[chainId]=String(BigInt(totals[chainId]||0)+BigInt(bill.feeWei));
    await db.put('fee-totals',totals);
    await db.put(key,paid);
    await db.put('fee-event:'+Date.now()+':'+current.original,paid);
    return paid;
  }));
}
