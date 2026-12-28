// Read-only. Emits a reviewable JS module to stdout. No key, signer or broadcast.
import {ethers as e} from 'ethers';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import artifacts from './v2-artifacts.cjs';
import {operator,reviewV2} from '../../site/admin/polygon-v2-review.mjs';
import {createV2Chain} from '../../site/one-touch/v2-chain.mjs';

const check=(ok,why)=>{if(!ok)throw Error(why);};
const cap='200000000000';
const ops={activate:'activate()',pause:'pauseDeposits()',resume:'resumeDeposits()',finalize:'finalize()'};
const same=(a,b)=>typeof a==='string' && a.toLowerCase()===b.toLowerCase();
export function deployment(policy,build){
  const mode=policy?.mode??'dao',custody=mode==='custody-only';
  check(policy?.chainId===137 && policy.cap===cap && ['dao','custody-only'].includes(mode),'Unexpected chain, mode or cap');
  if(custody)check(policy.dao==null && policy.governor==null && policy.governorHash==null,'Custody-only must never designate governance');
  else check(e.isAddress(policy.dao) && e.isAddress(policy.governor) && e.isHexString(policy.governorHash,32)
    && policy.governorHash!==e.ZeroHash,'Missing reviewed Polygon DAO adapter or Governor identity');
  check(/^0x(0|[1-9a-f][0-9a-f]*)$/.test(policy.deploymentNonce),'Missing pinned deployment nonce');
  const nonce=policy.deploymentNonce;
  const dao=custody?undefined:e.getAddress(policy.dao),governor=custody?undefined:e.getAddress(policy.governor);
  const sale=e.getCreateAddress({from:operator,nonce});
  const usdr=e.getCreateAddress({from:sale,nonce:1}),agr=e.getCreateAddress({from:sale,nonce:2});
  build??=artifacts.compileV2(mode);
  const hashOf=(type,values)=>e.keccak256(artifacts.materialize(build[type],values,mode));
  const hashes={sale:hashOf('sale',{HARD_CAP:cap,...(custody?{}:{dao}),usdr,agr}),
    usdr:hashOf('token',{issuer:sale,precision:6,restricted:false}),
    agr:hashOf('token',{issuer:sale,precision:9,restricted:true}),
    ...(custody?{}:{dao:hashOf('dao',{governor}),governor:policy.governorHash})};
  const release={mode,chainId:137,cap,sale,usdr,agr,...(custody?{}:{dao,governor}),hashes};
  createV2Chain(e,null,release,operator); // validates distinct addresses and the chain-specific release
  const init=e.concat([build.sale.creation,e.AbiCoder.defaultAbiCoder().encode(custody?['uint256']:['uint256','address'],custody?[cap]:[cap,dao])]);
  return {release,init,nonce};
}

export async function verifyDeployment(rpc,{release,init,nonce},hash){
  check(e.isHexString(hash,32) && hash!==e.ZeroHash,'Missing deployment transaction');
  const [head,tx,r,id]=await Promise.all([rpc('eth_getBlockByNumber','finalized',false),
    rpc('eth_getTransactionByHash',hash),rpc('eth_getTransactionReceipt',hash),rpc('eth_chainId')]);
  check(id==='0x89' && tx && r && r.status==='0x1' && r.to===null && tx.to===null &&
    same(tx.from,operator) && same(r.from,operator) && same(tx.hash,hash) && same(r.transactionHash,hash) &&
    same(r.contractAddress,release.sale) && tx.nonce===nonce && tx.value==='0x0' && tx.input===init &&
    (tx.chainId==null || tx.chainId==='0x89') && tx.blockHash===r.blockHash && tx.blockNumber===r.blockNumber &&
    e.isHexString(r.blockHash,32) && BigInt(head.number)>=BigInt(r.blockNumber),'Wrong or unfinalized V2 creation');
  const block=await rpc('eth_getBlockByNumber',r.blockNumber,false);
  check(block?.hash===r.blockHash && block.transactions?.some(h=>same(h,hash)),'Noncanonical deployment');
  for(const [key,expected] of Object.entries(release.hashes)){
    const code=await rpc('eth_getCode',release[key],head.number);
    check(code!=='0x' && e.keccak256(code)===expected,'Wrong deployed runtime for '+key);
  }
}

export async function generate(policy,action,rpc){
  const dep=deployment(policy);
  const {release,init,nonce}=dep;
  // Simulate the designated operator's reads; the browser independently binds the actual wallet.
  const provider={request:({method,params=[]})=>method==='eth_accounts'?[operator]:rpc(method,...params)};
  let plan;
  if(action==='deploy'){
    check(!policy.deploymentTx,'Deployment already recorded');
    plan={...release,action,nonce,init,hash:e.keccak256(init)};
  }else{
    check(action==='publish' || Object.hasOwn(ops,action),'Unsupported V2 operation');
    await verifyDeployment(rpc,dep,policy.deploymentTx);
    if(action==='publish'){
      const state=await createV2Chain(e,provider,release,operator).snapshot();
      check(state.ready && !state.paused && !state.finalized,'V2 is not open');
      return 'export const v2Release=Object.freeze('+JSON.stringify(release,null,2)+');\n';
    }
    const next=await rpc('eth_getTransactionCount',operator,'latest');
    plan={...release,action,nonce:next,hash:e.keccak256(e.id(ops[action]).slice(0,10))};
  }
  await reviewV2(e,provider,plan);
  return 'export const adminPlan=Object.freeze('+JSON.stringify(plan,null,2)+');\n';
}

async function main(){
  const config=JSON.parse(readFileSync(new URL('./v2-policy.json',import.meta.url),'utf8'));
  let id=0;
  const rpc=async(method,...params)=>{
    check(/^eth_(get[A-Za-z]+|chainId|call|estimateGas|gasPrice)$/.test(method),'Read-only RPC');
    const response=await fetch(process.env.POLYGON_RPC || 'https://polygon-bor-rpc.publicnode.com',{
      method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(20000),
      body:JSON.stringify({jsonrpc:'2.0',method,params,id:++id})});
    check(response.ok,'RPC unavailable');
    const body=await response.json();
    check(!body.error && body.result!=null,'Failed '+method);
    return body.result;
  };
  process.stdout.write(await generate(config,process.argv[2],rpc));
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  main().catch(err=>{console.error(err.message);process.exitCode=1;});
