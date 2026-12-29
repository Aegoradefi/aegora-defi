import test from 'node:test';
import assert from 'node:assert/strict';
import ethers from '../public/evm/ethers.umd.min.js';
import {polygon} from '../site/one-touch/polygon.mjs';
import {readFile} from 'node:fs/promises';
import * as live from '../site/admin/polygon-v2-review.mjs';
import {polIloRelease} from '../site/one-touch/pol-ilo-chain.mjs';
const {adminPlan,iloPlan,operator}=live;
// Keep pre-opening regressions in a historical fixture only.
const old={...iloPlan,action:'activate',nonce:'0x5',init:null,
  hash:'0x1464601fb7c129828bbc1d4403e36a843993ff9366ab010fb73db0aa3b843c74'};
const source=new URL('../site/admin/polygon-v2-review.mjs',import.meta.url);
const body=(await readFile(source,'utf8'))
  .replace(/from '(\.\.\/one-touch\/[^']+)'/g,(_,path)=>"from '"+new URL(path,source).href+"'")
  .replace(/^import \* as plans .*$/m,'const plans='+JSON.stringify({adminPlan,iloPlan,iloOpening:old})+';');
const {reviewV2,iloOpening}=await import('data:text/javascript;base64,'+Buffer.from(body).toString('base64'));
test('production admin and member pin one opening and reject any replay before wallet reads',async()=>{
  assert.equal(live.iloOpening.action,'opened');
  for(const k of ['activationTx','activationBlock','activationBlockHash','startsAt','sale','chainId'])
    assert.equal(live.iloOpening[k],polIloRelease[k]);
  const calls=[];
  for(const plan of [old,live.iloOpening,iloPlan,{...live.iloOpening,action:'activate'}])
    await assert.rejects(live.reviewV2(ethers,{request:x=>calls.push(x)},plan));
  assert.equal(calls.length,0);
});

const {toQuantity:q,id,ZeroHash:zero}=ethers;
const abi=ethers.AbiCoder.defaultAbiCoder();
const allocation=ethers.keccak256(abi.encode(['uint256[3]','uint256[3]'],[[60000,60000,80000],[15000,15000,20000]]));
const sale='0x16F831A1195469a26efe49bAd0A3Fb1f5F623Cf1';
const tx={from:operator,to:sale,chainId:'0x89',nonce:'0x5',value:'0x0',data:'0x59db6e85'+allocation.slice(2)};
const price=280000000000n;
const pins=new Map([
  [polygon.registry,'0xe50bcdfc687268a61230b0adc7db730a1165b175b093b2c49dd8141bd02778e7'],
  [polygon.stable,'0x7dbf0ee7d6d69b563891ceb7056cf0ff0fa09d21a48e5f812d89981c2ef95944']
]);
for(const plan of [adminPlan,iloPlan]){
  for(const k of ['sale','usdr','agr'])pins.set(plan[k],plan.hashes[k]);
}
// Substitute only the eight mock runtimes. Hash real creation and activation data unchanged.
const codes=new Map([...pins.keys()].map(a=>[a,id('mock runtime '+a)]));
const runtimeHashes=new Map([...codes].map(([a,code])=>[code,pins.get(a)]));
const e={...ethers,keccak256:data=>runtimeHashes.get(data)??ethers.keccak256(data)};
const fields=['startsAt','subscriptionReady','depositsPaused','finalized','totalRaised','allocationHash'];
function fixture(){
  const head={number:q(99918100),hash:id('finalized'),timestamp:q(1798660800)};
  const f={now:1798660800,head,network:'0x89',account:operator,latest:'0x5',pending:'0x5',
    receipts:{},blocks:{},codes:new Map(codes),reads:[],simulations:[],estimates:[],
    fields:Object.fromEntries(fields.map(k=>[k,k==='allocationHash'?allocation:zero])),
    quote:abi.encode(['uint256','uint256'],[108000000n,20000000000n]),simulation:'0x',
    gas:q(49001),price:q(price),balance:q(10n**18n),canonical:{...head}};
  for(const p of [adminPlan,iloPlan]){
    f.receipts[p.deploymentTx]={transactionHash:p.deploymentTx,status:'0x1',blockNumber:p.blockNumber,
      blockHash:p.blockHash,contractAddress:p.sale,from:operator,to:null};
    f.blocks[p.blockNumber]={number:p.blockNumber,hash:p.blockHash,transactions:[p.deploymentTx]};
  }
  const provider={async request({method,params:[a,b]}){
    f.reads.push(method);
    switch(method){
      case 'eth_accounts':return [f.account];
      case 'eth_chainId':return f.network;
      case 'eth_getTransactionCount':assert.equal(a,operator);return f[b];
      case 'eth_getBlockByNumber':
        assert.equal(b,false);
        return a==='finalized'?head:a===head.number?f.canonical:f.blocks[a];
      case 'eth_getTransactionReceipt':return f.receipts[a];
      case 'eth_getCode':assert.equal(b,head.number);return f.codes.get(a);
      case 'eth_call':{
        if(a.from){
          assert.equal(b,'latest');f.simulations.push({...a});
          if(f.revert)throw Error('execution reverted');
          return f.simulation;
        }
        assert.equal(a.to,sale);assert.equal(b,head.number);
        if(a.data===id('quote(uint256)').slice(0,10)+ethers.toBeHex(120000000n,32).slice(2))return f.quote;
        const key=fields.find(k=>a.data===id(k+'()').slice(0,10));
        assert.ok(key);return f.fields[key];
      }
      case 'eth_estimateGas':f.estimates.push({...a});f.afterEstimate?.();return f.gas;
      case 'eth_gasPrice':return f.price;
      case 'eth_getBalance':assert.equal(a,operator);assert.equal(b,'latest');return f.balance;
      default:assert.fail('Unexpected wallet method '+method);
    }
  }};
  f.review=(plan=iloOpening)=>reviewV2(e,provider,plan,()=>f.now);
  return f;
}

test('Only the pinned Polygon ILO is simulated, with no funds, signatures or broadcasts',async()=>{
  const f=fixture(),r=await f.review();
  assert.equal(r.action,'activate');assert.equal(r.mode,'network-ilo');assert.equal(r.sale,sale);
  assert.equal(r.hash,ethers.keccak256(tx.data));assert.equal(r.cap,'80000000000');
  assert.deepEqual(f.simulations,[tx]);assert.deepEqual(f.estimates,[tx]);
  assert.deepEqual(r.tx,{...tx,gas:q(58802),gasPrice:q(price)});
  assert.equal(r.gasWei,58802n*price);
  for(const [name,count] of [['eth_getCode',8],['eth_getTransactionReceipt',2],['eth_getTransactionCount',4],
    ['eth_call',8],['eth_sendTransaction',0]])assert.equal(f.reads.filter(x=>x===name).length,count,name);
});

test('Cannot replay creation, substitute a release, change network, operator or nonce',async()=>{
  for(const plan of [iloPlan,{...iloOpening},{...iloOpening,sale:adminPlan.sale},{...iloOpening,nonce:'0x4'}]){
    const f=fixture();await assert.rejects(f.review(plan));assert.equal(f.reads.length,0);
  }
  for(const patch of [{network:'0x38'},{account:sale},{pending:'0x6'},{latest:'0x4'}]){
    const f=Object.assign(fixture(),patch);await assert.rejects(f.review());assert.equal(f.simulations.length,0);
  }
});

for(const p of [adminPlan,iloPlan])test(p.mode+' creation requires finalized successful receipt and canonical inclusion',async()=>{
  for(const patch of [{status:'0x0'},{blockHash:zero},{transactionHash:zero},{contractAddress:polygon.registry},
    {from:sale},{to:operator},{blockNumber:'0x1'}]){
    const f=fixture();Object.assign(f.receipts[p.deploymentTx],patch);
    await assert.rejects(f.review());assert.equal(f.simulations.length,0);
  }
  const f=fixture();f.blocks[p.blockNumber].transactions=[];
  await assert.rejects(f.review());assert.equal(f.estimates.length,0);
});

test('Reject every mismatched runtime, opened, paused, settled or funded state, wrong quotas and wrong AGR quote',async()=>{
  for(const addr of pins.keys()){
    const f=fixture();f.codes.set(addr,'0x6000');
    await assert.rejects(f.review());assert.equal(f.simulations.length,0);
  }
  for(const key of fields){
    const f=fixture();f.fields[key]=ethers.toBeHex(1n,32);
    await assert.rejects(f.review());assert.equal(f.simulations.length,0);
  }
  const f=fixture();f.quote=abi.encode(['uint256','uint256'],[108000000n,20000000001n]);
  await assert.rejects(f.review());assert.equal(f.estimates.length,0);
});

test('Simulation failure, invalid gas, low POL, stale or reorganized blocks abort the review',async()=>{
  for(const patch of [{revert:true},{simulation:zero},{gas:'0x0'},{price:'0x0'},
    {balance:q(58802n*price-1n)},{canonical:{number:q(99918100),hash:zero}},{now:1798660981},{now:1798660769}]){
    const f=Object.assign(fixture(),patch);await assert.rejects(f.review());
  }
  const f=fixture();f.head.timestamp=q(f.now=1801785600);
  await assert.rejects(f.review());assert.equal(f.simulations.length,0);
});

test('Recheck network, account, both nonces and clock after the gas estimate',async()=>{
  for(const patch of [{network:'0x1'},{account:sale},{pending:'0x6'},{latest:'0x6'},{now:1798660981}]){
    const f=fixture();f.afterEstimate=()=>Object.assign(f,patch);
    await assert.rejects(f.review());assert.deepEqual(f.estimates,[tx]);
  }
});
