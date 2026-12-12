import ethers from '../public/evm/ethers.umd.min.js';
import artifact from '../site/settlement/contract.json' with {type:'json'};
import {operator, USDT, treasury} from '../closed-beta/operator/transactions.mjs';
import {revenueVault} from './ai-deployment.mjs';

const abi=new ethers.Interface(artifact.abi);
const token=new ethers.Interface(['function balanceOf(address) view returns(uint256)','function allowance(address,address) view returns(uint256)']);
const hashOk=value=>typeof value==='string' && /^0x[0-9a-f]{64}$/i.test(value);
const response=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const min=(a,b)=>a<b?a:b;
export async function rpc(method,params,endpoint='https://rpc.botchain.ai') {
  const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(10000),body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});
  if(!res.ok)throw Object.assign(Error('rpc'),{rpcHttpStatus:res.status});
  const data=await res.json();
  if(data.error || !Object.hasOwn(data,'result'))throw Error('rpc');
  return data.result;
}
export async function finalized(query,expectedChain=677n) {
  const [network,block]=await Promise.all([query('eth_chainId',[]),query('eth_getBlockByNumber',['finalized',false])]);
  if(BigInt(network)!==expectedChain || !hashOk(block?.hash) || !/^0x[0-9a-f]+$/i.test(block.number)||!/^0x[0-9a-f]+$/i.test(block.timestamp))throw Error('finality');
  return block;
}
export async function verifyCreation(hash,query=rpc) {
  if(!hashOk(hash)) return null;
  const [tx,receipt,final]=await Promise.all([query('eth_getTransactionByHash',[hash]),query('eth_getTransactionReceipt',[hash]),finalized(query)]);
  if(!tx || !receipt || !hashOk(tx.hash) || tx.hash.toLowerCase()!==hash.toLowerCase() || receipt.transactionHash?.toLowerCase()!==hash.toLowerCase() ||
      tx.to!==null || ethers.getAddress(tx.from)!==operator || !ethers.isAddress(receipt.contractAddress) || BigInt(receipt.status)!==1n ||
      BigInt(receipt.blockNumber)>BigInt(final.number) || tx.input?.length!==artifact.bytecode.length+128 ||
      !tx.input.toLowerCase().startsWith(artifact.bytecode.toLowerCase()))return null;
  const canonical=await query('eth_getBlockByNumber',[receipt.blockNumber,false]);
  if(!hashOk(receipt.blockHash)||canonical?.hash?.toLowerCase()!==receipt.blockHash.toLowerCase())return null;
  return {contract:ethers.getAddress(receipt.contractAddress),deploymentTx:hash.toLowerCase()};
}
export async function snapshot(deployment,query=rpc,after=null) {
  if(!deployment)return {status:'awaiting_deployment',chainId:677,token:USDT};
  const block=await finalized(query),addr=deployment.contract;
  async function call(address,iface,method,args=[]) {
    const encoded=await query('eth_call',[{to:address,data:iface.encodeFunctionData(method,args)},block.number]);
    return iface.decodeFunctionResult(method,encoded);
  }
  const [[count],[start],[payout],[alertCount]]=await Promise.all(['nextClose','firstStart','payout','alertCount'].map(fn=>call(addr,abi,fn)));
  const nextCloseAt=Number(start+(count+1n)*30n*86400n);
  const common={chainId:677,token:USDT,...deployment,payout,finalizedBlock:block.number,blockHash:block.hash,blockTime:Number(BigInt(block.timestamp)),nextPeriod:String(count),nextCloseAt};
  const cursor=after==null?(alertCount>3n?alertCount-3n:0n):BigInt(after);
  const stop=min(alertCount,cursor+20n);
  const ids=[];
  for(let i=cursor;i<stop;i++)ids.push(i);
  common.alertCount=String(alertCount);
  common.nextAlertCursor=String(min(stop,alertCount));
  common.alerts=await Promise.all(ids.map(async i=>{
    const [period,amount,confirmedAt]=await call(addr,abi,'alerts',[i]);
    return {id:String(i),period:String(period),amount:String(amount),blockNumber:String(confirmedAt),unit:'micro-USDT'};
  }));
  const open=common.blockTime>=nextCloseAt?'awaiting_close':'accruing';
  if(!count)return {...common,status:open};
  const period=count-1n, month=await call(addr,abi,'months',[period]);
  const info={period:String(period),statement:month.statement,interest:String(month.interest),due:String(month.due),surplusSent:String(month.surplusSent),revenueUsed:String(month.revenueUsed),treasuryUsed:String(month.treasuryUsed),outstanding:String(month.outstanding),unit:'micro-USDT'};
  if(!month.outstanding)return {...common,...info,status:open==='awaiting_close'?open:'settled',shortfall:'0'};
  const [[rb],[tb],[ra],[ta]]=await Promise.all([call(USDT,token,'balanceOf',[revenueVault]),call(USDT,token,'balanceOf',[treasury]),call(USDT,token,'allowance',[revenueVault,addr]),call(USDT,token,'allowance',[treasury,addr])]);
  const remaining=month.outstanding;
  const shortfall=remaining-min(remaining,rb+tb);
  const authorized=min(remaining,min(rb,ra)+min(tb,ta));
  const approvalGap=remaining-shortfall-authorized;
  return {...common,...info,shortfall:String(shortfall),availableToRetry:String(authorized),approvalGap:String(approvalGap),status:shortfall?'shortfall':approvalGap?'awaiting_approval':'awaiting_retry'};
}
export async function settlementRoute(req,env,session) {
  const url=new URL(req.url);
  const registry=env.WALLET_ACCESS.get(env.WALLET_ACCESS.idFromName('operating-settlement-registry-v1'));
  try {
    if(url.pathname==='/api/operating-settlement/status' && req.method==='GET') {
      const saved=await registry.fetch('https://internal/settlement/read');
      if(!saved.ok)throw Error('registry');
      const after=url.searchParams.get('after');
      if(after!==null && !/^\d{1,18}$/.test(after))return response({error:'invalid_cursor'},400);
      return response(await snapshot(await saved.json(),rpc,after));
    }
    if(url.pathname!=='/api/operating-settlement/register' || req.method!=='POST')return response({error:'method'},405);
    if(req.headers.get('Origin')!==url.origin || req.headers.get('Content-Type')?.split(';')[0]!=='application/json')return response({error:'origin'},403);
    const auth=await session(req,env);
    if(auth?.origin!==url.origin || auth.chainId!=='677' || auth.address?.toLowerCase()!==operator.toLowerCase())return response({error:'operator_required'},403);
    let body;try{body=await req.json()}catch{return response({error:'invalid_json'},400)}
    const confirmed=await verifyCreation(body?.hash);
    if(!confirmed)return response({error:'unverified_deployment'},422);
    return registry.fetch('https://internal/settlement/register',{method:'POST',body:JSON.stringify(confirmed)});
  } catch {return response({status:'unavailable'},503);}
}
