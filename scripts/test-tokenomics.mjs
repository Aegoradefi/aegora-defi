import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fedObservations} from '../worker/fed-source.mjs';
import worker from '../worker/access.mjs';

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

test('public tokenomics route, asset and all four DPR choices are in the normal build',async()=>{
  const html=await readFile(new URL('../dist/tokenomics/aegora/index.html',import.meta.url),'utf8');
  for(const [term,dpr] of [[0,'0.15'],[365,'0.45'],[540,'0.48'],[720,'0.54']]){
    assert.match(html,new RegExp('name="plan" value="'+term+'"[^<]*><span>[^<]*<small>DPR '+dpr.replace('.','\\.')+'%'));
  }
  const response=await worker.fetch(new Request('https://example.test/tokenomics/aegora/'),{ASSETS:{fetch:()=>new Response(html)}});
  assert.equal(response.status,200);
  assert.match(await response.text(),/USDR 기본 연이율/);
  assert.equal((await worker.fetch(new Request('https://example.test/api/tokenomics/fed',{method:'POST'}),{})).status,405);
});
