import test from 'node:test';
import assert from 'node:assert/strict';
import {v2PositionView} from '../site/one-touch/principal.mjs';

test('missing and inconsistent lookups never become zero balances',()=>{
  const invalid={finalized:false,referralCredit:2n,order:{principal:4n,redeemed:5n,issued:7n}};
  for (const value of [null,{},invalid,{...invalid,referralCredit:'2',order:null}])
    assert.deepEqual(v2PositionView(value),{status:'unavailable'});
});
test('referral balance is separate from principal and not claimable before finalization',()=>{
  assert.deepEqual(v2PositionView({finalized:false,order:null,referralCredit:8n}),
    {status:'no-position',referral:{pending:8n,claimable:0n}});
  assert.deepEqual(v2PositionView({finalized:true,order:null,referralCredit:8n}),
    {status:'no-position',referral:{pending:0n,claimable:8n}});
});
test('remaining AGR reflects cumulative burning and never implies immediate withdrawal',()=>{
  const order={principal:7n,redeemed:3n,issued:10n};
  const snapshot={finalized:false,referralCredit:0n,order};
  const view=v2PositionView(snapshot);
  assert.equal(view.status,'pending-finalization');
  assert.equal(view.remainingAgr,6n);
  assert.equal(view.remainingPrincipal,4n);
  assert.equal(Object.hasOwn(view,'withdrawable'),false);
  const settled=v2PositionView({...snapshot,finalized:true,order:{...order,redeemed:7n}});
  assert.equal(settled.status,'settled');
  assert.equal(settled.remainingAgr,0n);
});
