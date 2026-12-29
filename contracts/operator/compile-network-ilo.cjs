'use strict';
// Offline build. Never updates existing release artifacts or contacts a wallet.
const fs = require('node:fs');
const path = require('node:path');
const solc = require('solc');
const file = 'contracts/ilo/NetworkCustodyILO.sol';
function compileNetworkILO() {
  if (!solc.version().startsWith('0.8.24+commit.e11b9ed9.') ||
      require('@openzeppelin/contracts/package.json').version !== '4.9.6')
    throw Error('Expected solc 0.8.24 and OpenZeppelin Contracts 4.9.6');
  const read = p => fs.readFileSync(p.startsWith('@') ? require.resolve(p) : path.resolve(__dirname,'../..',p),'utf8');
  const out = JSON.parse(solc.compile(JSON.stringify({
    language:'Solidity',sources:{[file]:{content:read(file)}},
    settings:{optimizer:{enabled:true,runs:200},evmVersion:'shanghai',
      outputSelection:{[file]:{'*':['abi','evm.bytecode.object','evm.deployedBytecode.object']},
        'contracts/ILOMembership.sol':{ILOMembership:['abi','evm.deployedBytecode.object']}}}
  }),{import:p=>({contents:read(p)})}));
  const errors = (out.errors || []).filter(e=>e.severity==='error');
  if (errors.length) throw Error(errors.map(e=>e.formattedMessage).join('\n'));
  const {NetworkCustodyILO:sale,CustodyILOAsset:asset} = out.contracts[file];
  const membership = out.contracts['contracts/ILOMembership.sol'].ILOMembership;
  if (sale.evm.bytecode.object.length/2+7*32>49152 ||
      [sale,asset,membership].some(x=>x.evm.deployedBytecode.object.length/2>24576))
    throw Error('Contract exceeds EVM deployment size limit');
  return {abi:sale.abi,bytecode:'0x'+sale.evm.bytecode.object,
    assetABI:asset.abi,membershipABI:membership.abi};
}
module.exports = {compileNetworkILO};
if (require.main===module) process.stdout.write(JSON.stringify(compileNetworkILO())+'\n');
