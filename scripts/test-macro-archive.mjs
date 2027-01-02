import test from 'node:test';
import assert from 'node:assert/strict';
import archive from '../dist/macro/months.json' with {type:'json'};

// The data reader is shared by the home and dashboard web components.
globalThis.HTMLElement=class {};
globalThis.customElements={define(){}};
const {requestArchive,indexValue}=await import('../dist/macro/chart.mjs');
const keys=Object.keys(archive.months).sort(), last=keys.at(-1);

test('macro chart accepts the bundled complete, consecutive archive from the API',async()=>{
  const paths=[];
  const result=await requestArchive(async url=>{
    paths.push(url);
    return Response.json(archive);
  });
  assert.deepEqual(paths,['/api/macro-index']);
  assert.deepEqual(result.keys,keys);
  assert.equal(indexValue(result.months[last],result.months[last]),100);
});

for(const [name,mutate] of [
  ['partial market prices',a=>a.months[last].closeE8.pop()],
  ['partial market dates',a=>a.months[last].asOf.pop()],
  ['missing intermediate month',a=>delete a.months[keys.at(-6)]],
  ['zero price',a=>a.months[last].closeE8[0]='0'],
  ['invalid prices',a=>a.months[last].closeE8[0]='not a price'],
  ['date outside observation month',a=>a.months[last].asOf[0]=a.months[keys.at(-2)].asOf[0]],
  ['invalid calendar date',a=>a.months[last].asOf[0]=last+'-99'],
  ['unexpected market order',a=>a.symbols.reverse()]
]){
  test('macro chart selects the bundled observations instead of '+name,async()=>{
    const invalid=structuredClone(archive),paths=[];
    mutate(invalid);
    const result=await requestArchive(async url=>{
      paths.push(url);
      return Response.json(paths.length===1?invalid:archive);
    });
    assert.deepEqual(paths,['/api/macro-index','/macro/months.json']);
    assert.deepEqual(result.keys,keys);
    assert.deepEqual(result.months,archive.months);
  });
}

test('macro chart reports no data when both sources are incomplete or unavailable',async()=>{
  const invalid=structuredClone(archive),paths=[];
  invalid.months[last].closeE8.pop();
  await assert.rejects(requestArchive(async url=>{
    paths.push(url);
    return paths.length===1?Response.json(invalid):new Response(null,{status:503});
  }),/Missing market archive/);
  assert.deepEqual(paths,['/api/macro-index','/macro/months.json']);
});
