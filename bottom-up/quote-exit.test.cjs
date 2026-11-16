const test = require("node:test");
const assert = require("node:assert/strict");
const { quoteExit } = require("./quote-exit.cjs");

const unit = 10n ** 9n;
const now = 1_800_000_000n;

test("instant exit deducts 2% of principal plus earned rewards", () => {
  assert.deepEqual(quoteExit(10_200n * unit, "instant", now), {
    grossAgr: 10_200n * unit,
    feeAgr: 204n * unit,
    netAgr: 9_996n * unit,
    claimableAt: now,
  });
});

test("queued exit fixes the full claim and adds 7 days", () => {
  assert.deepEqual(quoteExit(10_200n * unit, "queued", now), {
    grossAgr: 10_200n * unit,
    feeAgr: 0n,
    netAgr: 10_200n * unit,
    claimableAt: now + 604_800n,
  });
});

test("tiny fees round down and net plus fee equals gross", () => {
  for (const amount of [1n, 49n, 50n, 51n, 10_000n * unit]) {
    const quote = quoteExit(amount, "instant", now);
    assert.equal(quote.feeAgr + quote.netAgr, amount);
    assert.equal(quote.feeAgr, amount / 50n);
  }
});

test("invalid amounts, modes and timestamps are rejected", () => {
  assert.throws(() => quoteExit(0n, "instant", now), RangeError);
  assert.throws(() => quoteExit(-1n, "instant", now), RangeError);
  assert.throws(() => quoteExit(1n, "other", now), RangeError);
  assert.throws(() => quoteExit(1n, "queued", -1n), RangeError);
});
