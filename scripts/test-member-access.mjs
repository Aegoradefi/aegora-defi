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
