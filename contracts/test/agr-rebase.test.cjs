const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {ethers} = require('ethers');
const Ganache = require('ganache');

test('initial AGR distribution and dashboard agree at each eight-hour rebase', async t => {
  const context = vm.createContext({ethers, Ganache, Date});
  function load(script) {
    const file = path.resolve(__dirname, '../../public', script);
    vm.runInContext(readFileSync(file, 'utf8'), context, {filename: file});
  }
  for (const script of ['simulator.js','evm/artifacts.js','evm/payout-build.js','evm/swap.js','evm/payout-tests.js','evm/engine.js']) {
    load(script);
  }
  const session = await context.AegoraEVM.createSession();
  t.after(() => session.close());
  await session.setup();
  await session.trade('stake', 'A', '10000');
  const first = await session.settle('A');
  assert.equal(first.epochSeconds, 28800);
  assert.equal(BigInt(first.rate) * 10000n, 3n * BigInt(first.denominator));
  assert.equal(first.queued, '3');
  assert.equal(first.A.sagr, '10000');
  const early = await session.settle('A', -1n);
  assert.equal(early.epoch, first.epoch);
  const projected = vm.runInContext('Simulator.projectedBalances(10000 * Simulator.U, 3)', context);
  for (const units of projected.slice(1)) {
    const state = await session.settle('A');
    assert.equal(ethers.parseUnits(state.A.sagr, 9), BigInt(units));
  }
  assert.equal(projected[3], 10009002700270);
});
