import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import test from 'node:test';
import vm from 'node:vm';

const ethers = createRequire(import.meta.url)('../dist/evm/ethers.umd.min.js');
const source = await readFile(new URL('../dist/l/ko/tokenpocket.js',import.meta.url),'utf8');
const helper=await readFile(new URL('../dist/l/ko/evm/wallet-session.js',import.meta.url),'utf8');
const signers=[ethers.Wallet.createRandom(),ethers.Wallet.createRandom()];
const [first,second]=signers.map(key=>key.address);
const token='0x'+'3'.repeat(40);
const savedKey='aegora.tokenpocket.signed.v1';
const valid1271=new ethers.Interface(['function isValidSignature(bytes32,bytes) view returns(bytes4)']);
const settle = () => new Promise(resolve => setImmediate(resolve));

function fixture({mobile=false,storage=new Map(),injected=true,access,startingAddress=first,origin='https://aegora-defi.com',offset=0}={}) {
  const calls=[], elements=new Map(), rpc=new EventEmitter(), events=new EventTarget(), document=new EventTarget();
  function element(key) {
    if (!elements.has(key)) elements.set(key,{textContent:'',setAttribute(){},querySelector:element,showModal(){this.open=true;}});
    return elements.get(key);
  }
  const state={address:startingAddress,chain:'0x2a5',balance:12_345_678n,reject:false};
  rpc.request=async ({method,params})=>{
    calls.push(method);
    switch(method) {
      case 'eth_requestAccounts':
        if (state.reject) throw state.reject===true?Object.assign(new Error('cancelled'),{code:4001}):state.reject;
        return [state.address];
      case 'eth_accounts': {
        const accounts=state.address?[state.address]:[];
        state.onAccounts?.();
        return accounts;
      }
      case 'eth_chainId': return state.chain;
      case 'wallet_switchEthereumChain':
        if(state.cancelSwitch)throw Object.assign(Error('declined'),{code:4001});
        if(state.unknownChain)throw Object.assign(Error('unknown chain'),{code:4902});
        state.chain=params[0].chainId;
        if(!state.silentSwitch)rpc.emit('chainChanged',state.chain);
        return null;
      case 'wallet_addEthereumChain':
        assert.equal(params[0].chainId,'0x89');state.unknownChain=false;return null;
      case 'eth_getCode': return state.code || '0x';
      case 'personal_sign': {
        const [data,address]=params;
        assert.equal(address,state.address);
        state.lastMessage=ethers.toUtf8String(data);
        if (state.rejectSignature)throw state.rejectSignature===true?Object.assign(Error('declined'),{code:4001}):state.rejectSignature;
        const signer=state.wrongSigner?signers[1]:signers.find(s=>s.address===address);
        return state.pendingSignature || (signer?signer.signMessage(ethers.getBytes(data)):'0x1234');
      }
      case 'eth_signTypedData_v4':
        state.referralPayload=JSON.parse(params[1]);
        assert.equal(params[0],first.toLowerCase());
        if(state.rejectReferral)throw Object.assign(Error('declined'),{code:4001});
        return state.pendingReferral || '0x1234'; // Mock response, never an actual referral signature.
      case 'eth_sendTransaction':
        state.sent=params[0];
        if(state.rejectTransaction)throw Object.assign(Error('declined'),{code:4001});
        return '0x'+'a'.repeat(64);
      case 'eth_call':
        if(params[0].to!==token){
          if(!state.contractApproved)return '0x';
          assert.deepEqual([...valid1271.decodeFunctionData('isValidSignature',params[0].data)],
            [ethers.hashMessage(state.lastMessage),'0x1234']);
          return valid1271.encodeFunctionResult('isValidSignature',['0x1626ba7e']);
        }
        assert.equal(params[0].to,token);
        assert.equal(params[0].data,'0x70a08231'+state.address.toLowerCase().slice(2).padStart(64,'0'));
        assert.equal(params[1],'latest');
        return state.pendingBalance || ethers.toBeHex(state.balance,32);
      default: assert.fail('Unexpected method '+method);
    }
  };
  document.createElement=()=>element('dialog');
  document.body={append(){}};
  document.querySelectorAll=selector=>[element(selector)];
  const location={href:origin+'/fr/ilo/?src=app#terms'};
  const clock={now:Date.now()+offset};
  class Clock extends Date { static now(){return clock.now;} }
  const context={window:events,Event,URL,document,location,ethers,crypto:globalThis.crypto,Uint8Array,Date:Clock,
    clearTimeout,setTimeout:(fn,ms)=>setTimeout(fn,ms).unref(),navigator:{userAgent:mobile?'Android':'desktop'},
    AegoraChains:{bnb:{id:56n},polygon:{id:137n,name:'Polygon PoS',gas:'POL',rpc:'https://example.org',explorer:'https://example.org'},bot:{id:677n,assets:[{address:token,decimals:6}]}},
    sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}};
  events.AegoraAccess=access;
  events.ethereum={request(){assert.fail('Unrelated extension was selected');}};
  if (injected) events.addEventListener('eip6963:requestProvider',()=>{
    events.dispatchEvent(Object.assign(new Event('eip6963:announceProvider'),{detail:{info:{rdns:'pro.tokenpocket'},provider:rpc}}));
  });
  vm.createContext(context);vm.runInContext(helper,context);vm.runInContext(source,context);
  function click() {
    const event=new Event('click');
    Object.defineProperty(event,'target',{value:{closest:()=>element('button')}});
    document.dispatchEvent(event);
    return settle();
  }
  return {context,clock,calls,rpc,state,announce:()=>events.dispatchEvent(Object.assign(new Event('eip6963:announceProvider'),{detail:{info:{rdns:'pro.tokenpocket'},provider:rpc}})),account:events.AegoraAccount,element,storage,location,click};
}

test('BNB and Polygon keep the selected chain when authenticating the same wallet',async()=>{
  const t=fixture();
  for (const [chain,name] of [[56n,'BNB Smart Chain'],[137n,'Polygon PoS']]) {
    t.state.chain=ethers.toQuantity(chain);
    t.rpc.emit('chainChanged',t.state.chain);
    assert.equal(t.account.address,null);
    await t.click();
    assert.equal(t.account.address,first);
    assert.equal(t.account.chainId,chain);
    assert.equal(t.element('[data-tp-network]').textContent,name);
    assert.ok(t.state.lastMessage.includes('\nChain ID: '+chain+'\n'));
  }
  assert.equal(t.calls.filter(method=>method==='personal_sign').length,2);
  assert.ok(!t.calls.includes('eth_sendTransaction'));
});

test('connection requires a fresh domain-, account- and chain-bound signature before reading the balance',async()=>{
  const t=fixture();
  assert.deepEqual(t.calls,[]);
  await t.click();
  assert.equal(t.account.address,first);
  assert.equal(t.element('[data-tp-balance]').textContent,'12.345678');
  assert.match(t.state.lastMessage,/^aegora-defi\.com wants you to sign in/);
  assert.ok(t.state.lastMessage.includes(first));
  assert.match(t.state.lastMessage,/URI: https:\/\/aegora-defi\.com\nVersion: 1\nChain ID: 677\nNonce: [a-f0-9]{32}\nIssued At: [^\n]+\nExpiration Time: /);
  assert.equal(t.calls.filter(x=>x==='personal_sign').length,1);
  assert.ok(t.calls.indexOf('personal_sign') < t.calls.indexOf('eth_call'));
  assert.ok(!t.calls.includes('eth_sendTransaction'));
  const tx={from:first,to:token,data:'0x1234',value:'0x0'};
  const verified=t.account.provider;
  await verified.request({method:'eth_sendTransaction',params:[tx]});
  assert.equal(t.state.sent.chainId,'0x2a5');
  await assert.rejects(verified.request({method:'eth_sendTransaction',params:[{...tx,from:second}]}));
  await assert.rejects(verified.request({method:'eth_sendTransaction',params:[{...tx,chainId:'0x1'}]}));
  t.state.rejectTransaction=true;
  await assert.rejects(verified.request({method:'eth_sendTransaction',params:[tx]}),{code:4001});
  t.state.address=second;t.rpc.emit('accountsChanged',[second]);
  assert.equal(t.account.address,null);
  await assert.rejects(verified.request({method:'eth_sendTransaction',params:[tx]}));
  assert.equal(t.calls.filter(x=>x==='eth_sendTransaction').length,2);
  const prior=t.state.lastMessage;
  await t.click();assert.equal(t.account.address,second);
  assert.notEqual(prior.match(/Nonce: (.+)/)[1],t.state.lastMessage.match(/Nonce: (.+)/)[1]);
  t.state.chain='0x1';t.rpc.emit('chainChanged','0x1');
  assert.equal(t.account.address,null);
  await t.click();assert.equal(t.account.chainId,1n);assert.match(t.element('[data-tp-status]').textContent,/BOT/);
  t.rpc.emit('disconnect');assert.equal(t.storage.size,0);
});
test('restoration verifies the proof and rejects unsigned, altered, expired and foreign-origin sessions',async()=>{
  const t=fixture();await t.click();const restored=fixture({storage:new Map(t.storage)});await settle();
  assert.equal(restored.account.address,first);
  assert.ok(!restored.calls.includes('eth_requestAccounts') && !restored.calls.includes('personal_sign'));
  const proof=JSON.parse(t.storage.get(savedKey));
  for(const opt of [
    {storage:new Map([['aegora.tokenpocket.connected','1']])},
    {storage:new Map([[savedKey,JSON.stringify({...proof,nonce:'0'.repeat(32)})]])},
    {storage:new Map(t.storage),offset:31*60*1000},
    {storage:new Map(t.storage),origin:'https://another.example'}]){
    const invalid=fixture(opt);await settle();assert.equal(invalid.account.address,null);
    assert.ok(!invalid.calls.includes('personal_sign'));
  }
  const transport=t.account.provider;t.clock.now=proof.issued+30*60*1000;
  await assert.rejects(transport.request({method:'eth_sendTransaction',params:[{from:first,to:token}]}));
  assert.equal(t.account.address,null);assert.ok(!t.calls.includes('eth_sendTransaction'));
});
test('rejection, a wrong signer, or changing accounts during a signature never connects',async()=>{
  for(const flag of ['reject','rejectSignature','wrongSigner']){
    const t=fixture();t.state[flag]=true;await t.click();
    assert.equal(t.account.address,null);assert.equal(t.account.provider,null);
    assert.equal(t.storage.size,0);assert.ok(!t.calls.includes('eth_sendTransaction'));
    t.state[flag]=false;await t.click();assert.equal(t.account.address,first);
  }
  const t=fixture();let finish;t.state.pendingSignature=new Promise(r=>{finish=r;});await t.click();
  assert.equal(t.account.address,null);
  const sig=await signers[0].signMessage(t.state.lastMessage);
  t.state.address=second;t.rpc.emit('accountsChanged',[second]);finish(sig);await settle();
  assert.equal(t.account.address,null);assert.equal(t.storage.size,0);
});
test('contract accounts must return the ERC-1271 magic value, including before a transaction',async()=>{
  const t=fixture();t.state.address=ethers.getAddress('0x'+'4'.repeat(40));t.state.code='0x6000';t.state.contractApproved=true;
  await t.click();assert.equal(t.account.address,t.state.address);
  t.state.contractApproved=false;
  await assert.rejects(t.account.provider.request({method:'eth_sendTransaction',params:[{from:t.state.address,to:token}]}));
  assert.equal(t.account.address,null);assert.ok(!t.calls.includes('eth_sendTransaction'));
});
test('mobile without TokenPocket opens the same route; desktop provides installation help',async()=>{
  const m=fixture({mobile:true,injected:false});await m.click();
  const link=new URL(m.location.href);
  assert.equal(link.protocol,'tpdapp:');
  assert.equal(JSON.parse(link.searchParams.get('params')).url,'https://aegora-defi.com/fr/ilo/?src=app#terms');
  const d=fixture({injected:false});await d.click();
  assert.equal(d.location.href,'https://aegora-defi.com/fr/ilo/?src=app#terms');
  assert.equal(d.element('[data-tp-install]').hidden,false);
  assert.equal(d.account.address,null);
});

test('mobile membership keeps the selected chain and invite on the handoff to TokenPocket',async()=>{
  for(const id of [677n,137n]){
    const m=fixture({mobile:true,injected:false});
    m.location.href='https://aegora-defi.com/membership/?ref=example&sig=signed&chain=137&next=%2Fdashboard%2F';
    await m.account.switchNetwork(id);
    const link=new URL(m.location.href);
    assert.equal(link.protocol,'tpdapp:');
    const target=new URL(JSON.parse(link.searchParams.get('params')).url);
    assert.equal(target.pathname,'/membership/');
    assert.deepEqual(target.searchParams.getAll('chain'),[String(id)]);
    assert.equal(target.searchParams.get('ref'),'example');
    assert.equal(target.searchParams.get('sig'),'signed');
    assert.equal(target.searchParams.get('next'),'/dashboard/');
  }
});

test('network switches authenticate the real chain from a disconnected or existing wallet',async()=>{
  const t=fixture();
  await t.account.switchNetwork(56n);
  assert.equal(t.account.chainId,56n);
  t.state.cancelSwitch=true;
  await assert.rejects(t.account.switchNetwork(137n),{code:4001});
  assert.equal(t.account.chainId,56n);
  Object.assign(t.state,{cancelSwitch:false,unknownChain:true,silentSwitch:true});
  await t.account.switchNetwork(137n);
  assert.equal(t.account.chainId,137n);
  assert.ok(t.calls.includes('wallet_addEthereumChain'));
  await t.account.switchNetwork(677n);
  assert.equal(t.account.chainId,677n);
  assert.equal(t.calls.filter(m=>m==='personal_sign').length,3);
  assert.ok(!t.calls.includes('eth_sendTransaction'));
});


test('member navigation waits for a late TokenPocket provider and reuses the verified signature',async()=>{
  const t=fixture();await t.click();
  let unlocks=0,logouts=0;
  const access={protectedPage:true,memberPage:true,ready(){unlocks++;},lock(){logouts++;}};
  const next=fixture({storage:new Map(t.storage),injected:false,access});
  await new Promise(resolve=>setTimeout(resolve,1900));
  assert.equal(logouts,0);assert.equal(unlocks,0);
  next.announce();await settle();
  assert.equal(unlocks,1);assert.equal(next.account.address,first);
  assert.ok(!next.calls.includes('personal_sign'));
});

test('an empty wallet during member startup can recover, while a different wallet stays locked',async()=>{
  const t=fixture();await t.click();
  let unlocks=0,logouts=0;
  const access={protectedPage:true,memberPage:true,ready(){unlocks++;},lock(){logouts++;}};
  const cold=fixture({storage:new Map(t.storage),startingAddress:null,access});
  await settle();
  assert.ok(cold.storage.has(savedKey));
  assert.equal(unlocks,0);assert.equal(logouts,0);
  cold.state.address=first;
  await new Promise(resolve=>setTimeout(resolve,380));
  assert.equal(cold.account.address,first);assert.equal(unlocks,1);
  const changed=fixture({storage:new Map(t.storage),startingAddress:second,access});
  await settle();
  assert.equal(changed.account.address,null);assert.equal(changed.storage.has(savedKey),false);
  assert.equal(logouts,1);assert.equal(unlocks,1);
});

test('membership can reauthenticate a restored wallet after the server session changes',async t=>{
  const member=await readFile(new URL('../dist/membership/member.mjs',import.meta.url),'utf8');
  for(const failure of ['expired','different account','old response']){
    await t.test(failure,async()=>{
      const session=fixture();await session.click();
      const wallet=fixture({mobile:true,storage:new Map(session.storage)});
      await settle();
      assert.equal(wallet.account.address,first);
      const {context,element}=wallet;
      context.location.origin=new URL(context.location.href).origin;
      context.location.href=context.location.origin+'/membership/?next='+encodeURIComponent('/ko/ilo/?asset=pol-usdc#terms');
      context.document.getElementById=element;
      element('gas-networks').querySelectorAll=()=>[];
      let reply;
      Object.assign(context,{AbortSignal,refreshGas:async()=>null,setGasInvite(){},
        fetch:async path=>{
          assert.equal(path,'/api/referrals/status');
          return new Promise(resolve=>{reply=resolve;});
        }
      });
      vm.runInContext(member.replace(/^import [^;]+;/,''),context);
      const oldReply=reply;
      if(failure==='old response'){
        context.window.dispatchEvent(new Event('aegora:account'));
        reply(Response.json({address:first,joined:true}));
        await settle();
      }
      oldReply(failure==='different account' ? Response.json({address:second,joined:true}) : Response.json(null,{status:401}));
      await settle();
      assert.ok(!wallet.calls.includes('personal_sign'));
      if(failure==='old response'){
        assert.equal(wallet.account.address,first);
        assert.equal(element('enter').hidden,false);
        return;
      }
      assert.equal(wallet.account.address,null);
      assert.equal(wallet.storage.has(savedKey),false);
      assert.equal(element('enter').hidden,true);
      assert.match(element('notice').textContent,/다시 연결/);
      await wallet.click();
      reply(Response.json({address:first,joined:true}));
      await settle();
      assert.equal(wallet.account.address,first);
      assert.equal(wallet.calls.filter(method=>method==='personal_sign').length,1);
      assert.equal(element('enter').hidden,false);
      assert.equal(element('enter').href,context.location.origin+'/ko/ilo/?asset=pol-usdc#terms');
    });
  }
});

test('POL waits for the selected account, signs once and reads only native Polygon USDC',async()=>{
  const t=fixture({mobile:true});
  t.state.chain='0x89';
  const usdc='0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359';
  t.context.AegoraChains.polygon.assets=[{symbol:'USDT',address:token},{symbol:'USDC',address:usdc,decimals:6}];
  let reads=0, balances=0;
  const request=t.rpc.request;
  t.rpc.request=async req=>{
    if(req.method==='eth_accounts' && reads++===0)return [];
    if(req.method==='eth_call'){
      assert.equal(req.params[0].to,usdc);
      balances++;
      return ethers.toBeHex(1250000n,32);
    }
    return request(req);
  };
  const attempt=t.account.switchNetwork(137n);
  await t.account.switchNetwork(137n);
  await new Promise(r=>setTimeout(r,230));
  await attempt;
  assert.equal(t.account.address,first);
  assert.equal(t.account.chainId,137n);
  assert.equal(t.calls.filter(m=>m==='personal_sign').length,1);
  assert.equal(balances,1);
  assert.equal(t.element('[data-polygon-usdc]').textContent,'1.25');
  assert.equal(t.element('[data-tp-balance]').textContent,'—');
  assert.ok(!t.calls.includes('eth_sendTransaction'));
});

test('a wallet that changes chain during POL connection cannot sign a BOT challenge',async()=>{
  const t=fixture({mobile:true});
  t.state.chain='0x89';
  const request=t.rpc.request;
  t.rpc.request=async req=>{
    if(req.method==='eth_requestAccounts')t.state.chain='0x2a5';
    return request(req);
  };
  const keepAlive=setTimeout(()=>{},3500);
  try { await t.account.switchNetwork(137n); }
  finally { clearTimeout(keepAlive); }
  assert.equal(t.account.address,null);
  assert.ok(!t.calls.includes('personal_sign'));
  assert.match(t.element('[data-tp-status]').textContent,/계정과 네트워크/);
});

test('member restoration retries an empty accountsChanged event without accepting the interrupted read',async()=>{
  const signed=fixture();await signed.click();
  let opens=0, logouts=0;
  const access={protectedPage:true,memberPage:true,ready(){opens++;},lock(){logouts++;}};
  const t=fixture({mobile:true,storage:new Map(signed.storage),access,injected:false});
  t.announce();
  t.rpc.emit('accountsChanged',[]);
  await settle();
  assert.equal(t.account.provider,null);
  assert.equal(opens,0);
  assert.equal(logouts,0);
  assert.ok(t.storage.has(savedKey));
  t.announce();await settle();
  assert.equal(t.account.address,first);
  assert.equal(opens,1);
  assert.ok(!t.calls.includes('personal_sign'));
  // Explicit revocation after a completed check is still a logout.
  t.rpc.emit('accountsChanged',[]);
  assert.equal(t.account.provider,null);
  assert.equal(logouts,1);
  assert.equal(t.storage.size,0);
});

test('an empty passive member check suspends access until the same wallet verifies again',async()=>{
  const signed=fixture();await signed.click();
  let opens=0, logouts=0;
  const access={protectedPage:true,memberPage:true,ready(){opens++;},lock(){logouts++;}};
  const t=fixture({mobile:true,storage:new Map(signed.storage),access});
  await settle();
  assert.equal(opens,1);
  t.state.address=null;
  await assert.rejects(t.account.resumeAccess(),{code:'WALLET_NOT_READY'});
  assert.equal(t.account.provider,null);
  assert.equal(logouts,0);
  assert.ok(t.storage.has(savedKey));
  await assert.rejects(t.account.resumeAccess());
  assert.equal(opens,1);
  t.state.address=first;
  await t.account.resumeAccess();
  assert.equal(opens,2);
  assert.equal(t.account.address,first);
  assert.ok(!t.calls.includes('personal_sign'));
  t.state.address=second;
  await assert.rejects(t.account.resumeAccess());
  assert.equal(logouts,1);
  assert.equal(t.storage.size,0);
});

test('a transaction never uses the temporary member recovery path',async()=>{
  const signed=fixture();await signed.click();
  let logouts=0;
  const access={protectedPage:true,memberPage:true,ready(){},lock(){logouts++;}};
  const t=fixture({storage:new Map(signed.storage),access});
  await settle();
  t.state.address=null;
  await assert.rejects(t.account.provider.request({method:'eth_sendTransaction',params:[{from:first,to:token}]}));
  assert.equal(t.storage.size,0);
  assert.equal(logouts,1);
  assert.ok(!t.calls.includes('eth_sendTransaction'));
});

test('a member without a saved proof can explicitly reconnect in place',async()=>{
  let checks=0, opens=0;
  const access={memberPage:true,protectedPage:true,async verify(p){checks++;assert.equal(p.address,first);},
    ready(){opens++;},lock(){assert.fail('unexpected logout');}};
  const t=fixture({mobile:true,access});
  await settle();
  assert.equal(opens,0);
  assert.equal(t.calls.length,0);
  const event=new Event('click',{cancelable:true});
  Object.defineProperty(event,'target',{value:{closest:selector=>selector==='#member-connection a'}});
  t.context.document.dispatchEvent(event);
  await settle();
  assert.equal(event.defaultPrevented,true);
  assert.equal(checks,1);
  assert.equal(opens,1);
  assert.equal(t.calls.filter(method=>method==='personal_sign').length,1);
  assert.ok(!t.calls.includes('eth_sendTransaction'));
});

test('an interrupted restore still rejects another chain and a tampered proof',async()=>{
  const signed=fixture();await signed.click();
  for(const change of ['chain','signature']){
    let logouts=0;
    const storage=new Map(signed.storage);
    if(change==='signature'){
      const p=JSON.parse(storage.get(savedKey));
      storage.set(savedKey,JSON.stringify({...p,signature:'0x1234'}));
    }
    const access={protectedPage:true,memberPage:true,ready(){assert.fail('unexpected unlock');},lock(){logouts++;}};
    const t=fixture({storage,access,injected:false});
    t.announce();t.rpc.emit('accountsChanged',[]);await settle();
    if(change==='chain')t.state.chain='0x89';
    t.announce();await settle();
    assert.equal(t.account.provider,null);
    assert.equal(logouts,1);
    assert.equal(t.storage.size,0);
  }
});

test('an empty wallet event while the server rechecks the member waits for a fresh proof check',async()=>{
  const signed=fixture();await signed.click();
  let opens=0,logouts=0;
  const access={memberPage:true,protectedPage:true,ready(){opens++;},lock(){logouts++;}};
  const t=fixture({storage:new Map(signed.storage),access});
  await settle();
  access.waitingForServer=true;
  t.rpc.emit('accountsChanged',[]);
  assert.equal(t.account.provider,null);
  assert.ok(t.storage.has(savedKey));
  assert.equal(logouts,0);
  assert.equal(opens,1);
  access.waitingForServer=false;
  await t.account.resumeAccess();
  assert.equal(t.account.address,first);
  assert.equal(opens,2);
  assert.ok(!t.calls.includes('personal_sign'));
});

function polFixture({challengeError,verifyError,recovery,unavailable=false}={}){
  const auth=[];
  let record;
  const access={
    async challenge(identity){
      auth.push('challenge');
      if(challengeError && auth.length===1)throw challengeError;
      return {...identity,origin:'https://aegora-defi.com',issued:Date.now(),nonce:'b'.repeat(32)};
    },
    async verify(proof){
      auth.push('verify');
      record={address:proof.address,chainId:proof.chainId,expiry:proof.issued+1800000};
      if(verifyError)throw verifyError;
      return record;
    },
    async status(){auth.push('status');return {...record,...recovery};},
    ready(){auth.push('ready');},lock(){}
  };
  const t=fixture({mobile:true,access});
  t.state.chain='0x89';
  const request=t.rpc.request;
  t.rpc.request=async input=>{
    if(input.method==='eth_getCode' && unavailable)throw TypeError('Failed to fetch');
    return request(input);
  };
  return {...t,auth};
}

test('mobile authentication reports nested wallet cancellation and pending requests without unlocking or replaying',async()=>{
  const cancelled='연결 요청을 취소했습니다.';
  const waiting='TokenPocket의 대기 요청을 확인한 뒤 다시 연결해 주세요.';
  const generic='연결 서명을 확인하지 못했습니다. 다시 연결해 주세요.';
  const cases=[
    ['rejectSignature',{code:'UNKNOWN_ERROR',error:{code:4001}},cancelled],
    ['rejectSignature',{code:'UNKNOWN_ERROR',info:{error:{code:'4001'}}},cancelled],
    ['rejectSignature',{data:{originalError:{code:'ACTION_REJECTED'}}},cancelled],
    ['reject',{code:'UNKNOWN_ERROR',error:{code:4001}},cancelled],
    ['rejectSignature',{code:'UNKNOWN_ERROR',data:{originalError:{code:-32002}}},waiting],
    ['reject',{info:{error:{code:'-32002'}}},waiting],
    ['rejectSignature',{code:'WALLET_TIMEOUT',error:{code:4001}},waiting],
    ['rejectSignature',{code:'UNKNOWN_ERROR',error:{code:-32603}},generic],
    ['rejectSignature',{code:4001},cancelled]
  ];
  for(const chain of [677n,137n]){
    for(const [flag,error,expected] of cases){
      const t=polFixture();
      t.state.chain=ethers.toQuantity(chain);
      t.state[flag]=Object.assign(Error('provider error'),error);
      await t.account.connect(chain);
      assert.equal(t.element('[data-tp-status]').textContent,expected,chain+' '+JSON.stringify(error));
      assert.equal(t.account.address,null);
      assert.equal(t.account.provider,null);
      assert.equal(t.storage.size,0);
      assert.equal(t.element('[data-tp-connect]').disabled,false);
      assert.equal(t.calls.filter(method=>method==='eth_requestAccounts').length,1);
      assert.equal(t.calls.filter(method=>method==='personal_sign').length,flag==='rejectSignature'?1:0);
      assert.deepEqual(t.auth,flag==='rejectSignature'?['challenge']:[]);
      assert.ok(!t.calls.includes('eth_sendTransaction'));
      // Retrying always requires a fresh, explicit user action.
      t.state[flag]=false;
      await t.account.connect(chain);
      assert.equal(t.account.address,first);
      assert.equal(t.account.chainId,chain);
      assert.equal(t.calls.filter(method=>method==='eth_requestAccounts').length,2);
      assert.equal(t.calls.filter(method=>method==='personal_sign').length,flag==='rejectSignature'?2:1);
      assert.deepEqual(t.auth,flag==='rejectSignature'?['challenge','challenge','verify','ready']:['challenge','verify','ready']);
      assert.ok(!t.calls.includes('eth_sendTransaction'));
    }
  }
});

test('a nested wallet cancellation during POL identity check is not a transient read to retry',async()=>{
  const t=polFixture();
  const request=t.rpc.request;
  let rejectedReads=0;
  t.rpc.request=async input=>{
    if(t.state.lastMessage && input.method==='eth_accounts'){
      rejectedReads++;
      throw Object.assign(TypeError('provider error'),{code:'UNKNOWN_ERROR',info:{error:{code:4001}}});
    }
    return request(input);
  };
  const keepAlive=setTimeout(()=>{},3000);
  try {await t.account.connect(137n);}finally{clearTimeout(keepAlive);}
  assert.equal(rejectedReads,1);
  assert.equal(t.element('[data-tp-status]').textContent,'연결 요청을 취소했습니다.');
  assert.equal(t.account.provider,null);
  assert.equal(t.storage.size,0);
  assert.deepEqual(t.auth,['challenge']);
  assert.equal(t.calls.filter(method=>method==='personal_sign').length,1);
  assert.ok(!t.calls.includes('eth_sendTransaction'));
});

test('POL owner signatures survive unavailable code reads and dashboard restoration',async()=>{
  const t=polFixture({unavailable:true});
  await t.account.connect(137n);
  assert.equal(t.account.address,first);
  assert.deepEqual(t.auth,['challenge','verify','ready']);
  assert.equal(t.calls.filter(m=>m==='personal_sign').length,1);
  assert.ok(!t.calls.includes('eth_sendTransaction'));
  const restored=fixture({mobile:true,injected:false,storage:new Map(t.storage)});
  restored.state.chain='0x89';
  restored.announce();await settle();
  assert.equal(restored.account.address,first);
  assert.ok(!restored.calls.includes('personal_sign'));
  assert.ok(!restored.calls.includes('eth_getCode'));
});

test('a brief POL account read failure after signing retries only identity reads',async()=>{
  for(const gap of ['empty','offline','different']){
    const t=polFixture();
    let once=true;
    const request=t.rpc.request;
    t.rpc.request=async input=>{
      if(once && t.state.lastMessage && input.method==='eth_accounts'){
        once=false;
        if(gap==='offline')throw TypeError('Failed to fetch');
        return gap==='empty'?[]:[second];
      }
      return request(input);
    };
    const keepAlive=setTimeout(()=>{},3000);
    try{await t.account.connect(137n);}finally{clearTimeout(keepAlive);}
    assert.equal(t.account.address,gap==='different'?null:first);
    assert.equal(t.calls.filter(m=>m==='personal_sign').length,1);
    assert.equal(t.auth.includes('verify'),gap!=='different');
  }
});

test('POL contract wallets still require ERC-1271 approval and a failed read cannot admit a wrong signer',async()=>{
  const t=polFixture();
  t.state.address='0x'+'4'.repeat(40);t.state.code='0x6000';
  await t.account.connect(137n);
  assert.equal(t.account.address,null);
  assert.deepEqual(t.auth,['challenge']);
  t.state.contractApproved=true;
  await t.account.connect(137n);
  assert.equal(t.account.address,t.state.address);
  t.state.contractApproved=false;
  await assert.rejects(t.account.provider.request({method:'eth_sendTransaction',params:[{from:t.state.address}]}));
  assert.ok(!t.calls.includes('eth_sendTransaction'));
  const wrong=polFixture({unavailable:true});
  wrong.state.wrongSigner=true;
  await wrong.account.connect(137n);
  assert.equal(wrong.account.provider,null);
  assert.deepEqual(wrong.auth,['challenge']);
  assert.match(wrong.element('[data-tp-status]').textContent,/TokenPocket/);
});

test('a transient POL challenge failure retries once before the single signature',async()=>{
  const t=polFixture({challengeError:TypeError('Failed to fetch')});
  await t.account.connect(137n);
  assert.deepEqual(t.auth,['challenge','challenge','verify','ready']);
  assert.equal(t.calls.filter(m=>m==='personal_sign').length,1);
});

test('lost POL verification response recovers only the matching session and never resubmits a signature',async()=>{
  for(const recovery of [null,{address:second},{chainId:'677'},{expiry:Date.now()+80000}]){
    const t=polFixture({verifyError:TypeError('Failed to fetch'),recovery});
    await t.account.connect(137n);
    assert.equal(t.account.address,recovery?null:first);
    assert.deepEqual(t.auth,['challenge','verify','status',...recovery?[]:['ready']]);
    assert.equal(t.calls.filter(m=>m==='personal_sign').length,1);
    assert.ok(!t.calls.includes('eth_sendTransaction'));
  }
});

test('explicit authentication refusal cannot fall back to a previous session',async()=>{
  for(const status of [401,403]){
    for(const wrapped of [false,true]){
      const t=polFixture({verifyError:Object.assign(Error('Authentication unavailable'),{status},
        wrapped?{code:'UNKNOWN_ERROR',info:{error:{code:4001}}}:{})});
      await t.account.connect(137n);
      assert.equal(t.account.provider,null);
      assert.deepEqual(t.auth,['challenge','verify']);
      assert.match(t.element('[data-tp-status]').textContent,new RegExp(String(status)));
    }
  }
});

test('membership and all member routes refresh the same TokenPocket build',async()=>{
  const {createHash}=await import('node:crypto');
  const stamp=createHash('sha256').update(source).digest('hex').slice(0,12);
  for(const area of ['membership','dashboard','rwa-launch','settlement']){
    const html=await readFile(new URL('../dist/'+area+'/index.html',import.meta.url),'utf8');
    assert.ok(html.includes('/l/ko/tokenpocket.js?v='+stamp+'"'),area);
  }
});

test('one-touch mobile handoff keeps exactly the current referral and its own signature',async()=>{
  const {referral}=await import('../site/one-touch/flow.mjs');
  for(const signature of [undefined,'0x1234']){
    const m=fixture({mobile:true,injected:false});
    const origin='https://aegora-defi.com',ref=ethers.Wallet.createRandom().address;
    m.location.href=origin+'/one-touch/?recommId='+first+'&chain=677&sig=0xdead';
    await m.account.switchNetwork(677n,ref,signature);
    const target=new URL(JSON.parse(new URL(m.location.href).searchParams.get('params')).url);
    assert.equal(target.searchParams.has('recommId'),false);
    assert.deepEqual(target.searchParams.getAll('ref'),[ref]);
    assert.deepEqual(referral(ethers,target.href,origin,677),{ref,chainId:677,signature:signature??null});
  }
});


const botRegistry='0x34b7b11AD27DDb2d0d0913838B6CBC974Ef65DF2';
const polygonRegistry=ethers.getAddress('0x'+'5'.repeat(40));

for(const id of [677,137]){
  async function referralFixture(){
    const t=fixture({mobile:true});
    t.state.chain=ethers.toQuantity(id);
    const registry=id===677?botRegistry:polygonRegistry;
    t.context.fetch=async()=>({ok:true,json:async()=>({address:first,chainId:String(id),registry,canIssue:true})});
    await t.click();
    assert.equal(t.account.address,first);
    assert.equal(t.account.chainId,BigInt(id));
    return {t,registry};
  }

  test('referral '+id+' preserves the typed-data domain and allows retry after rejection',async()=>{
    const {t,registry}=await referralFixture();
    for(const invalid of [registry+'\u200b',registry.replace('x','х'),ethers.ZeroAddress]){
      await assert.rejects(t.account.signReferral(invalid));
    }
    assert.ok(!t.calls.includes('eth_signTypedData_v4'));
    const initial=t.calls.filter(m=>m==='eth_requestAccounts').length;
    t.state.rejectReferral=true;
    await assert.rejects(t.account.signReferral(registry),{code:'ACTION_REJECTED'});
    assert.equal(t.account.address,first);
    t.state.rejectReferral=false;
    assert.equal(await t.account.signReferral(registry),'0x1234');
    const {domain,message,primaryType}=t.state.referralPayload;
    assert.equal(domain.name,'Aegora ILO');
    assert.equal(domain.version,'1');
    assert.equal(Number(domain.chainId),id);
    assert.equal(ethers.getAddress(domain.verifyingContract),registry);
    assert.equal(primaryType,'ReferralInvite');
    assert.equal(ethers.getAddress(message.referrer),first);
    assert.equal(t.calls.filter(m=>m==='eth_requestAccounts').length,initial);
    assert.ok(!t.calls.includes('eth_sendTransaction'));
  });

  for(const change of ['chain','silent chain','account','expiry','disconnect']){
    test('referral '+id+' stops before the wallet prompt if '+change+' changes during signer acquisition',async()=>{
      const {t,registry}=await referralFixture();
      let reads=0;
      t.state.onAccounts=()=>{
        // Two account reads verify the existing proof; the next is ethers getSigner.
        if(++reads!==3)return;
        if(change==='chain' || change==='silent chain'){
          t.state.chain=id===137?'0x2a5':'0x89';
          if(change==='chain')t.rpc.emit('chainChanged',t.state.chain);
        }else if(change==='account'){
          t.state.address=second;t.rpc.emit('accountsChanged',[second]);
        }else if(change==='expiry'){
          t.clock.now+=30*60*1000;
        }else t.rpc.emit('disconnect');
      };
      const before=t.calls.filter(m=>m==='eth_requestAccounts').length;
      await assert.rejects(t.account.signReferral(registry));
      assert.ok(reads>=3);
      assert.ok(!t.calls.includes('eth_signTypedData_v4'),'stale referral prompt was sent to the mock wallet');
      assert.equal(t.calls.filter(m=>m==='eth_requestAccounts').length,before);
      assert.equal(t.account.address,null);
      assert.ok(!t.calls.includes('eth_sendTransaction'));
      // Re-authentication of the original wallet restores the same referral flow.
      t.state.onAccounts=null;t.state.address=first;t.state.chain=ethers.toQuantity(id);
      await t.click();
      assert.equal(t.account.address,first);
      assert.equal(await t.account.signReferral(registry),'0x1234');
      assert.equal(t.calls.filter(m=>m==='eth_signTypedData_v4').length,1);
    });
  }

  test('referral '+id+' discards a signature result if the already-open wallet changes',async()=>{
    const {t,registry}=await referralFixture();
    let finish;
    t.state.pendingReferral=new Promise(resolve=>{finish=resolve;});
    const action=t.account.signReferral(registry);
    const rejection=assert.rejects(action);
    for(let i=0;i<100 && !t.state.referralPayload;i++)await new Promise(resolve=>setTimeout(resolve,5));
    assert.ok(t.state.referralPayload);
    t.state.address=second;t.rpc.emit('accountsChanged',[second]);
    finish('0x1234');
    await rejection;
    assert.equal(t.account.address,null);
    assert.equal(t.calls.filter(m=>m==='eth_signTypedData_v4').length,1);
    assert.ok(!t.calls.includes('eth_sendTransaction'));
  });
}
