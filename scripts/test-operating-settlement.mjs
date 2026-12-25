import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';
import {snapshot, verifyCreation} from '../worker/operating-settlement.mjs';
import artifact from '../site/settlement/contract.json' with {type:'json'};
import {USDT,operator,treasury} from '../closed-beta/operator/transactions.mjs';
const u=n=>ethers.parseUnits(String(n),6), contract='0x1111111111111111111111111111111111111111';
const h=ethers.id('deployment'), b=ethers.id('block'), entry={contract,deploymentTx:h};
const abi=new ethers.Interface(artifact.abi), token=new ethers.Interface(['function balanceOf(address) view returns(uint256)','function allowance(address,address) view returns(uint256)']);
const final={number:'0x60',timestamp:'0x70123456',hash:b};
test('monitor separates a verified deficit from an allowance issue or a pending retry',async()=>{
  assert.equal((await snapshot(null)).status,'awaiting_deployment');
  let reserve=5,limit=0;
  async function query(method,args){
    if(method==='eth_chainId')return '0x2a5';
    if(method==='eth_getBlockByNumber')return final;
    assert.equal(method,'eth_call');assert.equal(args[1],final.number);
    const tx=args[0],iface=tx.to===USDT?token:abi;const fn=iface.parseTransaction({data:tx.data});
    const treasuryCall=fn.args.length>0 && fn.args[0]===treasury;
    const result={balanceOf:[u(treasuryCall?reserve:2)],allowance:[u(treasuryCall?limit:2)],alertCount:[0n],nextClose:[1n],firstStart:[1800000000],payout:[operator],months:[0n,u(10),0n,0n,0n,u(10),h]}[fn.name];
    return iface.encodeFunctionResult(fn.name,result);
  }
  let x=await snapshot(entry,query);assert.equal(x.status,'shortfall');assert.equal(x.shortfall,String(u(3)));
  reserve=8;x=await snapshot(entry,query);assert.equal(x.status,'awaiting_approval');assert.equal(x.shortfall,'0');assert.equal(x.approvalGap,String(u(8)));
  limit=8;x=await snapshot(entry,query);assert.equal(x.status,'awaiting_retry');assert.equal(x.shortfall,'0');
});
test('deployment registration verifies the signed creation, canonical receipt and final depth',async()=>{
  const tx={hash:h,from:operator,to:null,input:artifact.bytecode+ethers.AbiCoder.defaultAbiCoder().encode(['address','uint64'],[operator,1800000000]).slice(2)};
  const receipt={transactionHash:h,status:'0x1',contractAddress:contract,blockNumber:'0x42',blockHash:b};
  const query=async(method)=>({eth_getTransactionByHash:tx,eth_getTransactionReceipt:receipt,eth_chainId:'0x2a5',eth_getBlockByNumber:final})[method];
  assert.deepEqual(await verifyCreation(h,query),entry);
  receipt.blockNumber='0x61';assert.equal(await verifyCreation(h,query),null);
  receipt.blockNumber='0x42';tx.from=contract;assert.equal(await verifyCreation(h,query),null);
});
test('public dashboard and whitepaper lead to settlement; no email addresses in public assets',async()=>{
  const read=file=>readFile(new URL('../dist/'+file,import.meta.url),'utf8');
  for(const name of ['app.js','whitepapers/terms/index.html'])assert.match(await read(name),/href="\/settlement\/"/);
  const page=await read('settlement/index.html');assert.match(page,/TokenPocket/);assert.doesNotMatch(page,/@gmail\.com/i);
});
test('settlement status replaces stale figures on lookup failure and recovers on retry',async()=>{
  const script=(await readFile(new URL('../dist/settlement/cash.mjs',import.meta.url),'utf8')).replace(/^import[^\n]*\n/,'');
  const nodes=new Map();
  const node=id=>{
    if(!nodes.has(id))nodes.set(id,{textContent:'',style:{},children:[],
      replaceChildren(...children){this.children=children;},append(...children){this.children.push(...children);}});
    return nodes.get(id);
  };
  let lookup=async()=>Response.json({status:'awaiting_deployment'});
  vm.runInNewContext(script,{
    document:{getElementById:node,createElement:()=>({style:{}})},
    window:{},ethers,fetch:path=>{assert.equal(path,'/api/operating-settlement/status');return lookup();}
  });
  await new Promise(resolve=>setImmediate(resolve));
  assert.match(node('state').textContent,/배포·등록 대기/);
  assert.deepEqual(node('figures').children,[]);
  const refresh=()=>node('refresh').onclick();
  lookup=async()=>Response.json({status:'settled',contract,payout:operator,nextPeriod:'1',outstanding:'0'});
  await refresh();
  assert.match(node('state').textContent,/정산 완료/);
  assert.ok(node('figures').children.some(item=>item.textContent==='0.0 USDT'));
  let finish;
  lookup=()=>new Promise(resolve=>{finish=resolve;});
  const pending=refresh();
  const loading=node('state').textContent;
  finish(Response.json({status:'unavailable'},{status:503}));
  await pending;
  assert.match(node('state').textContent,/조회할 수 없습니다.*상태 갱신/);
  assert.match(loading,/조회 중/);
  assert.deepEqual(node('figures').children,[]);
  assert.equal(node('actions').hidden,true);
  lookup=async()=>{throw Error('Network error');};
  await refresh();
  assert.match(node('state').textContent,/조회할 수 없습니다/);
  lookup=async()=>Response.json({status:'awaiting_deployment'});
  await refresh();
  assert.match(node('state').textContent,/배포·등록 대기/);
  assert.deepEqual(node('figures').children,[]);
});
