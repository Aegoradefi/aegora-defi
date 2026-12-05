import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fedObservations} from '../worker/fed-source.mjs';
import worker from '../worker/access.mjs';
import {estimate} from '../site/tokenomics/aegora/rates.mjs';

test('official upper bound is date-specific, preserves gaps and zero, and rejects other series',async()=>{
  const first=Date.UTC(2026,11,1)/86400000;
  const source = body => async url=>{
    assert.equal(url.searchParams.get('id'),'DFEDTARU');
    return new Response(body);
  };
  const obs=await fedObservations(first,first+4,source('observation_date,DFEDTARU\n2026-12-01,4.00\n2026-12-02,.\n2026-12-03,1.50\n2026-12-04,0.00\n2026-12-05,-0.25\n'));
  assert.deepEqual([...obs],[[first,400],[first+2,150],[first+3,0],[first+4,-25]]);
  await assert.rejects(fedObservations(first,first,source('observation_date,DFF\n2026-12-01,3.88')));
  await assert.rejects(fedObservations(first,first,source('observation_date,DFEDTARU\n2026-12-01,4.0\n2026-12-01,4.1')));
});

test('360-day preview uses the Fed upper directly and counts wallet yield once',()=>{
  const principal=1_000_000_000n;
  for(const [upper,total] of [[0,0n],[-25,0n],[150,2_017_500_000n],[200,2_690_000_000n],[400,5_380_000_000n],[500,6_725_000_000n]]){
    const quote=estimate(principal,360,360,upper);
    assert.equal(quote.total,total);
    assert.equal(quote.base,principal*BigInt(Math.max(0,upper-200))*360n/3650000n);
    assert.equal(quote.agr,total-quote.base);
  }
  assert.deepEqual(estimate(principal,360,360,null),{base:null,agr:null,total:null});
  for(const [term,daily] of [[0,1_500_000n],[540,4_800_000n],[720,5_400_000n]]){
    for(const upper of [null,0,400,500]) assert.equal(estimate(principal,term,1,upper).agr,daily);
  }
});

test('public tokenomics route exposes all four plans and the reward breakdown',async()=>{
  const html=await readFile(new URL('../dist/tokenomics/aegora/index.html',import.meta.url),'utf8');
  for(const days of [0,360,540,720]) assert.ok(html.includes('name="plan" value="'+days+'"'));
  assert.match(html,/538%/);assert.match(html,/원금 포함 합계/);
  const response=await worker.fetch(new Request('https://example.test/tokenomics/aegora/'),{ASSETS:{fetch:()=>new Response(html)}});
  assert.equal(response.status,200);
  assert.match(await response.text(),/USDR 기본 연이율/);
  assert.equal((await worker.fetch(new Request('https://example.test/api/tokenomics/fed',{method:'POST'}),{})).status,405);
});
