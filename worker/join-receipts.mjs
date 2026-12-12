import ethers from '../public/evm/ethers.umd.min.js';
import {registry} from '../contracts/operator/membership-gas.mjs';
import {rpc,finalized} from './operating-settlement.mjs';
import {deployment,polygonRPC} from './polygon-launch.mjs';

const abi=new ethers.Interface(['function join(address referrer,bytes signature)',
  'event MemberJoined(uint256 level,address indexed member,address indexed referrer)']);
const topic=abi.getEvent('MemberJoined').topicHash;
const validHash=v=>typeof v==='string' && ethers.isHexString(v,32);
const qty=v=>typeof v==='string' && /^0x[0-9a-f]{1,64}$/i.test(v);
function check(ok){if(!ok)throw Error('invalid_receipt');}
function memberLog(log,target){
  if(!log || log.removed || log.address?.toLowerCase()!==target.toLowerCase() || log.topics?.[0]!==topic)return null;
  const {member,referrer,level}=abi.parseLog(log).args;
  if(level<=1n || referrer===ethers.ZeroAddress)return null;
  return {member,referrer,level:String(level)};
}
async function receipt(query,chainId,target,head,hash){
  const [tx,r]=await Promise.all([query('eth_getTransactionByHash',[hash]),query('eth_getTransactionReceipt',[hash])]);
  check(tx && r && BigInt(tx.chainId)===BigInt(chainId) && tx.hash.toLowerCase()===hash &&
    r.transactionHash.toLowerCase()===hash && BigInt(r.status)===1n && r.blockNumber===tx.blockNumber &&
    validHash(r.blockHash) && r.blockHash===tx.blockHash && BigInt(r.blockNumber)<=BigInt(head.number) &&
    ethers.getAddress(tx.to)===target && ethers.getAddress(r.to)===target && BigInt(tx.value)===0n);
  const who=ethers.getAddress(tx.from);
  const [parent]=abi.decodeFunctionData('join',tx.input);
  const logs=r.logs.map(log=>memberLog(log,target)).filter(Boolean);
  check(logs.length===1 && logs[0].member===who && logs[0].referrer===parent && ethers.getAddress(r.from)===who);
  const block=await query('eth_getBlockByNumber',[r.blockNumber,false]);
  check(block?.hash===r.blockHash && block.number===r.blockNumber);
  const price=r.effectiveGasPrice??tx.gasPrice;
  check(qty(price) && qty(r.gasUsed) && BigInt(r.gasUsed)>0n);
  return {...logs[0],hash,block:r.blockNumber,gasWei:String(BigInt(r.gasUsed)*BigInt(price))};
}
// Restricted to the registry of the authenticated chain. Do not treat network gas as project revenue.
export async function joinReceipts(env,chainId,params,bot=rpc,pol=polygonRPC){
  if(![137,677].includes(chainId) || params.get('chain')!==String(chainId) || params.getAll('chain').length!==1)
    return {error:'wrong_network'};
  const query=chainId===137?pol:bot;
  const configured=chainId===137?(await deployment(env))?.address:registry;
  if(!configured)return {error:'unconfigured'};
  const target=ethers.getAddress(configured);
  const tx=params.get('tx')?.trim().toLowerCase();
  if(params.has('tx') && !validHash(tx))return {error:'bad_hash'};
  const head=await finalized(query,BigInt(chainId));
  const base={chainId,registry:target,toBlock:head.number};
  if(tx){
    try{return {...base,rows:[await receipt(query,chainId,target,head,tx)]};}
    catch{return {error:'unconfirmed'};}
  }
  const end=BigInt(head.number),fromBlock=ethers.toQuantity(end>99n?end-99n:0n);
  const logs=await query('eth_getLogs',[{address:target,topics:[topic],fromBlock,toBlock:head.number}]);
  const hashes=[...new Set(logs.filter(log=>memberLog(log,target) && validHash(log.transactionHash))
    .map(log=>log.transactionHash.toLowerCase()).reverse())].slice(0,5);
  const verified=await Promise.allSettled(hashes.map(hash=>receipt(query,chainId,target,head,hash)));
  const rows=verified.filter(x=>x.status==='fulfilled').map(x=>x.value);
  return {...base,fromBlock,rows,incomplete:rows.length!==hashes.length};
}
