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

export function walletFailure(error,discard=()=>{}){
  // A batch may already have been sent. A specific outer transport error
  // is authoritative; only unwrap UNKNOWN_ERROR or a missing outer code.
  const outer=error?.code;
  const nested=[error?.info?.error?.code,error?.error?.code,error?.data?.originalError?.code];
  const codes=(outer==null || outer==='UNKNOWN_ERROR'?nested:[outer])
    .filter(code=>code!=null).map(String);
  const interrupted=['TimeoutError','AbortError','NetworkError'].includes(error?.name);
  const only=predicate=>!interrupted && codes.length>0 && codes.every(predicate);
  if(only(code=>code==='INVALID_WALLET_PROOF')){
    discard();throw Error('signin');
  }
  if(only(code=>code==='ACTION_REJECTED' || code==='4001')){
    discard();throw Error('cancel');
  }
  if(only(code=>['4100','4200','5700','5710','5750','5760','-32601'].includes(code))){
    discard();throw Error('unsupported');
  }
  if(only(code=>code==='-32002'))throw Error('walletPending');
  throw Error('interrupted');
}

// Called by the session immediately before transport. No active release,
// arbitrary targets, delegation, principal or unbounded token approvals.
export function checkedBatch(e,batch,account,release=polygonRoute){
  if(!matchesRelease(release) || batch?.version!=='2.0.0' || !e.isHexString(batch.id,32) ||
     batch.atomicRequired!==true || batch.from!==account || batch.chainId!=='0x89' ||
     !Array.isArray(batch.calls) || ![2,4,6,8].includes(batch.calls.length))throw Error('changed');
  const calls=batch.calls.map(({to,data,value})=>({to,data,value}));
  const abi=new e.Interface([...feeAbi,'function approve(address,uint256)','function subscribe(bytes32,uint256)','function join(address,bytes)']);
  const steps=[],refs=new Set();
  let approved,quote;
  for(let i=0;i<calls.length;i+=2){
    const action=calls[i],fee=calls[i+1];
    if(action.value!=='0x0' || fee.to!==collector || !e.isHexString(fee.value) || BigInt(fee.value)<=0n)throw Error('changed');
    const name=action.to===candidate.stable?'approve':action.to===candidate.registry?'join':
      action.to===candidate.sale?'subscribe':null;
    if(!name)throw Error('changed');
    const [target,n]=abi.decodeFunctionData(name,action.data);
    if(name==='approve'){
      if(target!==candidate.sale || n>50000000000n)throw Error('changed');
      if(n)approved=n;
    }
    if(name==='subscribe' && (n<100000000n || n>50000000000n || (approved && approved!==n)))throw Error('changed');
    steps.push(name==='approve' && !n?'reset':name);
    const [ref,round,principal,end]=abi.decodeFunctionData('charge',fee.data);
    const price=[fee.value,round,end].join();
    if(!round || ref===e.ZeroHash || refs.has(ref) || principal!==0n || end<=BigInt(now()+10) ||
       end>BigInt(now()+930) || (quote && quote!==price))throw Error('rate');
    refs.add(ref);quote=price;
  }
  if(steps.length>1 && !/^(join,)?((reset,)?approve,)?subscribe$/.test(steps.join()))throw Error('changed');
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
    const ids=record.ids??[ref];
    if(events.length!==ids.length || events.some((v,i)=>v.referenceId!==ids[i] || v.principal!==0n ||
       v.round!==BigInt(record.round) || v.fee!==BigInt(record.fee)))throw Error('evidence');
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
  const {transaction}=orders(e,candidate);
  const tx=transaction(plan,step);
  const steps=charge.steps??[step],ids=charge.ids??[charge.id];
  if(!Array.isArray(steps) || !Array.isArray(ids) || steps.length!==ids.length ||
     steps[0]!==step || ids[0]!==charge.id || ids.length>4)throw Error('changed');
  const actions=steps.map(k=>transaction(plan,k));
  const binding=JSON.stringify([plan.amount,plan.order,plan.ref,ids,actions]);
  const send=(method,params)=>provider.request({method,params});
  const verify=async()=>{
    const [chain,accounts]=await Promise.all([send('eth_chainId',[]),send('eth_accounts',[])]);
    let chainId,address;
    try{
      chainId=BigInt(chain);
      address=e.getAddress(Array.isArray(accounts)?accounts[0]:null);
    }catch{throw Error('signin');}
    if(!current() || chainId!==137n || address!==owner)throw Error('signin');
  };
  if(pending.has(owner))throw Error('pending');
  pending.add(owner);
  try{
    await verify();
    const old=JSON.parse(localStorage.getItem(key(owner))||'null');
    if(old && old.ref===charge.id){
      if((charge.steps && old.binding!==binding) || old.owner!==owner || old.data!==tx.data || old.to!==tx.to)throw Error('changed');
      return await recover(e,send,old);
    }
    const [view,support]=await Promise.all([preflight(e,send,owner,amount),capabilities(send,owner)]);
    if(!view.open)throw Error('closed');
    if(support!=='supported')throw Error('unsupported');
    if((charge.steps && view.steps.join()!==steps.join()) || view.steps[0]!==step || view.prior!==BigInt(plan.order) ||
      (view.joined && view.parent!==plan.ref))throw Error('changed');
    if(amount>view.balance || amount>view.max)throw Error('amount');
    if(view.native<=view.fees)throw Error('budget');
    const {fee,round}=view,ref=charge.id;
    const deadline=BigInt(charge.deadline)<view.validUntil?BigInt(charge.deadline):view.validUntil;
    const abi=new e.Interface(feeAbi);
    const calls=actions.flatMap(({to,data},i)=>[
      {to,data,value:'0x0'},
      {to:collector,data:abi.encodeFunctionData('charge',[ids[i],round,0n,deadline]),value:e.toQuantity(fee)}
    ]);
    const id=e.hexlify(e.randomBytes(32));
    const batch=checkedBatch(e,{version:'2.0.0',id,from:owner,chainId:'0x89',atomicRequired:true,calls},owner,release);
    // Later calls depend on earlier state changes. Only the wallet can
    // simulate the complete batch. Check the first pair as a lower bound.
    const [a,b,price]=await Promise.all([...calls.slice(0,2).map(c=>send('eth_estimateGas',[{...c,from:owner}])),send('eth_gasPrice',[])]);
    const gas=(BigInt(a)+BigInt(b))*BigInt(price);
    if(gas<=0n || view.native<view.fees+gas)throw Error('budget');
    if(!current() || !confirm(view,gas))throw Error('cancel');
    await verify();
    if(deadline<=BigInt(now()+10))throw Error('rate');
    if(BigInt(await send('eth_getBalance',[owner,'pending']))<view.fees+gas)throw Error('budget');
    if(!current())throw Error('signin');
    const record={id,owner,ref,ids,binding,data:tx.data,to:tx.to,fee:String(fee),round:String(round)};
    localStorage.setItem(key(owner),JSON.stringify(record));
    let response;
    try{response=await send('wallet_sendCalls',[batch]);}
    catch(err){walletFailure(err,()=>localStorage.removeItem(key(owner)));}
    if(response?.id!==id)throw Error('interrupted');
    return await recover(e,send,record);
  }finally{pending.delete(owner);}
}
