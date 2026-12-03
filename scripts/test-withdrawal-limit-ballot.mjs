import test from 'node:test';
import assert from 'node:assert/strict';
import {createWithdrawalLimitDraft,addLocalVote,localVoteCounts} from './withdrawal-limit-ballot.mjs';

const sample=()=>createWithdrawalLimitDraft({currentBps:100,proposedBps:125,opensAt:1000,closesAt:2000});
const first='0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
const second='0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
test('local draft validates timing and basis points',()=>{
  assert.throws(()=>createWithdrawalLimitDraft({currentBps:100,proposedBps:10001,opensAt:1000,closesAt:2000}),RangeError);
  assert.throws(()=>createWithdrawalLimitDraft({currentBps:100,proposedBps:125,opensAt:2000,closesAt:2000}),RangeError);
  assert.throws(()=>addLocalVote(sample(),{voter:first,choice:'for',now:999}),/closed/);
  assert.throws(()=>addLocalVote(sample(),{voter:first,choice:'for',now:2000}),/closed/);
});
test('local draft counts one case-insensitive vote per wallet without live side effects',()=>{
  const blank=sample(), active=addLocalVote(blank,{voter:first,choice:'for',now:1000});
  assert.throws(()=>addLocalVote(active,{voter:'0x'+first.slice(2).toUpperCase(),choice:'against',now:1200}),/Already voted/);
  assert.throws(()=>addLocalVote(active,{voter:second,choice:'outrage',now:1000}),/Invalid vote/);
  assert.deepEqual(localVoteCounts(addLocalVote(active,{voter:second,choice:'abstain',now:1999})),{for:1,against:0,abstain:1});
  assert.deepEqual(localVoteCounts(blank),{for:0,against:0,abstain:0});
});
