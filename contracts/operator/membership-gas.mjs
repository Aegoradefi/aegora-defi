// Amounts are strings in the native currency's smallest unit.
import ethers from '../../public/evm/ethers.umd.min.js';

import {cents,paid,paymentData} from '../../site/membership/checkout.mjs';
// V2 values are retained solely to verify payments submitted before the transition.
export const feeBps=5000;
export function serviceFee(wei){
  if(typeof wei!=='bigint' || wei<0n)throw Error('Invalid gas amount');
  return (wei*BigInt(feeBps)+9999n)/10000n;
}
export const registry = '0x34b7b11AD27DDb2d0d0913838B6CBC974Ef65DF2';
const membership = new ethers.Interface([
  'function join(address referrer, bytes signature)',
  'function members(address account) view returns(uint256 level,address referrer)',
  'function validInvite(address referrer,bytes signature) view returns(bool)'
]);

function address(value) {
  const result = ethers.getAddress(value);
  if (result === ethers.ZeroAddress) throw Error('A nonzero wallet address is required');
  return result;
}
function uint(value) {
  if (typeof value !== 'string' || !/^(0|[1-9][0-9]{0,77})$/.test(value) || BigInt(value) > ethers.MaxUint256)
    throw Error('Expected a canonical unsigned decimal integer');
  return BigInt(value);
}

export function feeOrder(input) {
  // Legacy orders used BOT implicitly. Keep that digest and the stored botWei/Nonce/Block field names.
  const target=input.targetChainId===undefined?677:input.targetChainId;
  if (![137,677].includes(target) || ![56,137].includes(input.chainId) || input.chainId===target)
    throw Error('Unsupported membership gas route');
  const destination=target===137?address(input.targetRegistry):registry;
  if (input.targetRegistry!==undefined && input.targetRegistry!==destination) throw Error('Wrong membership registry');
  const payer = address(input.payer), referrer = address(input.referrer);
  const collector = address(input.collector), sponsor = address(input.sponsor);
  if ([referrer, collector, sponsor].includes(payer)) throw Error('Invalid payer for this order');
  const amount = uint(input.amountWei), gasCredit = uint(input.botWei);
  const start = uint(input.validFrom), end = uint(input.validUntil);
  if (!ethers.isHexString(input.orderNonce,32)) throw Error('Invalid order nonce');
  if (!amount || !gasCredit || end <= start) throw Error('Invalid quote');
  if(input.version===3){
    const fee=uint(input.feeWei),base=uint(input.baseWei);
    if(!base || input.feeBps!==undefined || !uint(input.round) || !uint(input.priceE8) ||
       fee!==cents(input.priceE8) || amount!==base+fee || collector===sponsor)throw Error('Incorrect checkout amount');
    const id=ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(
      ['string','uint256','uint256','address','address','address','address','address','uint256','uint256','uint256','uint80','bytes32','uint256','uint256'],
      ['Aegora membership gas v3',input.chainId,target,destination,payer,referrer,collector,sponsor,base,fee,gasCredit,input.round,input.orderNonce,start,end]));
    return {version:3,id,chainId:input.chainId,targetChainId:target,targetRegistry:destination,payer,referrer,collector,sponsor,
      amountWei:String(amount),botWei:String(gasCredit),orderNonce:input.orderNonce,validFrom:String(start),validUntil:String(end),
      feeWei:String(fee),baseWei:String(base),round:input.round,priceE8:input.priceE8};
  }
  const split=input.feeBps===feeBps;
  if(input.feeBps!==undefined && !split)throw Error('Unknown quote version');
  if(split && (uint(input.baseWei)===0n || uint(input.baseWei)+serviceFee(uint(input.baseWei))!==amount))
    throw Error('Incorrect gas fee');
  const id = ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(
    ['string','uint256','uint256','address','address','address','address','address','uint256','uint256','bytes32','uint256','uint256'],
    [split?'Aegora membership gas v2 split 5000':'Aegora membership gas v1',input.chainId,target,destination,payer,referrer,collector,sponsor,amount,gasCredit,input.orderNonce,start,end]
  ));
  return {id,...(split?{feeBps,baseWei:input.baseWei}:{}),chainId:input.chainId,targetChainId:target,targetRegistry:destination,payer,referrer,collector,sponsor,amountWei:amount.toString(),
    botWei:gasCredit.toString(),orderNonce:input.orderNonce,validFrom:start.toString(),validUntil:end.toString()};
}

export function paymentRequest(input) {
  const o = feeOrder(input);
  return {chainId:ethers.toQuantity(o.chainId),from:o.payer,to:o.collector,value:ethers.toQuantity(BigInt(o.version===3?o.amountWei:o.baseWei??o.amountWei)),data:o.version===3?paymentData(ethers,o):o.id,
    ...(input.sourceNonce==null?{}:{nonce:ethers.toQuantity(uint(input.sourceNonce))})};
}
function payoutRequest(o,nonce) {
  if (uint(nonce)>BigInt(Number.MAX_SAFE_INTEGER)) throw Error('Invalid payout nonce');
  return {chainId:ethers.toQuantity(o.targetChainId),from:o.sponsor,to:o.payer,value:ethers.toQuantity(BigInt(o.botWei)),
    nonce:ethers.toQuantity(BigInt(nonce)),data:o.id};
}

async function finalized(rpc,chainId) {
  const [network,block] = await Promise.all([rpc.send('eth_chainId',[]),rpc.send('eth_getBlockByNumber',['finalized',false])]);
  if (BigInt(network) !== BigInt(chainId) || !ethers.isHexString(block?.hash,32) || block.number == null)
    throw Error('Finalized block unavailable for the selected chain');
  return block;
}
export async function finalizedTx(rpc,chainId,hash) {
  if (!ethers.isHexString(hash,32)) throw Error('Invalid transaction hash');
  const [head,tx,r] = await Promise.all([finalized(rpc,chainId),rpc.send('eth_getTransactionByHash',[hash]),
    rpc.send('eth_getTransactionReceipt',[hash])]);
  if (!tx || !r || BigInt(tx.chainId) !== BigInt(chainId) ||
      BigInt(r.blockNumber)>BigInt(head.number) || tx.hash.toLowerCase()!==hash.toLowerCase() ||
      r.transactionHash.toLowerCase()!==hash.toLowerCase() || tx.blockHash!==r.blockHash ||
      tx.blockNumber!==r.blockNumber || !ethers.isHexString(r.blockHash,32)) throw Error('Awaiting a successful finalized transaction');
  const block = await rpc.send('eth_getBlockByNumber',[r.blockNumber,false]);
  if (!block || block.hash!==r.blockHash || block.number!==r.blockNumber) throw Error('Transaction is outside the canonical chain');
  if (BigInt(r.status)!==1n) throw Error('Finalized transaction reverted');
  return {tx,block,receipt:r};
}
async function checkTransfer(rpc,request,hash,order) {
  const {tx,block,receipt} = await finalizedTx(rpc,request.chainId,hash);
  if (address(tx.from)!==request.from || address(tx.to)!==request.to || BigInt(tx.value)!==BigInt(request.value) ||
      tx.input.toLowerCase()!==request.data || (request.nonce!=null && BigInt(tx.nonce)!==BigInt(request.nonce)))
    throw Error('Transfer does not match the membership gas order');
  if(order?.version===3 && !paid(ethers,receipt.logs||[],order.collector,order.payer,order.id,order.feeWei,order.baseWei,order.round))
    throw Error('Transfer does not match the membership gas order');
  return block;
}
export async function paymentEvidence(source,input,hash) {
  const o=feeOrder(input);
  const block=await checkTransfer(source,paymentRequest(input),hash,o);
  if(BigInt(block.timestamp)<BigInt(o.validFrom))throw Error('Payment outside quote window; requires reconciliation');
  return {block,late:BigInt(block.timestamp)>BigInt(o.validUntil)};
}
export async function verifyPayment(source,input,hash) {
  const {block,late}=await paymentEvidence(source,input,hash);
  if (late && input.reviewedLateHash!==hash.toLowerCase())
    throw Error('Payment outside quote window; requires reconciliation');
  return block;
}
export async function sourcePaymentAtNonce(source,input) {
  const o=feeOrder(input), nonce=uint(input.sourceNonce);
  const head=await finalized(source,o.chainId);
  if(BigInt(head.timestamp)<=BigInt(o.validUntil))throw Error('Wait until quote expiry is finalized');
  const found=await transactionAtNonce(source,o.payer,nonce,input.sourceBlock,head);
  if (!found || !found.success || found.tx.to?.toLowerCase()!==o.collector.toLowerCase() || found.tx.input?.toLowerCase()!==paymentRequest(input).data) return null;
  return found.tx.hash;
}

// A finalized sender nonce can be consumed by exactly one transaction.
export async function transactionAtNonce(rpc,wallet,nonce,firstBlock,head) {
  const count=async number=>BigInt(await rpc.send('eth_getTransactionCount',[wallet,ethers.toQuantity(number)]));
  let low=BigInt(firstBlock), high=BigInt(head.number);
  if(high<low)throw Error('Awaiting finality');
  if(await count(high)<=nonce)return null;
  while(low<high){
    const mid=(low+high)/2n;
    if(await count(mid)>nonce)high=mid;
    else low=mid+1n;
  }
  const block=await rpc.send('eth_getBlockByNumber',[ethers.toQuantity(low),true]);
  const tx=block?.transactions?.find(t=>t.from?.toLowerCase()===wallet.toLowerCase() && BigInt(t.nonce)===nonce);
  if(!tx || tx.blockHash!==block.hash)throw Error('Unable to reconcile the reserved nonce');
  const receipt=await rpc.send('eth_getTransactionReceipt',[tx.hash]);
  if(receipt?.blockHash!==block.hash || receipt.transactionHash?.toLowerCase()!==tx.hash.toLowerCase())
    throw Error('Unable to reconcile the transfer receipt');
  return {tx,success:BigInt(receipt.status)===1n};
}
export async function payoutSlot(bot,input) {
  const head=await finalized(bot,feeOrder(input).targetChainId);
  if(input.botNonce!=null) {
    const found=await transactionAtNonce(bot,input.sponsor,uint(input.botNonce),input.botBlock,head);
    if(!found)return {botNonce:input.botNonce,botBlock:input.botBlock};
    if(found.success && found.tx.to?.toLowerCase()===input.payer.toLowerCase() &&
        BigInt(found.tx.value)===BigInt(input.botWei) && found.tx.input?.toLowerCase()===input.id)
      return {hash:found.tx.hash};
  }
  const pending=await bot.send('eth_getTransactionCount',[input.sponsor,'pending']);
  return {botNonce:String(BigInt(pending)),botBlock:head.number};
}
export async function verifyPayout(bot,input,hash) {
  return checkTransfer(bot,payoutRequest(feeOrder(input),input.botNonce),hash);
}

export async function estimateJoin(network,input,inviteSignature,{chainId=677,registryAddress=registry}={}) {
  if (![137,677].includes(chainId)) throw Error('Unsupported membership chain');
  const target=address(registryAddress);
  const payer=address(input.payer), referrer=address(input.referrer);
  if(payer===referrer || !ethers.isHexString(inviteSignature) || inviteSignature==='0x') throw Error('Invalid invitation');
  const block=await finalized(network,chainId);
  const call=async(fn,args)=>{
    const result=await network.send('eth_call',[{to:target,data:membership.encodeFunctionData(fn,args)},block.number]);
    return membership.decodeFunctionResult(fn,result);
  };
  const [member,valid]=await Promise.all([call('members',[payer]),call('validInvite',[referrer,inviteSignature])]);
  if (member.level!==0n || !valid[0]) throw Object.assign(Error('Check the existing membership and referral invitation before taking payment'),{code:'ineligible_invite'});
  const join={from:payer,to:target,data:membership.encodeFunctionData('join',[referrer,inviteSignature]),value:'0x0'};
  const [gas,price]=await Promise.all([network.send('eth_estimateGas',[join]),network.send('eth_gasPrice',[])]);
  return {gas:BigInt(gas),gasPrice:BigInt(price),estimatedWei:BigInt(gas)*BigInt(price),join};
}

export async function preparePayout(source,bot,input,sourceHash) {
  const o=feeOrder(input);
  await verifyPayment(source,input,sourceHash);
  await finalized(bot,o.targetChainId);
  const request=payoutRequest(o,input.botNonce);
  const next=await bot.send('eth_getTransactionCount',[o.sponsor,'pending']);
  if (BigInt(next)!==BigInt(input.botNonce)) throw Error('Reserved payout nonce unavailable; reconcile the original payout before retrying');
  return request;
}

export async function verifyJoin(bot,input,hash) {
  const o=feeOrder(input);
  const {tx,block}=await finalizedTx(bot,o.targetChainId,hash);
  if(address(tx.from)!==o.payer || address(tx.to)!==o.targetRegistry || BigInt(tx.value)!==0n)
    throw Error('Wrong membership transaction');
  const [ref]=membership.decodeFunctionData('join',tx.input);
  const result=await bot.send('eth_call',[{to:o.targetRegistry,data:membership.encodeFunctionData('members',[o.payer])},block.number]);
  const [level,parent]=membership.decodeFunctionResult('members',result);
  if (level===0n || ref!==o.referrer || parent!==o.referrer) throw Error('Finalized referrer mismatch');
  return {address:o.payer,referrer:parent,block:block.number};
}
