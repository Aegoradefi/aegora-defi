// Dollar values are expressed in millionths of a dollar throughout the settlement.
const usd = 1_000_000n;
const first = 1_000_000n * usd;
const middle = 6_500_000n * usd;
const last = 10_000_000n * usd;

// The anchor rates 30%, 2.5 / 6.5 and 60% are exactly 39/130, 50/130 and 78/130.
export function quoteSurplus(gross, available, eligibleCount) {
  for (const value of [gross, available, eligibleCount]) {
    if (typeof value !== 'bigint' || value < 0n) throw new RangeError('Expected a nonnegative integer');
  }
  if (gross < first || gross > last) throw new RangeError('Outside the approved fundraising range');

  const [lower, upper, startRate, endRate] = gross <= middle
    ? [first, middle, 39n, 50n] : [middle, last, 50n, 78n];
  const width = upper - lower;
  const numerator = startRate * width + (endRate - startRate) * (gross - lower);
  const denominator = 130n * width;
  const target = gross * numerator / denominator;
  const funded = available < target ? available : target;
  const perPerson = eligibleCount === 0n ? 0n : funded / eligibleCount;
  const distributed = perPerson * eligibleCount;
  return {numerator, denominator, target, perPerson, distributed, retained: available - distributed};
}
