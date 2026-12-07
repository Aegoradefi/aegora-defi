const {ethers}=require('ethers');
const {compile}=require('./compile.cjs');
const config=require('../../closed-beta/ilo-config.json');
const {sale}=config['bot-usdt'];
const settlementAddress='0xa102E3fdD64c88765A77F3a6B5DF20eef4a1512d';
const usdr='0x1556f814b64832df71c2f0e1eC3AAc7218946Dad';
const agr='0x2d7c45da760Cc128034b0600eEf54f1AEc5934A5';

async function preview(provider, deploymentHash) {
  const {operator,USDT,chainId}=await import('../../closed-beta/bot.mjs');
  if((await provider.getNetwork()).chainId!==chainId)throw Error('Expected BOT mainnet (677).');
  const block=await provider.getBlock('finalized');
  if(!block)throw Error('A finalized block is required.');
  const at={blockTag:block.number};
  const offering=new ethers.Contract(sale,[
    'function settlement() view returns(address)','function agr() view returns(address)',
    'function subscriptionUSDR() view returns(address)','function paymentToken() view returns(address)'],provider);
  const binding=new ethers.Contract(settlementAddress,[
    'function sale() view returns(address)','function agr() view returns(address)','function usdr() view returns(address)',
    'function USDT() view returns(address)','function usdtPerAgr() view returns(uint256)'],provider);
  const links=await Promise.all([offering.settlement(at),offering.agr(at),offering.subscriptionUSDR(at),
    offering.paymentToken(at),binding.sale(at),binding.agr(at),binding.usdr(at),binding.USDT(at)]);
  const expected=[settlementAddress,agr,usdr,USDT,sale,agr,usdr,USDT];
  if(links.some((value,i)=>value!==expected[i]))throw Error('The finalized sale and settlement bindings do not match.');
  const price=await binding.usdtPerAgr(at);
  if(price===0n)throw Error('Missing AGR quote.');
  const {bytecode}=compile(false,true).BotIloRedemption;
  const creation={from:operator,data:bytecode,value:'0x0'};
  const tag=ethers.toQuantity(block.number);
  const [runtime,gas]=await Promise.all([provider.send('eth_call',[creation,tag]),provider.send('eth_estimateGas',[creation,tag])]);
  if(runtime==='0x')throw Error('Contract creation simulation returned no runtime.');
  const result={chainId:Number(chainId),finalizedBlock:block.number,blockHash:block.hash,sale,settlement:settlementAddress,
    usdr,agr,collateral:USDT,agrPriceUSDT:ethers.formatUnits(price,6),creationCodeHash:ethers.keccak256(bytecode),
    runtimeCodeHash:ethers.keccak256(runtime),estimatedDeploymentGas:String(BigInt(gas))};
  if(deploymentHash){
    if(!ethers.isHexString(deploymentHash,32))throw Error('Expected a 32-byte BOT deployment transaction hash.');
    const [tx,receipt]=await Promise.all([provider.getTransaction(deploymentHash),provider.getTransactionReceipt(deploymentHash)]);
    if(!tx || tx.chainId!==chainId || tx.from!==operator || tx.to!==null || tx.value!==0n ||
       ethers.keccak256(tx.data)!==result.creationCodeHash || receipt?.status!==1 ||
       !receipt.contractAddress || receipt.blockNumber>block.number)throw Error('Deployment not confirmed, or wrong sender or bytecode.');
    const [canonical,code]=await Promise.all([provider.getBlock(receipt.blockNumber),provider.getCode(receipt.contractAddress,block.number)]);
    if(canonical?.hash!==receipt.blockHash || ethers.keccak256(code)!==result.runtimeCodeHash)
      throw Error('The finalized receipt or deployed runtime differs.');
    result.redemption=receipt.contractAddress;
    result.deploymentHash=deploymentHash;
  }
  return result;
}

if(require.main===module){
  const provider=new ethers.JsonRpcProvider('https://rpc.botchain.ai',undefined,{batchMaxCount:1});
  preview(provider,process.argv[2]).then(result=>console.log(JSON.stringify(result,null,2)))
    .catch(error=>{console.error(error.shortMessage||error.message);process.exitCode=1;}).finally(()=>provider.destroy());
}
module.exports={preview};
