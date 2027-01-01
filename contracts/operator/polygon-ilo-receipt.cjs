'use strict';
// Read-only proof of the recorded Polygon creation. No signer or provider defaults.
const {readFileSync}=require('node:fs');
const e=require('ethers');
const {compileNetworkILO}=require('./compile-network-ilo.cjs');
const record=Object.freeze(JSON.parse(readFileSync(require.resolve('./polygon-ilo-receipt.json'),'utf8')));
Object.freeze(record.hashes);
const check=(ok,why)=>{if(!ok)throw Error(why);};
const same=(a,b)=>typeof a==='string' && a.toLowerCase()===b.toLowerCase();

// Use only local compiler locations and independently supplied constructor values.
function runtime({template,refs},values){
  const code=e.getBytes(template),used=new Set();
  check(Object.keys(refs).length===Object.keys(values).length,'ILO immutable count');
  for(const [key,value] of Object.entries(values)){
    const bytes=e.getBytes(e.toBeHex(value,32));
    check(refs[key]?.length,'missing immutable '+key);
    for(const {start,length} of refs[key]){
      check(Number.isSafeInteger(start) && length===32 && start>=0 && start+length<=code.length,'ILO immutable bounds');
      for(let i=start;i<start+length;i++){
        check(code[i]===0 && !used.has(i),'ILO immutable overlap');
        used.add(i);
      }
      code.set(bytes,start);
    }
  }
  return e.hexlify(code);
}
function expectedPolygonCode(build=compileNetworkILO()){
  const {policy,networkIdentity}=require('./review-network-ilo.cjs');
  const {operator,asset,registry}=networkIdentity(137);
  const sale=e.getCreateAddress({from:operator,nonce:4});
  const usdr=e.getCreateAddress({from:sale,nonce:1}),agr=e.getCreateAddress({from:sale,nonce:2});
  check(record.chainId===137 && record.nonce==='0x4' && record.sale===sale &&
    record.usdr===usdr && record.agr===agr,'wrong Polygon ILO addresses');
  const init=e.concat([build.bytecode,e.AbiCoder.defaultAbiCoder().encode(
    ['uint256','uint256[3]','uint256[3]'],[137,policy.caps,policy.walletCaps])]);
  check(e.keccak256(init)===record.initHash,'wrong Polygon ILO creation');
  const code={
    sale:runtime(build.saleRuntime,{MIN_PER_CALL:100000000,MAX_PER_ADDRESS:policy.walletCaps[2]*1000000,
      HARD_CAP:policy.caps[2]*1000000,paymentScale:1,paymentToken:asset,membershipRegistry:registry,usdr,agr}),
    usdr:runtime(build.assetRuntime,{issuer:sale,restricted:0}),
    agr:runtime(build.assetRuntime,{issuer:sale,restricted:1})
  };
  for(const [name,bytes] of Object.entries(code))
    check(e.keccak256(bytes)===record.hashes[name],'wrong Polygon ILO runtime '+name);
  return {operator,init,code};
}

async function verifyPolygonReceipt(read,hash,build){
  check(e.isHexString(hash,32) && hash!==e.ZeroHash && hash===record.deploymentTx,'wrong Polygon ILO receipt');
  const {operator,init,code}=expectedPolygonCode(build);
  const [id,head,tx,receipt,block]=await Promise.all([read('eth_chainId',[]),
    read('eth_getBlockByNumber',['finalized',false]),read('eth_getTransactionByHash',[hash]),
    read('eth_getTransactionReceipt',[hash]),read('eth_getBlockByNumber',[record.blockNumber,false])]);
  check(id==='0x89' && head && e.isHexString(head.hash,32) && BigInt(head.number)>=BigInt(record.blockNumber) &&
    block?.hash===record.blockHash && block.number===record.blockNumber && block.transactions.includes(hash),
    'unfinalized or noncanonical Polygon ILO');
  check(tx?.chainId===id && tx.hash===hash && tx.nonce===record.nonce && tx.to===null &&
    tx.value==='0x0' && same(tx.from,operator) && tx.input===init &&
    receipt?.status==='0x1' && receipt.transactionHash===hash && receipt.to===null &&
    same(receipt.from,operator) && same(receipt.contractAddress,record.sale) &&
    [tx,receipt].every(r=>r.blockHash===record.blockHash && r.blockNumber===record.blockNumber),
    'inconsistent Polygon ILO creation');
  await Promise.all(Object.entries(code).map(async([key,expected])=>{
    const actual=await read('eth_getCode',[record[key],head.number]);
    check(same(actual,expected),'unexpected Polygon ILO bytecode '+key);
  }));
  const again=await read('eth_getBlockByNumber',[head.number,false]);
  check(again?.hash===head.hash && again.number===head.number &&
    await read('eth_chainId',[])===id,'Polygon ILO chain or block changed');
  return record;
}
module.exports={record,expectedPolygonCode,verifyPolygonReceipt};
