import assert from 'node:assert/strict';
import test from 'node:test';
import ethers from '../public/evm/ethers.umd.min.js';
import {legacyRoute} from '../site/one-touch/flow.mjs';
import policy from '../closed-beta/referral-policy.json' with {type:'json'};
import {hasStake} from '../worker/referral-stake.mjs';

// ILO receipt activation must preserve the registry used by existing stakers.
const registry = legacyRoute.gsAGR;
const sagr = '0x' + '1'.repeat(40);
const staking = '0x' + '2'.repeat(40);
const wallet = '0x' + '3'.repeat(40);
const block = {number: '0xabc'};
const abi = new ethers.Interface([
  'function sagr() view returns (address)',
  'function asset() view returns (address)',
  'function stakedBalance(address) view returns (uint256)'
]);
function rpc(receipt, asset, deposited) {
  return async (method, [call, at]) => {
    assert.equal(method, 'eth_call');
    assert.equal(at, block.number);
    const {name, args} = abi.parseTransaction({data: call.data});
    assert.equal(call.to, name === 'sagr' ? registry : staking);
    if (name === 'stakedBalance') assert.equal(args[0], wallet);
    return abi.encodeFunctionResult(name, [{sagr: receipt, asset, stakedBalance: deposited}[name]]);
  };
}
test('only a positive deposit of the canonical sAGR qualifies at the same finalized block', async () => {
  for (const balance of [0n, 1n, 10n ** 18n]) {
    assert.equal(await hasStake(wallet, block, rpc(sagr, sagr, balance), staking), balance > 0n);
  }
});
test('missing, mismatched and unavailable contracts cannot grant referral rights', async () => {
  assert.equal(await hasStake(wallet, block, assert.fail, null), false);
  assert.equal(await hasStake(wallet, block, rpc(ethers.ZeroAddress, sagr, 1n), staking), false);
  for (const wrong of [policy.agr, registry]) {
    await assert.rejects(hasStake(wallet, block, rpc(sagr, wrong, 1n), staking), /staking asset/);
    await assert.rejects(hasStake(wallet, block, rpc(wrong, wrong, 1n), staking), /sAGR address/);
  }
  await assert.rejects(hasStake(wallet, block, async () => {throw Error('offline');}, staking), /offline/);
});
