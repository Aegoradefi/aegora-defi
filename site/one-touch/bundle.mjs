import {polygonRoute} from './polygon.mjs';
import {candidate,capabilities,collector,feeAbi,matchesRelease,preflight} from './preflight.mjs';
import {orders} from './flow.mjs?v=2';

const now=()=>Math.floor(Date.now()/1000);
const pending=new Set();
const key=owner=>'aegora.pol.ilo.v1.'+owner;
export function savedProof(owner){
  const {ref,hash}=JSON.parse(localStorage.getItem(key(owner))||'{}');
  if(ref && hash)return {id:ref,hash};
}
export function clearProof(owner,hash){
  if(savedProof(owner)?.hash===hash)localStorage.removeItem(key(owner));
}

// Called by the session immediately before transport. No active release,
// arbitrary targets, delegation, principal or unbounded token approvals.
export function checkedBatch(e,batch,account,release=polygonRoute){
  if(!matchesRelease(release) || batch?.version!=='2.0.0' || !e.isHexString(batch.id,32) ||
     batch.atomicRequired!==true || batch.from!==account || batch.chainId!=='0x89' ||
     !Array.isArray(batch.calls) || batch.calls.length!==2)throw Error('changed');
  const calls=batch.calls.map(({to,data,value})=>({to,data,value}));
  const [action,fee]=calls;
  if(action.value!=='0x0' || fee.to!==collector || !e.isHexString(fee.value) || BigInt(fee.value)<=0n)throw Error('changed');
  const abi=new e.Interface([...feeAbi,'function approve(address,uint256)','function subscribe(bytes32,uint256)','function join(address,bytes)']);
  const name=action.to===candidate.stable?'approve':action.to===candidate.registry?'join':
    action.to===candidate.sale?'subscribe':null;
  if(!name)throw Error('changed');
  const [target,n]=abi.decodeFunctionData(name,action.data);
  if((name==='approve' && (target!==candidate.sale || n>50000000000n)) ||
     (name==='subscribe' && (n<100000000n || n>50000000000n)))throw Error('changed');
  const [ref,round,principal,end]=abi.decodeFunctionData('charge',fee.data);
  if(!round || ref===e.ZeroHash || principal!==0n || end<=BigInt(now()+10) || end>BigInt(now()+930))throw Error('rate');
  return {version:'2.0.0',id:batch.id,from:account,chainId:'0x89',atomicRequired:true,calls};
}

async function recover(e,send,record){
  const {id,owner,ref,hash}=record;
  if(hash)return hash;
  for(let i=0;i<20;i++){
    const reply=await send('wallet_getCallsStatus',[id]).catch(()=>null);
    if(!reply || reply.id!==id || BigInt(reply.chainId)!==137n)break;
    if(reply.status===100){await new Promise(r=>setTimeout(r,1250));continue;}
    if([400,500].includes(reply.status)){
      localStorage.removeItem(key(owner));throw Error('recheck');
    }
    const receipt=reply.receipts?.[0];
    if(reply.status!==200 || reply.atomic!==true || reply.receipts?.length!==1 ||
       receipt.status!=='0x1' || !e.isHexString(receipt.transactionHash,32))break;
    const abi=new e.Interface(feeAbi);
    const events=receipt.logs.filter(l=>!l.removed && l.address.toLowerCase()===collector.toLowerCase() &&
      l.topics[0]===abi.getEvent('Charged').topicHash).map(l=>abi.parseLog(l).args).filter(a=>a.payer===owner);
    if(events.length!==1 || events[0].referenceId!==ref || events[0].principal!==0n ||
       events[0].round!==BigInt(record.round) || events[0].fee!==BigInt(record.fee))throw Error('evidence');
    record.hash=receipt.transactionHash;
    localStorage.setItem(key(owner),JSON.stringify(record));
    return record.hash;
  }
  throw Error('interrupted');
}

export async function sendStep(e,provider,plan,step,charge,current,confirm,release=polygonRoute){
  if(!matchesRelease(release) || charge?.collector!==collector || !e.isHexString(charge.id,32) ||
     charge.id===e.ZeroHash || !/^\d+$/.test(charge.deadline))throw Error('changed');
  const {owner}=plan,amount=BigInt(plan.amount);
  const tx=orders(e,candidate).transaction(plan,step);
  const send=(method,params)=>provider.request({method,params});
  const verify=async()=>{
    const [chain,accounts]=await Promise.all([send('eth_chainId',[]),send('eth_accounts',[])]);
    if(!current() || BigInt(chain)!==137n || e.getAddress(accounts[0])!==owner)throw Error('signin');
  };
  if(pending.has(owner))throw Error('pending');
  pending.add(owner);
  try{
    await verify();
    const old=JSON.parse(localStorage.getItem(key(owner))||'null');
    if(old && old.ref===charge.id){
      if(old.owner!==owner || old.data!==tx.data || old.to!==tx.to)throw Error('changed');
      return await recover(e,send,old);
    }
    const [view,support]=await Promise.all([preflight(e,send,owner,amount),capabilities(send,owner)]);
    if(!view.open)throw Error('closed');
    if(support!=='supported')throw Error('unsupported');
    if(view.steps[0]!==step || view.prior!==BigInt(plan.order) ||
      (view.joined && view.parent!==plan.ref))throw Error('changed');
    if(amount>view.balance || amount>view.max)throw Error('amount');
    if(view.native<=view.fees)throw Error('budget');
    const {fee,round}=view,ref=charge.id;
    const deadline=BigInt(charge.deadline)<view.validUntil?BigInt(charge.deadline):view.validUntil;
    const data=new e.Interface(feeAbi).encodeFunctionData('charge',[ref,round,0n,deadline]);
    const calls=[{to:tx.to,data:tx.data,value:'0x0'},{to:collector,data,value:e.toQuantity(fee)}];
    const id=e.hexlify(e.randomBytes(32));
    const batch=checkedBatch(e,{version:'2.0.0',id,from:owner,chainId:'0x89',atomicRequired:true,calls},owner,release);
    // The wallet estimates its own batch overhead. Reserve the full remaining
    // fee budget plus this action and charge, not just the first $0.50.
    const [a,b,price]=await Promise.all([ ...calls.map(c=>send('eth_estimateGas',[{...c,from:owner}])),send('eth_gasPrice',[])]);
    const gas=(BigInt(a)+BigInt(b))*BigInt(price);
    if(gas<=0n || view.native<view.fees+gas)throw Error('budget');
    if(!current() || !confirm(view,gas))throw Error('cancel');
    await verify();
    if(deadline<=BigInt(now()+10))throw Error('rate');
    if(BigInt(await send('eth_getBalance',[owner,'pending']))<view.fees+gas)throw Error('budget');
    if(!current())throw Error('signin');
    const record={id,owner,ref,data:tx.data,to:tx.to,fee:String(fee),round:String(round)};
    localStorage.setItem(key(owner),JSON.stringify(record));
    let response;
    try{response=await send('wallet_sendCalls',[batch]);}
    catch(err){
      if(err.code==='INVALID_WALLET_PROOF'){
        localStorage.removeItem(key(owner));throw Error('signin');
      }
      if([4001,4100,4200,5700,5710,5750,5760,-32601].includes(Number(err.code))){
        localStorage.removeItem(key(owner));
        throw Error(Number(err.code)===4001?'cancel':'unsupported');
      }
      throw Error('interrupted');
    }
    if(response?.id!==id)throw Error('interrupted');
    return await recover(e,send,record);
  }finally{pending.delete(owner);}
}
