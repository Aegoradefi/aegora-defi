import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {revenueVault} from '../worker/ai-deployment.mjs';
import ethers from '../public/evm/ethers.umd.min.js';
const config={ethers};
vm.runInNewContext(await readFile(new URL('../public/chains.js',import.meta.url),'utf8'),config);
assert.equal(config.AegoraRevenueWallet,revenueVault);
const source=await readFile(new URL('../dist/l/ko/usdr.mjs',import.meta.url),'utf8');
const addr=i=>ethers.getAddress('0x'+i.toString(16).padStart(40,'0'));
const ready=()=>new Promise(resolve=>setImmediate(resolve));

test('USDR screen binds each operation to its signed chain and configured vault',async()=>{
  const nodes=new Map(),txs=[],events={},receiptQueries=[],localStorage={getItem(key){return this[key];},setItem(key,value){this[key]=value;},removeItem(key){delete this[key];}};
  function element(id){
    if(!nodes.has(id))nodes.set(id,{value:'',open:true,selectedOptions:[{textContent:'거래'}],addEventListener(){}});
    return nodes.get(id);
  }
  class Provider {
    getBlock(){return {number:123,timestamp:1800000000};}
    getNetwork(){return {chainId:677n};}
    getSigner(){return {address:addr(1)};}
    getTransactionReceipt(hash){receiptQueries.push(hash);return deferredReceipt?deferredReceipt.promise:receipt;}
    getTransactionCount(){return confirmedNonce;}
    destroy(){}
  }
  const token=addr(2),vault=addr(3),agr=addr(4);
  const txHash=ethers.id('usdr transaction');
  let allowance=0n,feeWallet=revenueVault,rejectMethod='',waitError=false,waitStatus=1,receipt=null,confirmedNonce=7,deferredReceipt=null,deferredSend=null,deferredWait=null,replacementError=null;
  function method(name){
    const fn=async(...args)=>{
      if(rejectMethod===name)throw Object.assign(Error('provider-specific rejection'),{code:4001});
      txs.push([name,...args]);
      if(deferredSend)await deferredSend.promise;
      return {hash:txHash,nonce:7,wait:async()=>{
        if(deferredWait)return deferredWait.promise;
        if(replacementError)throw replacementError;
        if(waitError)throw Error('receipt unavailable');
        return {status:waitStatus};
      }};
    };
    fn.staticCall=async()=>true;
    return fn;
  }
  const vaultContract={target:vault,agr:()=>agr,collateral:()=>token,terms:()=>addr(5),EPOCH:()=>28800n,FIXED_BPS:()=>10n,
    EXIT_FEE_BPS:()=>500n,feeRecipient:()=>feeWallet,
    withdrawalQuote:(_id,n)=>({fee:n/20n,net:n-n/20n}),balanceOf:()=>100000000n,positionCountOf:()=>1n,positionAt:()=>3n,
    positions:()=>({deposited:120000000n,principal:120000000n}),preview:()=>({next:2n,completed:2n,earned:50000000n}),
    connect(){return this;},stake:method('stake'),issue:method('issue'),withdraw:method('withdraw'),redeem:method('redeem'),claim:method('claim')};
  const stable={target:token,balanceOf:()=>100000000n,allowance:()=>allowance,connect(){return this;},approve:method('approve')};
  class Contract {constructor(address){return ({[vault]:vaultContract,[token]:stable,[agr]:{target:agr,balanceOf:()=>1_000_000_000n},
    [addr(5)]:{termsAt:()=>({variableBps:15n,price:12000000n})}})[address];}}
  const wallet={address:addr(1),provider:{},chainId:677n};
  const window={AegoraGasFees:{consent:()=>true,track(){}},AegoraAccount:wallet,addEventListener(type,handler){events[type]=handler;}};
  const chains={bot:{id:677n,name:'BOT',assets:[{symbol:'USDT',address:token}],explorer:'https://example.com'},
    polygon:{id:137n,assets:[{symbol:'USDC',address:addr(6)}]}};
  vm.runInNewContext(source,{document:{getElementById:element,hidden:false},window,localStorage,AegoraChains:chains,AegoraRevenueWallet:config.AegoraRevenueWallet,setInterval(){},
    ethers:{...ethers,Contract,JsonRpcProvider:Provider,BrowserProvider:Provider}});
  const select=window.AegoraUSDR.select,op=element('usdr-op'),amount=element('usdr-amount'),send=element('usdr-send');
  select('bot-usdt',{vault,agr});await ready();
  amount.value='12';amount.oninput();
  assert.equal(send.textContent,'입력 금액 승인');await send.onclick();
  assert.equal(txs.at(-1)[0],'approve');assert.equal(txs.at(-1)[1],vault);
  allowance=12000000n;await op.onchange();await ready();amount.value='12';amount.oninput();await send.onclick();
  assert.equal(txs.at(-1)[0],'issue');
  op.value='withdraw';op.onchange();await ready();amount.value='100';await amount.oninput();
  assert.match(element('usdr-net').textContent,/5.0 USDR.*95.0 USDR/);
  assert.ok(element('usdr-net').textContent.includes(revenueVault));
  await send.onclick();assert.deepEqual(txs.at(-1).slice(0,3),['withdraw',3n,100000000n]);
  op.value='claim';op.onchange();await ready();amount.value='0.05';amount.oninput();await send.onclick();
  assert.deepEqual(txs.at(-1).slice(0,3),['claim',3n,50000000n]);
  op.value='redeem';op.onchange();await ready();amount.value='10';amount.oninput();await send.onclick();
  assert.equal(txs.at(-1)[0],'redeem');
  waitError=true;op.value='stake';op.onchange();await ready();amount.value='10';amount.oninput();
  const beforeUncertain=txs.length;await send.onclick();
  assert.equal(txs.length,beforeUncertain+1);
  assert.match(element('usdr-status').textContent,/전송됐지만 완료를 확인하지 못했습니다/);
  assert.equal(element('usdr-send').textContent,'거래 상태 확인');
  assert.equal(element('usdr-tx').hidden,false);
  const pendingKey=Object.keys(localStorage).find(key=>key.startsWith('aegora.usdr.pending.v1.'));
  assert.ok(pendingKey);assert.equal(JSON.parse(localStorage[pendingKey]).hash,txHash);
  await send.onclick();
  assert.equal(txs.length,beforeUncertain+1);
  assert.match(element('usdr-status').textContent,/다시 서명하지 말고/);
  window.AegoraUSDR.select('bot-usdt',{vault,agr,reload:true});await ready();
  assert.equal(element('usdr-send').textContent,'거래 상태 확인');
  assert.equal(element('usdr-tx').hidden,false);
  confirmedNonce=8;await send.onclick();
  assert.equal(localStorage[pendingKey],undefined);
  assert.equal(element('usdr-status').textContent,'원래 거래 또는 대체·취소 거래가 확정됐습니다. 지갑 거래 내역과 현재 잔액을 확인하세요.');
  assert.equal(element('usdr-tx').hidden,true);
  confirmedNonce=7;waitError=false;receipt=null;
  waitError=true;op.value='stake';op.onchange();await ready();amount.value='10';amount.oninput();await send.onclick();
  waitError=false;
  let finishReceipt;
  deferredReceipt={promise:new Promise(resolve=>{finishReceipt=resolve;})};
  const checkingA=send.onclick();await ready();
  const walletB=addr(9);
  wallet.address=walletB;events['aegora:account']();await ready();await ready();
  assert.equal(send.disabled,true);
  finishReceipt(null);await checkingA;
  assert.equal(send.disabled,false,'current account must unlock when a stale status check finishes');
  assert.equal(amount.disabled,false);
  wallet.address=addr(1);events['aegora:account']();await ready();
  deferredReceipt=null;receipt={status:1};await send.onclick();receipt=null;
  waitStatus=0;op.value='stake';op.onchange();await ready();amount.value='10';amount.oninput();await send.onclick();
  assert.equal(element('usdr-status').textContent,'거래가 완료되지 않았습니다.');
  assert.equal(localStorage[pendingKey],undefined);
  assert.notEqual(element('usdr-send').textContent,'거래 상태 확인');
  waitStatus=1;
  let finishWait;
  deferredWait={promise:new Promise(resolve=>{finishWait=resolve;})};
  op.value='stake';op.onchange();await ready();amount.value='10';amount.oninput();
  const submittedForA=send.onclick();await ready();
  const pendingHashB=ethers.id('account B pending transaction');
  const pendingKeyB='aegora.usdr.pending.v1.677.'+walletB.toLowerCase()+'.'+vault.toLowerCase();
  localStorage.setItem(pendingKeyB,JSON.stringify({hash:pendingHashB,method:'stake',who:walletB,chainId:677,vault}));
  wallet.address=walletB;events['aegora:account']();await ready();
  finishWait({status:1});await submittedForA;
  assert.ok(localStorage[pendingKeyB],'account A completion must not clear account B pending transaction');
  assert.equal(element('usdr-send').textContent,'거래 상태 확인');
  receipt={status:1};await send.onclick();
  assert.equal(localStorage[pendingKeyB],undefined);
  wallet.address=addr(1);events['aegora:account']();await ready();receipt=null;deferredWait=null;
  let finishSend;
  deferredSend={promise:new Promise(resolve=>{finishSend=resolve;})};waitError=true;
  op.value='stake';op.onchange();await ready();amount.value='10';amount.oninput();
  const submittedBeforeHash=send.onclick();await ready();
  const pendingHashB2=ethers.id('account B pending before A hash');
  localStorage.setItem(pendingKeyB,JSON.stringify({hash:pendingHashB2,method:'stake',who:walletB,chainId:677,vault}));
  wallet.address=walletB;events['aegora:account']();await ready();
  finishSend();await submittedBeforeHash;
  assert.ok(localStorage[pendingKeyB]);
  receipt=null;await send.onclick();
  assert.equal(receiptQueries.at(-1),pendingHashB2,'account B must keep checking its own pending transaction');
  receipt={status:1};await send.onclick();assert.equal(localStorage[pendingKeyB],undefined);
  wallet.address=addr(1);events['aegora:account']();await ready();
  assert.equal(element('usdr-send').textContent,'거래 상태 확인');
  assert.equal(JSON.parse(localStorage[pendingKey]).hash,txHash);
  receipt={status:1};await send.onclick();assert.equal(localStorage[pendingKey],undefined);
  deferredSend=null;waitError=false;receipt=null;
  let finishRestoredWait;
  deferredWait={promise:new Promise(resolve=>{finishRestoredWait=resolve;})};
  op.value='stake';op.onchange();await ready();amount.value='10';amount.oninput();
  const submittedThenRestored=send.onclick();await ready();
  wallet.address=walletB;events['aegora:account']();await ready();
  wallet.address=addr(1);events['aegora:account']();await ready();
  assert.equal(element('usdr-send').textContent,'거래 상태 확인');
  finishRestoredWait({status:1});await submittedThenRestored;
  assert.equal(localStorage[pendingKey],undefined);
  assert.notEqual(element('usdr-send').textContent,'거래 상태 확인','restored matching transaction must clear from memory');
  deferredWait=null;
  const replacementHash=ethers.id('replacement transaction');
  replacementError=Object.assign(Error('transaction replaced'),{code:'TRANSACTION_REPLACED',cancelled:false,
    receipt:{status:1,hash:replacementHash},replacement:{hash:replacementHash}});
  op.value='stake';op.onchange();await ready();amount.value='10';amount.oninput();await send.onclick();
  assert.equal(element('usdr-status').textContent,'거래 완료');
  assert.equal(localStorage[pendingKey],undefined);
  assert.equal(element('usdr-tx').href,'https://example.com/tx/'+replacementHash);
  const cancelledHash=ethers.id('cancel replacement transaction');
  replacementError=Object.assign(Error('transaction replaced'),{code:'TRANSACTION_REPLACED',cancelled:true,
    receipt:{status:1,hash:cancelledHash},replacement:{hash:cancelledHash}});
  op.value='stake';op.onchange();await ready();amount.value='10';amount.oninput();await send.onclick();
  assert.equal(element('usdr-status').textContent,'지갑에서 거래를 취소했습니다. 대체 거래가 확정됐습니다.');
  assert.equal(localStorage[pendingKey],undefined);
  assert.equal(element('usdr-tx').href,'https://example.com/tx/'+cancelledHash);
  replacementError=null;
  const sent=txs.length;
  rejectMethod='stake';op.value='stake';op.onchange();await ready();amount.value='10';amount.oninput();await send.onclick();
  assert.equal(txs.length,sent);
  assert.equal(element('usdr-status').textContent,'지갑에서 요청을 취소했습니다. 거래는 전송되지 않았습니다.');
  assert.equal(element('usdr-tx').hidden,true);
  feeWallet=addr(6);
  op.value='withdraw';op.onchange();await ready();amount.value='100';await amount.oninput();
  assert.equal(send.disabled,true);
  select('pol-usdc',{vault:null,agr:null});await ready();assert.equal(send.disabled,true);
  select('bnb-usdt');assert.equal(element('usdr').hidden,true);
});
