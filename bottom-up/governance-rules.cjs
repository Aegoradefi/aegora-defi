const QUORUM_DENOMINATOR = 10n;
const EXECUTION_DELAY = 48n * 60n * 60n;

function tally({ supply, forVotes, againstVotes, abstainVotes }) {
  const counts = [supply, forVotes, againstVotes, abstainVotes];
  if (counts.some((value) => typeof value !== "bigint" || value < 0n)) {
    throw new RangeError("Invalid vote count");
  }
  if (forVotes + againstVotes + abstainVotes > supply) {
    throw new RangeError("Vote count exceeds snapshot supply");
  }
  const quorum = (supply + QUORUM_DENOMINATOR - 1n) / QUORUM_DENOMINATOR;
  return {
    quorum,
    passed: supply > 0n && forVotes + abstainVotes >= quorum && forVotes > againstVotes,
  };
}

function earliestExecution(queuedAt) {
  if (typeof queuedAt !== "bigint" || queuedAt < 0n) throw new RangeError("Invalid queue time");
  return queuedAt + EXECUTION_DELAY;
}

module.exports = { tally, earliestExecution };
