// Dollar amounts use millionths of a dollar to match the settlement ledger.
const usd = 1_000_000n;
export const milestones = [[1_000_000n,32n],[3_000_000n,39n],[5_000_000n,46n],[7_000_000n,53n],[10_000_000n,60n]];
export function quoteSurplus(gross, available, eligibleCount) {
  for (const value of [gross, available, eligibleCount]) {
    if (typeof value !== 'bigint' || value < 0n) throw new RangeError('Expected a nonnegative integer');
  }
  if (gross === 0n || gross > 10_000_000n * usd) throw new RangeError('Outside the modeled fundraising range');
  let numerator = 30n;
  for (const [threshold, rate] of milestones) {
    if (gross < threshold * usd) break;
    numerator = rate;
  }
  const denominator = 100n;
  const target = gross * numerator / denominator;
  const funded = available < target ? available : target;
  const perPerson = eligibleCount === 0n ? 0n : funded / eligibleCount;
  const distributed = perPerson * eligibleCount;
  return {numerator, denominator, target, perPerson, distributed, retained: available - distributed};
}
