// Total annual rate = non-negative Fed upper × 19637/144 for the 360-day plan.
// The fraction is calibrated once at the 2026-12-04 upper bound of 4.00%.
export const plans = new Map([
  [0, [15n, 0n, 1n]],
  [360, [0n, 19637n, 144n]],
  [540, [48n, 0n, 1n]],
  [720, [54n, 0n, 1n]]
]);
const annualUnits = 365n * 10000n;

export function estimate(principal, days, elapsedDays, upperBps) {
  const [daily, numerator, denominator] = plans.get(days);
  const duration = BigInt(elapsedDays);
  if (upperBps == null) {
    const agr = numerator ? null : principal * daily * duration / 10000n;
    return {base:null, agr, total:null};
  }
  const upper = BigInt(Math.max(0, upperBps));
  const baseRate = BigInt(Math.max(0, upperBps - 200));
  const base = principal * baseRate * duration / annualUnits;
  let agr;
  if (numerator) {
    const divisor = annualUnits * denominator;
    const bonus = upper * numerator - baseRate * denominator;
    agr = (principal * bonus * duration + divisor / 2n) / divisor;
  } else {
    agr = principal * daily * duration / 10000n;
  }
  return {base, agr, total:base + agr};
}
