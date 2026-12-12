import assert from 'node:assert/strict';
import test from 'node:test';
import ethers from '../public/evm/ethers.umd.min.js';
import {WalletAccess} from '../worker/access.mjs';
import {referralsRoute,rootReferrer as root,checkGasParent} from '../worker/referrals.mjs';
import {compareLineage,holdParent} from '../worker/lineage.mjs';
import {registry as bot} from '../contracts/operator/membership-gas.mjs';

const address=n=>ethers.getAddress(ethers.toBeHex(n,20));
const [pol,user,a,b,c]=[51,52,53,54,55].map(address);
const zero=ethers.ZeroAddress;
const origin='https://example.test';
const abi=new ethers.Interface(['function members(address) view returns(uint256,address)',
  'function rootReferrer() view returns(address)','function validInvite(address,bytes) view returns(bool)']);
function setup(eligible=false){
  const bindings=new Map();
  const env={POLYGON_MEMBERSHIP:pol,WALLET_ACCESS:{idFromName:id=>id,get(id){
    if(!bindings.has(id)){
      const map=new Map();
      const storage={get:k=>map.get(k),put:(k,v)=>map.set(k,v),transaction:fn=>fn(storage)};
      const obj=new WalletAccess({storage},env);
      bindings.set(id,{fetch:(url,init)=>obj.fetch(new Request(url,init))});
    }
    return bindings.get(id);
  }}};
  const trees={137:new Map([[root,[1,zero]]]),677:new Map([[root,[1,zero]]])};
  const calls=[];
  const registries={137:pol,677:bot};
  const sig={137:'0x0137',677:'0x0677'};
  const chain=id=>async(method,params)=>{
    if(method==='eth_chainId')return ethers.toQuantity(id);
    if(method==='eth_getBlockByNumber'){
      assert.equal(params[0],'finalized');
      return {number:'0x1234',hash:ethers.ZeroHash,timestamp:'0x122'};
    }
    if(method==='eth_getBalance')return '0xfffffff';
    if(method==='eth_gasPrice')return '0x2';
    if(method==='eth_estimateGas'){
      calls.push(id);
      assert.equal(params[0].to,registries[id]);
      assert.equal(params[0].from,user);
      return '0x100';
    }
    assert.equal(method,'eth_call');
    assert.equal(params[1],'0x1234');
    assert.equal(params[0].to,registries[id]);
    const {name,args}=abi.parseTransaction({data:params[0].data});
    return abi.encodeFunctionResult(name,name==='rootReferrer'?[root]:
      name==='members'?trees[id].get(args[0])||[0,zero]:[args[1]===sig[id] && trees[id].has(args[0])]);
  };
  const route=(id,path,body={},ownerKey=true,query=chain(677),polygon=chain(137))=>referralsRoute(
    new Request(origin+'/api/referrals/'+path,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)}),
    env,async()=>({address:user,chainId:String(id),ownerKey}),async()=>eligible,query,polygon);
  const invite=(id,ref)=>env.WALLET_ACCESS.get(['ilo-referral',ref===root?'default':'invite',id,registries[id],ref].join(':'))
    .fetch('https://internal/referrals/invite',{method:'POST',body:JSON.stringify(sig[id])});
  const quote=(id,ref,extra={})=>route(id,'join-cost',{who:user,ref,kind:ref===root?'default':'issued',
    chainId:id,registry:registries[id],inviteHash:ethers.keccak256(sig[id]),...extra});
  return {env,route,quote,invite,trees,chain,calls,sig};
}
for(const target of [137,677]){
  const source=target===137?677:137;
  test('same owner links '+source+' to '+target+' only with the original parent and a destination signature',async()=>{
    const {route,quote,invite,trees,calls,sig}=setup();
    trees[source].set(a,[2,root]).set(user,[3,a]);
    await invite(source,a);
    const status=async()=> (await route(target,'status')).json();
    const lineage=async()=> (await route(target,'lineage')).json();
    assert.equal((await status()).joined,true);
    assert.equal((await status()).localMember,false);
    assert.equal((await lineage()).state,'parent_missing');
    trees[target].set(a,[2,root]);
    await invite(target,root);
    assert.equal((await lineage()).state,'invite_missing');
    assert.equal((await (await quote(target,root)).json()).error,'lineage_conflict');
    await invite(target,a);
    const path=await lineage();
    assert.equal(path.state,'link');
    assert.equal(path.ref,a);
    assert.equal(path.kind,'issued');
    assert.equal((await quote(target,a,{registry:root})).status,409);
    assert.equal((await quote(target,a,{who:b})).status,409);
    assert.equal((await quote(target,a,{inviteHash:ethers.keccak256(sig[source])})).status,409);
    assert.deepEqual(calls,[]);
    assert.equal((await quote(target,a)).status,200);
    trees[target].set(user,[3,a]);
    assert.equal((await status()).localMember,true);
    assert.equal((await lineage()).state,'shared');
    assert.equal((await quote(target,a)).status,409);
    assert.deepEqual(calls,[target]);
  });
}
test('an unregistered destination default does not borrow the source signature',async()=>{
  const {route,trees,invite}=setup();
  trees[677].set(user,[2,root]);
  await invite(677,root);
  assert.equal((await (await route(137,'lineage')).json()).state,'root_setup');
  await invite(137,root);
  assert.equal((await (await route(137,'lineage')).json()).kind,'default');
});
test('a contract proof stays local, and peer downtime keeps verified local access but cannot approve a sync',async()=>{
  const {route,trees,invite}=setup();
  trees[137].set(user,[2,root]);
  await invite(137,root);
  const down=()=>{throw Error('offline');};
  assert.equal((await route(677,'lineage',{},false)).status,403);
  assert.equal((await route(56,'lineage')).status,403);
  assert.equal((await (await route(677,'status',{},false)).json()).joined,false);
  assert.equal((await (await route(137,'status',{},true,down)).json()).joined,true);
  assert.equal((await route(137,'lineage',{},true,down)).status,503);
  assert.equal((await route(137,'join-cost',{chainId:137,registry:pol,ref:root,kind:'default'},true,down)).status,503);
});
test('a different grandparent, a cycle or a missing source proof cannot be merged',async()=>{
  const {route,trees,quote,invite,calls}=setup();
  trees[677].set(user,[4,a]).set(a,[3,b]).set(b,[2,root]);
  trees[137].set(a,[3,c]).set(c,[2,root]);
  await invite(137,a);
  await invite(677,a);
  const view=async()=> (await (await route(137,'lineage')).json()).state;
  assert.equal(await view(),'conflict');
  assert.equal((await quote(137,a)).status,409);
  trees[137].set(user,[4,a]);
  assert.equal(await view(),'conflict');
  trees[137].set(user,[2,root]);
  assert.equal(await view(),'conflict');
  assert.deepEqual(calls,[]);
  const cycle=async w=>w===user?[3n,a]:[2n,user];
  assert.equal((await compareLineage(user,cycle,cycle)).state,'conflict');
  const other=setup();
  other.trees[677].set(user,[2,root]);
  await other.invite(137,root);
  assert.equal((await other.quote(137,root)).status,409);
});
test('both networks and the sponsored BOT route check competing parents before signing',async()=>{
  const {env,chain,trees,quote,invite}=setup();
  trees[677].set(a,[2,root]);
  await invite(677,a);
  await invite(677,root);
  await invite(137,root);
  assert.equal((await quote(137,root)).status,200);
  assert.equal((await (await quote(677,a)).json()).error,'parent_pending');
  const sponsored=ref=>checkGasParent(env,user,ref,true,677,chain(677),chain(137));
  assert.equal(await sponsored(a),'parent_pending');
  assert.equal(await sponsored(root),null);
  trees[137].set(user,[2,root]);
  assert.equal(await sponsored(a),'lineage_conflict');
  assert.equal((await quote(677,root)).status,200);
  let current;
  const storage={transaction:fn=>fn({get:()=>current,put:(_,v)=>{current=v;}})};
  assert.equal(await holdParent(storage,root,0),true);
  assert.equal(await holdParent(storage,a,119999),false);
  assert.equal(await holdParent(storage,a,120000),true);
});

test('checkout uses the stored party and destination, not a supplied replacement',async()=>{
  const {checkedGasDesk}=await import('../worker/membership-gas.mjs');
  const order={payer:user,id:'quote',stage:'quoted',referrer:a,targetChainId:677};
  const storage={get:k=>k.startsWith('gas-order:')?order:null};
  const request={action:'checkout',session:{address:user,chainId:'56'},input:{key:ethers.ZeroHash,id:order.id,referrer:b}};
  const seen=[];
  const probe=async(_env,...args)=>{seen.push(args);return 'lineage_conflict';};
  assert.equal((await checkedGasDesk(storage,{},request,probe)).status,409);
  assert.deepEqual(seen,[[user,a,true,677]]);
  const invalid=await checkedGasDesk(storage,{}, {...request,session:{address:b,chainId:'56'}},probe);
  assert.equal(invalid.status,403);
  assert.equal(seen.length,1);
  const waiting=await checkedGasDesk(storage,{}, {...request,action:'request'},async()=>{throw Error('offline');});
  assert.equal(waiting.status,503);
});

test('a funded gas order for another parent prevents a direct quote',async()=>{
  const {env,quote,invite}=setup();
  const get=env.WALLET_ACCESS.get.bind(env.WALLET_ACCESS);
  env.WALLET_ACCESS.get=k=>k==='membership-gas-desk-v1'?
    {fetch:async()=>Response.json({stage:'funded',referrer:b})}:get(k);
  await invite(137,root);
  assert.equal((await (await quote(137,root)).json()).error,'gas_parent_conflict');
});

test('a shared URL requires both issued signatures and matching ancestry',async()=>{
  const {route,invite,trees}=setup(true);
  for(const id of [677,137]){
    trees[id].set(user,[2,root]);
    await invite(id,root);
  }
  const status=async()=> (await route(677,'status')).json();
  await invite(677,user);
  assert.equal((await status()).sharedLink,false);
  await invite(137,user);
  assert.equal((await status()).sharedLink,true);
  trees[137].set(user,[3,a]);
  assert.equal((await status()).sharedLink,false);
  assert.equal((await status()).canIssue,false);
});

const quoteInput=(signature)=>({who:user,chainId:137,registry:pol,ref:root,kind:'default',inviteHash:ethers.keccak256(signature)});
const gateway=code=>Object.assign(Error('private upstream body '+user),{rpcHttpStatus:code});
test('POL quote repeats one failed read with the exact arguments, not the completed checks',async()=>{
  const {route,invite,chain,sig,calls}=setup();
  await invite(137,root);
  const seen=[];
  const read=async(method,params)=>{
    seen.push([method,params]);
    if(method==='eth_gasPrice' && seen.filter(([m])=>m===method).length===1)throw gateway(503);
    return chain(137)(method,params);
  };
  const response=await route(137,'join-cost',quoteInput(sig[137]),true,chain(677),read);
  assert.equal(response.status,200);
  assert.equal((await response.json()).gasPrice,'0x2');
  const prices=seen.filter(([m])=>m==='eth_gasPrice');
  assert.equal(prices.length,2);
  assert.deepEqual(prices[0],prices[1]);
  assert.equal(seen.filter(([m])=>m==='eth_getBalance').length,1);
  assert.deepEqual(calls,[137]);
});

test('one retry is shared across POL and BOT and does not disclose the wallet or invitation',async t=>{
  const {route,invite,chain,sig,calls}=setup();
  await invite(137,root);
  const log=t.mock.method(console,'warn',()=>{});
  let peerReads=0,priceReads=0;
  const peer=async(method,params)=>{
    if(method==='eth_chainId' && ++peerReads===1)throw gateway(502);
    return chain(677)(method,params);
  };
  const primary=async(method,params)=>{
    if(method==='eth_gasPrice'){priceReads++;throw gateway(504);}
    return chain(137)(method,params);
  };
  const response=await route(137,'join-cost',quoteInput(sig[137]),true,peer,primary);
  assert.equal(response.status,503);
  assert.deepEqual(await response.json(),{error:'verification_unavailable'});
  assert.equal(peerReads,2);
  assert.equal(priceReads,1);
  assert.deepEqual(calls,[137]);
  assert.equal(log.mock.calls.length,1);
  assert.deepEqual(log.mock.calls[0].arguments,['POL join-cost unavailable',
    {stage:'estimate',chain:137,method:'eth_gasPrice',reason:'http_504',retried:true}]);
});

test('POL quote stops on a rejected RPC or an unavailable peer, with no enrollment or payout',async t=>{
  const {route,invite,chain,sig,calls}=setup();
  await invite(137,root);
  t.mock.method(console,'warn',()=>{});
  for(const [error,attempts] of [[Error('contract revert'),1],[gateway(429),1],[gateway(403),1],[gateway(503),2]]){
    let count=0;
    const peer=async(method,params)=>{
      if(method==='eth_chainId'){count++;throw error;}
      return chain(677)(method,params);
    };
    const response=await route(137,'join-cost',quoteInput(sig[137]),true,peer,chain(137));
    assert.equal(response.status,503);
    assert.equal(count,attempts);
    assert.deepEqual(calls,[]);
  }
});

test('the RPC client marks HTTP failures only, leaving contract errors non-retryable',async t=>{
  const {polygonRPC}=await import('../worker/polygon-launch.mjs');
  const mock=t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:503}));
  await assert.rejects(polygonRPC('eth_chainId',[]),e=>e.rpcHttpStatus===503);
  mock.mock.mockImplementation(async()=>Response.json({error:{code:3,message:'execution reverted'}}));
  await assert.rejects(polygonRPC('eth_estimateGas',[{}]),e=>e.message==='rpc' && e.rpcHttpStatus===undefined);
});
