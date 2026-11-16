const BPS = 10_000n;
const INSTANT_EXIT_FEE_BPS = 200n;
const EXIT_DELAY_SECONDS = 7n * 86_400n;

// All amounts are AGR base units. Round the fee down to the nearest base unit.
function quoteExit(grossAgr, mode, timestamp) {
  if (typeof grossAgr !== "bigint" || grossAgr <= 0n) throw new RangeError("Invalid AGR amount");
  if (typeof timestamp !== "bigint" || timestamp < 0n) throw new RangeError("Invalid timestamp");
  if (mode !== "instant" && mode !== "queued") throw new RangeError("Invalid exit mode");
  const instant = mode === "instant";
  const feeAgr = instant ? grossAgr * INSTANT_EXIT_FEE_BPS / BPS : 0n;
  return {
    grossAgr,
    feeAgr,
    netAgr: grossAgr - feeAgr,
    claimableAt: instant ? timestamp : timestamp + EXIT_DELAY_SECONDS,
  };
}

module.exports = { quoteExit };
