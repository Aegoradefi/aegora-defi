import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {quoteSurplus} from '../site/settlement/surplus.mjs';

function requiredId(value, field) {
  if (typeof value !== 'string' || !value || value.trim() !== value) {
    throw new Error('Missing or invalid ' + field);
  }
  return value;
}

function units(value, field) {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    throw new Error(field + ' must be a nonnegative integer string in microdollars');
  }
  return BigInt(value);
}

function timestamp(value) {
  if (!Number.isSafeInteger(value) || value <= 0) throw new Error('Invalid Unix timestamp');
  return value;
}

function eligibleStakers(staking, cutoff) {
  if (timestamp(staking.asOfUnix) !== cutoff) throw new Error('Settlement time mismatch');
  const people = new Set();
  const positions = new Set();
  for (const position of staking.positions) {
    const id = requiredId(position.positionId, 'positionId');
    if (positions.has(id)) throw new Error('Duplicate staking position');
    positions.add(id);
    const person = requiredId(position.personId, 'staking personId');
    const asset = requiredId(position.asset, 'staking asset');
    const start = timestamp(position.startUnix);
    const end = timestamp(position.maturityUnix);
    const exit = position.exitUnix == null ? null : timestamp(position.exitUnix);
    if (end <= start || (exit !== null && exit < start)) throw new Error('Invalid lock interval');
    if (!Number.isSafeInteger(position.termMonths) || position.termMonths <= 0) throw new Error('Invalid lock term');
    if (typeof position.amountUnits !== 'string' || !/^\d+$/.test(position.amountUnits)) throw new Error('Invalid staked amount');
    const eligibleTerm = position.termMonths === 12 || position.termMonths === 24;
    const heldAtCutoff = start <= cutoff && cutoff <= end && (exit === null || exit > cutoff || (exit === cutoff && end === cutoff));
    if (asset === 'AGR' && eligibleTerm && heldAtCutoff && BigInt(position.amountUnits) > 0n) people.add(person);
  }
  return people;
}

// Both ledgers are pre-verified private records. personId must be stable across wallets.
export function preview(round, staking) {
  requiredId(round.roundId, 'roundId');
  if (round.roundId !== staking.roundId) throw new Error('Round mismatch');
  requiredId(staking.evidenceRef, 'staking evidence reference');
  if (!Array.isArray(staking.positions) || !Array.isArray(round.contributions)) {
    throw new Error('Invalid ledger');
  }
  const cutoff = timestamp(round.startUnix) + 360 * 86400;
  const stakers = eligibleStakers(staking, cutoff);
  const people = new Set();
  const receipts = new Set();
  let gross = 0n;
  for (const entry of round.contributions) {
    const receipt = requiredId(entry.receiptId, 'receiptId');
    if (receipts.has(receipt)) throw new Error('Duplicate receipt');
    receipts.add(receipt);
    const person = requiredId(entry.personId, 'contributor personId');
    const amount = units(entry.amountUnits, 'amountUnits');
    if (amount === 0n) throw new Error('Contribution must be positive');
    gross += amount;
    if (stakers.has(person)) people.add(person);
  }
  const available = units(round.availableUnits, 'availableUnits');
  const quote = quoteSurplus(gross, available, BigInt(people.size));
  return {
    roundId: round.roundId, cutoffUnix: cutoff, evidenceRef: staking.evidenceRef,
    gross, available, eligibleCount: people.size, ...quote,
    eligiblePersonIds: [...people].sort()
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const paths = process.argv.slice(2);
    if (paths.length !== 2) throw new Error('Usage: node scripts/preview-staker-surplus.mjs ROUND.json VERIFIED_STAKERS.json');
    const [round, staking] = await Promise.all(paths.map(async path => JSON.parse(await readFile(path, 'utf8'))));
    console.log(JSON.stringify(preview(round, staking), (_, value) => typeof value === 'bigint' ? value.toString() : value, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
