import assert from 'node:assert/strict';
import test from 'node:test';
import {quoteSurplus} from '../site/settlement/surplus.mjs';

const usd = 1_000_000n;

test('uses exact rates at the anchors and interpolates the rate between them', () => {
  for (const [gross, numerator, denominator] of [
    [1_000_000n, 3n, 10n], [2_000_000n, 41n, 130n],
    [6_500_000n, 5n, 13n], [8_000_000n, 31n, 65n], [10_000_000n, 3n, 5n]
  ]) {
    const amount = gross * usd;
    const result = quoteSurplus(amount, amount, 1n);
    assert.equal(result.numerator * denominator, numerator * result.denominator);
    assert.equal(result.target, amount * numerator / denominator);
  }
  for (const delta of [-1n, 1n]) {
    const gross = 6_500_000n * usd + delta;
    const {target} = quoteSurplus(gross, gross, 1n);
    assert.ok(target >= 2_500_000n * usd - 1n && target <= 2_500_000n * usd + 1n);
  }
});

test('never spends more than the target or free balance and retains rounding dust', () => {
  const gross = 1_000_000n * usd;
  const capped = quoteSurplus(gross, 380_000n * usd, 10_000n);
  assert.equal(capped.perPerson, 30n * usd);
  assert.equal(capped.retained, 80_000n * usd);
  const short = quoteSurplus(10n * gross, 3_000_000n * usd, 100_000n);
  assert.equal(short.target, 6_000_000n * usd);
  assert.equal(short.distributed, 3_000_000n * usd);
  assert.equal(short.retained, 0n);
  const sample = quoteSurplus(6_500_000n * usd, 2_500_000n * usd, 65_000n);
  assert.equal(sample.perPerson, 38_461_538n);
  assert.equal(sample.retained, 30_000n);
  for (const [available, count] of [[500n, 0n], [0n, 3n], [2n, 3n]]) {
    const empty = quoteSurplus(gross, available, count);
    assert.equal(empty.distributed, 0n);
    assert.equal(empty.retained, available);
  }
});

test('rejects amounts outside the schedule and invalid accounting inputs', () => {
  for (const amount of [1_000_000n * usd - 1n, 10_000_000n * usd + 1n]) {
    assert.throws(() => quoteSurplus(amount, 0n, 0n), RangeError);
  }
  assert.throws(() => quoteSurplus(1_000_000n * usd, -1n, 0n), RangeError);
  assert.throws(() => quoteSurplus(1_000_000n * usd, 0n, 1.5), RangeError);
});

test('pays one share per contributor with a qualifying one- or two-year AGR lock at cutoff', async () => {
  const {preview} = await import('./preview-staker-surplus.mjs');
  const start = 1_800_000_000;
  const day = 86400;
  const cutoff = start + 360 * day;
  const people = ['both', 'both', 'long', 'short', 'unstaked', 'closed', 'later', 'zero', 'other', 'expired'];
  const round = {roundId: 'r1', startUnix: start, availableUnits: '380000000000', contributions:
    people.map((personId, i) => ({receiptId: String(i), personId, amountUnits: '100000000000'}))};
  function position(personId, termMonths, options = {}) {
    return {positionId: personId + termMonths, personId, asset: 'AGR', termMonths, amountUnits: '1',
      startUnix: start, maturityUnix: start + 30 * termMonths * day, ...options};
  }
  const staking = {roundId: 'r1', asOfUnix: cutoff, evidenceRef: 'record-1', positions: [
    position('both', 12, {exitUnix: cutoff}), position('both', 24), position('long', 24),
    position('short', 6, {startUnix: cutoff - 90 * day, maturityUnix: cutoff + 90 * day}),
    position('closed', 12, {exitUnix: cutoff - 1}), position('later', 24, {startUnix: cutoff + 1}),
    position('zero', 12, {amountUnits: '0'}), position('other', 24, {asset: 'OTHER'}),
    position('expired', 12, {startUnix: start - day, maturityUnix: cutoff - day}), position('outside', 12)
  ]};
  const result = preview(round, staking);
  assert.deepEqual(result.eligiblePersonIds, ['both', 'long']);
  assert.equal(result.perPerson, 150_000n * usd);
  assert.equal(result.retained, 80_000n * usd);
  assert.equal(preview(round, {...staking, positions: []}).distributed, 0n);
  assert.throws(() => preview(round, {...staking, asOfUnix: cutoff - 1}), /time mismatch/);
  assert.throws(() => preview(round, {...staking, roundId: 'r2'}), /mismatch/);
  assert.throws(() => preview(round, {...staking, evidenceRef: ''}), /reference/);
  assert.throws(() => preview({...round, contributions: [...round.contributions, round.contributions[0]]}, staking), /Duplicate receipt/);
});
