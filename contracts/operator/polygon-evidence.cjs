const {readFileSync} = require('node:fs');
const {ethers} = require('ethers');

const events = {
  Reserved: [677n, 0, 'event Reserved(bytes32 indexed id,address indexed provider,uint256 gross)'],
  SourceDeposited: [137n, 1, 'event SourceDeposited(bytes32 indexed id,address indexed payer,address asset,uint256 amount)'],
  Settled: [677n, 2, 'event Settled(bytes32 indexed id,address indexed beneficiary,uint256 gross)'],
  Cancelled: [677n, 3, 'event Cancelled(bytes32 indexed id)']
};
const orderType = '(address payer,address beneficiary,address provider,address asset,uint256 amount,uint64 depositBy,uint64 settleBy,bool ilo,bytes32 nonce)';

async function finalizedEvidence(rpc, deployment, order, eventName, txHash) {
  if (!Object.hasOwn(events,eventName)) throw Error('Unknown order event');
  const [defaultChain,kind,event] = events[eventName];
  const sourceChain = BigInt(deployment.sourceChainId ?? 137);
  if (sourceChain !== 137n && sourceChain !== 56n) throw Error('Unknown source chain');
  const chain = defaultChain === 137n ? sourceChain : defaultChain;
  const origin = ethers.getAddress(chain === sourceChain ? deployment.source : deployment.gateway);
  const peer = ethers.getAddress(chain === sourceChain ? deployment.gateway : deployment.source);
  const contract = new ethers.Contract(origin,[event,
    'function sourceChainId() view returns(uint256)','function peer() view returns(address)','function paymentAsset() view returns(address)',
    'function orderId('+orderType+') view returns(bytes32)',
    'function evidence(bytes32,uint8,bytes32,bytes32,uint256) pure returns(bytes32)'
  ],rpc);
  const [network,linked,asset,id,receipt,finalized,configuredSource] = await Promise.all([
    rpc.getNetwork(),contract.peer(),contract.paymentAsset(),contract.orderId(order),
    rpc.getTransactionReceipt(txHash),rpc.getBlock('finalized'),contract.sourceChainId()
  ]);
  if (network.chainId !== chain || configuredSource !== sourceChain || linked !== peer || asset !== ethers.getAddress(sourceChain === 56n ? "0x55d398326f99059ff775485246999027b3197955" : "0x3c499c542cef5e3811e1192ce70d8cc03d5c3359") || asset !== ethers.getAddress(order.asset))
    throw Error('Deployment or chain mismatch');
  if (!receipt || receipt.status !== 1 || !finalized || receipt.blockNumber > finalized.number)
    throw Error('A finalized successful transaction is required');
  const canonical = await rpc.getBlock(receipt.blockNumber);
  if (!canonical || canonical.hash !== receipt.blockHash) throw Error('Receipt is outside the canonical chain');
  const topic = contract.interface.getEvent(eventName).topicHash;
  const matching = receipt.logs.filter(log=>ethers.getAddress(log.address)===origin && log.topics[0]===topic && log.topics[1]===id);
  if (matching.length !== 1) throw Error('Expected one matching event for this order');
  const logIndex = matching[0].index;
  const digest = await contract.evidence(id,kind,receipt.blockHash,receipt.hash,logIndex);
  return {orderId:id,event:eventName,origin,chainId:Number(chain),digest,
    proof:{blockHash:receipt.blockHash,txHash:receipt.hash,logIndex,signatures:[]}};
}

async function main() {
  const [configPath,orderPath,event,hash,route='pol-usdc'] = process.argv.slice(2);
  if (!configPath || !orderPath || !hash || !process.env.AEGORA_ORIGIN_RPC)
    throw Error('Set AEGORA_ORIGIN_RPC and supply ilo-config.json order.json eventName txHash');
  if (!['pol-usdc','bnb-usdt'].includes(route)) throw Error('Unknown source route');
  const setup = JSON.parse(readFileSync(configPath,'utf8'))[route]?.intake;
  if (!setup) throw Error('Configure the verified intake deployment first');
  const order = JSON.parse(readFileSync(orderPath,'utf8'));
  const rpc = new ethers.JsonRpcProvider(process.env.AEGORA_ORIGIN_RPC);
  try { console.log(JSON.stringify(await finalizedEvidence(rpc,{...setup,sourceChainId:route==='bnb-usdt'?56:137},order,event,hash),null,2)); }
  finally { rpc.destroy(); }
}
if (require.main===module) main().catch(e=>{console.error(e.shortMessage || e.message);process.exitCode=1;});
module.exports={finalizedEvidence};
