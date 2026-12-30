import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';
import worker from '../worker/access.mjs';
import {rootReferrer} from '../worker/referrals.mjs';

const origin='https://example.test';
const file=path=>readFile(new URL('../dist/'+path,import.meta.url),'utf8');
const scripts=await Promise.all(['chains.js','simulator.js','aegora-dashboard-mode.js','app.js'].map(file));

function dashboard(url,member=true){
  const nodes=new Map(),events=new Map(),pageEvents=new Map();
  const element=selector=>{
    if(['#clock','.hamb'].includes(selector))return null;
    if(!nodes.has(selector))nodes.set(selector,{
      classList:{toggle(){},contains(){return false;}},
      querySelectorAll:()=>[],addEventListener(){},focus(){},append(){},
      setAttribute(name,value){this[name]=value;}
    });
    return nodes.get(selector);
  };
  const document={
    documentElement:{lang:new URL(url).searchParams.get('lang')||'ko',hasAttribute:()=>false},
    body:element('body'),querySelector:element,createElement:()=>({}),
    getElementById:id=>element('#'+id),addEventListener:(name,fn)=>events.set(name,fn)
  };
  const fail=()=>assert.fail('Reward navigation must not call the wallet or network');
  const window={AegoraAccount:{paint(){},provider:{request:fail}},
    addEventListener(name,fn){pageEvents.set(name,fn);},scrollTo(){}};
  const location=new URL(url);
  const context=vm.createContext({ethers,URL,URLSearchParams,document,window,location,fetch:fail});
  scripts.forEach((script,i)=>{if(member||i!==2)vm.runInContext(script,context);});
  function click(dataset){
    const before=location.hash;
    events.get('click')({target:{closest:()=>({matches:()=>false,dataset})}});
    if(location.hash!==before)pageEvents.get('hashchange')();
  }
  return {
    location,
    screen:()=>element('#main').innerHTML,
    menu:()=>element('#rail').innerHTML,
    select:value=>click({tab:'reward',value}),
    quickReward:()=>click({action:'rewards'}),
    navigate(hash){location.hash=hash;pageEvents.get('hashchange')();},
    submit(){
      let prevented=false;
      events.get('submit')({target:{id:'operation'},preventDefault(){prevented=true;}});
      assert.ok(prevented);
    }
  };
}

function assertTab(t,value){
  assert.match(t.screen(),new RegExp('data-value="'+value+'" aria-pressed="true"'));
  if(value==='dynamic')assert.doesNotMatch(t.screen(),/id="operation"/);
  else assert.match(t.screen(),/id="operation"/);
}

for(const lang of ['ko','zh','ja','fr','ru']){
  test(lang+' member reward tab is restored from URL after a fresh authentication return',()=>{
    const t=dashboard(origin+'/dashboard/?lang='+lang+'&ref=example#reward');
    assertTab(t,'static');
    t.select('dynamic');
    assertTab(t,'dynamic');
    assert.equal(t.location.hash,'#reward/dynamic');
    assert.equal(t.location.search,'?lang='+lang+'&ref=example');
    assert.match(t.menu(),/href="#reward" class="nav on" aria-current="page"/);
    assertTab(dashboard(t.location.href),'dynamic');
    // Changing language reloads the same location with an updated query.
    const changed=new URL(t.location.href);
    changed.searchParams.set('lang',lang==='ja'?'fr':'ja');
    assertTab(dashboard(changed.href),'dynamic');
    // Simulate browser back, forward, and selecting the top-level reward menu.
    t.navigate('#reward');
    assertTab(t,'static');
    assert.match(t.screen(),/aria-describedby="transaction-unavailable"/);
    t.submit();
    t.navigate('#reward/dynamic');
    assertTab(t,'dynamic');
    t.select('static');
    assert.equal(t.location.hash,'#reward');
    assertTab(t,'static');
    t.select('dynamic');
    t.navigate('#dashboard');
    t.quickReward();
    assert.equal(t.location.hash,'#reward');
    assertTab(t,'static');
  });
}

test('demo reward tabs retain their existing in-memory behavior',()=>{
  const t=dashboard(origin+'/dashboard/?lang=ko#reward',false);
  t.select('dynamic');
  assertTab(t,'dynamic');
  assert.equal(t.location.hash,'#reward');
  t.select('static');
  assertTab(t,'static');
});

test('member gate retains the dynamic reward path while protected content stays locked',async t=>{
  const key='a'.repeat(64),session={kind:'session',origin,address:rootReferrer,chainId:'677',expiry:Date.now()+60000};
  const iface=new ethers.Interface(['function members(address) view returns(uint256,address)']);
  t.mock.method(globalThis,'fetch',async(endpoint,options)=>{
    assert.equal(endpoint,'https://rpc.botchain.ai');
    const {method,params}=JSON.parse(options.body);
    if(method==='eth_chainId')return Response.json({result:'0x2a5'});
    if(method==='eth_getBlockByNumber')return Response.json({result:{hash:ethers.ZeroHash,number:'0x2000000',timestamp:'0x20'}});
    assert.equal(method,'eth_call');
    assert.equal(iface.decodeFunctionData('members',params[0].data)[0],rootReferrer);
    return Response.json({result:iface.encodeFunctionResult('members',[1n,ethers.ZeroAddress])});
  });
  const env={
    WALLET_ACCESS:{idFromName:id=>id,get:id=>({fetch:async()=>Response.json(id===key?session:null)})},
    ASSETS:{fetch:async()=>new Response(await file('dashboard/index.html'),{headers:{'Content-Type':'text/html'}})}
  };
  const path='/dashboard/?lang=fr&ref=example';
  const noSession=await worker.fetch(new Request(origin+path),env);
  assert.equal(noSession.status,303);
  assert.equal(new URL(noSession.headers.get('Location'),origin).searchParams.get('next'),path);
  const response=await worker.fetch(new Request(origin+path,{headers:{Cookie:'__Host-aegora_session='+key}}),env);
  assert.equal(response.status,200);
  const html=await response.text();
  assert.match(html,/<div id="member-content" hidden inert>/);
  const prompt=html.match(/<section id="member-connection"><p role="status">[^<]+<\/p><a href="([^"]+)">[^<]+<\/a><\/section>/);
  assert.ok(prompt);
  const link={href:prompt[1]},content={hidden:true,inert:true},connection={querySelector:()=>link};
  const root={lang:'fr',dataset:{account:session.address,chain:session.chainId,expires:String(session.expiry)},
    hasAttribute:name=>['data-access','data-member'].includes(name)};
  const document=Object.assign(new EventTarget(),{
    documentElement:root,readyState:'complete',getElementById:id=>id==='member-content'?content:connection
  });
  const location=new URL(origin+path+'#reward/dynamic');
  const context=vm.createContext({window:new EventTarget(),document,URL,URLSearchParams,location,
    setTimeout:()=>1,clearTimeout(){},fetch:()=>assert.fail('No browser request expected')});
  vm.runInContext(await file('access.js'),context);
  const next=new URL(link.href,origin).searchParams.get('next');
  assert.equal(next,path+'#reward/dynamic');
  assert.equal(connection.hidden,false);
  assert.deepEqual(content,{hidden:true,inert:true});
  assertTab(dashboard(origin+next),'dynamic');
});

test('real locale change handler preserves the member reward tab and query context',async()=>{
  const location=new URL(origin+'/dashboard/?lang=fr&ref=example#reward/dynamic');
  let assigned,change,saved;
  location.assign=value=>{assigned=value;};
  const root={querySelectorAll:()=>[]};
  const document={
    documentElement:{lang:'fr'},body:root,head:root,title:'보상 센터 · Aegora',
    querySelectorAll:()=>[],addEventListener(name,fn){if(name==='change')change=fn;},
    createTreeWalker:()=>({nextNode:()=>null})
  };
  const window={};
  const context=vm.createContext({document,window,location,URL,NodeFilter:{SHOW_TEXT:4},
    localStorage:{getItem:()=>null,setItem(key,value){saved=value;}},
    MutationObserver:class{observe(){}}});
  vm.runInContext(await file('aegora-preview-language.js'),context);
  assert.notEqual(window.AegoraPreviewLocale.translate('동적 수당'),'동적 수당');
  change({target:{closest:()=>({value:'ja'})}});
  assert.equal(saved,'ja');
  assert.equal(assigned,origin+'/dashboard/?lang=ja&ref=example#reward/dynamic');
  assertTab(dashboard(assigned),'dynamic');
});

test('existing member enter link restores the dynamic reward tab only after membership status succeeds',async t=>{
  const address='0x'+'1'.repeat(40);
  const target='/dashboard/?lang=fr&ref='+rootReferrer+'#reward/dynamic';
  const location=new URL(origin+'/membership/');
  location.searchParams.set('next',target);
  const elements=new Map(),window=new EventTarget();
  const getElementById=id=>{
    if(!elements.has(id))elements.set(id,{querySelectorAll:()=>[],replaceChildren(){}});
    return elements.get(id);
  };
  let replaced,confirmMember;
  location.replace=value=>{replaced=value;};
  window.AegoraAccount={address,chainId:677n,provider:{request:()=>assert.fail('No wallet request expected')}};
  const status=new Promise(resolve=>{confirmMember=resolve;});
  const globals={window,document:{getElementById},location,ethers,fetch:async path=>{
    if(path==='/api/referrals/status')return status;
    if(path==='/api/membership-gas/order')return Response.json(null);
    assert.fail('Unexpected request '+path);
  }};
  for(const [key,value] of Object.entries(globals)){
    const previous=Object.getOwnPropertyDescriptor(globalThis,key);
    t.after(()=>{if(previous)Object.defineProperty(globalThis,key,previous);else delete globalThis[key];});
    globalThis[key]=value;
  }
  await import('../dist/membership/member.mjs?reward-tab-resume');
  const enter=getElementById('enter');
  assert.equal(enter.hidden,true);
  confirmMember(Response.json({address,joined:true,chainId:'677'}));
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(enter.hidden,false);
  assert.equal(enter.href,origin+target);
  let prevented=false;
  enter.onclick({button:0,preventDefault(){prevented=true;}});
  assert.ok(prevented);
  assert.equal(replaced,origin+target);
  assertTab(dashboard(replaced),'dynamic');
});
