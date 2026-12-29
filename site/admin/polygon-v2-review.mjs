import {createV2Chain} from '../one-touch/v2-chain.mjs';
import {polygon} from '../one-touch/polygon.mjs';
import * as plans from './polygon-v2-plan.mjs?v=__REVIEW_BUILD__';
export const {adminPlan,iloPlan,iloOpening}=plans;

export const operator='0x4697F6d7f01E04D2Ae066C3f8183415cAFe10D0C';
const registryHash='0xe50bcdfc687268a61230b0adc7db730a1165b175b093b2c49dd8141bd02778e7';
const stableHash='0x7dbf0ee7d6d69b563891ceb7056cf0ff0fa09d21a48e5f812d89981c2ef95944';
const ensure=ok=>{if(!ok)throw Error('Polygon 배포 정보 또는 운영 지갑을 다시 확인하세요.');};
const names=['activate','pauseDeposits','resumeDeposits','finalize'];
const functions={activate:names[0],pause:names[1],resume:names[2],finalize:names[3]};
const ends=1801785600n;
// Keep the failing method when several reads run in parallel, never the
// provider's text, transaction parameters or account data.
export class ReviewReadFailed extends Error {
  constructor(method,error){
    super(method);
    // Surface only a bounded category. Do not treat a refusal as a network outage.
    const code=error?.code;
    this.reason='unknown';
    if([4001,'4001',4100,'4100','ACTION_REJECTED'].includes(code))this.reason='denied';
    else if(code===-32002 || code==='-32002')this.reason='busy';
    else if(code===4900 || code===4901)this.reason='disconnected';
    else if([-32601,'-32601',4200,'4200','UNSUPPORTED_OPERATION'].includes(code))this.reason='unsupported';
    else if(code===-32602 || code==='-32602')this.reason='params';
    else if([-32000,-32005,-32603].includes(code))this.reason='rpc';
    else if(code==='WALLET_TIMEOUT' || code==='NETWORK_ERROR' || error?.name==='TimeoutError' ||
      /failed to fetch|network ?error|network request failed|load failed|timed? ?out/i.test(error?.message))this.reason='transport';
  }
}
async function read(provider,method,...params){
  try{return await provider.request({method,params});}
  catch(error){throw new ReviewReadFailed(method,error);}
}
export async function checkReviewWallet(e,provider,step,point){
  step('wallet',point);
  const [id,accounts]=await Promise.all([read(provider,'eth_chainId'),read(provider,'eth_accounts')]);
  // Normalize only the wallet's chain ID, never a transaction quantity.
  step('network');
  ensure(id===137 || id===137n || id==='137' || (typeof id==='string' && /^0x0{0,62}89$/i.test(id)));
  step('missing');
  ensure(Array.isArray(accounts) && accounts[0]);
  step('account');
  ensure(e.getAddress(accounts[0])===operator);
}
// Only the compiled ILO creation for this release may use the next operator
// nonce. Its predecessor is a confirmed V2 creation, never an activate call.
function checkILO(e,plan,action='deploy'){
  ensure(plan===iloPlan && plan.action===action && plan.nonce==='0x4' &&
    plan.cap==='80000000000' && plan.max==='20000000000' && !('dao' in plan) && !('governor' in plan) &&
    plan.hash==='0x7be2bd57732eb6b6776f29f37270172d11784c9a1e1524e4284d924fa14d1a6b' &&
    e.keccak256(plan.init)===plan.hash);
  const quotas=e.AbiCoder.defaultAbiCoder().encode(['uint256[3]','uint256[3]'],
    [[60000,60000,80000],[15000,15000,20000]]);
  ensure(plan.allocationHash===e.keccak256(quotas) &&
    plan.init.endsWith(e.concat([e.toBeHex(137,32),quotas]).slice(2)));
  ensure(adminPlan?.action==='confirmed' && adminPlan.chainId===137 && adminPlan.mode==='custody-only' &&
    adminPlan.nonce==='0x3' && adminPlan.sale===e.getCreateAddress({from:operator,nonce:3}) &&
    adminPlan.usdr===e.getCreateAddress({from:adminPlan.sale,nonce:1}) &&
    adminPlan.agr===e.getCreateAddress({from:adminPlan.sale,nonce:2}) &&
    adminPlan.deploymentTx==='0x2199247c22443c8e4a0e8bad0eb47bdc6abd677933b37a14f310971f81099dc0' &&
    adminPlan.blockNumber==='0x5f49b94' &&
    adminPlan.blockHash==='0xe8c809870322f3e4566cd2e9f6b1765c0cfb05b45d25332209b86d775cbf7cfc');
}
async function checkPredecessor(e,rpc,head,step,record=adminPlan){
  const {deploymentTx,blockNumber,blockHash,sale}=record;
  ensure(BigInt(head.number)>=BigInt(blockNumber));
  const receipt=await rpc('eth_getTransactionReceipt',deploymentTx);
  ensure(receipt?.status==='0x1' && receipt.transactionHash===deploymentTx &&
    receipt.blockNumber===blockNumber && receipt.blockHash===blockHash &&
    e.getAddress(receipt.contractAddress)===sale && e.getAddress(receipt.from)===operator && receipt.to===null);
  step('contract');
  const block=await rpc('eth_getBlockByNumber',blockNumber,false);
  ensure(block?.hash===blockHash && block.number===blockNumber && Array.isArray(block.transactions) &&
    block.transactions.includes(deploymentTx));
}
// The creation hashes are pinned to distinct blocks. A successful creation never
// implies a successful start. Check the unopened ledger again before signing.
async function openingData(e,rpc,head,step,plan,tx){
  const {sale,usdr,agr,hashes,allocationHash}=iloPlan;
  ensure(iloPlan.deploymentTx==='0xe2725ba95fdd9629f4453d8602791464d71694f92f301f49218b8330b4b008ee' &&
    iloPlan.blockNumber==='0x5f4a0cb' && iloPlan.blockHash==='0xa603f7c41c48d72c5c4cd15f9dfa4accaae63d90e5dbdcb4c6e45607275ea330' &&
    sale===e.getCreateAddress({from:operator,nonce:4}) && usdr===e.getCreateAddress({from:sale,nonce:1}) &&
    agr===e.getCreateAddress({from:sale,nonce:2}) && plan.sale===sale && plan.allocationHash===allocationHash);
  await checkPredecessor(e,rpc,head,step);
  await checkPredecessor(e,rpc,head,step,iloPlan);
  // Limit concurrency for wallet WebViews and retain a bounded timeout at each step.
  const pairs=async jobs=>{
    for(let i=0;i<jobs.length;i+=2){step('contract');await Promise.all(jobs.slice(i,i+2).map(f=>f()));}
  };
  const pins=[[polygon.registry,registryHash],[polygon.stable,stableHash],[sale,hashes.sale],
    [usdr,hashes.usdr],[agr,hashes.agr],...['sale','usdr','agr'].map(k=>[adminPlan[k],adminPlan.hashes[k]])];
  await pairs(pins.map(([addr,hash])=>async()=>{
    const code=await rpc('eth_getCode',addr,head.number);
    ensure(code!=='0x' && e.keccak256(code)===hash);
  }));
  const expected=[['startsAt()',0n],['subscriptionReady()',0n],['totalRaised()',0n],['allocationHash()',BigInt(allocationHash)],
    ['depositsPaused()',0n],['finalized()',0n]];
  await pairs(expected.map(([sig,value])=>async()=>{
    const raw=await rpc('eth_call',{to:sale,data:e.id(sig).slice(0,10)},head.number);
    ensure(e.isHexString(raw,32) && BigInt(raw)===value);
  }));
  step('contract');
  const quote=await rpc('eth_call',{to:sale,data:e.concat([e.id('quote(uint256)').slice(0,10),e.toBeHex(120000000,32)])},head.number);
  ensure(quote===e.AbiCoder.defaultAbiCoder().encode(['uint256','uint256'],[108000000n,20000000000n]));
  const data=e.concat([e.id('activate(bytes32)').slice(0,10),allocationHash]);
  ensure(e.keccak256(data)===plan.hash);
  step('contract');
  ensure(await rpc('eth_call',{...tx,to:sale,data},'latest')==='0x');
  return data;
}

export async function reviewV2(e,provider,plan,clock=()=>Math.floor(Date.now()/1000),step=()=>{}){
  const ilo=plan?.mode==='network-ilo';
  const custody=plan?.mode==='custody-only'||ilo;
  ensure(plan && plan.chainId===137);
  const opening=ilo && plan.action==='activate';
  if(opening){
    ensure(plan===iloOpening && plan.nonce==='0x5' && plan.hash==='0x1464601fb7c129828bbc1d4403e36a843993ff9366ab010fb73db0aa3b843c74');
    checkILO(e,iloPlan,'confirmed');
  }else if(ilo)checkILO(e,plan);
  else ensure(plan.cap==='200000000000' && (plan.mode==='dao'||custody));
  const {sale,action,dao,governor,hashes,cap,hash,nonce}=plan;
  const rpc=(method,...params)=>read(provider,method,...params);
  const q=e.toQuantity;
  const verifyWallet=async point=>{
    // A wallet may still be serving both identity reads. Do not start a
    // third request until it has confirmed this account and chain.
    await checkReviewWallet(e,provider,step,point);
    step('pending');
    const pending=await rpc('eth_getTransactionCount',operator,'pending');
    step('nonce');
    ensure(pending===nonce);
    step('latest');
    const latest=await rpc('eth_getTransactionCount',operator,'latest');
    step('nonce');
    ensure(latest===nonce);
  };
  await verifyWallet('조회 시작');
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
  const chain=createV2Chain(e,provider,ilo?adminPlan:plan,operator,clock);
  if(opening){
    ensure(stamp>=1796428800n && stamp<ends && now<ends);
    tx.to=sale;tx.data=await openingData(e,rpc,head,step,plan,tx);
  }else if(action==='deploy'){
    ensure(stamp<ends && now<ends && sale===e.getCreateAddress({from:operator,nonce}));
    ensure(plan.usdr===e.getCreateAddress({from:sale,nonce:1}) && plan.agr===e.getCreateAddress({from:sale,nonce:2}));
    // These independent reads share one finalized block. Also check the
    // predicted address at latest, never just at the older finalized block.
    const pins=[[polygon.registry,registryHash],[polygon.stable,stableHash],
      ...(custody?[]:[[dao,hashes.dao],[governor,hashes.governor]])];
    if(ilo){
      await checkPredecessor(e,rpc,head,step);
      for(const key of ['sale','usdr','agr']){
        step('contract');
        pins.push([adminPlan[key],adminPlan.hashes[key]]);
        const [code,count]=await Promise.all([rpc('eth_getCode',plan[key],'latest'),
          rpc('eth_getTransactionCount',plan[key],'latest')]);
        ensure(code==='0x' && count==='0x0');
      }
    }else ensure(await rpc('eth_getCode',sale,'latest')==='0x');
    for(const [addr,expected] of pins){
      step('contract');
      const code=await rpc('eth_getCode',addr,head.number);
      ensure(code!=='0x' && e.keccak256(code)===expected);
    }
    ensure(custody || await get(dao,'governor')===governor);
    if(!ilo){
      const args=e.AbiCoder.defaultAbiCoder().encode(custody?['uint256']:['uint256','address'],custody?[cap]:[cap,dao]);
      ensure(e.isHexString(plan.init,true) && plan.init.endsWith(args.slice(2)) && plan.init.length>args.length);
    }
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
  const [gas,price]=await Promise.all([rpc('eth_estimateGas',tx),rpc('eth_gasPrice')]);
  ensure(BigInt(gas)>0n && BigInt(price)>0n);
  step('gas');
  const [balance,canonical]=await Promise.all([
    rpc('eth_getBalance',operator,'latest'),rpc('eth_getBlockByNumber',head.number,false)]);
  step('block');
  ensure(canonical.hash===head.hash && canonical.number===head.number);
  tx.gas=q((BigInt(gas)*120n+99n)/100n);tx.gasPrice=q(BigInt(price));
  const gasWei=BigInt(tx.gas)*BigInt(tx.gasPrice);
  step('balance');
  ensure(gasWei<=BigInt(balance));
  await verifyWallet('가스비 계산 후');
  if(ilo)ensure(BigInt(clock())<ends && BigInt(clock())<=stamp+180n);
  step('contract');
  return {tx,action,sale,dao,governor,cap,hash,gasWei,mode:plan.mode};
}
