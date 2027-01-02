import test from 'node:test';
import assert from 'node:assert/strict';
import {commonFinalized} from '../worker/pol-ilo-finality.mjs';
import {nodes,NodeFailure} from '../worker/polygon-batch.mjs';

const clock=()=>1000;
const block=(timestamp='0x3e8',hash='a')=>({number:'0x10',timestamp,hash:'0x'+hash.repeat(64)});
const response=(b=block())=>new Map([[1,{result:'0x89'}],[2,{result:b}]]);
test('normal two-node confirmation is unchanged and emits no diagnostic',async()=>{
  const events=[];
  assert.deepEqual(await commonFinalized(async()=>response(),clock,k=>events.push(k)),block());
  assert.deepEqual(events,[]);
});
test('temporary provider outage and rate limit have coarse diagnostics; both still fail closed',async()=>{
  for(const reason of ['timeout','upstream','rate_limit','transport']){
    const events=[];
    await assert.rejects(commonFinalized(async node=>{
      if(node===nodes[0])throw new NodeFailure(reason,true);
      return response();
    },clock,k=>events.push(k)));
    assert.deepEqual(events,[reason]);
  }
});
test('lagging provider and inconsistent finalized evidence stay blocked with distinct categories',async()=>{
  for(const [kind,b] of [['freshness',block('0x100')],['agreement',block('0x3e8','b')]]){
    const events=[];
    await assert.rejects(commonFinalized(async node=>response(node===nodes[0]?b:block()),clock,k=>events.push(k)));
    assert.deepEqual(events,[kind]);
  }
});
test('a diagnostic sink cannot affect recovery or leak raw exception details',async()=>{
  const events=[];
  await assert.rejects(commonFinalized(async()=>{throw Error('private response detail');},clock,k=>{events.push(k);throw Error('sink unavailable');}));
  assert.deepEqual(events,['unexpected']);
  assert.deepEqual(await commonFinalized(async()=>response(),clock,k=>events.push(k)),block());
  assert.deepEqual(events,['unexpected']);
});
