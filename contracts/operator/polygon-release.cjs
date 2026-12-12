// Build the same init code used both in the wallet review and in the independent receipt check.
const {compileMembership,compilePolygonReceipts} = require('./compile.cjs');
const {keccak256,concat,toBeHex}=require('ethers');
const fs=require('node:fs');
const path=require('node:path');
function release(){
  const {ILOMembership}=compileMembership();
  const {bytecode}=ILOMembership;
  const checkout=require('./checkout.cjs').compile().AegoraCheckout;
  const cap='200000000000';
  const init=concat([compilePolygonReceipts().PolygonReceiptILO.bytecode,toBeHex(BigInt(cap),32)]);
  return {membership:{bytecode,hash:keccak256(bytecode)},
    checkout:{bytecode:checkout.bytecode,hash:keccak256(checkout.bytecode),runtimeHash:keccak256(checkout.runtime),nonce:'0x1'},
    receipts:{bytecode:init,hash:keccak256(init),cap,nonce:'0x2'}};
}
if(require.main===module){
  const dest=path.join(__dirname,'polygon-release.json');
  const data=JSON.stringify(release(),null,2)+'\n';
  if(process.argv.includes('--write'))fs.writeFileSync(dest,data);
  else if(data!==fs.readFileSync(dest,'utf8'))throw Error('Polygon release does not match the pinned compiler output');
}
module.exports={release};
