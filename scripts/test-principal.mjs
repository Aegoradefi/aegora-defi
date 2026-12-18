import test from 'node:test';
import assert from 'node:assert/strict';
import {principal,proportionalBurn,earnings} from '../site/one-touch/principal.mjs';
import {polygonRoute} from '../site/one-touch/polygon.mjs';
test('Polygon principal is recorded separately from AGR and legacy payment release',()=>{
  assert.equal(polygonRoute,null);
  assert.deepEqual(principal(120000000n),{budget:12000000n,usdr:108000000n,agr:120000000000n,operating:75600000n,reserve:32400000n});
  assert.throws(()=>principal(0n));
});
test('cumulative burn consumes the exact issued amount even with fractional deposits',()=>{
  for(const paid of [100000001n,120000000n,50000000000n]){
    const p=principal(paid);
    const first=proportionalBurn(p,0n,1000001n);
    assert.equal(first+proportionalBurn(p,1000001n,p.usdr-1000001n),p.agr);
    assert.throws(()=>proportionalBurn(p,1n,p.usdr));
  }
});
test('first month, full month, maximum matching and shortfalls stay separate',()=>{
  const p=principal(1000000000n);
  assert.equal(earnings(p,27n,0n,0n).fixed,5103000n);
  assert.deepEqual(earnings(p,90n,100n,63000000n),{fixed:17010000n,variable:17010000n,balance:28980000n});
  assert.equal(earnings(p,90n,100n,0n).balance,-34020000n);
  assert.throws(()=>earnings(p,90n,101n,0n));
});
