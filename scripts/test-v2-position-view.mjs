import test from 'node:test';
import assert from 'node:assert/strict';
import {v2PositionView,v2WalletPositionView} from '../site/one-touch/principal.mjs';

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

const a='0x'+'a'.repeat(64),b='0x'+'b'.repeat(64);
const partial={id:a,principal:108_000_000n,redeemed:10_800_000n,issued:120_000_000_000n};
const untouched={id:b,principal:90_000_000n,redeemed:0n,issued:100_000_000_000n};
const wallet={coverage:'complete',finalized:true,orders:[partial,untouched],referralCredit:7_000_000n};

test('two orders total once and wallet-level referral is not repeated on the rows',()=>{
  const view=v2WalletPositionView(wallet);
  assert.equal(view.positions.length,2);
  assert.equal(view.remainingPrincipal,187_200_000n);
  assert.equal(view.remainingAgr,208_000_000_000n);
  assert.deepEqual(view.referral,{pending:0n,claimable:7_000_000n});
  assert.ok(view.positions.every(row=>!Object.hasOwn(row,'referral')));
});
test('partial discovery, a missing order and duplicate order IDs fail closed instead of showing zeros',()=>{
  for(const data of [{...wallet,coverage:'incomplete'},{...wallet,orders:[partial,null]},
    {...wallet,orders:[partial,{...untouched,id:'0x'+a.slice(2).toUpperCase()}]}]){
    assert.deepEqual(v2WalletPositionView(data),{status:'unavailable'});
  }
});
test('a confirmed empty position set retains referrals and separates pending from claimable',()=>{
  for(const finalized of [false,true]){
    const view=v2WalletPositionView({...wallet,orders:[],finalized});
    assert.equal(view.status,'no-position');
    assert.equal(view.remainingPrincipal,0n);
    assert.deepEqual(view.referral,{pending:finalized?0n:7_000_000n,claimable:finalized?7_000_000n:0n});
  }
});
test('a finalized order with principal does not show an available amount without a separate quote',()=>{
  const view=v2WalletPositionView({...wallet,orders:[partial]});
  assert.equal(view.positions[0].status,'finalized');
  assert.equal(view.remainingPrincipal,97_200_000n);
  assert.deepEqual(view.withdrawal,{status:'not-quoted'});
  assert.equal(Object.hasOwn(view.positions[0],'withdrawable'),false);
});
