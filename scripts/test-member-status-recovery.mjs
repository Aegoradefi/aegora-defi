import test from 'node:test';
import assert from 'node:assert/strict';
import {readMembershipStatus} from '../site/membership/status.mjs';

const unavailable=()=>Response.json({error:'verification_unavailable'},{status:503});

test('explicit temporary verification failure retries once with the original read and deadline',async()=>{
  const calls=[],signal=new AbortController().signal;
  const result=await readMembershipStatus(async(path,options)=>{
    calls.push({path,options});
    return unavailable();
  },()=>true,signal,async ms=>assert.equal(ms,500));
  assert.equal(result.response.status,503);
  assert.equal(calls.length,2);
  for(const {path,options} of calls){
    assert.equal(path,'/api/referrals/status');
    assert.equal(options.method,'POST');
    assert.equal(options.body,'{}');
    assert.equal(options.signal,signal);
    assert.equal(options.cache,'no-store');
  }
});

test('wallet change or timeout during wait prevents the second lookup',async()=>{
  for(const change of ['wallet','timeout']){
    const controller=new AbortController();
    let active=true,reads=0;
    const result=await readMembershipStatus(async()=>{
      reads++;
      return unavailable();
    },()=>active,controller.signal,async()=>{
      if(change==='wallet')active=false;
      else controller.abort();
    });
    assert.equal(reads,1);
    assert.equal(result.response.status,503);
  }
});

test('unrecognized outage, malformed response, auth rejection and success never retry',async()=>{
  for(const response of [
    Response.json({error:'other'},{status:503}),
    new Response('gateway unavailable',{status:503}),
    Response.json({error:'verification_unavailable'},{status:401}),
    Response.json({error:'verification_unavailable'},{status:403}),
    Response.json({joined:true})
  ]){
    let reads=0;
    const result=await readMembershipStatus(async()=>{reads++;return response;},
      ()=>true,new AbortController().signal,async()=>assert.fail('unexpected retry'));
    assert.equal(reads,1);
    assert.equal(result.response.status,response.status);
  }
});
