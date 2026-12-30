'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const e=require('ethers');
const {networkIdentity}=require('../operator/review-network-ilo.cjs');
const preflight=import('../operator/network-ilo-preflight.mjs');
const operator=networkIdentity(137).operator;
const reserved=e.getCreateAddress({from:operator,nonce:3});

function fixture(id,opts={}){
  const confirmed=opts.confirmed??(id===677?4:id===137?3:0);
  const methods=[],calls=[];
  let networks=0;
  async function read(method,params){
    methods.push(method);
    const [who,block]=params;
    switch(method){
      case 'eth_chainId':return e.toQuantity(++networks===2?opts.lastChain??id:id);
      case 'eth_getBlockByNumber':
        return {number:'0x10',hash:e.id(opts.reorg&&who!=='latest'?'replacement':'block')};
      case 'eth_getTransactionCount':
        if(who!==operator)return who===opts.used?'0x1':'0x0';
        if(block==='latest'&&opts.changed)return e.toQuantity(confirmed+1);
        return e.toQuantity(block==='pending'?opts.pending??confirmed:confirmed);
      case 'eth_getBalance':return id===56?'0x0':'0xde0b6b3a7640000';
      case 'eth_getCode':return who===opts.code?'0x6000':'0x';
      case 'eth_call':
        calls.push(who.to);
        assert.equal(block,'0x10');
        if(opts.badCall)return '0x';
        if(who.data===e.id('subscriptionReady()').slice(0,10))return e.toBeHex(id===677?1:0,32);
        assert.equal(who.data,e.id('totalRaised()').slice(0,10));
        return e.toBeHex(120000000,32);
      default:assert.fail('unexpected RPC '+method);
    }
  }
  return {read,methods,calls};
}

test('Polygon rejects an unrelated creation hash before reading any receipt',async()=>{
  const {verifyPriorV2}=await import('../operator/polygon-ilo-order.mjs');
  const policy=require('../operator/v2-policy.json');
  assert.equal(policy.deploymentTx,'0x2199247c22443c8e4a0e8bad0eb47bdc6abd677933b37a14f310971f81099dc0');
  const read=async()=>assert.fail('unexpected RPC for a different creation');
  await assert.rejects(verifyPriorV2(read,e.id('unrelated creation'),4,99916692),/differs from recorded policy/);
});

test('Polygon reserves the ordinary V2 slot before a new ILO can consume its nonce',async()=>{
  const {inspectSlot}=await preflight;
  const {read,calls}=fixture(137);
  const p=await inspectSlot(137,read);
  assert.equal(p.addresses.sale,reserved);
  assert.deepEqual(p.blockers,['polygon-ilo-already-deployed','polygon-v2-reserved','existing-or-reserved-address']);
  assert.equal(p.legacy.subscriptionReady,false);
  assert.deepEqual(calls,[p.legacy.sale,p.legacy.sale]);
  const later=await inspectSlot(137,fixture(137,{confirmed:4}).read);
  assert.deepEqual(later.blockers,['polygon-ilo-already-deployed','reconcile-polygon-v2']);
  assert.equal(later.priorV2,undefined);
  const earlier=await inspectSlot(137,fixture(137,{confirmed:1}).read);
  assert.ok(earlier.blockers.includes('polygon-v2-reserved'));
  await assert.rejects(inspectSlot(137,fixture(137,{confirmed:4}).read,e.ZeroHash),/finalized Polygon V2/);
});

test('BOT reports the existing sale separately without using it as the new destination',async()=>{
  const {inspectSlot}=await preflight;
  const {read,calls}=fixture(677);
  const report=await inspectSlot(677,read);
  assert.deepEqual(report.legacy,{sale:'0x4E35c3aa6F0890CCF971eb99EF92a7D024C1c94F',
    subscriptionReady:true,totalRaisedRaw:'120000000'});
  assert.notEqual(report.addresses.sale,report.legacy.sale);
  assert.equal(report.addresses.registry,networkIdentity(677).registry);
  assert.deepEqual(calls,[report.legacy.sale,report.legacy.sale]);
  assert.deepEqual(report.blockers,[]);
});

test('BNB gas and membership are local even if the sale address equals the Polygon registry',async()=>{
  const {inspectSlot}=await preflight;
  const {read,calls}=fixture(56);
  const report=await inspectSlot(56,read);
  assert.equal(report.addresses.sale,networkIdentity(137).registry);
  assert.equal(report.addresses.registry,e.getCreateAddress({from:report.addresses.sale,nonce:1}));
  const {route:bot}=await import('../../site/one-touch/flow.mjs');
  // In this scenario the token roles are reversed on BOT even though the addresses match.
  assert.equal(report.addresses.usdr,bot.agrToken);
  assert.equal(report.addresses.agr,bot.usdrToken);
  assert.equal(report.legacy,null);
  assert.deepEqual(calls,[]);
  assert.deepEqual(report.blockers,['no-native-gas']);
});

test('pending, existing code and previous nonce at a child address all block a clean report',async()=>{
  const {inspectSlot}=await preflight;
  const sale=e.getCreateAddress({from:operator,nonce:4});
  for(const kind of ['code','used']){
    const f=fixture(677,{pending:5,[kind]:e.getCreateAddress({from:sale,nonce:2})});
    const result=await inspectSlot(677,f.read);
    assert.deepEqual(result.blockers,['pending-nonce','occupied-address']);
  }
});

test('never accept ambiguous results, missing state or late network changes',async()=>{
  const {inspectSlot}=await preflight;
  for(const [opts,reason] of [[{reorg:true},/block changed/],[{changed:true},/nonce changed/],
      [{lastChain:56},/wrong chain/],[{badCall:true},/invalid legacy/]]){
    await assert.rejects(inspectSlot(677,fixture(677,opts).read),reason);
  }
  await assert.rejects(inspectSlot(56,fixture(137).read),/wrong chain/);
  await assert.rejects(inspectSlot(1,fixture(1).read),/unsupported chain/);
});


test('recorded Polygon ILO prevents re-creation even at a new nonce, without RPC or gas simulation',async()=>{
  const {inspectDeployment,inspectSlot}=await preflight;
  const report=await inspectDeployment(137,()=>assert.fail('unexpected RPC'));
  assert.deepEqual(report.blockers,['polygon-ilo-already-deployed']);
  assert.equal(report.record.deploymentTx,'0xe2725ba95fdd9629f4453d8602791464d71694f92f301f49218b8330b4b008ee');
  assert.equal(report.record.nonce,'0x4');
  assert.equal(report.estimate,undefined);
  assert.ok(Object.isFrozen(report.record) && Object.isFrozen(report.record.hashes));
  const slot=await inspectSlot(137,fixture(137,{confirmed:5}).read);
  assert.ok(slot.blockers.includes('polygon-ilo-already-deployed'));
});

test('pinned simulations include the exact allocation, refuse shortfalls and never sign or send',async()=>{
  const {inspectDeployment}=await preflight;
  for(const id of [677,56]){
    const f=fixture(id);
    let estimated=false;
    const result=await inspectDeployment(id,async(method,params)=>{
      if(method==='eth_estimateGas'){
        estimated=true;
        assert.equal(params.length,1);
        assert.deepEqual(Object.keys(params[0]).sort(),['data','from']);
        assert.equal(params[0].from,operator);
        const args=e.AbiCoder.defaultAbiCoder().decode(['uint256','uint256[3]','uint256[3]'],
          '0x'+params[0].data.slice(-7*64));
        assert.equal(args[0],BigInt(id));
        assert.deepEqual([...args[1]],[60000n,60000n,80000n]);
        assert.deepEqual([...args[2]],[15000n,15000n,20000n]);
        return e.toQuantity(3600000);
      }
      if(method==='eth_gasPrice')return e.toQuantity(20000000000n);
      if(method==='eth_getBalance' && id===677)return e.toQuantity(e.parseEther('0.021'));
      return f.read(method,params);
    });
    assert.ok(estimated);
    assert.equal(result.estimate.deploymentOnly,'0.072');
    assert.equal(result.estimate.shortfall,id===677?'0.051':'0.072');
    assert.ok(result.blockers.includes(id===677?'insufficient-deployment-gas':'no-native-gas'));
  }
});

test('a failed or stale estimate cannot be used as a deployment review',async()=>{
  const {inspectDeployment}=await preflight;
  for(const scenario of ['failure','zero','nonce','balance','network']){
    const f=fixture(677);
    let estimated=false;
    await assert.rejects(inspectDeployment(677,async(method,params)=>{
      if(method==='eth_estimateGas'){
        estimated=true;
        if(scenario==='failure')throw Error('read failed');
        return scenario==='zero'?'0x0':'0x36ee80';
      }
      if(method==='eth_gasPrice')return '0x1';
      if(estimated){
        if(scenario==='nonce' && method==='eth_getTransactionCount')return '0x5';
        if(scenario==='balance' && method==='eth_getBalance')return '0x1';
        if(scenario==='network' && method==='eth_chainId')return '0x38';
      }
      return f.read(method,params);
    }),/read failed|invalid gas quote|nonce changed during estimate|balance changed|network or block changed/);
  }
});
