'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { splitSettlement } = require('../operator/settlement-preview.cjs');

test('actual BOT ILO receipts fund the referral budget, operations and exit reserve', () => {
  const assetUnit = 1_000_000n;
  const plan = splitSettlement(1000n * assetUnit, 80n * assetUnit);
  assert.deepEqual(plan, {
    referralBudget: 100n * assetUnit, operating: 630n * assetUnit, exitReserve: 270n * assetUnit,
    referralAccrued: 80n * assetUnit, unassignedReferral: 20n * assetUnit,
  });
  assert.equal(splitSettlement(1000n * assetUnit, 0n).unassignedReferral, plan.referralBudget);
});

test('rounding conserves actual receipts across the settlement ledger', () => {
  for (const gross of [0n, 1n, 2n, 3n, 4n, 11n, 100000001n, 200000000000n]) {
    const p = splitSettlement(gross, gross / 10n);
    assert.equal(p.referralBudget + p.operating + p.exitReserve, gross);
    assert.equal(p.referralAccrued + p.unassignedReferral, p.referralBudget);
  }
  assert.throws(() => splitSettlement(100n, 11n), RangeError);
  assert.throws(() => splitSettlement(-1n, 0n), RangeError);
});
