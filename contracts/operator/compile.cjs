const fs = require('node:fs');
const path = require('node:path');
const solc = require('solc');
const root=path.resolve(__dirname,'../..');
const entries={'BotSettlement':'contracts/settlement/BotSettlement.sol','ClosedBetaLaunch':'contracts/ClosedBetaLaunch.sol'};
const usdrEntries = {OperatingCashSettlement:'contracts/settlement/OperatingCashSettlement.sol',OperatingTerms:'contracts/usdr/OperatingTerms.sol',USDRVault:'contracts/usdr/USDRVault.sol',USDREpochTerms:'contracts/usdr/USDREpochTerms.sol'};
function compile(polygon = false, usdr = false) {
  if (arguments.length>2) throw Error('Unexpected compiler option');
  const selected = usdr ? usdrEntries : polygon ? {
    PolygonInventorySettlement:'contracts/settlement/PolygonInventorySettlement.sol',
    PolygonILOLaunch:'contracts/ClosedBetaLaunch.sol'
  } : entries;
  return compileEntries(selected);
}
// Independent build only. Do not overwrite the V1 artifacts or V2 operator plan.
function compilePolygonCustodyILO() {
  if (!solc.version().startsWith('0.8.24+commit.e11b9ed9.') ||
      require('@openzeppelin/contracts/package.json').version !== '4.9.6')
    throw Error('Polygon ILO requires solc 0.8.24 and OpenZeppelin Contracts 4.9.6');
  return compileEntries({PolygonCustodyILO:'contracts/polygon/PolygonCustodyILO.sol',
    PrincipalAssetV2:'contracts/polygon/PolygonPrincipalV2.sol'});
}
function compilePolygonReceipts() {
  return compileEntries({
    PolygonReceiptILO:'contracts/polygon/PolygonReceiptILO.sol',
    PolygonIssuedAsset:'contracts/polygon/PolygonReceiptILO.sol',
    ILOGsAGR:'contracts/ILOGsAGR.sol'
  });
}
function compileMembership() {
  return compileEntries({ILOMembership:'contracts/ILOMembership.sol'});
}
function compileEntries(selected) {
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
if (require.main === module) {
  const flags=process.argv.slice(2);
  if (flags.length && (flags.length!==1 || !['--polygon-custody-ilo','--polygon-receipts','--polygon-membership','--usdr','--polygon'].includes(flags[0])))
    throw Error('Unexpected compiler option');
  if (process.argv.includes('--polygon-custody-ilo')) process.stdout.write(JSON.stringify(compilePolygonCustodyILO())+'\n');
  else if (process.argv.includes('--polygon-receipts')) process.stdout.write(JSON.stringify(compilePolygonReceipts())+'\n');
  else if (process.argv.includes('--polygon-membership')) process.stdout.write(JSON.stringify(compileMembership())+'\n');
  else if (process.argv.includes('--usdr')) process.stdout.write(JSON.stringify(compile(false,true))+'\n');
  else if (process.argv.includes('--polygon')) process.stdout.write(JSON.stringify(compile(true))+'\n');
  else fs.writeFileSync(path.join(root,'closed-beta/operator/deploy-artifacts.json'),JSON.stringify(compile())+'\n');
}
module.exports={compile,compileMembership,compilePolygonReceipts,compilePolygonCustodyILO};
