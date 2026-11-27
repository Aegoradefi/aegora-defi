import test from 'node:test';
import assert from 'node:assert/strict';
import {readInvite,routeUrl,estimateAgs} from '../closed-beta/core/invite.mjs';
const one='0x'+'1'.repeat(40), two='0x'+'2'.repeat(40);
const url=query=>new URL('https://example.test/ja/core/?'+query);

test('both invite formats lead to the localized member page and clean outgoing links',()=>{
  for(const key of ['ref','recommId']){
    const source=url(key+'='+one+'&project='+two+'&utm_source=example#p2p');
    const invite=readInvite(source);
    assert.deepEqual(invite,{ref:one,project:two});
    assert.equal(routeUrl(source,'ilo',invite,'stake').href,'https://example.test/ja/ilo/?project='+two+'&ref='+one+'#stake');
  }
  assert.deepEqual(readInvite(url('')),{ref:null,project:null});
});
test('malformed links and conflicting referrals cannot become independent registrations',()=>{
  for(const query of ['ref=','ref=none','recommId=0x'+'0'.repeat(40),'ref='+one+'&recommId='+two,'project=none'])
    assert.throws(()=>readInvite(url(query)));
});
test('ILO estimates match the contract units and minimum in all ten stages',()=>{
  for(let stage=1;stage<=10;stage++) assert.equal(estimateAgs('120',stage),BigInt(11-stage)*10000000000n);
  assert.equal(estimateAgs('100,000001',10),8333333416n);
  for(const [input,stage] of [['99.999999',1],['1e3',4],['100.0000001',5],['120',11]])
    assert.equal(estimateAgs(input,stage),null);
});
