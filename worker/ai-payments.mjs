import ethers from '../public/evm/ethers.umd.min.js';
import ilo from '../closed-beta/ilo-config.json' with {type:'json'};
import {revenueVault} from './ai-deployment.mjs';

const abi=new ethers.Interface([
  'function agr() view returns(address)','function settlement() view returns(address)',
  'function decimals() view returns(uint8)','function usdtPerAgr() view returns(uint256)',
  'event Transfer(address indexed from,address indexed to,uint256 value)'
]);
const nonzero=a=>ethers.isAddress(a) && ethers.getAddress(a)!==ethers.ZeroAddress;
const amountHash=/^0x[\da-f]{64}$/i;
async function rpc(method,params) {
  const res=await fetch('https://rpc.botchain.ai',{method:'POST',headers:{'Content-Type':'application/json'},
    signal:AbortSignal.timeout(8000),body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});
  if(!res.ok)throw Error('rpc');
  const json=await res.json();
  if(json.error)throw Error('rpc');
  return json.result;
}

export async function readAiPayment({address,hash}={},sale=ilo['bot-usdt'].previousSale??ilo['bot-usdt'].sale,query=rpc) {
  if (!nonzero(sale)) return null;
  const [network,final]=await Promise.all([query('eth_chainId',[]),query('eth_getBlockByNumber',['finalized',false])]);
  if (BigInt(network)!==677n || !/^0x[0-9a-f]+$/i.test(final?.number))throw Error('chain');
  let block=final.number, receipt;
  if (hash) {
    if(!nonzero(address) || !amountHash.test(hash))return {error:'invalid_payment'};
    receipt=await query('eth_getTransactionReceipt',[hash]);
    if(!receipt || BigInt(receipt.blockNumber)>BigInt(block))return {error:'confirming'};
    if(receipt.status!=='0x1' || receipt.transactionHash?.toLowerCase()!==hash.toLowerCase())return {error:'invalid_payment'};
    block=receipt.blockNumber;
    const canonical=await query('eth_getBlockByNumber',[block,false]);
    if(!canonical || !amountHash.test(canonical.hash) || canonical.hash.toLowerCase()!==receipt.blockHash?.toLowerCase())return {error:'confirming'};
  }
  async function call(to,fn) {
    const data=await query('eth_call',[{to,data:abi.encodeFunctionData(fn)},block]);
    return abi.decodeFunctionResult(fn,data)[0];
  }
  const [settlement,agr]=await Promise.all([call(sale,'settlement'),call(sale,'agr')]);
  if(!nonzero(agr) || !nonzero(settlement))throw Error('sale');
  const [price,settlementAgr,decimals]=await Promise.all([call(settlement,'usdtPerAgr'),call(settlement,'agr'),call(agr,'decimals')]);
  if(price<=0n || settlementAgr!==agr || decimals!==9n || agr===revenueVault)throw Error('configuration');
  const units=100000000000000n/price; // 0.10 USDT (6 decimals) × 10^9 AGR base units.
  if(units===0n)throw Error('price');
  if(receipt){
    const expected=abi.encodeFilterTopics('Transfer',[address,revenueVault]);
    const matches=receipt.logs.filter(log=>!log.removed && log.address.toLowerCase()===agr.toLowerCase() &&
      log.topics.length===3 && expected.every((v,i)=>v===log.topics[i].toLowerCase()) &&
      log.data.toLowerCase()===ethers.zeroPadValue(ethers.toBeHex(units),32));
    if(address.toLowerCase()===revenueVault.toLowerCase() || matches.length!==1)return {error:'invalid_payment'};
  }
  return {agr,revenueVault,units:String(units),priceMicros:String(price)};
}
