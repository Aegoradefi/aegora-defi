import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';
const source=await readFile(new URL('../dist/l/ko/usdr.mjs',import.meta.url),'utf8');
const addr=i=>ethers.getAddress('0x'+i.toString(16).padStart(40,'0'));
const ready=()=>new Promise(resolve=>setImmediate(resolve));

test('USDR screen binds each operation to its signed chain and configured vault',async()=>{
  const nodes=new Map(),txs=[];
  function element(id){
    if(!nodes.has(id))nodes.set(id,{value:'',open:true,selectedOptions:[{textContent:'거래'}],addEventListener(){}});
    return nodes.get(id);
  }
  class Provider {
    getBlock(){return {number:123,timestamp:1800000000};}
    getNetwork(){return {chainId:677n};}
    getSigner(){return {address:addr(1)};}
    destroy(){}
  }
  const token=addr(2),vault=addr(3),agr=addr(4);
  let allowance=0n,burnAllowance=0n,burnPrice=10000000n;
  function method(name){
    const fn=async(...args)=>{txs.push([name,...args]);return {hash:'0x01',wait:async()=>({status:1})};};
    fn.staticCall=async()=>true;
    return fn;
  }
  const vaultContract={target:vault,agr:()=>agr,collateral:()=>token,terms:()=>addr(5),EPOCH:()=>28800n,FIXED_BPS:()=>10n,
    redemptionQuote:()=>({price:burnPrice}),EXIT_FEE_BPS:()=>1000n,balanceOf:()=>100000000n,positionCountOf:()=>1n,positionAt:()=>3n,
    positions:()=>({deposited:120000000n,principal:120000000n}),preview:()=>({next:2n,completed:2n,earned:50000000n}),
    connect(){return this;},stake:method('stake'),issue:method('issue'),withdraw:method('withdraw'),redeem:method('redeem'),claim:method('claim')};
  const stable={target:token,balanceOf:()=>100000000n,allowance:()=>allowance,connect(){return this;},approve:method('approve')};
  class Contract {constructor(address){return ({[vault]:vaultContract,[token]:stable,[agr]:{target:agr,balanceOf:()=>1_000_000_000n,allowance:()=>burnAllowance,connect(){return this;},approve:method('approveAGR')},
    [addr(5)]:{termsAt:()=>({variableBps:15n,price:12000000n})}})[address];}}
  const wallet={address:addr(1),provider:{},chainId:677n};
  const window={AegoraAccount:wallet,addEventListener(){}};
  const chains={bot:{id:677n,name:'BOT',assets:[{symbol:'USDT',address:token}],explorer:'https://example.com'},
    polygon:{id:137n,assets:[{symbol:'USDC',address:addr(6)}]}};
  vm.runInNewContext(source,{document:{getElementById:element},window,AegoraChains:chains,setInterval(){},
    ethers:{...ethers,Contract,JsonRpcProvider:Provider,BrowserProvider:Provider}});
  const select=window.AegoraUSDR.select,op=element('usdr-op'),amount=element('usdr-amount'),send=element('usdr-send');
  select('bot-usdt',{vault,agr});await ready();
  amount.value='12';amount.oninput();
  assert.equal(send.textContent,'입력 금액 승인');await send.onclick();
  assert.equal(txs.at(-1)[0],'approve');assert.equal(txs.at(-1)[1],vault);
  allowance=12000000n;await op.onchange();await ready();amount.value='12';amount.oninput();await send.onclick();
  assert.equal(txs.at(-1)[0],'issue');
  op.value='withdraw';op.onchange();await ready();amount.value='100';amount.oninput();
  assert.match(element('usdr-net').textContent,/10.0 USDR.*90.0 USDR/);
  await send.onclick();assert.deepEqual(txs.at(-1).slice(0,3),['withdraw',3n,100000000n]);
  op.value='claim';op.onchange();await ready();amount.value='0.05';amount.oninput();await send.onclick();
  assert.deepEqual(txs.at(-1).slice(0,3),['claim',3n,50000000n]);
  op.value='redeem';op.onchange();await ready();amount.value='10';amount.oninput();await send.onclick();
  assert.deepEqual(txs.at(-1).slice(0,3),['approveAGR',vault,1000000000n]);
  assert.match(element('usdr-net').textContent,/10.0 USDT.*10.0 USDR.*1.0 AGR/);
  burnAllowance=1000000000n;op.onchange();await ready();amount.value='10';amount.oninput();
  burnPrice=9000000n;const sent=txs.length;await send.onclick();assert.equal(txs.length,sent);
  assert.equal(send.disabled,true);
  burnPrice=10000000n;op.onchange();await ready();amount.value='10';amount.oninput();
  await send.onclick();assert.deepEqual(txs.at(-1).slice(0,3),['redeem',10000000n,1000000000n]);
  select('pol-usdc',{vault:null,agr:null});await ready();assert.equal(send.disabled,true);
  select('pol-ath');assert.equal(element('usdr').hidden,true);
});
