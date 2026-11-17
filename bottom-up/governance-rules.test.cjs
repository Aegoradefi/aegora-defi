const test = require("node:test");
const assert = require("node:assert/strict");
const { tally, earliestExecution } = require("./governance-rules.cjs");

test("exact quorum with abstentions and a majority passes", () => {
  assert.deepEqual(tally({ supply: 1000n, forVotes: 60n, againstVotes: 59n, abstainVotes: 40n }),
    { quorum: 100n, passed: true });
});

test("majority below quorum and tied votes both fail", () => {
  assert.equal(tally({ supply: 1000n, forVotes: 99n, againstVotes: 0n, abstainVotes: 0n }).passed, false);
  assert.equal(tally({ supply: 1000n, forVotes: 100n, againstVotes: 100n, abstainVotes: 0n }).passed, false);
});

test("rounds quorum up to a whole unit", () => {
  assert.equal(tally({ supply: 101n, forVotes: 10n, againstVotes: 0n, abstainVotes: 0n }).quorum, 11n);
});

test("rejects votes above supply and fails when supply is zero", () => {
  assert.throws(() => tally({ supply: 10n, forVotes: 7n, againstVotes: 4n, abstainVotes: 0n }), RangeError);
  assert.equal(tally({ supply: 0n, forVotes: 0n, againstVotes: 0n, abstainVotes: 0n }).passed, false);
});

test("execution timestamp is exactly 48 hours after queueing", () => {
  assert.equal(earliestExecution(100n), 172900n);
});
