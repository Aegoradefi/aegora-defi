import test from 'node:test';
import assert from 'node:assert/strict';
import ethers from '../public/evm/ethers.umd.min.js';
import worker from '../worker/access.mjs';
import {candidate,hashes} from '../site/one-touch/preflight.mjs';
import {operator} from '../closed-beta/bot.mjs';

const origin='https://example.test',path='/api/polygon/ilo-review';
const now=1798572400,token='f'.repeat(64);
function request({session={},method='POST',from=origin,body='{}',search='',cookie=true}={}){
  const env={WALLET_ACCESS:{idFromName:id=>id,get:id=>({fetch:async url=>{
    assert.equal(id,token);
    assert.equal(url,'https://internal/get'); // No durable writes or plan reads.
    return Response.json({kind:'session',address:operator,ownerKey:true,chainId:'137',
      origin,expiry:(now+60)*1000,...session});
  }})}};
  return worker.fetch(new Request(origin+path+search,{method,headers:{
    Origin:from,'Content-Type':'application/json',Cookie:cookie?'__Host-aegora_session='+token:''
  },body:method==='POST'?body:undefined}),env);
}

test('POL ILO snapshot accepts an empty POST from the Polygon owner only',async t=>{
  t.mock.method(Date,'now',()=>now*1000);
  const rpc=t.mock.method(globalThis,'fetch',async()=>{throw Error('unexpected RPC');});
  for(const opts of [{cookie:false},{method:'GET'},{from:'https://wrong.example'},
    {session:{chainId:'677'}},{session:{ownerKey:false}},{session:{ownerKey:'true'}},
    {session:{expiry:now*1000}},{session:{address:candidate.registry}}])
    assert.equal((await request(opts)).status,403);
  for(const body of ['null','[]','"x"','{','{"kind":"receipts"}','{"method":"eth_sendTransaction"}'])
    assert.equal((await request({body})).status,400);
  assert.equal((await request({search:'?sale=0x123'})).status,400);
  assert.equal(rpc.mock.callCount(),0);
});

function nodeFixture(t){
  const traces=[],fixture={mode:'closed',traces};
  const code=new Map(['sale','usdrToken','agrToken','gsAGR'].map((k,i)=>[candidate[k],'0x0'+(i+1)]));
  const pinned=new Map([...code].map(([address,bytes])=>[bytes,hashes[Object.keys(candidate).find(k=>candidate[k]===address && k!=='settlement')]]));
  const hash=ethers.keccak256;
  t.mock.method(ethers,'keccak256',bytes=>pinned.get(bytes)??hash(bytes));
  t.mock.method(Date,'now',()=>now*1000);
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    const requests=JSON.parse(options.body),{mode}=fixture;
    const backup=url==='https://polygon.drpc.org',number=backup?'0x64':'0x63';
    traces.push({url,number,requests});
    if(mode==='offline' || (!backup && mode==='retry' && requests[0].method==='eth_getCode'))
      throw Error('private network failure');
    const open=['open','settled'].includes(mode),settled=mode==='settled';
    const getters={
      paymentToken:candidate.stable,usdr:candidate.usdrToken,agr:candidate.agrToken,
      gsAGR:mode==='wrong-asset'?candidate.agrToken:candidate.gsAGR,
      subscriptionReady:mode==='invalid-bool'?2:mode==='not-open'||mode==='open'?1:0,
      startsAt:open?now-100:0,finalized:settled?1:0,totalRaised:settled?candidate.cap:open?120000000:0,
      HARD_CAP:candidate.cap,MIN_PER_CALL:100000000,endsAt:1801785600
    };
    const word=n=>ethers.toBeHex(n,32);
    const calls=new Map(Object.entries(getters).map(([key,value])=>[ethers.id(key+'()').slice(0,10),word(value)]));
    calls.set(ethers.id('quote(uint256)').slice(0,10)+word(120000000).slice(2),
      ethers.concat([word(108000000),word(mode==='quote'?19000000000:20000000000)]));
    const replies=requests.map(({id,method,params})=>{
      let result;
      if(method==='eth_chainId')result=mode==='network'?'0x1':'0x89';
      if(method==='eth_getBlockByNumber')result={number,
        hash:ethers.id(mode==='changed' && params[0]===number?'reorg':number),
        timestamp:ethers.toQuantity(now-(mode==='stale'?181:0))};
      if(method==='eth_getCode')result=mode==='code'?'0x':code.get(params[0]);
      if(method==='eth_call')result=calls.get(params[0].data);
      return {jsonrpc:'2.0',id,result};
    });
    if(mode==='duplicate')replies[1].id=replies[0].id;
    return Response.json(replies.reverse());
  });
  return fixture;
}

test('the pinned V1 quote, totals and status use the same finalized block and no wallet calls',async t=>{
  const fixture=nodeFixture(t);
  for(const mode of ['closed','open','settled','retry']){
    fixture.mode=mode;fixture.traces.length=0;
    const response=await request(),live=mode==='open',settled=mode==='settled';
    assert.equal(response.status,200);
    assert.match(response.headers.get('Cache-Control'),/private, no-store/);
    assert.deepEqual(await response.json(),{chainId:137,sale:candidate.sale,block:mode==='retry'?'100':'99',
      timestamp:String(now),ready:live,finalized:settled,startsAt:live||settled?String(now-100):'0',
      raised:settled?candidate.cap:live?'120000000':'0',usdr:'108000000',gsAgr:'20000000000'});
    assert.equal(fixture.traces.length,mode==='retry'?6:3);
    for(const {number,requests} of fixture.traces){
      for(const {method,params} of requests){
        assert.ok(['eth_chainId','eth_getBlockByNumber','eth_call','eth_getCode'].includes(method));
        if(method==='eth_getBlockByNumber')assert.ok(['finalized',number].includes(params[0]));
        if(method==='eth_call' || method==='eth_getCode')assert.equal(params[1],number);
        if(method==='eth_call')assert.equal(params[0].to,candidate.sale);
      }
    }
  }
});

test('invalid chain, stale blocks, asset or payout mismatches and RPC failure never become a status',async t=>{
  const fixture=nodeFixture(t);
  for(const mode of ['network','stale','changed','code','wrong-asset','quote','invalid-bool','not-open','duplicate','offline']){
    fixture.mode=mode;fixture.traces.length=0;
    const response=await request();
    assert.equal(response.status,503,mode);
    assert.deepEqual(await response.json(),{error:'verification_unavailable'});
    assert.equal(fixture.traces.some(x=>x.url==='https://polygon.drpc.org'),mode==='offline');
  }
});
