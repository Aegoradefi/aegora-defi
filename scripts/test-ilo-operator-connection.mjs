import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import ethers from '../public/evm/ethers.umd.min.js';

const read = path => readFile(new URL('../'+path,import.meta.url),'utf8');
const [html,operatorModule,sessionScript,artifact] = await Promise.all([
  read('dist/ilo-launch/index.html'),read('dist/ilo-launch/operator.mjs'),
  read('dist/l/ko/evm/wallet-session.js'),read('dist/ilo-launch/artifacts.json')
]);
const wallet = ethers.Wallet.createRandom();
const location = new URL('https://aegora-defi.com/ilo-launch/');

function fixture({source='injected',chain='0x2a5',address=wallet.address,reject,damaged=false}={}) {
  const calls=[], nodes=new Map(), listeners=new Map(), handlers=new Map();
  const raw={
    on(name,fn){handlers.set(name,fn);},
    async request({method,params}){
      calls.push(method);
      switch(method){
        case 'eth_requestAccounts': return [address];
        case 'eth_accounts': return [address];
        case 'eth_chainId': return chain;
        case 'personal_sign':
          if(reject)throw Object.assign(new Error('wallet error'),{code:reject});
          return wallet.signMessage(ethers.getBytes(params[0]));
        case 'eth_getCode': return '0x';
        case 'eth_call': return ethers.toBeHex(6,32);
        default: throw Error('Unexpected request '+method);
      }
    }
  };
  for(const [,id] of html.matchAll(/id="([^"]+)"/g))
    nodes.set(id,{replaceChildren(){},disabled:false,textContent:'',hidden:false});
  const window={
    addEventListener(name,fn){listeners.set(name,fn);},
    dispatchEvent(event){
      if(source==='announced' && event.type==='eip6963:requestProvider')
        listeners.get('eip6963:announceProvider')({detail:{provider:raw,info:{rdns:'pro.tokenpocket'}}});
    }
  };
  if(source==='injected')window.ethereum=raw;
  if(source==='multiple')window.ethereum={providers:[{...raw,isTokenPocket:true}]};
  const context=vm.createContext({window,document:{getElementById:id=>nodes.get(id),querySelectorAll:()=>[]},
    Event,URL,location,TextDecoder,Uint8Array,ethers,operator:wallet.address,chainId:677n,
    setTimeout:(fn,delay)=>setTimeout(fn,delay).unref(),clearTimeout,
    AegoraAccess:{
      async challenge(identity){calls.push('challenge');return {...identity,origin:location.origin,issued:Date.now(),nonce:'ab'.repeat(16)};},
      async verify(){calls.push('verify');}
    },
    async network(provider){
      assert.equal((await provider.getNetwork()).chainId,677n);
      await provider.call({to:wallet.address,data:'0x313ce567'});
    },
    async fetch(){return new Response(damaged?'{}':artifact);},
    localStorage:{getItem:()=>null,setItem(){}}
  });
  vm.runInContext(sessionScript,context);
  vm.runInContext(operatorModule.slice(operatorModule.indexOf('\n')+1),context);
  return {calls,handlers,node:id=>nodes.get(id),connect:()=>nodes.get('connect').onclick()};
}

test('operator page puts connection feedback beside its button and offers a direct TokenPocket link',async()=>{
  assert.match(html,/<button id="connect"[^>]*disabled/);
  assert.match(html,/id="connect"[^<]*<\/button><\/div>\s*<p id="connection-status" role="status"/);
  const url=html.match(/href="(tpdapp:[^"]+)"/)[1];
  assert.equal(JSON.parse(new URL(url).searchParams.get('params')).url,location.href);
  const f=fixture({source:'none'});
  await f.connect();
  assert.match(f.node('connection-status').textContent,/지갑을 찾지 못했습니다/);
  assert.equal(f.node('wallet-help').hidden,false);
  assert.equal(f.node('review').disabled,true);
});

for(const source of ['injected','announced','multiple']){
  test('operator connects using '+source+' provider before contract reads',async()=>{
    const f=fixture({source});
    const pending=f.connect();
    assert.deepEqual(f.calls,['eth_requestAccounts']);
    assert.match(f.node('connection-status').textContent,/연결을 승인/);
    assert.equal(f.node('connect').disabled,true);
    await pending;
    assert.match(f.node('connection-status').textContent,/연결됐습니다/);
    assert.equal(f.node('wallet').textContent,wallet.address);
    assert.ok(f.calls.indexOf('personal_sign')>f.calls.indexOf('challenge'));
    assert.ok(f.calls.indexOf('eth_call')>f.calls.indexOf('verify'));
    assert.equal(f.node('review').disabled,false);
    assert.equal(f.node('sign').disabled,true);
    assert.equal(f.calls.includes('eth_sendTransaction'),false);
    f.handlers.get('accountsChanged')([]);
    assert.equal(f.node('review-link').hidden,true);
    assert.equal(f.node('review').disabled,true);
  });
}

for(const [options,feedback,signature] of [
  [{chain:'0x38'},/현재 체인 ID는 56.*677/,false],
  [{address:ethers.ZeroAddress},/다른 지갑/,false],
  [{reject:4001},/취소/,true],
  [{reject:-32002},/처리 중/,true],
  [{damaged:true},/배포 코드의 버전/,true]
]){
  test('connection failure is visible beside the button '+JSON.stringify(options),async()=>{
    const f=fixture(options);
    await f.connect();
    assert.match(f.node('connection-status').textContent,feedback);
    assert.equal(f.node('connect').disabled,false);
    assert.equal(f.node('review').disabled,true);
    assert.equal(f.node('sign').disabled,true);
    assert.equal(f.calls.includes('personal_sign'),signature);
    assert.equal(f.calls.includes('eth_sendTransaction'),false);
  });
}
