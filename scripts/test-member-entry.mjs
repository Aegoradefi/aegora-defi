import assert from 'node:assert/strict';
import test from 'node:test';
import ethers from '../public/evm/ethers.umd.min.js';

test('a verified member can return to the ILO while the signup gas order is pending', async () => {
  const address = '0x' + '1'.repeat(40);
  const target = '/ko/ilo/?lang=ko#terms';
  const location = new URL('https://example.test/membership/');
  let replaced;
  location.replace = value => { replaced = value; };
  location.searchParams.set('next', target);
  const elements = new Map();
  function getElementById(id) {
    if (!elements.has(id)) elements.set(id, {querySelectorAll: () => [], replaceChildren() {}});
    return elements.get(id);
  }
  const window = new EventTarget();
  window.AegoraAccount = {address, chainId: 677n};
  let confirmMember, finishOrder;
  const status = new Promise(resolve => { confirmMember = resolve; });
  const order = new Promise(resolve => { finishOrder = resolve; });
  Object.assign(globalThis, {window, document: {getElementById}, location, ethers});
  globalThis.fetch = async path => {
    if (path === '/api/referrals/status') return status;
    if (path === '/api/membership-gas/order') return order;
    throw Error('Unexpected request ' + path);
  };
  await import('../dist/membership/member.mjs');
  const enter = getElementById('enter');
  assert.equal(enter.hidden, true);
  confirmMember(Response.json({address, joined: true}));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(enter.hidden, false);
  assert.equal(enter.href, location.origin + target);
  let prevented = false;
  enter.onclick({button: 0, preventDefault() { prevented = true; }});
  assert.equal(prevented, true);
  assert.equal(replaced, location.origin + target);
  finishOrder(Response.json(null));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(enter.hidden, false);
  assert.equal(getElementById('gas-panel').hidden, true);
});

test('signup hides an unverified referrer after switching chains and restores it on the original chain', async t => {
  const address='0x'+'1'.repeat(40),ref='0x'+'2'.repeat(40);
  const [bot,pol]=['0x'+'3'.repeat(40),'0x'+'4'.repeat(40)];
  const location=new URL('https://example.test/membership/?chain=677&ref='+ref+'&sig=0x1234');
  const elements=new Map(),window=new EventTarget(),calls=[];
  const getElementById=id=>{
    if(!elements.has(id))elements.set(id,{textContent:'',querySelectorAll:()=>[],replaceChildren(){}});
    return elements.get(id);
  };
  const wallet={address,chainId:677n,provider:{request:assert.fail},async switchNetwork(id){
    this.chainId=id;window.dispatchEvent(new Event('aegora:account'));
  }};
  window.AegoraAccount=wallet;
  let releasePolygon;
  const globals={window,document:{getElementById},location,ethers,fetch:async path=>{
    calls.push(path);
    const registry=wallet.chainId===677n?bot:pol;
    if(path==='/api/referrals/status')return Response.json({address,chainId:String(wallet.chainId),joined:false,registry,root:ref});
    if(path==='/api/membership-gas/order')return Response.json(null);
    if(path==='/api/referrals/resolve?chain=677&ref='+ref)return Response.json({chainId:677,registry,ref,signature:'0x1234'});
    if(path==='/api/referrals/resolve?chain=137&ref='+ref)return new Promise(resolve=>{
      releasePolygon=()=>resolve(Response.json({chainId:137,registry:pol,ref,signature:'0xabcd'}));
    });
    assert.fail('Unexpected request '+path);
  }};
  for(const [key,value] of Object.entries(globals)){
    const previous=Object.getOwnPropertyDescriptor(globalThis,key);
    t.after(()=>{if(previous)Object.defineProperty(globalThis,key,previous);else delete globalThis[key];});
    globalThis[key]=value;
  }
  const tick=()=>new Promise(resolve=>setImmediate(resolve));
  await import('../dist/membership/member.mjs?signup-network-test');
  await tick();
  const el=getElementById;
  assert.equal(el('parent').textContent,ref);
  assert.equal(el('join').disabled,false);
  await wallet.switchNetwork(137n);
  await tick();
  const duringLookup=el('parent').textContent;
  releasePolygon();
  await tick();
  assert.match(el('notice').textContent,/추천 서명과 다른 링크/);
  assert.equal(el('join').disabled,true);
  assert.equal(el('parent').textContent,'');
  assert.equal(duringLookup,'');
  assert.equal(el('parent-row').hidden,true);
  assert.equal(new URL(el('one-touch-link').href).searchParams.get('chain'),'677');
  await wallet.switchNetwork(677n);
  await tick();
  assert.equal(el('parent').textContent,ref);
  assert.equal(el('parent-row').hidden,false);
  assert.equal(el('join').disabled,false);
  assert.ok(!calls.some(path=>path.includes('join-cost')));
});
