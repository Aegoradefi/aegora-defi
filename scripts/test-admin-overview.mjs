import test from 'node:test';
import assert from 'node:assert/strict';
import e from '../public/evm/ethers.umd.min.js';
import {overview} from '../worker/admin.mjs';
import {rootReferrer} from '../worker/polygon-launch.mjs';
import {polygon} from '../site/one-touch/polygon.mjs';
import {operator} from '../closed-beta/bot.mjs';

const abi=e.AbiCoder.defaultAbiCoder();
const down=async()=>{throw Error('offline');};
function env({record={address:polygon.registry},invite='signed'}={}){
  return {WALLET_ACCESS:{idFromName:name=>name,get:()=>({
    async fetch(url,init){
      assert.equal(init.method,'GET');
      const value=url.endsWith('/polygon/read')?record:invite;
      return value==='offline'?new Response(null,{status:503}):Response.json(value);
    }
  })}};
}
function chain({block='0x30',gas='0x12',chainId='0x89',member='valid',calls=[]}={}){
  return async(method,params)=>{
    calls.push([method,params]);
    if(method==='eth_chainId')return chainId;
    if(method==='eth_getBlockByNumber'){
      assert.deepEqual(params,['finalized',false]);
      return {hash:e.id(block),number:block,timestamp:'0x123'};
    }
    assert.equal(params.at(-1),block);
    if(method==='eth_getBalance'){
      assert.equal(params[0],operator);
      return gas;
    }
    assert.equal(method,'eth_call');
    const {to,data}=params[0];
    assert.equal(to,polygon.registry);
    if(member==='offline')throw Error('offline');
    if(data===e.id('rootReferrer()').slice(0,10))
      return abi.encode(['address'],[member==='mismatch'?e.ZeroAddress:rootReferrer]);
    return abi.encode(['uint256','address'],[1n,e.ZeroAddress]);
  };
}
const read=async(primary,secondary=null,settings)=>(await overview(env(settings),down,primary,secondary)).polygon;

test('admin balance survives failed deployment lookup, membership reads and default invitation lookup',async()=>{
  for(const [settings,member,stage] of [
    [{record:'offline'},'valid','registry_error'],[{record:{address:'invalid'}},'valid','registry_error'],
    [{},'offline','registry_error'],[{invite:'offline'},'valid','invite_error'],
    [{invite:null},'valid','root_setup'],[{record:null},'valid','unconfigured']
  ]){
    const result=await read(chain({member}),null,settings);
    assert.equal(result.gas,'18');assert.equal(result.stage,stage);
    assert.equal(result.registry,['invite_error','root_setup'].includes(stage)?polygon.registry:undefined);
  }
});
test('admin does not confuse a zero POL balance with unavailability or invent a contract mismatch',async()=>{
  const calls=[];
  const zero=await read(chain({gas:'0x0'}),chain({calls}));
  assert.equal(zero.gas,'0');assert.equal(zero.stage,'ready');assert.deepEqual(calls,[]);
  const missing=await read(chain({gas:null}),down);
  assert.equal(missing.gas,null);assert.equal(missing.stage,'ready');
  assert.equal(await read(down,chain({chainId:'0x1'})),null);
});
test('admin repeats chain, finalized block, balance and registry checks on one backup provider',async()=>{
  for(const primary of [down,chain({gas:null}),chain({member:'offline'})]){
    const calls=[],fallback=chain({calls,block:'0x44',gas:'0xA'});
    const result=await read(primary,fallback);
    assert.deepEqual(result,{block:'0x44',gas:'10',registry:polygon.registry,stage:'ready'});
    assert.deepEqual(calls.map(([m])=>m).sort(),
      ['eth_chainId','eth_getBlockByNumber','eth_getBalance','eth_call','eth_call'].sort());
  }
});
test('admin snapshots do not combine partial results, erase a good balance or mask an explicit mismatch',async()=>{
  const incomplete=await read(chain({member:'offline'}),chain({gas:null,block:'0x45'}));
  assert.deepEqual(incomplete,{gas:'18',block:'0x30',stage:'registry_error'});
  const mismatch=await read(chain({member:'mismatch',gas:null}),chain({block:'0x46',gas:'0x7'}));
  assert.deepEqual(mismatch,{gas:'7',block:'0x46',stage:'mismatch'});
  const failed=await read(chain({member:'offline'}),down);
  assert.deepEqual(failed,{gas:'18',block:'0x30',stage:'registry_error'});
});
test('admin default failover uses fixed Polygon endpoints and no write method',async t=>{
  const urls=new Set(),backup=chain();
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    urls.add(url);
    if(url==='https://polygon-bor-rpc.publicnode.com')return new Response(null,{status:503});
    assert.equal(url,'https://polygon.drpc.org');
    const {method,params}=JSON.parse(options.body);
    return Response.json({jsonrpc:'2.0',id:1,result:await backup(method,params)});
  });
  const result=await overview(env(),down);
  assert.equal(result.polygon.stage,'ready');assert.equal(result.polygon.gas,'18');
  assert.equal(urls.size,2);
});
test('a hung finalized read falls back within the dashboard deadline',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const pending=read(()=>new Promise(()=>{}),chain({block:'0x47'}));
  await new Promise(resolve=>setImmediate(resolve));
  t.mock.timers.tick(6000);
  assert.equal((await pending).block,'0x47');
});
