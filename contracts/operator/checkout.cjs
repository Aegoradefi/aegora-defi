const fs=require('node:fs'),path=require('node:path'),solc=require('solc'),e=require('ethers');
function compile(testSource=''){
  const sources={'AegoraCheckout.sol':{content:fs.readFileSync(path.join(__dirname,'../AegoraCheckout.sol'),'utf8')}};
  if(testSource)sources['Fixture.sol']={content:testSource};
  const result=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources,settings:{
    evmVersion:'shanghai',optimizer:{enabled:true,runs:200},outputSelection:{'*':{'*':['abi','evm.bytecode.object','evm.deployedBytecode.object']}}
  }})));
  const errors=result.errors?.filter(x=>x.severity==='error')||[];
  if(errors.length)throw Error(errors.map(x=>x.formattedMessage).join('\n'));
  return Object.fromEntries(Object.values(result.contracts).flatMap(file=>Object.entries(file).map(([name,data])=>
    [name,{abi:data.abi,bytecode:'0x'+data.evm.bytecode.object,runtime:'0x'+data.evm.deployedBytecode.object}])));
}
// Read only. This command never asks for a key, signs or broadcasts.
const networks={137:'https://polygon-bor-rpc.publicnode.com',56:'https://bsc-dataseed.bnbchain.org'};
async function prepare(id){
  if(!Object.hasOwn(networks,id))throw Error('Expected chain 137 or 56');
  const {operator}=await import('../../closed-beta/bot.mjs');
  const {runtimeHash}=await import('../../site/membership/checkout.mjs');
  const {bytecode,runtime}=compile().AegoraCheckout;
  if(e.keccak256(runtime)!==runtimeHash)throw Error('Runtime differs from release pin');
  return {runtimeHash,initHash:e.keccak256(bytecode),tx:{chainId:e.toQuantity(id),from:operator,value:'0x0',data:bytecode}};
}
async function verify(request,hash,send){
  if(!e.isHexString(hash,32))throw Error('Expected deployment transaction hash');
  const {tx:expected,runtimeHash}=request;
  const [chain,tx,r,head]=await Promise.all([send('eth_chainId',[]),send('eth_getTransactionByHash',[hash]),
    send('eth_getTransactionReceipt',[hash]),send('eth_getBlockByNumber',['finalized',false])]);
  if(!tx || !r || !head || BigInt(chain)!==BigInt(expected.chainId) || BigInt(tx.chainId)!==BigInt(chain) ||
    tx.hash.toLowerCase()!==hash.toLowerCase() || r.transactionHash.toLowerCase()!==hash.toLowerCase() ||
    tx.to!==null || r.to!==null || e.getAddress(tx.from)!==expected.from || e.getAddress(r.from)!==expected.from ||
    BigInt(tx.value)!==0n || tx.input.toLowerCase()!==expected.data || BigInt(r.status)!==1n ||
    !e.isHexString(r.blockHash,32) || r.blockHash!==tx.blockHash || tx.blockNumber!==r.blockNumber ||
    BigInt(r.blockNumber)>BigInt(head.number))throw Error('Expected finalized operator deployment');
  const to=e.getCreateAddress({from:expected.from,nonce:BigInt(tx.nonce)});
  if(e.getAddress(r.contractAddress)!==to)throw Error('Deployment address mismatch');
  const [block,code]=await Promise.all([send('eth_getBlockByNumber',[r.blockNumber,false]),send('eth_getCode',[to,head.number])]);
  if(block?.hash!==r.blockHash || block.number!==r.blockNumber || e.keccak256(code)!==runtimeHash)
    throw Error('Canonical deployment or runtime mismatch');
  const {verifyQuote}=await import('../../site/membership/checkout.mjs');
  const quote=await verifyQuote(e,send,Number(chain),Math.floor(Date.now()/1000),0n,to);
  return {chainId:Number(chain),contract:to,hash,runtimeHash,quote};
}
async function main([action,network,hash,...extra]){
  const id=Number(network);
  if(extra.length || !['--prepare','--verify'].includes(action) || (action==='--prepare' && hash))
    throw Error('Usage: --prepare 137|56 or --verify 137|56 <deployment-tx-hash>');
  const request=await prepare(id);
  if(action==='--prepare')return request;
  const rpc=new e.JsonRpcProvider(networks[id],id,{staticNetwork:true,batchMaxCount:1});
  try{return await verify(request,hash,(method,params)=>rpc.send(method,params));}
  finally{rpc.destroy();}
}
if(require.main===module)main(process.argv.slice(2)).then(r=>console.log(JSON.stringify(r,null,2))).catch(err=>{
  console.error(err.shortMessage || err.message);process.exitCode=1;
});
module.exports={compile,prepare,verify};
