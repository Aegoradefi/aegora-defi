import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {principal,proportionalBurn,earnings,bindPlan} from '../site/one-touch/principal.mjs';
import {polygonRoute} from '../site/one-touch/polygon.mjs';
test('Polygon principal is recorded separately from AGR and legacy payment release',()=>{
  assert.equal(polygonRoute,null);
  assert.deepEqual(principal(120000000n),{initial:120000000n,usdr:120000000n,agr:120000000000n,operating:84000000n,reserve:36000000n});
  assert.throws(()=>principal(0n));
});
test('cumulative burn consumes the exact issued amount even with fractional deposits',()=>{
  for(const paid of [100000001n,120000000n,50000000000n]){
    const p=principal(paid);
    assert.equal(p.initial,paid);
    assert.equal(p.operating+p.reserve,paid);
    assert.ok(p.reserve*100n>=paid*30n);
    assert.equal(p.usdr,paid);
    const first=proportionalBurn(p,0n,1000001n);
    assert.equal(first+proportionalBurn(p,1000001n,p.usdr-1000001n),p.agr);
    assert.throws(()=>proportionalBurn(p,1n,p.usdr));
  }
});
test('first month, full month, maximum matching and shortfalls stay separate',()=>{
  const p=principal(1000000000n);
  assert.equal(earnings(p,27n,0n,0n).fixed,5670000n);
  assert.deepEqual(earnings(p,90n,100n,63000000n),{fixed:18900000n,variable:18900000n,balance:25200000n});
  assert.equal(earnings(p,90n,100n,0n).balance,-37800000n);
  assert.throws(()=>earnings(p,90n,101n,0n));
});

test('the Polygon preview accepts decimal zero as zero available income',()=>{
  const values={paid:'120',share:'1',income:'0',epochs:'27',match:'0','reinvest-rate':'0'};
  const fields=new Map();
  const get=key=>{
    if(!fields.has(key))fields.set(key,{value:values[key],setAttribute(){},classList:{toggle(){}}});
    return fields.get(key);
  };
  const events=new Map();
  const box={
    querySelector:selector=>get(selector.match(/"([^"]+)"/)[1]),
    addEventListener:(name,listener)=>events.set(name,listener)
  };
  const previousWindow=globalThis.window;
  globalThis.window=new EventTarget();
  try{
    bindPlan(box);
    assert.equal(get('results').hidden,false);
    assert.equal(get('coverage').textContent,'부족액');
    const shortage=get('balance').textContent;
    for(const value of ['0.0','0.00','0.000000','0.000001','0.0000000','-1','']){
      const income=get('income');
      income.value=value;
      events.get('input')({target:income});
      const invalid=['0.0000000','-1',''].includes(value);
      assert.equal(get('income-error').hidden,!invalid,value);
      assert.equal(get('results').hidden,invalid,value);
      if(!invalid)assert.equal(get('balance').textContent,value==='0.000001'?'0.680399 USDC':shortage,value);
    }
  }finally{
    if(previousWindow===undefined)delete globalThis.window;
    else globalThis.window=previousWindow;
  }
});

import ethers from '../public/evm/ethers.umd.min.js';
import {bindStakeOrder} from '../site/one-touch/principal.mjs';
function fixture(){
  const e=ethers;
  const q={chainId:137,version:2,owner:'0x'+'a'.repeat(40),sale:'0x'+'b'.repeat(40),
    target:'0x'+'c'.repeat(40),id:e.id('order'),terms:'2028년 회수, 손실 가능',paid:120000000n,
    deadline:2000000000,cap:150000000n};
  const update=()=>q.proposal=e.keccak256(e.AbiCoder.defaultAbiCoder().encode(
    ['uint256','address','address','uint256','address','bytes32','uint256','uint256'],
    [137,q.sale,'0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359',7000,q.target,e.id(q.terms),q.cap,q.deadline]));
  update();
  const control={},button={},summary={},terms={};
  const bound=bindStakeOrder(e,{querySelector:k=>k.includes('terms')?terms:k.includes('consent')?control:k.includes('summary')?summary:button},()=>q);
  const accept=()=>{terms.checked=true;terms.onchange();control.checked=true;control.onchange();};
  return {q,update,control,button,summary,terms,accept,...bound};
}
test('a fresh separate opt-in binds exactly one V2 auto-stake call',()=>{
  const {q,control,button,summary,accept,prepare}=fixture();
  assert.equal(control.checked,false);assert.equal(button.disabled,true);
  assert.match(summary.textContent,/36 USDC.*84 USDC/);
  assert.throws(prepare,/consent/);
  accept();assert.equal(button.disabled,false);
  const tx=prepare();
  const abi=new ethers.Interface(['function subscribeAndStake(bytes32,uint256,bytes32,bool)']);
  assert.deepEqual([...abi.decodeFunctionData('subscribeAndStake',tx.data)],[q.id,q.paid,q.proposal,true]);
  assert.equal(tx.to,q.sale);assert.equal(tx.from,q.owner);assert.equal(tx.value,'0x0');
  assert.throws(prepare,/consent/);
});
test('changed wallet, amount, mandate, terms and expired votes cannot reuse consent',()=>{
  for(const delta of [{owner:'0x'+'d'.repeat(40)},{paid:100000000n},{chainId:677},{version:1},
    {id:ethers.id('replacement')},{terms:'조건 변경'},{deadline:1},{cap:123000000n}]){
    const f=fixture();f.accept();Object.assign(f.q,delta);f.update();
    assert.throws(f.prepare);assert.equal(f.control.checked,false);
  }
  const f=fixture();f.q.terms='다른 내용';f.accept();assert.equal(f.control.disabled,true);
});

test('agreeing to fees alone never authorizes staking, and staking does not accept fees',()=>{
  const f=fixture();f.terms.checked=true;f.terms.onchange();
  assert.equal(f.button.disabled,true);assert.throws(f.prepare,/consent/);
  f.control.checked=true;f.control.onchange();
  assert.equal(f.button.disabled,true);assert.throws(f.prepare,/consent/);
});


function planFixture(t){
  const fields=new Map(),events=new Map(),windowEvents=new Map();
  const get=k=>{
    if(!fields.has(k))fields.set(k,{value:'',hidden:false,checked:false,disabled:false,textContent:'',
      classList:{toggle(){}},setAttribute(){}});
    return fields.get(k);
  };
  for(const [key,value] of Object.entries({paid:'120',share:'1',income:'0',epochs:'27',match:'0','reinvest-rate':'0'}))get(key).value=value;
  const box={querySelector:selector=>get(selector.match(/"([^"]+)"/)[1]),
    addEventListener:(type,fn)=>events.set(type,fn)};
  const previous=globalThis.window;
  globalThis.window={addEventListener:(type,fn)=>windowEvents.set(type,fn)};
  t.after(()=>{if(previous===undefined)delete globalThis.window;else globalThis.window=previous;});
  bindPlan(box);
  const input=(key,value)=>{get(key).value=value;events.get('input')({target:get(key)});};
  const consent=()=>{get('consent').checked=true;events.get('change')({target:get('consent')});};
  return {get,input,consent,click:()=>get('review').onclick()};
}
test('principal preview accepts only whole manual deposits and clears stale consent/receipt',t=>{
  const {get,input,consent,click}=planFixture(t);
  assert.equal(get('principal').textContent,'120 USDR');
  assert.equal(get('gross').textContent,'1.2 USDR');
  assert.equal(get('reserve').textContent,'36 USDC');
  assert.equal(get('operating').textContent,'84 USDC');
  assert.equal(get('fixed').textContent,'0.6804 USDR');
  for(const value of ['120.5','120.0','120,5','1e2','99','50001','']){
    input('paid','120');consent();click();
    assert.equal(get('receipt').hidden,false);
    input('paid',value);
    assert.equal(get('invalid').hidden,false,value);
    assert.equal(get('figures').hidden,true,value);
    assert.equal(get('review').disabled,true,value);
    assert.equal(get('consent').checked,false,value);
    assert.equal(get('receipt').hidden,true,value);
  }
  for(const value of ['100','50000','121']){
    input('paid',value);
    assert.equal(get('invalid').hidden,true);
    assert.equal(get('figures').hidden,false);
  }
  assert.equal(get('gross').textContent,'1.21 USDR');
  input('paid','120');input('income','0.000001');
  assert.equal(get('income-error').hidden,true);
  assert.equal(get('balance').textContent,'0.680399 USDC');
});
test('principal preview rechecks the input format at the review boundary',t=>{
  const {get,consent,click}=planFixture(t);
  consent();
  get('paid').value='120.0'; // no input event: same numeric value, invalid manual format
  click();
  assert.equal(get('receipt').hidden,true);
  assert.equal(get('consent').checked,false);
  assert.equal(get('review').disabled,true);
  assert.equal(get('invalid').hidden,false);
});
test('principal preview advertises whole deposits, not whole accounting outputs',()=>{
  const html=readFileSync(new URL('../site/one-touch/index.html',import.meta.url),'utf8');
  assert.match(html,/<input data-plan="paid"[^>]*inputmode="numeric"/);
  assert.match(html,/<p data-plan="invalid"[^>]*>[^<]*정수[^<]*<\/p>/);
  assert.match(html,/<input data-plan="income"[^>]*inputmode="decimal"/);
});
