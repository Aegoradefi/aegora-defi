'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { splitSettlement } = require('../operator/settlement-preview.cjs');

test('successful ILO settlement moves the allowance budget out of the gross investment allocation', () => {
  const assetUnit = 1_000_000n;
  const plan = splitSettlement(240n * assetUnit, 24n * assetUnit);
  assert.deepEqual(plan, {
    treasury: 60n * assetUnit, investmentBeforeTransfer: 180n * assetUnit,
    allowances: 60n * assetUnit, investmentAfterTransfer: 120n * assetUnit,
    referralAccrued: 24n * assetUnit, allowanceUnassigned: 36n * assetUnit,
  });
  assert.equal(splitSettlement(240n * assetUnit, 0n).allowanceUnassigned, plan.allowances);
});

test('rounding conserves actual receipts across the settlement ledger', () => {
  for (const gross of [0n, 1n, 2n, 3n, 4n, 11n, 100000001n, 200000000000n]) {
    const p = splitSettlement(gross, gross / 10n);
    assert.equal(p.treasury + p.investmentAfterTransfer + p.allowances, gross);
    assert.equal(p.investmentAfterTransfer + p.allowances, p.investmentBeforeTransfer);
    assert.equal(p.referralAccrued + p.allowanceUnassigned, p.allowances);
  }
  assert.throws(() => splitSettlement(100n, 11n), RangeError);
  assert.throws(() => splitSettlement(-1n, 0n), RangeError);
});
