const fs = require('node:fs');
const path = require('node:path');
const solc = require('solc');
const root = path.resolve(__dirname, '../..');
const source = 'contracts/BotRwaLaunch.sol';

function compileRwa() {
  const input = {
    language: 'Solidity', sources: {[source]: {content: fs.readFileSync(path.join(root,source),'utf8')}},
    settings: {optimizer:{enabled:true,runs:200},evmVersion:'paris',outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}
  };
  const output = JSON.parse(solc.compile(JSON.stringify(input), {import(file) {
    return {contents:fs.readFileSync(file.startsWith('@') ? require.resolve(file) : path.join(root,file),'utf8')};
  }}));
  const errors = (output.errors || []).filter(e => e.severity === 'error');
  if (errors.length) throw Error(errors.map(e => e.formattedMessage).join('\n'));
  const pick = (file, name) => {
    const compiled = output.contracts[file][name];
    return {abi:compiled.abi,bytecode:'0x'+compiled.evm.bytecode.object};
  };
  return {launch:pick(source,'BotRwaLaunch'),usdr:pick(source,'USDR'),lockup:pick('contracts/BotRwaLockup.sol','BotRwaLockup')};
}

if (require.main === module) {
  const {launch} = compileRwa();
  fs.writeFileSync(path.join(root,'closed-beta/operator/rwa-launch.json'),JSON.stringify(launch)+'\n');
}
module.exports = {compileRwa};
