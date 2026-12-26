import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';

const raw=await readFile(new URL('../dist/membership/gas.mjs',import.meta.url),'utf8');
const source=raw.replace(/^import [^;]+;/,
  'const {send,symbol,units,stageText}=globalThis.dependencies;').replace(/export /g,'');
const owner=ethers.getAddress(ethers.toBeHex(41,20));
const collector=ethers.getAddress(ethers.toBeHex(42,20));
const referrer=ethers.getAddress(ethers.toBeHex(43,20));
const hash=ethers.id('membership gas payment');
const tick=()=>new Promise(resolve=>setImmediate(resolve));

async function mount(storage=new Map(),failure=Object.assign(Error('provider timeout'),{name:'TimeoutError'})){
  const nodes=new Map(),sent=[],calls=[];
  const el=id=>{
    if(!nodes.has(id))nodes.set(id,{
      hidden:false,disabled:false,value:'',textContent:'',href:'',
      querySelectorAll:()=>[...nodes.values()].filter(node=>node.button),
      querySelector:()=>null,replaceChildren(...children){this.children=children;},
      scrollIntoView(){},focus(){},button:id.startsWith('gas-') && !['gas-panel','gas-status','gas-title','gas-terms','gas-evidence','gas-hash','gas-continue'].includes(id)
    });
    return nodes.get(id);
  };
  const validUntil=Math.floor(Date.now()/1000)+900;
  const quoted={key:'order-1',id:'0x'+'11'.repeat(32),payer:owner,referrer,invitation:'issued',targetChainId:677,
    chainId:56,stage:'quoted',validUntil,collector,feeBps:5000,baseWei:'100',feeWei:'50',amountWei:'150',botWei:'1',rate:'1'};
  let order=storage.get('aegora.gas.payment.uncertain.order-1')==='1'?{...quoted,stage:'checkout'}:quoted;
  let readOrder=()=>order;
  const tx={from:owner,to:collector,data:quoted.id,value:'0x64',chainId:'0x38'};
  const send=async(action,data)=>{
    calls.push({action,data});
    if(action==='order')return readOrder();
    if(action==='checkout'){
      order={...quoted,stage:'checkout'};
      return {order,tx};
    }
    if(action==='payment')return {...order,stage:'paid',paymentHash:data.hash};
    throw Error(action);
  };
  const account={address:owner,chainId:56n,provider:{request:async request=>{
    assert.equal(request.method,'eth_sendTransaction');
    sent.push(request.params[0]);
    if(failure)throw failure;
    return hash;
  }},switchNetwork:async()=>{}};
  const window=new EventTarget();
  Object.assign(window,{AegoraAccount:account,AegoraGasFees:{track(){}},confirm:()=>false});
  const context=vm.createContext({
    dependencies:{send,symbol:id=>({56:'BNB',137:'POL',677:'BOT'})[Number(id)],units:v=>String(v),stageText:()=>({quoted:'quoted',checkout:'checkout',paid:'paid'})},
    window,document:{getElementById:el,createElement:()=>({textContent:''})},location:new URL('https://example.test/membership/'),URL,Date,BigInt,ethers,
    localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,String(value)),removeItem:key=>storage.delete(key)},
    setTimeout:()=>{},console
  });
  vm.runInContext(source,context);
  await context.refreshGas(677);
  context.setGasInvite({ref:referrer,kind:'issued'});
  await tick();
  return {el,window,account,sent,calls,storage,context,setOrderLookup:lookup=>{readOrder=lookup;}};
}

test('lost membership gas payment response stays locked across reload until wallet history is checked',async()=>{
  const first=await mount();
  await first.el('gas-pay').onclick();
  assert.equal(first.sent.length,1);
  assert.equal(first.storage.get('aegora.gas.payment.uncertain.order-1'),'1');
  assert.match(first.el('gas-status').textContent,/전송 여부가 미확정.*다시 결제하지 말고/);
  assert.equal(first.el('gas-pay').textContent,'결제 전송 여부 확인');

  await first.el('gas-pay').onclick();
  assert.equal(first.sent.length,1);
  assert.match(first.el('gas-status').textContent,/다시 전송하지 말고/);

  const restored=await mount(first.storage);
  assert.equal(restored.el('gas-pay').textContent,'결제 전송 여부 확인');
  restored.window.confirm=()=>true;
  await restored.el('gas-pay').onclick();
  assert.equal(restored.sent.length,0);
  assert.equal(restored.storage.has('aegora.gas.payment.uncertain.order-1'),false);
  assert.match(restored.el('gas-status').textContent,/미전송을 확인.*다시 눌러/);
});

test('explicit payment rejection remains retryable without an uncertain transaction lock',async()=>{
  const rejected=await mount(new Map(),Object.assign(Error('rejected'),{code:4001}));
  await rejected.el('gas-pay').onclick();
  assert.equal(rejected.sent.length,1);
  assert.equal(rejected.storage.has('aegora.gas.payment.uncertain.order-1'),false);
  assert.match(rejected.el('gas-status').textContent,/취소.*전송되지 않았습니다/);
  assert.equal(rejected.el('gas-pay').textContent,'같은 결제 다시 열기');
});

test('a returned payment hash is saved before a late wallet identity change stops the flow',async()=>{
  const result=await mount(new Map(),null);
  result.account.provider.request=async request=>{
    result.sent.push(request.params[0]);
    result.account.address=referrer;
    return hash;
  };
  await result.el('gas-pay').onclick();
  assert.equal(result.sent.length,1);
  assert.equal(result.storage.get('aegora.gas.payment.order-1'),hash);
  assert.equal(result.storage.has('aegora.gas.payment.uncertain.order-1'),false);
  assert.match(result.el('gas-status').textContent,/지갑 또는 네트워크가 바뀌었습니다/);
});

test('a failed lookup after switching BNB accounts cannot reopen the previous wallet quote',async()=>{
  const {el,account,context,sent,calls,setOrderLookup}=await mount();
  assert.equal(el('gas-panel').hidden,false);
  assert.equal(el('gas-pay').hidden,false);
  assert.equal(el('gas-cancel').hidden,false);
  assert.ok(el('gas-terms').children.some(node=>node.textContent===owner));

  account.address=ethers.getAddress(ethers.toBeHex(44,20));
  let failLookup;
  setOrderLookup(()=>new Promise((_,reject)=>{failLookup=reject;}));
  const refresh=context.refreshGas(677);
  assert.equal(el('gas-panel').hidden,true);
  failLookup(Error('가입비 상태를 확인하지 못했습니다.'));
  await refresh;

  assert.equal(el('gas-panel').hidden,false);
  assert.equal(el('gas-status').textContent,'가입비 상태를 확인하지 못했습니다.');
  assert.deepEqual(el('gas-terms').children,[]);
  for(const id of ['gas-pay','gas-cancel','gas-fee','gas-next','gas-confirm','gas-evidence'])
    assert.equal(el(id).hidden,true,id);
  assert.equal(el('gas-refresh').disabled,false);
  assert.equal(sent.length,0);
  assert.deepEqual(calls.map(call=>call.action),['order','order']);

  setOrderLookup(()=>({payer:account.address,chainId:56,stage:'requested',referrer,targetChainId:677}));
  await el('gas-refresh').onclick();
  const terms=el('gas-terms').children.map(node=>node.textContent);
  assert.ok(terms.includes(account.address));
  assert.ok(!terms.includes(owner));
  assert.equal(sent.length,0);
});
