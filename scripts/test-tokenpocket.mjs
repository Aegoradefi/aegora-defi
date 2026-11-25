import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import test from 'node:test';
import vm from 'node:vm';

const ethers = createRequire(import.meta.url)('../dist/evm/ethers.umd.min.js');
const source = await readFile(new URL('../dist/l/ko/tokenpocket.js',import.meta.url),'utf8');
const first = '0x'+'1'.repeat(40), second = '0x'+'2'.repeat(40), token = '0x'+'3'.repeat(40);
const settle = () => new Promise(resolve => setImmediate(resolve));

function fixture({mobile=false,saved=false,injected=true}={}) {
  const calls=[], elements=new Map(), rpc=new EventEmitter(), events=new EventTarget(), document=new EventTarget();
  function element(key) {
    if (!elements.has(key)) elements.set(key,{textContent:'',setAttribute(){},querySelector:element,showModal(){this.open=true;}});
    return elements.get(key);
  }
  const state={address:first,chain:'0x2a5',balance:12_345_678n,reject:false};
  rpc.request=async ({method,params})=>{
    calls.push(method);
    switch(method) {
      case 'eth_requestAccounts':
        if (state.reject) throw Object.assign(new Error('cancelled'),{code:4001});
        return [state.address];
      case 'eth_accounts': return state.address?[state.address]:[];
      case 'eth_chainId': return state.chain;
      case 'eth_call':
        assert.equal(params[0].to,token);
        assert.equal(params[0].data,'0x70a08231'+state.address.slice(2).padStart(64,'0'));
        assert.equal(params[1],'latest');
        return state.pendingBalance || ethers.toBeHex(state.balance,32);
      default: assert.fail('Unexpected method '+method);
    }
  };
  document.createElement=()=>element('dialog');
  document.body={append(){}};
  document.querySelectorAll=selector=>[element(selector)];
  const storage=new Map(saved?[['aegora.tokenpocket.connected','1']]:[]);
  const location={href:'https://aegora-defi.com/fr/ilo/?src=app#terms'};
  const context={window:events,Event,URL,document,location,ethers,navigator:{userAgent:mobile?'Android':'desktop'},
    AegoraChains:{bot:{id:677n,assets:[{address:token,decimals:6}]}},
    sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}};
  events.ethereum={request(){assert.fail('Unrelated extension was selected');}};
  if (injected) events.addEventListener('eip6963:requestProvider',()=>{
    events.dispatchEvent(Object.assign(new Event('eip6963:announceProvider'),{detail:{info:{rdns:'pro.tokenpocket'},provider:rpc}}));
  });
  vm.runInNewContext(source,context);
  function click() {
    const event=new Event('click');
    Object.defineProperty(event,'target',{value:{closest:()=>element('button')}});
    document.dispatchEvent(event);
    return settle();
  }
  return {calls,rpc,state,account:events.AegoraAccount,element,storage,location,click};
}

test('only an explicit connection prompts; account and BOT balance follow the selected provider',async()=>{
  const t=fixture();
  assert.deepEqual(t.calls,[]);
  await t.click();
  assert.equal(t.account.provider,t.rpc);
  assert.equal(t.account.address,first);
  assert.equal(t.element('[data-tp-balance]').textContent,'12.345678');
  let finish;
  t.state.pendingBalance=new Promise(r=>{finish=r;});
  t.rpc.emit('accountsChanged');await settle();
  t.state.address=second;t.state.balance=0n;delete t.state.pendingBalance;
  t.rpc.emit('accountsChanged');await settle();
  finish(ethers.toBeHex(500_000_000n,32));await settle();
  assert.equal(t.account.address,second);
  assert.equal(t.element('[data-tp-balance]').textContent,'0');
  const reads=t.calls.filter(x=>x==='eth_call').length;
  t.state.chain='0x1';t.rpc.emit('chainChanged');await settle();
  assert.equal(t.calls.filter(x=>x==='eth_call').length,reads);
  assert.equal(t.element('[data-tp-balance]').textContent,'—');
  assert.match(t.element('[data-tp-status]').textContent,/BOT/);
  t.state.address=null;t.rpc.emit('accountsChanged');await settle();
  assert.equal(t.account.address,null);
  assert.equal(t.storage.size,0);
});
test('existing authorization restores without prompting; cancelling leaves the account disconnected',async()=>{
  const restored=fixture({saved:true});await settle();
  assert.equal(restored.account.address,first);
  assert.ok(!restored.calls.includes('eth_requestAccounts'));
  restored.rpc.emit('disconnect');
  assert.equal(restored.account.address,null);
  const t=fixture();t.state.reject=true;await t.click();
  assert.deepEqual(t.calls,['eth_requestAccounts']);
  assert.equal(t.account.address,null);
  assert.match(t.element('[data-tp-status]').textContent,/취소/);
  t.state.reject=false;await t.click();
  assert.equal(t.account.address,first);
});
test('mobile without TokenPocket opens the same route; desktop provides installation help',async()=>{
  const m=fixture({mobile:true,injected:false});await m.click();
  const link=new URL(m.location.href);
  assert.equal(link.protocol,'tpdapp:');
  assert.equal(JSON.parse(link.searchParams.get('params')).url,'https://aegora-defi.com/fr/ilo/?src=app#terms');
  const d=fixture({injected:false});await d.click();
  assert.equal(d.location.href,'https://aegora-defi.com/fr/ilo/?src=app#terms');
  assert.equal(d.element('[data-tp-install]').hidden,false);
  assert.equal(d.account.address,null);
});
