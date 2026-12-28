import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';
import {decision,phase,inviteFrom} from '../closed-beta/sale.mjs';

const owner='0x'+'1'.repeat(40), other='0x'+'2'.repeat(40), saleAddress='0x'+'3'.repeat(40);
const hash='0x'+'ab'.repeat(32), otherHash='0x'+'cd'.repeat(32);
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const file=path=>readFile(new URL('../dist/'+path,import.meta.url),'utf8');
const languages={ko:'ko',zh:'zh-Hans',ja:'ja',fr:'fr',ru:'ru'};
const unknown='거래가 전송됐지만 완료 상태를 확인하지 못했습니다. 다시 전송하지 말고 거래 내역에서 확인해 주세요.';
const failed='거래가 완료되지 않았습니다.';
const check='거래 상태 확인';
const waiting='거래가 아직 확정되지 않았습니다. 다시 서명하지 말고 거래 상태를 확인하세요.';

async function mount({op='claimReferral',lang='ko',sharing=new Map(),storageAllowed=true,who=owner,initial={}}={}){
  const nodes=new Map(),calls=[],receiptQueries=[],nonceQueries=[],events={},intervals=[];
  const el=id=>{
    if(!nodes.has(id))nodes.set(id,{id,value:'',textContent:'',setAttribute(key,value){this[key]=value;},addEventListener(key,fn){this[key]=fn;}});
    return nodes.get(id);
  };
  const tabs=['pol-usdc','bot-usdt','bnb-usdt'].map(el);
  const live={receipt:null,nonce:7,waitError:Error('provider receipt timeout'),readError:false,storageAllowed,...initial};
  const wallet={address:who,chainId:677n,provider:{request:async()=> '0x2a5'},paint(){},connect(){assert.fail('unexpected connect');}};
  class Reader{
    destroy(){}
    async getNetwork(){return {chainId:live.readerChain??677n};}
    async getTransactionReceipt(h){receiptQueries.push(h);if(live.receiptError)throw live.receiptError;return live.receiptPromise??live.receipt;}
    async getTransactionCount(who,tag){nonceQueries.push([who,tag]);return live.nonce;}
  }
  const method=async(...args)=>{
    calls.push([wallet.address,op,args]);
    if(live.beforeHash)await live.beforeHash;
    return {hash,nonce:7,wait:async()=>{if(live.waitPromise)return live.waitPromise;if(live.waitError)throw live.waitError;return {status:1};}};
  };
  method.staticCall=async()=>{};
  const sale={target:saleAddress,connect(){return this;},[op]:method};
  const readSale=async()=>{
    if(live.readError)throw Error('mock sale read unavailable');
    return {member:{level:2n},sale,token:sale,spender:saleAddress,symbol:'USDT',depositPaused:true,
      startsAt:1n,now:4n,endsAt:3n,settleBy:4n,totalRaised:1n,HARD_CAP:200n,SOFT_CAP:0n,
      finalized:op!=='refund',credit:op==='claimRewards'&&!live.claimed?1n:0n,referralCredit:op==='claimReferral'&&!live.claimed?1n:0n,
      contributed:op==='refund'?1n:0n,refunded:false,usdtPerLot:12n,gsAgrPerLot:2n};
  };
  const location={href:'https://example.test/'+lang+'/ilo/?asset=bot-usdt&lang='+lang+'#ilo'};
  const storage={getItem:k=>{if(!live.storageAllowed)throw Error('denied');return sharing.get(k)??null;},
    setItem:(k,v)=>{if(!live.storageAllowed)throw Error('denied');sharing.set(k,v);},
    removeItem:k=>{if(!live.storageAllowed)throw Error('denied');sharing.delete(k);}};
  const context=vm.createContext({URL,location,readSale,decision,phase,inviteFrom,
    document:{documentElement:{lang:languages[lang]},getElementById:el,querySelectorAll:q=>q.startsWith('.asset-tabs')?tabs:[]},
    history:{replaceState(_a,_b,url){location.href=url.href;}},
    setInterval(fn){intervals.push(fn);},localStorage:storage,
    window:{AegoraAccount:wallet,AegoraGasFees:{consent:()=>true,track(){}},addEventListener(type,fn){events[type]=fn;}},
    ethers:{...ethers,JsonRpcProvider:Reader,BrowserProvider:class{
      async getSigner(){return {};} async send(type){return type==='eth_chainId'?'0x2a5':[wallet.address];}
    }},AegoraChains:{bot:{id:677n,name:'BOT',explorer:'https://bot.example'},polygon:{id:137n}},
    fetch:async()=>({ok:true,json:async()=>({'bot-usdt':{sale:saleAddress,gsAGR:other}})})});
  if(lang!=='ko'){
    vm.runInContext((await file('l/'+lang+'/sale.mjs')).replaceAll('export ',''),context);
    context.mockReadSale=readSale;
    vm.runInContext('readSale=mockReadSale',context);
  }
  vm.runInContext((await file('l/'+lang+'/ilo.mjs')).replace(/^import [^;]+;/,''),context);
  await tick();
  return {el,live,calls,receiptQueries,nonceQueries,sharing,wallet,events,intervals};
}

for(const op of ['claimRewards','claimReferral','refund']){
  test(op+' timeout blocks resubmission and restores the hash on a new tab',async()=>{
    const s=await mount({op});
    const original=s.el('action').textContent;
    assert.equal(s.el('action').disabled,false);
    await s.el('action').onclick();
    assert.equal(s.calls.length,1);
    assert.equal(s.el('action').textContent,check);
    assert.equal(s.el('status').textContent,unknown);
    assert.equal(s.el('tx').href,'https://bot.example/tx/'+hash);
    assert.equal(s.el('tx').hidden,false);
    s.intervals[0]();await tick();
    assert.equal(s.el('action').textContent,check);
    assert.match(s.el('status').textContent,/다시 전송하지 말고/);
    await s.el('action').onclick();
    assert.equal(s.calls.length,1);
    assert.deepEqual(s.receiptQueries,[hash]);
    assert.equal(s.el('status').textContent,waiting);
    const restored=await mount({op,sharing:s.sharing});
    assert.equal(restored.el('action').textContent,check);
    assert.equal(restored.el('tx').href,'https://bot.example/tx/'+hash);
    assert.equal(restored.el('tx').hidden,false);
    restored.live.receipt={status:0};
    await restored.el('action').onclick();
    assert.equal(restored.calls.length,0);
    assert.equal(restored.el('action').textContent,original);
    assert.equal(restored.el('status').textContent,failed);
    assert.equal(restored.sharing.size,0);
  });
}

test('pending recovery is scoped to the same authenticated wallet and asset',async()=>{
  const s=await mount();
  await s.el('action').onclick();
  const originalPending=[...s.sharing.entries()];
  s.wallet.address=other;s.events['aegora:account']();await tick();
  assert.notEqual(s.el('action').textContent,check);
  assert.equal(s.el('tx').hidden,true);
  s.wallet.address=owner;s.events['aegora:account']();await tick();
  assert.equal(s.el('action').textContent,check);
  assert.equal(s.el('tx').hidden,false);
  s.el('pol-usdc').onclick();
  assert.equal(s.el('stable-form').hidden,true);
  assert.equal(s.el('action').disabled,true);
  assert.equal(s.el('tx').hidden,true);
  s.el('bot-usdt').onclick();await tick();
  assert.equal(s.el('action').textContent,check);
  assert.deepEqual([...s.sharing.entries()],originalPending);
  assert.equal(s.calls.length,1);
});

test('existing pending hash stays checkable even if the sale read fails or receipt lookup is delayed',async()=>{
  const s=await mount();
  await s.el('action').onclick();
  const restored=await mount({sharing:s.sharing,initial:{readError:true}});
  assert.equal(restored.el('action').textContent,check);
  assert.equal(restored.el('action').disabled,false);
  restored.live.receiptError=Error('RPC timeout');
  await restored.el('action').onclick();
  assert.equal(restored.el('action').textContent,check);
  assert.match(restored.el('status').textContent,/확인이 지연/);
  assert.equal(restored.sharing.size,1);
  restored.live.receiptError=null;restored.live.receipt={status:1n};
  await restored.el('action').onclick();
  assert.equal(restored.sharing.size,0);
  assert.equal(restored.el('action').disabled,true,'unavailable sale data must still prevent a new payment or claim');
  assert.equal(restored.calls.length,0);
});

test('a confirmed nonce replacement releases only its pending record without asserting a successful claim',async()=>{
  const s=await mount();
  await s.el('action').onclick();
  const key=[...s.sharing.keys()][0],foreignKey=key.replace(owner,other);
  s.sharing.set(foreignKey,JSON.stringify({hash:otherHash,nonce:7}));
  const restored=await mount({sharing:s.sharing});
  restored.live.nonce=8;
  await restored.el('action').onclick();
  assert.equal(restored.calls.length,0);
  assert.deepEqual(restored.nonceQueries,[[owner,'latest']]);
  assert.equal(restored.sharing.has(key),false);
  assert.equal(restored.sharing.has(foreignKey),true);
  assert.match(restored.el('status').textContent,/원래 거래 또는 대체·취소 거래가 확정/);
  assert.equal(restored.el('tx').hidden,true);
});

test('known submitted hash prevents a second wallet request before the receipt is resolved',async()=>{
  const s=await mount();
  await s.el('action').onclick();
  await s.el('action').onclick();
  assert.equal(s.calls.length,1,'the second click must only query the original hash');
  assert.deepEqual(s.receiptQueries,[hash]);
});

for(const lang of ['zh','ja','fr','ru']){
  test(lang+' pending recovery is localized and preserved through a language reload',async()=>{
    const messages=JSON.parse(await readFile(new URL('./locales/'+lang+'.json',import.meta.url),'utf8'));
    const s=await mount();
    await s.el('action').onclick();
    const restored=await mount({lang,sharing:s.sharing});
    assert.equal(restored.el('action').textContent,messages[check]);
    assert.equal(restored.el('status').textContent,messages[unknown]);
    await restored.el('action').onclick();
    assert.equal(restored.el('status').textContent,messages[waiting]);
    assert.equal(restored.calls.length,0);
  });
}

test('read-only check survives a temporary storage failure in the same authenticated tab',async()=>{
  const first=await mount();
  await first.el('action').onclick();
  const restored=await mount({sharing:first.sharing});
  restored.live.storageAllowed=false;
  restored.intervals[0]();await tick();
  assert.equal(restored.el('action').textContent,check);
  await restored.el('action').onclick();
  assert.equal(restored.calls.length,0);
  assert.deepEqual(restored.receiptQueries,[hash]);
  const blocked=await mount({storageAllowed:false});
  await blocked.el('action').onclick();
  await blocked.el('action').onclick();
  assert.equal(blocked.calls.length,1,'memory-only recovery still prevents repeat sends in the active tab');
});

test('confirmation of an earlier transaction does not erase a newer pending record or show its result',async()=>{
  const s=await mount();
  await s.el('action').onclick();
  const key=[...s.sharing.keys()][0];
  let resolveReceipt;
  s.live.receiptPromise=new Promise(resolve=>{resolveReceipt=resolve;});
  const checking=s.el('action').onclick();await tick();
  s.sharing.set(key,JSON.stringify({hash:otherHash,nonce:8}));
  resolveReceipt({status:1});
  await checking;
  assert.equal(s.el('action').textContent,check);
  assert.equal(s.el('tx').href,'https://bot.example/tx/'+otherHash);
  assert.equal(s.el('status').textContent,unknown);
  assert.equal(JSON.parse(s.sharing.get(key)).hash,otherHash);
  assert.equal(s.calls.length,1);
});

test('late send for wallet A cannot erase or display wallet B pending transaction',async()=>{
  const s=await mount();
  let finishHash;
  s.live.beforeHash=new Promise(resolve=>{finishHash=resolve;});
  const sending=s.el('action').onclick();await tick();
  assert.equal(s.calls.length,1);
  const keyB='aegora.ilo.submitted.v1.677.'+other+'.'+saleAddress;
  s.sharing.set(keyB,JSON.stringify({hash:otherHash,nonce:8}));
  s.wallet.address=other;s.events['aegora:account']();
  s.live.waitError=null;
  finishHash();await sending;
  assert.equal(s.sharing.size,1);
  assert.equal(JSON.parse(s.sharing.get(keyB)).hash,otherHash);
  assert.equal(s.el('action').textContent,check);
  assert.equal(s.el('tx').href,'https://bot.example/tx/'+otherHash);
  assert.equal(s.el('status').textContent,unknown);
  await s.el('action').onclick();
  assert.deepEqual(s.receiptQueries,[otherHash]);
  assert.equal(s.calls.length,1);
});

test('a replacement receipt and an unknown receipt status do not imply the claim succeeded',async()=>{
  const replaced=await mount({initial:{waitError:Object.assign(Error('replaced'),{code:'TRANSACTION_REPLACED',receipt:{status:1,hash:otherHash}})}});
  await replaced.el('action').onclick();
  assert.equal(replaced.sharing.size,0);
  assert.match(replaced.el('status').textContent,/원래 거래 또는 대체·취소 거래가 확정/);
  assert.equal(replaced.el('tx').href,'https://bot.example/tx/'+otherHash);
  const s=await mount({initial:{waitError:Object.assign(Error('no status'),{receipt:{status:null}})}});
  await s.el('action').onclick();
  s.live.receipt={status:null};s.live.nonce=8;
  await s.el('action').onclick();
  assert.equal(s.sharing.size,1);
  assert.equal(s.el('action').textContent,check);
  assert.equal(s.el('status').textContent,waiting);
  assert.equal(s.calls.length,1);
});

test('confirmed claim refresh returns to BOT deposit hold without another wallet request',async()=>{
  const s=await mount();
  await s.el('action').onclick();
  s.live.receipt={status:1};s.live.claimed=true;
  await s.el('action').onclick();
  assert.equal(s.calls.length,1);
  assert.equal(s.sharing.size,0);
  assert.equal(s.el('action').textContent,'BOT 신규 납입 일시 중단');
  assert.equal(s.el('action').disabled,true);
  assert.equal(s.el('status').textContent,'거래 완료');
});

test('a receipt reader on the wrong network cannot unlock the pending BOT transaction',async()=>{
  const s=await mount();
  await s.el('action').onclick();
  s.live.readerChain=137n;s.live.receipt={status:1};s.live.nonce=8;
  await s.el('action').onclick();
  assert.equal(s.sharing.size,1);
  assert.equal(s.el('action').textContent,check);
  assert.deepEqual(s.receiptQueries,[]);
  assert.equal(s.calls.length,1);
});
