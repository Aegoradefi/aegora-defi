import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const source=await readFile(new URL('../dist/aegora-swap-preview.js',import.meta.url),'utf8');
const a='0x1111111111111111111111111111111111111111';
const b='0x2222222222222222222222222222222222222222';
const pendingText='지갑 연결을 확인하고 있습니다.';
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const deferred=()=>{
  let resolve,reject;
  const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});
  return {promise,resolve,reject};
};

function provider(address=a,chain='0x89'){
  const handlers=new Map(),calls=[];
  const wallet={
    accounts:[address],chain,calls,nextChain:null,nextSwitch:null,
    on(name,fn){handlers.set(name,fn);},
    emit(name){handlers.get(name)?.(name==='accountsChanged'?this.accounts:this.chain);},
    request({method}){
      calls.push(method);
      if(method==='eth_chainId'){
        if(this.nextChain){const next=this.nextChain;this.nextChain=null;return next.promise;}
        return Promise.resolve(this.chain);
      }
      if(method==='eth_accounts')return Promise.resolve(this.accounts);
      if(method==='wallet_switchEthereumChain'&&this.nextSwitch)return this.nextSwitch.promise;
      assert.fail('Unexpected request: '+method);
    }
  };
  return wallet;
}

function preview(wallet){
  const nodes=new Map(),events=new Map();
  const node=selector=>{
    if(!nodes.has(selector))nodes.set(selector,{
      textContent:'',hidden:false,isConnected:true,
      querySelector:node,removeAttribute(name){delete this[name];},
      open:false,showModal(){this.open=true;},close(){this.open=false;}
    });
    return nodes.get(selector);
  };
  const root={querySelector:node,isConnected:true};
  const window=Object.assign(new EventTarget(),{ethereum:wallet});
  const document={addEventListener(name,fn){events.set(name,fn);},getElementById:id=>id==='swap-preview'?root:null};
  const context=vm.createContext({window,document});
  vm.runInContext(source,context);
  return {window,swap:window.AegoraSwapPreview,root,
    status:node('[data-swap-wallet-status]'),dialog:node('#swap-wallet-dialog'),
    switchNetwork(){
      const control={closest:()=>root,hasAttribute:name=>name==='data-swap-switch'};
      return events.get('click')({target:{closest:selector=>selector.includes('[data-swap-switch]')?control:null}});
    }};
}
const addressLabel=address=>address.slice(0,8)+'…'+address.slice(-4);

test('account change immediately clears the previous read-only wallet address while the provider is slow',async()=>{
  const wallet=provider(),t=preview(wallet);
  await t.swap.check(t.root);
  assert.ok(t.status.textContent.includes(addressLabel(a)));
  const oldQuote=JSON.stringify(t.swap.previewAmount('100'));
  const delay=deferred();
  wallet.accounts=[b];wallet.nextChain=delay;
  wallet.emit('accountsChanged');
  assert.equal(t.status.textContent,pendingText);
  delay.resolve(wallet.chain);await tick();
  assert.ok(t.status.textContent.includes(addressLabel(b)));
  assert.equal(JSON.stringify(t.swap.previewAmount('100')),oldQuote,'the reference quote is not a wallet balance');
  assert.match(t.swap.render(),/disabled>스왑 준비 중/);
  assert.ok(wallet.calls.every(method=>['eth_chainId','eth_accounts'].includes(method)));
});

test('a verified mobile return refreshes the wallet without provider events',async()=>{
  const wallet=provider(),t=preview(wallet);
  await t.swap.check(t.root);
  assert.ok(t.status.textContent.includes(addressLabel(a)));

  const delay=deferred();
  wallet.accounts=[b];wallet.nextChain=delay;
  t.window.dispatchEvent(new Event('aegora:member-resumed'));
  assert.equal(t.status.textContent,pendingText);
  delay.resolve(wallet.chain);await tick();
  assert.ok(t.status.textContent.includes(addressLabel(b)));

  wallet.chain='0x38';
  t.window.dispatchEvent(new Event('aegora:member-resumed'));await tick();
  assert.equal(t.status.textContent,'지갑 네트워크를 Polygon로 바꿔 주세요.');
  assert.equal(t.dialog.open,false);
  assert.ok(wallet.calls.every(method=>['eth_chainId','eth_accounts'].includes(method)));
});

test('a network change clears the previously confirmed connection before checking again',async()=>{
  const wallet=provider(),t=preview(wallet);
  await t.swap.check(t.root);
  assert.ok(t.status.textContent.includes(addressLabel(a)));
  const delay=deferred();
  wallet.chain='0x38';wallet.nextChain=delay;
  wallet.emit('chainChanged');
  assert.equal(t.status.textContent,pendingText);
  delay.resolve(wallet.chain);await tick();
  assert.equal(t.status.textContent,'지갑 네트워크를 Polygon로 바꿔 주세요.');
  assert.equal(t.dialog.open,false,'passive change must not request a new network switch');
});

test('a passive wallet change closes obsolete guidance instead of showing the old network dialog over the current state',async()=>{
  const wallet=provider(a,'0x38'),t=preview(wallet);
  await t.swap.check(t.root,{prompt:'wrong'});
  assert.equal(t.dialog.open,true);
  const delay=deferred();
  wallet.chain='0x89';wallet.accounts=[];wallet.nextChain=delay;
  wallet.emit('chainChanged');
  assert.equal(t.dialog.open,false,'previously opened wrong-chain guidance is obsolete');
  assert.equal(t.status.textContent,pendingText);
  delay.resolve(wallet.chain);await tick();
  assert.equal(t.status.textContent,'연결된 지갑이 없어요.');
  assert.equal(t.dialog.open,false);
});

test('a stale pending check cannot overwrite the newly confirmed connection',async()=>{
  const wallet=provider(),t=preview(wallet);
  await t.swap.check(t.root);
  const stale=deferred();
  wallet.nextChain=stale;wallet.emit('accountsChanged');
  wallet.accounts=[b];wallet.emit('accountsChanged');await tick();
  assert.ok(t.status.textContent.includes(addressLabel(b)));
  stale.reject(Error('old wallet response'));await tick();
  assert.ok(t.status.textContent.includes(addressLabel(b)));
});

test('an error from a replaced provider is not displayed as the current provider result',async()=>{
  const wallet=provider(),t=preview(wallet);
  await t.swap.check(t.root);
  const stale=deferred();
  wallet.nextChain=stale;const oldCheck=t.swap.check(t.root);
  t.window.ethereum=provider(b);
  stale.reject(Error('old provider'));await oldCheck;
  assert.equal(t.status.textContent,pendingText);
  await t.swap.check(t.root);
  assert.ok(t.status.textContent.includes(addressLabel(b)));
});

test('the current provider failure no longer shows any previously confirmed address',async()=>{
  const wallet=provider(),t=preview(wallet);
  await t.swap.check(t.root);
  const delay=deferred();
  wallet.nextChain=delay;const check=t.swap.check(t.root);
  assert.equal(t.status.textContent,pendingText);
  delay.reject(Error('provider unavailable'));await check;
  assert.equal(t.status.textContent,'지갑 확인이 완료되지 않았어요.');
});


test('an old provider switch rejection cannot reopen the wrong-network dialog for the new connected wallet',async()=>{
  const old=provider(a,'0x38'),t=preview(old);
  await t.swap.check(t.root,{prompt:'wrong'});
  assert.equal(t.dialog.open,true);
  const denied=deferred();
  old.nextSwitch=denied;
  const pending=t.switchNetwork(); // Test double only; no device or network call.
  t.window.ethereum=provider(b);
  await t.swap.check(t.root);
  assert.ok(t.status.textContent.includes(addressLabel(b)));
  assert.equal(t.dialog.open,false);
  denied.reject(Object.assign(Error('old switch rejected'),{code:4001}));
  await pending;
  assert.equal(t.dialog.open,false);
  assert.ok(t.status.textContent.includes(addressLabel(b)));
});

test('a switch rejection after manually reaching the correct chain cannot reopen old guidance',async()=>{
  const wallet=provider(a,'0x38'),t=preview(wallet);
  await t.swap.check(t.root,{prompt:'wrong'});
  const denied=deferred();wallet.nextSwitch=denied;
  const pending=t.switchNetwork();
  wallet.chain='0x89';wallet.emit('chainChanged');await tick();
  assert.ok(t.status.textContent.includes(addressLabel(a)));
  denied.reject(Object.assign(Error('old switch rejected'),{code:4001}));
  await pending;
  assert.equal(t.dialog.open,false);
  assert.ok(t.status.textContent.includes(addressLabel(a)));
});

test('a switch rejection in the unchanged current wallet still explains the next action',async()=>{
  const wallet=provider(a,'0x38'),t=preview(wallet);
  await t.swap.check(t.root,{prompt:'wrong'});
  const denied=deferred();wallet.nextSwitch=denied;
  const pending=t.switchNetwork();
  denied.reject(Object.assign(Error('switch rejected'),{code:4001}));
  await pending;
  assert.equal(t.dialog.open,true);
  assert.match(t.root.querySelector('[data-swap-dialog-help]').textContent,/네트워크가 바뀌지 않았어요/);
  assert.equal(t.status.textContent,'지갑 네트워크를 Polygon로 바꿔 주세요.');
});

test('the pending status uses the existing localized wallet-check message',async()=>{
  const locale=await readFile(new URL('../dist/aegora-preview-language.js',import.meta.url),'utf8');
  for(const lang of ['ko','zh','ja','fr','ru']){
    const root={querySelectorAll:()=>[]};
    const document={documentElement:{},body:root,head:root,title:'Aegora',querySelectorAll:()=>[],
      addEventListener(){},createTreeWalker:()=>({nextNode:()=>null})};
    const context=vm.createContext({document,window:{},location:new URL('https://example.test/dashboard/?lang='+lang),
      URL,localStorage:{getItem:()=>null},NodeFilter:{SHOW_TEXT:4},MutationObserver:class{observe(){}}});
    vm.runInContext(locale,context);
    const message=context.window.AegoraPreviewLocale.translate(pendingText);
    assert.ok(message);
    assert.equal(message===pendingText,lang==='ko');
  }
});
