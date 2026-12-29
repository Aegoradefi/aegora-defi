import {createV2Chain} from '../one-touch/v2-chain.mjs';
import {polygon} from '../one-touch/polygon.mjs';
export {adminPlan} from './polygon-v2-plan.mjs';

export const operator='0x4697F6d7f01E04D2Ae066C3f8183415cAFe10D0C';
const registryHash='0xe50bcdfc687268a61230b0adc7db730a1165b175b093b2c49dd8141bd02778e7';
const stableHash='0x7dbf0ee7d6d69b563891ceb7056cf0ff0fa09d21a48e5f812d89981c2ef95944';
const ensure=ok=>{if(!ok)throw Error('Polygon 배포 정보 또는 운영 지갑을 다시 확인하세요.');};
const names=['activate','pauseDeposits','resumeDeposits','finalize'];
const functions={activate:names[0],pause:names[1],resume:names[2],finalize:names[3]};
const ends=1801785600n;
export async function reviewV2(e,provider,plan,clock=()=>Math.floor(Date.now()/1000),step=()=>{}){
  const custody=plan?.mode==='custody-only';
  ensure(plan && plan.chainId===137 && plan.cap==='200000000000' && (plan.mode==='dao'||custody));
  const {sale,action,dao,governor,hashes,cap,hash,nonce}=plan;
  const rpc=(method,...params)=>provider.request({method,params});
  const q=e.toQuantity;
  const verifyWallet=async()=>{
    const [id,accounts,pending,latest]=await Promise.all([rpc('eth_chainId'),rpc('eth_accounts'),
      rpc('eth_getTransactionCount',operator,'pending'),rpc('eth_getTransactionCount',operator,'latest')]);
    ensure(BigInt(id)===137n && e.getAddress(accounts[0])===operator);
    step('nonce');
    ensure(pending===nonce && latest===nonce);
  };
  step('wallet');
  await verifyWallet();
  step('block');
  const head=await rpc('eth_getBlockByNumber','finalized',false);
  ensure(head && e.isHexString(head.hash,32) && /^0x(0|[1-9a-f][0-9a-f]*)$/i.test(head.number));
  const stamp=BigInt(head.timestamp),now=BigInt(clock());
  step('time');
  ensure(stamp>=now-180n && stamp<=now+30n);
  step('contract');
  const tx={from:operator,value:'0x0',chainId:'0x89',nonce};
  const abi=new e.Interface(['function governor() view returns(address)','function startsAt() view returns(uint256)',
    ...names.map(n=>'function '+n+'()')]);
  const get=async(to,fn)=>{
    const raw=await rpc('eth_call',{to,data:abi.encodeFunctionData(fn)},head.number);
    return abi.decodeFunctionResult(fn,raw)[0];
  };
  // Construction compares the predicted token addresses and all pinned code identities.
  const chain=createV2Chain(e,provider,plan,operator,clock);
  if(action==='deploy'){
    ensure(stamp<ends && now<ends && sale===e.getCreateAddress({from:operator,nonce}));
    ensure(plan.usdr===e.getCreateAddress({from:sale,nonce:1}) && plan.agr===e.getCreateAddress({from:sale,nonce:2}));
    // These independent reads share one finalized block. Also check the
    // predicted address at latest, never just at the older finalized block.
    const pins=[[polygon.registry,registryHash],[polygon.stable,stableHash],
      ...(custody?[]:[[dao,hashes.dao],[governor,hashes.governor]])];
    const [existing,...codes]=await Promise.all([rpc('eth_getCode',sale,'latest'),
      ...pins.map(([addr])=>rpc('eth_getCode',addr,head.number))]);
    ensure(existing==='0x' && codes.every((code,i)=>code!=='0x' && e.keccak256(code)===pins[i][1]));
    ensure(custody || await get(dao,'governor')===governor);
    const args=e.AbiCoder.defaultAbiCoder().encode(custody?['uint256']:['uint256','address'],custody?[cap]:[cap,dao]);
    ensure(e.isHexString(plan.init,true) && plan.init.endsWith(args.slice(2)) && plan.init.length>args.length);
    tx.data=plan.init;
  }else{
    ensure(Object.hasOwn(functions,action));
    const start=await get(sale,'startsAt');
    const s=await chain.snapshot();
    if(action==='activate')ensure(start===0n && !s.finalized && !s.ready && !s.paused && !s.raised && stamp<ends && now<ends);
    if(action==='pause')ensure(start>0n && !s.paused);
    if(action==='resume')ensure(start>0n && s.paused);
    if(action==='finalize')ensure(start>0n && !s.finalized && (stamp>=ends || s.raised+s.min>s.cap));
    tx.to=sale;tx.data=abi.encodeFunctionData(functions[action]);
  }
  ensure(e.keccak256(tx.data)===hash);
  step('gas');
  const [gas,price,balance,canonical]=await Promise.all([rpc('eth_estimateGas',tx),rpc('eth_gasPrice'),
    rpc('eth_getBalance',operator,'latest'),rpc('eth_getBlockByNumber',head.number,false)]);
  ensure(BigInt(gas)>0n && BigInt(price)>0n);
  step('block');
  ensure(canonical.hash===head.hash && canonical.number===head.number);
  tx.gas=q((BigInt(gas)*120n+99n)/100n);tx.gasPrice=q(BigInt(price));
  const gasWei=BigInt(tx.gas)*BigInt(tx.gasPrice);
  step('balance');
  ensure(gasWei<=BigInt(balance));
  step('wallet');
  await verifyWallet();
  step('contract');
  return {tx,action,sale,dao,governor,cap,hash,gasWei,mode:plan.mode};
}
