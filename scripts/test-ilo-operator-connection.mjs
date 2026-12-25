import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import ethers from '../public/evm/ethers.umd.min.js';

const read = path => readFile(new URL('../'+path,import.meta.url),'utf8');
const [html,operatorModule,sessionScript,artifact,gateHtml,walletModule,loginModule] = await Promise.all([
  read('dist/ilo-launch/index.html'),read('dist/ilo-launch/operator.mjs'),
  read('dist/l/ko/evm/wallet-session.js'),read('dist/ilo-launch/artifacts.json'),
  read('dist/ilo-access/index.html'),read('dist/ilo-access/wallet.mjs'),read('dist/ilo-access/login.mjs')
]);
const wallet = ethers.Wallet.createRandom();
const location = new URL('https://aegora-defi.com/ilo-launch/');

const botRpc='https://rpc.botchain.ai';
function fixture({source='injected',chain='0x2a5',address=wallet.address,reject,damaged=false,
  failWallet=[],walletError,failFetch,afterSign,signer=wallet,upstreamChain='0x2a5',failAuth,failAfterRead,login=false,
  failSessionStorage=false,siteTranslate,storage=new Map(),botStatus,botReply,botBody}={}) {
  const calls=[], nodes=new Map(), listeners=new Map(), handlers=new Map();
  const raw={
    on(name,fn){handlers.set(name,fn);},
    async request({method,params}){
      calls.push(method);
      if(afterSign && calls.includes('personal_sign') && method!=='personal_sign'){
        const result=afterSign(method,handlers);
        if(result!==undefined)return result;
      }
      if(failWallet.includes(method))throw walletError || TypeError('Failed to fetch');
      switch(method){
        case 'eth_requestAccounts': return [address];
        case 'eth_accounts': return [address];
        case 'eth_chainId': return chain;
        case 'personal_sign':
          if(reject)throw Object.assign(new Error('wallet error'),{code:reject});
          return signer.signMessage(ethers.getBytes(params[0]));
        case 'eth_getCode': return '0x';
        case 'eth_call': return ethers.toBeHex(6,32);
        default: throw Error('Unexpected request '+method);
      }
    }
  };
  for(const [,id] of (login?gateHtml:html).matchAll(/id="([^"]+)"/g))
    nodes.set(id,{setAttribute(key,val){this[key]=val;},replaceChildren(){},disabled:false,textContent:'',hidden:id==='operator-panel'});
  const window={
    addEventListener(name,fn){listeners.set(name,fn);},
    dispatchEvent(event){
      if(source==='announced' && event.type==='eip6963:requestProvider')
        listeners.get('eip6963:announceProvider')({detail:{provider:raw,info:{rdns:'pro.tokenpocket'}}});
    }
  };
  if(siteTranslate)window.AegoraSiteLanguage={translate:siteTranslate};
  if(source==='injected')window.ethereum=raw;
  if(source==='multiple')window.ethereum={providers:[{...raw,isTokenPocket:true}]};
  const context=vm.createContext({window,document:{hidden:false,getElementById:id=>nodes.get(id),querySelectorAll:()=>[],addEventListener(){}},
    Event,URL,location:{href:location.href,replace:path=>calls.push('navigate:'+path)},TextDecoder,Uint8Array,ethers,AbortSignal,AegoraChains:{bot:{rpc:botRpc}},operator:wallet.address,chainId:677n,
    setTimeout:(fn,delay)=>delay<1000?setTimeout(fn,delay):setTimeout(fn,delay).unref(),clearTimeout,
    sessionStorage:{getItem:k=>storage.get(k),setItem(k,v){if(failSessionStorage)throw Error('storage denied');storage.set(k,v);},removeItem:k=>storage.delete(k)},
    AegoraAccess:{
      async logout(){calls.push('logout');},async status(){return {address,chainId:String(BigInt(chain))};},
      async challenge(identity){calls.push('challenge');if(failAuth==='challenge')throw TypeError('Failed to fetch');if(failAuth==='challenge-unavailable')throw Error('Authentication unavailable');return {...identity,origin:location.origin,issued:Date.now(),nonce:'ab'.repeat(16)};},
      async verify(){calls.push('verify');if(failAuth==='verify')throw TypeError('Failed to fetch');if(failAuth==='verify-unavailable')throw Error('Authentication unavailable');}
    },
    async network(provider){
      assert.equal((await provider.getNetwork()).chainId,677n);
      await provider.call({to:wallet.address,data:'0x313ce567'});
    },
    async fetch(url,options){
      if(failFetch===url)throw TypeError('Failed to fetch');
      if(url==='/ilo-launch/artifacts.json')return new Response(damaged?'{}':artifact);
      assert.equal(url,botRpc);
      if(botStatus)return new Response('',{status:botStatus});
      assert.equal(options.credentials,'omit');
      assert.equal(options.redirect,'error');
      const {method,id}=JSON.parse(options.body);
      calls.push('rpc:'+method);
      if(botBody!==undefined)return new Response(botBody,{headers:{'Content-Type':'application/json'}});
      if(botReply)return Response.json(botReply);
      const results={eth_chainId:upstreamChain,eth_getCode:'0x',eth_call:ethers.toBeHex(6,32)};
      assert.ok(Object.hasOwn(results,method),'only the expected reads should reach the public RPC');
      if(method===failAfterRead)handlers.get('chainChanged')('0x38');
      return Response.json({jsonrpc:'2.0',id,result:results[method]});
    },
    localStorage:{getItem:()=>null,setItem(){}}
  });
  vm.runInContext(sessionScript,context);
  const noImports=code=>code.replace(/^import .*;$/gm,'');
  const walletApi='walletProvider,walletSession,operatorWallet,stage,connectionError,handoffKey,authorize';
  vm.runInContext('const {'+walletApi+'}=(()=>{'+noImports(walletModule).replace(/^export /gm,'')+';return {'+walletApi+'}})()',context);
  vm.runInContext(noImports(login?loginModule:operatorModule),context);
  return {calls,handlers,listeners,node:id=>nodes.get(id),connect:()=>nodes.get('connect').onclick(),
    transport:()=>vm.runInContext('operatorWallet(window.ethereum,()=>{})',context)};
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
  [{chain:'0x38'},/BOT 메인넷\(677\)에 연결돼 있지 않습니다/,false],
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

test('wrong operator wallet keeps the required address in translated recovery copy without signing',async()=>{
  const source='다른 지갑이 선택됐습니다. TokenPocket에서 운영 지갑({address})을 선택한 뒤 다시 연결해 주세요.';
  const english='A different wallet is selected. In TokenPocket, select the operator wallet ({address}), then reconnect.';
  const f=fixture({address:ethers.ZeroAddress,siteTranslate:text=>text===source?english:text});
  await f.connect();
  assert.equal(f.node('connection-status').textContent,english.replace('{address}',wallet.address));
  assert.ok(!f.calls.includes('personal_sign'));
  assert.ok(!f.calls.includes('eth_sendTransaction'));
});

test('an invalid operator proof uses translated reconnect guidance and never sends a transaction',async()=>{
  const source='서명이 만료되었거나 계정이 변경됐습니다. 다시 연결해 주세요.';
  const english='The signature has expired or the account changed. Reconnect.';
  const f=fixture({signer:ethers.Wallet.createRandom(),siteTranslate:text=>text===source?english:text});
  await f.connect();
  assert.equal(f.node('connection-status').textContent,english);
  assert.equal(f.calls.filter(method=>method==='personal_sign').length,1);
  assert.ok(!f.calls.includes('eth_sendTransaction'));
});


test('BOT reads can reach the pinned RPC when TokenPocket reports Failed to fetch after signing',async()=>{
  assert.match(html,/connect-src 'self' https:\/\/rpc\.botchain\.ai;/);
  const f=fixture({failWallet:['eth_getCode','eth_call']});
  await f.connect();
  assert.ok(f.calls.includes('rpc:eth_getCode'));
  assert.ok(f.calls.includes('rpc:eth_call'));
  assert.equal(f.calls.filter(method=>method==='personal_sign').length,1);
  assert.equal(f.node('review').disabled,false);
  assert.equal(f.node('sign').disabled,true);
});

test('connection fails closed on a changed wallet chain or an unexpected RPC chain',async()=>{
  for(const options of [{upstreamChain:'0x38'},{failAfterRead:'eth_getCode'}]){
    const f=fixture({failWallet:['eth_getCode'],...options});
    await f.connect();
    assert.equal(f.node('review').disabled,true);
    assert.equal(f.calls.includes('verify'),false);
  }
});

test('an unexpected BOT lookup chain uses translated stop guidance and never verifies',async()=>{
  const source='BOT 조회 서버의 체인 ID가 677과 다릅니다. 연결을 중단했습니다. 잠시 후 다시 시도해 주세요.';
  const english='The BOT lookup server chain ID is not 677. The connection was stopped. Try again later.';
  const f=fixture({failWallet:['eth_getCode'],upstreamChain:'0x38',siteTranslate:text=>text===source?english:text});
  await f.connect();
  assert.equal(f.node('connection-status').textContent,english);
  assert.equal(f.calls.filter(method=>method==='personal_sign').length,1);
  assert.ok(!f.calls.includes('verify'));
  assert.ok(!f.calls.includes('eth_sendTransaction'));
});

test('a BOT lookup HTTP error keeps the status in translated stop guidance',async()=>{
  const source='BOT 조회 서버가 오류를 반환했습니다 (HTTP {status}). 연결을 중단했습니다. 잠시 후 다시 시도해 주세요.';
  const english='The BOT lookup server returned an error (HTTP {status}). The connection was stopped. Try again later.';
  const f=fixture({failWallet:['eth_getCode'],botStatus:503,siteTranslate:text=>text===source?english:text});
  await f.connect();
  assert.equal(f.node('connection-status').textContent,english.replace('{status}','503'));
  assert.equal(f.calls.filter(method=>method==='personal_sign').length,1);
  assert.ok(!f.calls.includes('verify'));
  assert.ok(!f.calls.includes('eth_sendTransaction'));
});

test('a malformed BOT lookup response uses translated stop guidance and never verifies',async()=>{
  const source='BOT 조회 서버의 응답 형식을 확인할 수 없습니다. 연결을 중단했습니다. 잠시 후 다시 시도해 주세요.';
  const english='The BOT lookup server response format could not be verified. The connection was stopped. Try again later.';
  const f=fixture({failWallet:['eth_getCode'],botReply:{jsonrpc:'2.0',id:2,result:'0x2a5'},siteTranslate:text=>text===source?english:text});
  await f.connect();
  assert.equal(f.node('connection-status').textContent,english);
  assert.equal(f.calls.filter(method=>method==='personal_sign').length,1);
  assert.ok(!f.calls.includes('verify'));
  assert.ok(!f.calls.includes('eth_sendTransaction'));
});

test('a BOT lookup response without a result uses translated stop guidance and never verifies',async()=>{
  const source='BOT 조회 서버의 결과가 없습니다. 연결을 중단했습니다. 잠시 후 다시 시도해 주세요.';
  const english='The BOT lookup server returned no result. The connection was stopped. Try again later.';
  const f=fixture({failWallet:['eth_getCode'],botReply:{jsonrpc:'2.0',id:1},siteTranslate:text=>text===source?english:text});
  await f.connect();
  assert.equal(f.node('connection-status').textContent,english);
  assert.equal(f.calls.filter(method=>method==='personal_sign').length,1);
  assert.ok(!f.calls.includes('verify'));
  assert.ok(!f.calls.includes('eth_sendTransaction'));
});

test('an invalid BOT lookup JSON response uses translated stop guidance and never verifies',async()=>{
  const source='BOT 조회 서버가 올바른 JSON 응답을 반환하지 않았습니다. 연결을 중단했습니다. 잠시 후 다시 시도해 주세요.';
  const english='The BOT lookup server did not return valid JSON. The connection was stopped. Try again later.';
  const f=fixture({failWallet:['eth_getCode'],botBody:'not json',siteTranslate:text=>text===source?english:text});
  await f.connect();
  assert.equal(f.node('connection-status').textContent,english);
  assert.equal(f.calls.filter(method=>method==='personal_sign').length,1);
  assert.ok(!f.calls.includes('verify'));
  assert.ok(!f.calls.includes('eth_sendTransaction'));
});

test('a BOT lookup JSON-RPC error uses translated stop guidance and hides provider details',async()=>{
  const source='BOT 조회 서버가 JSON-RPC 오류를 반환했습니다 (코드 {code}). 연결을 중단했습니다. 잠시 후 다시 시도해 주세요.';
  const english='The BOT lookup server returned a JSON-RPC error (code {code}). The connection was stopped. Try again later.';
  const f=fixture({failWallet:['eth_getCode'],botReply:{jsonrpc:'2.0',id:1,error:{code:-32000,message:'private provider details'}},siteTranslate:text=>text===source?english:text});
  await f.connect();
  assert.equal(f.node('connection-status').textContent,english.replace('{code}','-32000'));
  assert.doesNotMatch(f.node('connection-status').textContent,/private provider details/);
  assert.equal(f.calls.filter(method=>method==='personal_sign').length,1);
  assert.ok(!f.calls.includes('verify'));
  assert.ok(!f.calls.includes('eth_sendTransaction'));
});

test('wallet identity, signatures and broadcasts are never retried on the public RPC',async()=>{
  const methods=['eth_accounts','eth_chainId','eth_requestAccounts','personal_sign','eth_sendTransaction'];
  const f=fixture({failWallet:methods});
  for(const method of methods)await assert.rejects(f.transport().request({method}),/Failed to fetch/);
  assert.deepEqual(f.calls,methods);
});

test('a contract revert is returned without replaying the read',async()=>{
  const error=Object.assign(new Error('execution reverted: Failed to fetch'),{code:3,data:'0x08c379a0'});
  const f=fixture({failWallet:['eth_call'],walletError:error});
  await assert.rejects(f.transport().request({method:'eth_call',params:[]}),e=>e===error);
  assert.deepEqual(f.calls,['eth_call']);
});

for(const [options,stage] of [
  [{failAuth:'challenge'},'서명 메시지 발급'],
  [{failWallet:['personal_sign']},'TokenPocket 메시지 서명'],
  [{failWallet:['eth_getCode'],failFetch:botRpc},'운영 지갑 서명 검증'],
  [{failAuth:'verify'},'아고라 서버의 서명 확인'],
  [{failWallet:['eth_call'],failFetch:botRpc},'BOT 메인넷 USDT 조회'],
  [{failFetch:'/ilo-launch/artifacts.json'},'배포 파일 다운로드']
]){
  test('the button identifies a network failure at '+stage,async()=>{
    const f=fixture(options);
    await f.connect();
    assert.match(f.node('connection-status').textContent,new RegExp(stage+' 단계'));
    assert.equal(f.node('review').disabled,true);
    assert.equal(f.node('sign').disabled,true);
    assert.ok(!f.calls.includes('eth_sendTransaction'));
  });
}

test('translated network recovery omits the untranslated dynamic stage and never retries signing',async()=>{
  const source='{stage} 단계에서 네트워크 응답을 받지 못했습니다. 연결 상태를 확인하고 다시 시도해 주세요.';
  const english='The network did not respond. Check your connection and try again.';
  const f=fixture({failAuth:'challenge',siteTranslate:text=>text===source?english:text});
  await f.connect();
  assert.equal(f.node('connection-status').textContent,english);
  assert.ok(!f.calls.includes('personal_sign'));
  assert.ok(!f.calls.includes('eth_sendTransaction'));
});

test('translated authentication refusal omits the untranslated dynamic stage and does not start signing',async()=>{
  const source='{stage} 단계에서 아고라 인증 서버가 요청을 승인하지 않았습니다. 운영 계정을 다시 연결해 주세요.';
  const english='The Aegora authentication server did not approve the request. Reconnect the operator account.';
  const f=fixture({failAuth:'challenge-unavailable',siteTranslate:text=>text===source?english:text});
  await f.connect();
  assert.equal(f.node('connection-status').textContent,english);
  assert.ok(!f.calls.includes('personal_sign'));
  assert.ok(!f.calls.includes('eth_sendTransaction'));
});

test('login transfers one signature to the protected panel and a wallet change locks it',async()=>{
  const storage=new Map();
  const gate=fixture({login:true,storage});
  await gate.connect();
  assert.ok(gate.calls.includes('navigate:/admin/?chain=677'));
  storage.set('aegora.ilo.operator.handoff',storage.get('aegora.admin.session'));
  assert.equal(gate.calls.filter(m=>m==='personal_sign').length,1);
  const panel=fixture({storage});
  assert.equal(panel.node('operator-panel').hidden,true);
  for(let i=0;i<100 && panel.node('operator-panel').hidden;i++)await new Promise(r=>setTimeout(r,5));
  assert.equal(panel.node('operator-panel').hidden,false);
  assert.equal(storage.has("aegora.ilo.operator.handoff"),false);assert.equal(storage.has("aegora.admin.session"),true);
  assert.ok(!panel.calls.includes('personal_sign'));
  panel.handlers.get('accountsChanged')([]);
  assert.equal(panel.node('operator-panel').hidden,true);
  await new Promise(r=>setImmediate(r));
  assert.ok(panel.calls.includes('logout'));
  assert.ok(panel.calls.includes('navigate:/ilo-access/'));
});

test('login stops after one signature when the browser cannot save its operator session',async()=>{
  const gate=fixture({login:true,failSessionStorage:true});
  await gate.connect();
  assert.match(gate.node('connection-status').textContent,/브라우저 저장소를 허용한 뒤 다시 연결/);
  assert.equal(gate.calls.filter(x=>x==='personal_sign').length,1);
  assert.equal(gate.calls.filter(x=>x==='logout').length,1);
  assert.ok(!gate.calls.some(x=>x.startsWith('navigate:') || x==='eth_sendTransaction'));
  assert.equal(gate.node('connect').disabled,false);
});

test('a different wallet stays at the login screen',async()=>{
  const gate=fixture({login:true,address:ethers.ZeroAddress});
  await gate.connect();
  assert.ok(!gate.calls.includes('verify'));
  assert.ok(!gate.calls.some(m=>m.startsWith('navigate:')));
});

test('POL admin signs on 137 only and cannot enter the BOT panel with that proof',async()=>{
  const storage=new Map();
  const gate=fixture({login:true,chain:'0x89',storage});
  gate.node('choose-pol').onclick();
  await gate.connect();
  assert.equal(gate.calls.filter(x=>x==='personal_sign').length,1);
  assert.ok(gate.calls.includes('navigate:/admin/?chain=137'));
  assert.equal(JSON.parse(storage.get('aegora.admin.session')).chainId,'137');
  assert.equal(storage.has('aegora.ilo.operator.handoff'),false);
  const panel=fixture({chain:'0x89',storage});
  await panel.connect();
  assert.equal(panel.node('operator-panel').hidden,true);
  assert.ok(!panel.calls.includes('personal_sign'));
  assert.match(panel.node('connection-status').textContent,/Polygon PoS/);
});

test('network mismatch never prompts or silently switches networks',async()=>{
  for(const [chain,choice] of [['0x89','bot'],['0x2a5','pol']]){
    const gate=fixture({login:true,chain});
    gate.node('choose-'+choice).onclick();
    await gate.connect();
    assert.match(gate.node('connection-status').textContent,/Polygon PoS/);
    for(const name of ['personal_sign','eth_sendTransaction','challenge','wallet_switchEthereumChain'])
      assert.ok(!gate.calls.includes(name));
  }
});

const polLogin=async overrides=>{
  const gate=fixture({login:true,chain:'0x89',...overrides});
  gate.node('choose-pol').onclick();
  await gate.connect();
  return gate;
};
test('POL owner signature survives failed code lookup and never uses the BOT RPC',async()=>{
  const gate=await polLogin({failWallet:['eth_getCode','eth_call']});
  assert.equal(gate.calls.filter(x=>x==='personal_sign').length,1);
  assert.equal(gate.calls.filter(x=>x==='verify').length,1);
  assert.ok(gate.calls.includes('navigate:/admin/?chain=137'));
  assert.ok(!gate.calls.some(x=>x.startsWith('rpc:') || x==='eth_getCode' || x==='eth_call' || x==='eth_sendTransaction'));
});
test('brief loss of wallet identity after POL approval rechecks the same provider, without re-signing',async()=>{
  for(const failure of ['network','empty']){
    let failed=false;
    const gate=await polLogin({afterSign(method){
      if(failed || method!=='eth_accounts')return;
      failed=true;
      if(failure==='network')throw TypeError('Failed to fetch');
      return [];
    }});
    assert.equal(failed,true);
    assert.equal(gate.calls.filter(x=>x==='personal_sign').length,1);
    assert.ok(gate.calls.includes('navigate:/admin/?chain=137'));
  }
});
test('POL rejects wrong signer, wrong wallet, changed chain and missing signature',async()=>{
  for(const options of [{signer:ethers.Wallet.createRandom()},{reject:4001},
    {afterSign:m=>m==='eth_accounts'?[ethers.ZeroAddress]:undefined},
    {afterSign:m=>m==='eth_chainId'?'0x2a5':undefined},
    {afterSign(m,handlers){if(m==='eth_accounts')handlers.chainChanged('0x2a5');}}]){
    const gate=await polLogin(options);
    assert.ok(!gate.calls.includes('verify'));
    assert.ok(!gate.calls.some(s=>s.startsWith('navigate:')));
    assert.equal(gate.calls.filter(x=>x==='personal_sign').length,1);
  }
});
test('POL wrong-signer recovery uses the selected language and remains fail closed',async()=>{
  const source='지정된 POL 운영 지갑의 계정 서명이 일치하지 않습니다.';
  const english='The account signature does not match the designated POL operator wallet.';
  const gate=await polLogin({signer:ethers.Wallet.createRandom(),siteTranslate:text=>text===source?english:text});
  assert.equal(gate.node('connection-status').textContent,english);
  assert.equal(gate.calls.filter(x=>x==='personal_sign').length,1);
  assert.ok(!gate.calls.includes('verify'));
  assert.ok(!gate.calls.includes('eth_sendTransaction'));
  assert.ok(!gate.calls.some(x=>x.startsWith('navigate:')));
});
test('POL distinguishes failure to receive a signature from identity failure after approval',async()=>{
  const sign=await polLogin({failWallet:['personal_sign']});
  assert.match(sign.node('connection-status').textContent,/서명 결과를 받지 못했습니다/);
  const check=await polLogin({afterSign(method){if(method==='eth_accounts')throw TypeError('Failed to fetch');}});
  assert.match(check.node('connection-status').textContent,/서명 후 POL 계정 확인/);
  for(const gate of [sign,check]){
    assert.equal(gate.calls.filter(x=>x==='personal_sign').length,1);
    assert.ok(!gate.calls.includes('verify'));
  }
});
