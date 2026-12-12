// Build the same init code used both in the wallet review and in the independent receipt check.
const {compileMembership} = require('./compile.cjs');
const {keccak256}=require('ethers');
const fs=require('node:fs');
const path=require('node:path');
function release(){
  const {ILOMembership}=compileMembership();
  const {bytecode}=ILOMembership;
  return {membership:{bytecode,hash:keccak256(bytecode)}};
}
if(require.main===module){
  const dest=path.join(__dirname,'polygon-release.json');
  const data=JSON.stringify(release(),null,2)+'\n';
  if(process.argv.includes('--write'))fs.writeFileSync(dest,data);
  else if(data!==fs.readFileSync(dest,'utf8'))throw Error('Polygon release does not match the pinned compiler output');
}
module.exports={release};
