import {readMembershipStatus} from '../site/membership/status.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';

const source=(await readFile(new URL('../dist/membership/member.mjs',import.meta.url),'utf8')).replace(/^import [^;]+;/gm,'');
const root=ethers.getAddress('0x'+'1'.repeat(40)), registry=ethers.getAddress('0x'+'2'.repeat(40));
const tick=()=>new Promise(resolve=>setImmediate(resolve));
async function mount(id=137){
  const nodes=new Map();
  function el(key){
    if(!nodes.has(key))nodes.set(key,{querySelectorAll:()=>[]});
    return nodes.get(key);
  }
  const window=new EventTarget();
  const live={reads:0,signs:0,posts:0,needsDefault:true,lookup:null,statusFailure:false};
  window.AegoraAccount={address:root,chainId:BigInt(id),signReferral:async target=>{
    assert.equal(target,registry);live.signs++;return '0xabcd';
  }};
  const saved={ref:root,registry,signature:'0xabcd'};
  const fetch=async (path,options)=>{
    if(path==='/api/referrals/status'){
      if(live.statusFailure)return Response.json({error:'verification_unavailable'},{status:503});
      return Response.json({joined:true,localMember:true,root,address:root,registry,chainId:String(id),needsDefault:live.needsDefault});
    }
    if(path==='/api/referrals/default'){
      assert.deepEqual(JSON.parse(options.body),{signature:saved.signature});
      live.posts++;
      if(live.save)await live.save();
      return Response.json(saved);
    }
    assert.equal(path,'/api/referrals/resolve?chain='+id);
    assert.equal(options.cache,'no-store');
    live.reads++;
    if(live.lookup)return live.lookup();
    return Response.json({...saved,chainId:id});
  };
  vm.runInNewContext(source,{window,document:{getElementById:el},location:new URL('https://example.test/membership/?chain='+id),
    fetch,URL,AbortSignal,ethers,readMembershipStatus,refreshGas:async()=>null,setGasInvite(){}});
  await tick();
  return {el,live,window,saved};
}

test('a failed read after submitting the default invite cannot show completion',async()=>{
  const {el,live}=await mount();
  live.statusFailure=true;
  live.lookup=()=>Response.json({error:'verification_unavailable'},{status:503});
  await el('bootstrap').onclick();
  assert.doesNotMatch(el('notice').textContent,/등록했습니다/);
  assert.equal(el('enter').hidden,false);
  assert.equal(el('bootstrap').hidden,false);
  assert.match(el('bootstrap').textContent,/확인/);
  live.statusFailure=false;live.lookup=null;live.needsDefault=false;
  await el('bootstrap').onclick();
  assert.match(el('notice').textContent,/등록했습니다/);
  assert.equal(live.signs,1);assert.equal(live.posts,1);
});

for(const id of [137,677])test('default invite is distinguished from wallet login and checked on '+id,async()=>{
  const {el,live}=await mount(id);
  assert.match(el('notice').textContent,/초대 서명/);
  assert.match(el('notice').textContent,id===137?/POL/:/BOT/);
  assert.equal(el('bootstrap').hidden,false);
  assert.equal(el('enter').hidden,false);
  live.needsDefault=false;
  await el('bootstrap').onclick();
  assert.equal(live.reads,1);assert.equal(live.signs,1);
  assert.equal(el('bootstrap').hidden,true);
  assert.match(el('notice').textContent,/기본 추천인을 등록했습니다/);
});

test('a pending default or a different chain, registry, root or signature never confirms a default invite',async()=>{
  for(const wrong of [null,{chainId:677},{registry:root},{ref:registry},{signature:'0x9876'}]){
    const {el,live,saved}=await mount();
    live.lookup=()=>wrong?Response.json({...saved,chainId:137,...wrong}):Response.json({error:'root_setup'},{status:409});
    await el('bootstrap').onclick();
    assert.doesNotMatch(el('notice').textContent,/등록했습니다/);
    assert.equal(el('enter').hidden,false);
    assert.equal(el('bootstrap').hidden,false);
  }
});

test('a response arriving after disconnect never writes a success notice or initiates another signature',async()=>{
  const {el,live,window}=await mount();
  let finish;
  live.save=()=>new Promise(resolve=>{finish=resolve;});
  const pending=el('bootstrap').onclick();
  await tick();
  window.AegoraAccount.address=null;
  window.dispatchEvent(new Event('aegora:account'));
  finish();await pending;
  assert.doesNotMatch(el('notice').textContent,/등록했습니다/);
  assert.equal(el('bootstrap').hidden,true);
  assert.equal(el('enter').hidden,true);
  assert.equal(live.signs,1);
});
