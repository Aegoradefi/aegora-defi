import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';

const read=(path)=>readFile(new URL('../'+path,import.meta.url),'utf8');

test('release remains ILO-only; development routes are independent',async()=>{
  const [prod,dev,ilo]=await Promise.all(['dist/index.html','dist-dev/index.html','dist-dev/ilo/index.html'].map(read));
  assert.doesNotMatch(prod,/비공개 개발본|aegora-dev\.js/);
  assert.match(dev,/비공개 개발본/);
  assert.match(dev,/href="\/ilo\//);
  assert.match(ilo,/2026-12-05T00:00:00Z/);
  assert.match(ilo,/id="unit-price">24</);
  assert.match(ilo,/10%/);
  assert.match(ilo,/id="action"[^>]*disabled/);
  assert.doesNotMatch(ilo,/src="\/(?:tokenpocket\.js|ilo\.mjs|usdr\.mjs)/);
});

async function fixture(chain) {
  const handlers={}, objects={}, calls=[];
  const make = (k) => objects[k] ??= {textContent:k==='unit-price'?'24':'',value:'',setAttribute(){},addEventListener(type,cb){handlers[k+':'+type]=cb;}};
  const addr='0x1111111111111111111111111111111111111111';
  runInNewContext(await read('scripts/preview-only.js'),{
    document:{getElementById:make,querySelector:make,querySelectorAll:()=>[]},
    window:{ethereum:{async request(p){calls.push(p);if(p.method==='eth_chainId')return chain;if(p.method==='eth_requestAccounts')return [addr];if(p.method==='personal_sign')return 'test-signature';throw Error('Unexpected method '+p.method);}}},
    ethers:{verifyMessage:()=>addr,hexlify:()=> '0x00',toUtf8Bytes:()=>new Uint8Array()},
    crypto:{getRandomValues:x=>x}, location:{origin:'https://dev.example.invalid'}
  });
  return {handlers,objects,calls,make};
}
test('quotes use the current ILO price and ATH preview rate',async()=>{
  const f=await fixture('0x13882');
  f.make('amount').value='240';f.handlers['amount:input']();assert.equal(f.make('quote').textContent,'10');
  f.make('ath-amount').value='2.5';f.handlers['ath-amount:input']();assert.equal(f.make('ath-quote').textContent,'25');
});
test('mainnet requests never ask the wallet for an account or signature',async()=>{
  const f=await fixture('0x89');
  await f.handlers['connect:click']();
  assert.deepEqual(f.calls.map(x=>x.method),['eth_chainId']);
});
test('test-network confirmation never requests transaction submission',async()=>{
  const f=await fixture('0x13882');
  await f.handlers['connect:click']();
  assert.deepEqual(f.calls.map(x=>x.method),['eth_chainId','eth_requestAccounts','eth_chainId','personal_sign','eth_chainId']);
  assert.match(f.make('[data-tp-status]').textContent,/자금 이동 없음/);
});
