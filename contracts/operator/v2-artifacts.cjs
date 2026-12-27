'use strict';

const fs = require('node:fs');
const path = require('node:path');
const solc = require('solc');
const { getAddress, getBytes, hexlify, toBeHex } = require('ethers');

// Use repository-relative source names, including for metadata in the bytecode.
const root = path.resolve(__dirname, '../..');
const principal = 'contracts/polygon/PolygonPrincipalV2.sol';
const votes = 'contracts/polygon/AllocationVotes.sol';
const custody = 'contracts/polygon/PolygonCustodyV2.sol';
const custodySpec = { file: custody, name: 'PolygonCustodyV2', types: { HARD_CAP: 'uint256', usdr: 'address', agr: 'address' } };
const inputs = {
  sale: { file: principal, name: 'PolygonPrincipalV2',
    types: { dao: 'address', HARD_CAP: 'uint256', usdr: 'address', agr: 'address' } },
  token: { file: principal, name: 'PrincipalAssetV2',
    types: { issuer: 'address', restricted: 'bool', precision: 'uint8' } },
  dao: { file: votes, name: 'AllocationVotes', types: { governor: 'address' } }
};

function read(file) {
  return fs.readFileSync(file.startsWith('@') ? require.resolve(file) : path.join(root, file), 'utf8');
}

function onlyKeys(obj, expected, label) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw Error('Invalid ' + label);
  for (const key of Object.keys(obj)) {
    if (!Object.hasOwn(expected, key)) throw Error('Unknown ' + label + ' ' + key);
  }
  for (const key of Object.keys(expected)) {
    if (!Object.hasOwn(obj, key)) throw Error('Missing ' + label + ' ' + key);
  }
}

function artifact(output, { file, name, types }) {
  const { bytecode, deployedBytecode } = output.contracts[file][name].evm;
  const creation = '0x' + bytecode.object;
  const runtime = '0x' + deployedBytecode.object;
  if (!getBytes(creation).length || !getBytes(runtime).length ||
      getBytes(creation).length + 256 > 49152 || getBytes(runtime).length > 24576) {
    throw Error('Invalid deployment size for ' + name);
  }
  const definition = output.sources[file].ast.nodes.find(n => n.nodeType === 'ContractDefinition' && n.name === name);
  const declarations = definition.nodes.filter(n => n.nodeType === 'VariableDeclaration' && n.mutability === 'immutable');
  const byId = Object.fromEntries(declarations.map(n => [n.id, n.name]));
  const locations = deployedBytecode.immutableReferences;
  onlyKeys(locations, byId, 'immutable ID');
  const refs = Object.fromEntries(declarations.map(n => [n.name, locations[n.id]]));
  onlyKeys(refs, types, 'immutable reference');
  return { creation, runtime, refs };
}

function compileV2(mode='dao') {
  if (!['dao','custody-only'].includes(mode)) throw Error('Unknown V2 build mode');
  const custodyOnly=mode==='custody-only';
  if (!solc.version().startsWith('0.8.24+commit.e11b9ed9.') ||
      require('@openzeppelin/contracts/package.json').version !== '4.9.6') {
    throw Error('V2 requires solc 0.8.24 and OpenZeppelin Contracts 4.9.6');
  }
  const sources = { [principal]: { content: read(principal) },
    ...(custodyOnly?{[custody]:{content:read(custody)}}:{[votes]:{content:read(votes)}}) };
  const fields = ['evm.bytecode.object', 'evm.deployedBytecode.object', 'evm.deployedBytecode.immutableReferences'];
  const settings = {
    optimizer: { enabled: true, runs: 200 },
    evmVersion: 'shanghai',
    outputSelection: {
      [principal]: { '': ['ast'], PolygonPrincipalV2: fields, PrincipalAssetV2: fields },
      ...(custodyOnly?{[custody]:{ '': ['ast'], PolygonCustodyV2: fields }}:{[votes]: { '': ['ast'], AllocationVotes: fields }})
    }
  };
  const output = JSON.parse(solc.compile(JSON.stringify({ language: 'Solidity', sources, settings }), {
    import: file => ({ contents: read(file) })
  }));
  const errors = (output.errors || []).filter(e => e.severity === 'error');
  if (errors.length) throw Error(errors.map(e => e.formattedMessage).join('\n'));
  const specs=custodyOnly?{sale:custodySpec,token:inputs.token}:inputs;
  return Object.fromEntries(Object.entries(specs).map(([key, spec]) => [key, artifact(output, spec)]));
}

function word(type, value) {
  if (type === 'address') {
    if (typeof value !== 'string' || !/^0x[0-9a-fA-F]{40}$/.test(value)) throw Error('Invalid address');
    value = getAddress(value);
  } else if (type === 'bool') {
    if (typeof value !== 'boolean') throw Error('Invalid bool');
    value = value ? 1 : 0;
  } else {
    if (typeof value !== 'bigint' && !Number.isSafeInteger(value) &&
        !(typeof value === 'string' && /^(?:[0-9]+|0x[0-9a-fA-F]+)$/.test(value))) {
      throw Error('Invalid ' + type);
    }
    value = BigInt(value);
    if (value < 0n || value >= (1n << BigInt(type.slice(4)))) throw Error('Invalid ' + type);
  }
  return getBytes(toBeHex(value, 32));
}

// Reconstruct the entire expected runtime, including metadata. Never mask out
// immutable words in code obtained from RPC or infer their values from that code.
function materialize({ runtime, refs }, values, mode='dao') {
  if (!['dao','custody-only'].includes(mode)) throw Error('Unknown V2 build mode');
  const specs=mode==='custody-only'?[custodySpec,inputs.token]:Object.values(inputs);
  const spec = specs.find(({ types }) =>
    Object.keys(refs).some(key => Object.hasOwn(types, key)));
  if (!spec) throw Error('Unknown or missing immutable references');
  onlyKeys(refs, spec.types, 'immutable reference');
  onlyKeys(values, spec.types, 'immutable value');
  const bytes = getBytes(runtime);
  const used = new Set();
  for (const [key, type] of Object.entries(spec.types)) {
    const replacement = word(type, values[key]);
    if (!Array.isArray(refs[key]) || !refs[key].length) throw Error('Missing locations for ' + key);
    for (const { start, length } of refs[key]) {
      if (!Number.isSafeInteger(start) || length !== 32 || start < 0 || start + length > bytes.length) {
        throw Error('Invalid immutable location for ' + key);
      }
      for (let i = start; i < start + length; i++) {
        if (used.has(i) || bytes[i] !== 0) throw Error('Invalid immutable placeholder for ' + key);
        used.add(i);
      }
      bytes.set(replacement, start);
    }
  }
  return hexlify(bytes);
}

module.exports = { compileV2, materialize };
