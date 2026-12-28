'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const ganache = require('ganache');
const solc = require('solc');
const { AbiCoder, concat, getCreateAddress, getBytes } = require('ethers');
const { compileV2, materialize } = require('../operator/v2-artifacts.cjs');

const build = compileV2();
const operator = '0x4697F6d7f01E04D2Ae066C3f8183415cAFe10D0C';
const cap = 200_000_000_000n;

test('V2 builds are reproducible, portable JSON with named immutable references', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(build)), compileV2());
  assert.deepEqual(Object.keys(build).sort(), ['dao','sale','token']);
  const names = { sale: ['HARD_CAP','agr','dao','usdr'], token: ['issuer','precision','restricted'], dao: ['governor'] };
  for (const [name, { creation, runtime, refs }] of Object.entries(build)) {
    assert.match(creation, /^0x(?:[a-f0-9]{2})+$/);
    assert.match(runtime, /^0x(?:[a-f0-9]{2})+$/);
    assert.deepEqual(Object.keys(refs).sort(), names[name]);
    for (const locations of Object.values(refs)) {
      assert.ok(locations.length);
      for (const { start, length } of locations) {
        assert.equal(length, 32);
        assert.deepEqual(getBytes(runtime).slice(start, start + length), new Uint8Array(32));
      }
    }
  }
});

test('reject missing, unknown, out-of-bounds and overlapping immutable references or values', () => {
  const { token } = build;
  const values = { issuer: operator, restricted: false, precision: 6 };
  const withRefs = refs => materialize({ ...token, refs }, values);
  assert.throws(() => withRefs({ issuer: token.refs.issuer }), /Missing immutable reference/);
  assert.throws(() => withRefs({ ...token.refs, extra: [] }), /Unknown immutable reference/);
  assert.throws(() => withRefs({ ...token.refs, precision: [] }), /Missing locations/);
  for (const loc of [{ start: -1, length: 32 }, { start: 1e6, length: 32 }, { start: 0, length: 20 }]) {
    assert.throws(() => withRefs({ ...token.refs, precision: [loc] }), /Invalid immutable location/);
  }
  assert.throws(() => withRefs({ ...token.refs, precision: token.refs.restricted }), /Invalid immutable placeholder/);
  assert.throws(() => materialize(token, { issuer: operator, precision: 6 }), /Missing immutable value/);
  assert.throws(() => materialize(token, { ...values, other: 0 }), /Unknown immutable value/);
  for (const precision of [256, -1, 2.5, '6.0', null, true]) {
    assert.throws(() => materialize(token, { ...values, precision }), /Invalid uint8/);
  }
  for (const restricted of [0, 1, 'false', 'true', null]) {
    assert.throws(() => materialize(token, { ...values, restricted }), /Invalid bool/);
  }
  assert.throws(() => materialize(token, { ...values, issuer: '0x01' }), /Invalid address/);
  for (const HARD_CAP of [2 ** 53, 1n << 256n, '-1', '1e9']) {
    assert.throws(() => materialize(build.sale, { HARD_CAP, usdr: operator, agr: operator, dao: operator }), /Invalid uint256/);
  }
});

// Local stand-ins for constructor prerequisites only. No live RPC or wallet.
function fixtureCode() {
  const content = `// SPDX-License-Identifier: MIT
    pragma solidity 0.8.24;
    contract Fixture {
      function decimals() external pure returns(uint8) { return 6; }
      function rootReferrer() external pure returns(address) { return 0xfba46849FF30982b7cF1747780f4B13669f122Cb; }
      function members(address) external pure returns(uint256,address) { return (1,address(0)); }
    }`;
  const result = JSON.parse(solc.compile(JSON.stringify({
    language: 'Solidity', sources: { 'Fixture.sol': { content } },
    settings: { outputSelection: { '*': { '*': ['evm.deployedBytecode.object'] } } }
  })));
  return '0x' + result.contracts['Fixture.sol'].Fixture.evm.deployedBytecode.object;
}

test('all four local deployed runtimes exactly match independently supplied constructor values', async t => {
  const rpc = ganache.provider({
    chain: { chainId: 137, hardfork: 'shanghai', time: new Date('2026-12-24T00:00:00Z') },
    wallet: { unlockedAccounts: [operator] }, logging: { quiet: true }
  });
  t.after(() => rpc.disconnect());
  const send = (method, ...params) => rpc.request({ method, params });
  const code = address => send('eth_getCode', address, 'latest');
  const governor = '0x000000000000000000000000000000000000beef';
  const fixture = fixtureCode();
  for (const addr of [governor, '0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359', '0xa102E3fdD64c88765A77F3a6B5DF20eef4a1512d']) {
    await send('evm_setAccountCode', addr, fixture);
  }
  await send('evm_setAccountBalance', operator, '0x8ac7230489e80000');
  // Reserve the operator's existing membership, checkout and V1 deployments.
  await send('evm_setAccountNonce', operator, '0x3');
  let hash;
  async function deploy(artifact, types, args) {
    const data = concat([artifact.creation, AbiCoder.defaultAbiCoder().encode(types, args)]);
    const tx = await send('eth_sendTransaction', { from: operator, gas: '0x989680', data });
    hash = tx;
    const receipt = await send('eth_getTransactionReceipt', tx);
    assert.equal(receipt.status, '0x1');
    return receipt.contractAddress;
  }
  const dao = await deploy(build.dao, ['address'], [governor]);
  const sale = await deploy(build.sale, ['uint256', 'address'], [cap, dao]);
  const usdr = getCreateAddress({ from: sale, nonce: 1 });
  const agr = getCreateAddress({ from: sale, nonce: 2 });
  const saleValues = { dao, HARD_CAP: cap, usdr, agr };
  assert.equal(await code(dao), materialize(build.dao, { governor }));
  assert.equal(await code(sale), materialize(build.sale, saleValues));
  assert.equal(await code(usdr), materialize(build.token, { issuer: sale, restricted: false, precision: 6 }));
  assert.equal(await code(agr), materialize(build.token, { issuer: sale, restricted: true, precision: 9 }));
  for (const HARD_CAP of [String(cap), Number(cap), '0x' + cap.toString(16)]) {
    assert.equal(await code(sale), materialize(build.sale, { ...saleValues, HARD_CAP }));
  }
  assert.notEqual(await code(dao), materialize(build.dao, { governor: operator }));
  assert.notEqual(await code(sale), materialize(build.sale, { ...saleValues, HARD_CAP: cap - 1n }));
  assert.notEqual(await code(sale), materialize(build.sale, { ...saleValues, usdr: agr, agr: usdr }));
  assert.notEqual(await code(agr), materialize(build.token, { issuer: sale, restricted: false, precision: 9 }));
  const {deployment,verifyDeployment}=await import('../operator/v2-plan.mjs');
  const {keccak256,id}=require('ethers');
  const policy={cap:String(cap),chainId:137,dao,governor,governorHash:keccak256(fixture),deploymentNonce:'0x4'};
  for(const change of [{dao:null},{governorHash:null},{cap:'1'},{chainId:56},{deploymentNonce:null},{dao:governor}])
    assert.throws(()=>deployment({...policy,...change},build));
  const dep=deployment(policy,build);
  assert.equal(dep.release.sale.toLowerCase(),sale);
  await verifyDeployment(send,dep,hash);
  await assert.rejects(verifyDeployment(send,{...dep,init:dep.init+'00'},hash),/creation/);
  await assert.rejects(verifyDeployment(send,dep,id('unrelated')),/creation/);
  const changed=(method,...params)=>method==='eth_getCode'&&params[0]===dep.release.agr?'0x00':send(method,...params);
  await assert.rejects(verifyDeployment(changed,dep,hash),/runtime/);
  const fork=async(method,...params)=>{
    const r=await send(method,...params);
    return method==='eth_getBlockByNumber'&&params[0]!=='finalized'?{...r,hash:id('fork')}:r;
  };
  await assert.rejects(verifyDeployment(fork,dep,hash),/canonical/);
});
