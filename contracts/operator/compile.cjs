const fs = require('node:fs');
const path = require('node:path');
const solc = require('solc');
const root=path.resolve(__dirname,'../..');
const entries={'BotSettlement':'contracts/settlement/BotSettlement.sol','ClosedBetaLaunch':'contracts/ClosedBetaLaunch.sol'};
function compile(selected = entries) {
  const sources=Object.fromEntries(Object.values(selected).map(p=>[p,{content:fs.readFileSync(path.join(root,p),'utf8')}]));
  const output=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources,settings:{
    optimizer:{enabled:true,runs:200},evmVersion:'shanghai',outputSelection:{'*':{'*':['abi','evm.bytecode.object','evm.deployedBytecode.object']}}
  }}),{import(p){return {contents:fs.readFileSync(p.startsWith('@')?require.resolve(p):path.join(root,p),'utf8')};}}));
  const errors=(output.errors||[]).filter(e=>e.severity==='error');
  if(errors.length) throw Error(errors.map(e=>e.formattedMessage).join('\n'));
  return Object.fromEntries(Object.entries(selected).map(([name,p])=>{
    const a=output.contracts[p][name];
    if(a.evm.bytecode.object.length/2+192>49152 || a.evm.deployedBytecode.object.length/2>24576)
      throw Error(name+' exceeds EVM deployment size limits');
    return [name,{abi:a.abi,bytecode:'0x'+a.evm.bytecode.object}];
  }));
}
const program = {RevenueProgram:'contracts/program/RevenueProgram.sol'};
const ags = {AgsHub:'contracts/ags/AgsHub.sol',AgsProject:'contracts/ags/AgsProject.sol'};
if (require.main === module) {
  const revenue = process.argv[2] === 'program';
  const projectShares = process.argv[2] === 'ags';
  const file = projectShares ? 'ags-artifacts.json' : revenue ? 'program-artifact.json' : 'deploy-artifacts.json';
  fs.writeFileSync(path.join(root,'closed-beta/operator',file), JSON.stringify(compile(projectShares ? ags : revenue ? program : entries))+'\n');
}
module.exports={compile,program,ags};
