import test from 'node:test';
import assert from 'node:assert/strict';
import ethers from '../public/evm/ethers.umd.min.js';
import {admitted,referralsRoute,rootReferrer} from '../worker/referrals.mjs';
const origin='https://example.com';
const other='0x1111111111111111111111111111111111111111', stranger='0x2222222222222222222222222222222222222222';
const abi=new ethers.Interface(['function members(address) view returns(uint256,address)','function validInvite(address,bytes) view returns(bool)']);
function fixture(){
  const store=new Map(), members=new Map([[rootReferrer,[1,ethers.ZeroAddress]],[other,[2,rootReferrer]]]);
  const env={WALLET_ACCESS:{idFromName:k=>k,get:k=>({fetch:async(_path,init)=>{
    if(init.method==='POST' && !store.has(k))store.set(k,JSON.parse(init.body));
    return Response.json(store.get(k)||null);
  }})}};
  const query=async(method,params)=>{
    if(method==='eth_chainId')return '0x2a5';
    if(method==='eth_getBlockByNumber')return {hash:ethers.ZeroHash,number:'0x100',timestamp:'0x20'};
    if(method==='eth_getBalance')return '0x123';
    if(method==='eth_gasPrice')return '0x42';
    if(method==='eth_estimateGas'){
      assert.equal(params[0].from,stranger);
      return '0x21000';
    }
    assert.equal(params[1],'0x100');
    const call=abi.parseTransaction({data:params[0].data});
    return abi.encodeFunctionResult(call.name,call.name==='members'?(members.get(call.args[0])||[0,ethers.ZeroAddress]):[call.args[1]==='0x1234']);
  };
  const stakes=new Set();
  const route=(path,who,body)=>referralsRoute(new Request(origin+'/api/referrals/'+path,body?{
    method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)}:{}),env,
    async()=>who && {address:who,chainId:'677'},async who=>stakes.has(who),query);
  return {route,env,query,stakes};
}
test('resolve rejects ambiguous parameter names even if a default invite is configured',async()=>{
  const {route}=fixture();
  assert.equal((await route('default',rootReferrer,{signature:'0x1234'})).status,200);
  for(const query of ['r%E2%80%8Bef='+other,'ref%00='+other,'ref='+other+'%EF%BB%BF','ref='+other+'&c%E2%80%8Bhain=137']){
    const res=await route('resolve?'+query);
    assert.equal(res.status,400);
    assert.deepEqual(await res.json(),{error:'invalid_ref'});
  }
  assert.equal((await route('resolve?chain=677')).status,200);
});
test('root setup, explicit invitations, membership, staking and invalid inputs',async()=>{
  const {route,env,query,stakes}=fixture();
  assert.equal((await route('resolve')).status,409);
  assert.equal(await admitted(env,null,query),false);
  assert.equal((await route('default',other,{signature:'0x1234'})).status,403);
  assert.equal((await route('default',rootReferrer,{signature:'0x4321'})).status,403);
  assert.equal((await route('default',rootReferrer,{signature:'0x1234'})).status,200);
  assert.equal((await (await route('resolve')).json()).ref,rootReferrer);
  assert.equal((await route('resolve?ref='+rootReferrer)).status,409);
  assert.equal((await route('issue',rootReferrer,{signature:'0x1234'})).status,403);
  for(const suffix of ['?ref=bad','?ref=','?ref='+ethers.ZeroAddress,'?ref='+other+'&ref='+rootReferrer])
    assert.equal((await route('resolve'+suffix)).status,400);
  assert.equal(await admitted(env,{address:other,chainId:'677'},query),true);
  assert.equal(await admitted(env,{address:stranger,chainId:'677'},query),false);
  assert.equal((await route('issue',other,{signature:'0x1234'})).status,403);
  stakes.add(other);
  assert.equal((await route('issue',other,{signature:'0x1234'})).status,200);
  assert.equal((await (await route('resolve?ref='+other)).json()).ref,other);
  stakes.delete(other);
  assert.equal((await route('issue',other,{signature:'0x1234'})).status,403);
  assert.equal(await admitted(env,{address:other,chainId:'677'},query),true);
});

test('direct signup quotes use the signed account and an issued or default invitation',async()=>{
  const {route}=fixture();
  await route('default',rootReferrer,{signature:'0x1234'});
  const input={kind:'default',ref:rootReferrer};
  assert.equal((await route('join-cost',null,input)).status,401);
  assert.equal((await route('join-cost',stranger,{...input,kind:'issued'})).status,409);
  assert.equal((await route('join-cost',rootReferrer,input)).status,409);
  const quote=await route('join-cost',stranger,input);
  assert.equal(quote.status,200);
  assert.deepEqual(await quote.json(),{balance:'0x123',gas:'0x21000',gasPrice:'0x42'});
});

test('Polygon and BOT share verified owner access while preserving network-local contract authority', async()=>{
  const {env,query,route}=fixture();
  const pol='0x3333333333333333333333333333333333333333';
  const session={address:other,chainId:'137',ownerKey:true};
  const status=(login,polygon)=>referralsRoute(new Request(origin+'/api/referrals/status',{
    method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:'{}'
  }),env,async()=>login,async()=>false,query,polygon);
  await route('default',rootReferrer,{signature:'0x1234'});
  assert.equal(await admitted(env,session,query),true);
  assert.equal(await admitted(env,{...session,ownerKey:false},query),false);
  const unconfigured=await (await status({...session,address:stranger},assert.fail)).json();
  assert.equal(unconfigured.joined,false);
  assert.equal(unconfigured.registry,null);
  env.POLYGON_MEMBERSHIP=pol;
  const iface=new ethers.Interface(['function rootReferrer() view returns(address)','function members(address) view returns(uint256,address)']);
  const polygon=async(method,params)=>{
    if(method==='eth_chainId')return '0x89';
    if(method==='eth_getBlockByNumber')return query(method,params);
    assert.equal(params[0].to,pol);
    const call=iface.parseTransaction({data:params[0].data});
    if(call.name==='rootReferrer')return iface.encodeFunctionResult(call.name,[rootReferrer]);
    return iface.encodeFunctionResult('members',call.args[0]===stranger?[2n,rootReferrer]:[0n,ethers.ZeroAddress]);
  };
  assert.equal(await admitted(env,session,query,polygon),true);
  assert.equal(await admitted(env,{...session,ownerKey:false},query,polygon),false);
  const polMember={address:stranger,chainId:'677',ownerKey:true};
  assert.equal(await admitted(env,polMember,query,polygon),false);
  const key='ilo-referral:default:137:'+pol+':'+rootReferrer;
  await env.WALLET_ACCESS.get(key).fetch('',{method:'POST',body:JSON.stringify('0xabcd')});
  assert.equal(await admitted(env,polMember,query,polygon),true);
  assert.equal(await admitted(env,{...polMember,ownerKey:false},query,polygon),false);
  assert.equal((await status({...session,address:stranger},query)).status,503);
});
