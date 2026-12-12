import test from 'node:test';
import assert from 'node:assert/strict';
import archive from '../site/macro/months.json' with {type:'json'};
import {extendArchive, macroIndex} from '../worker/macro-index.mjs';

test('monthly update requires closing data for all seven markets and skips the current month',async()=>{
  const now=new Date('2027-01-15T06:00Z');
  const feed=(skip=false)=>async url=>{
    const symbol=decodeURIComponent(url.pathname.split('/').at(-1)), gap=skip&&symbol==='BTC-USD';
    return Response.json({chart:{result:[{meta:{symbol,exchangeTimezoneName:'Etc/UTC'},timestamp:[Date.parse(gap?'2026-12-29':'2026-12-31')/1000,Date.parse('2027-01-02')/1000],indicators:{quote:[{close:[100,123]}]}}]}});
  };
  const full=await extendArchive(archive,now,feed());
  assert.equal(full.months['2026-12'].closeE8.length,7);
  assert.equal(full.months['2026-12'].closeE8[0],'10000000000');
  assert.equal(full.months['2027-01'],undefined);
  assert.deepEqual((await extendArchive(archive,now,feed(true))).months,archive.months);
  assert.equal(await extendArchive(archive,new Date('2026-12-12'),()=>{throw Error('unexpected network');}),archive);
  assert.equal((await macroIndex(new Request('https://example.test/api/macro-index',{method:'POST'}))).status,405);
});
