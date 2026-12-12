import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ethers from '../public/evm/ethers.umd.min.js';
import {memberRoute,estimate,verifyInvite} from '../site/one-touch/workspace.mjs';
import {polygon} from '../site/one-touch/polygon.mjs';
import {route as bot,participationStatus,saveQuote,takeQuote} from '../site/one-touch/flow.mjs';

const origin='https://aegora-defi.com';
const owner=ethers.Wallet.createRandom().address;
const file=path=>readFile(new URL('../dist/'+path,import.meta.url),'utf8');
const status={address:owner,chainId:'137',joined:true,localMember:false};

test('one-touch opens inside the member dashboard next to the dashboard link',async()=>{
  const html=await file('dashboard/index.html'),app=await file('app.js');
  assert.match(html,/\/one-touch\/workspace\.css/);
  assert.match(app,/nav\('dashboard'\),[^\n]*nav\('one-touch'\)[^\n]*\n\s*\['stake'/);
  assert.match(await file('aegora-dashboard-mode.js'),/id="one-touch-panel"/);
  assert.match(app,/import\('\/one-touch\/workspace\.mjs/);
  assert.doesNotMatch(await file('one-touch/workspace.mjs'),/eth_sendTransaction|personal_sign|\/api\/one-touch/);
});

test('only a local member on a released sale gets a referral-free one-touch link',()=>{
  const local={...status,localMember:true,registry:polygon.registry};
  const release={...polygon,sale:owner};
  assert.equal(memberRoute(local,owner,137,null).url,null);
  assert.equal(memberRoute(status,owner,137,release).url,null);
  assert.equal(memberRoute({...local,registry:bot.registry},owner,137,release).url,null);
  assert.equal(memberRoute(local,owner,137,release).url,'/one-touch/?mode=member&chain=137');
  for(const id of [677,56])assert.equal(memberRoute({...local,chainId:String(id)},owner,id,release).url,null);
  for(const change of [{address:polygon.root},{chainId:'677'},{joined:false},{joined:'true'}])
    assert.throws(()=>memberRoute({...status,...change},owner,137),/session/);
  assert.throws(()=>memberRoute({...status,chainId:'1'},owner,1),/session/);
});

test('amount shortcuts and localized decimals use payment units without floating point rounding',()=>{
  for(const id of [137,677,56]){
    assert.deepEqual(estimate('120',id,'ko'),{value:'120',usdr:'108000000',reward:'20000000000'});
    for(const lang of ['fr','ru'])assert.deepEqual(estimate('100,000001',id,lang),
      {value:'100.000001',usdr:'90000001',reward:'16666666833'});
    for(const bad of ['', '0','-1','1,003','1.0000001','1e3'])assert.throws(()=>estimate(bad,id,'ko'));
  }
  assert.throws(()=>estimate('120',1,'ko'));
});

test('new wallets receive only verified POL or BOT referrals, never an arbitrary redirect',async()=>{
  for(const {chainId,registry} of [polygon,bot]){
    for(const ref of [polygon.root,owner]){
      const signature='0x1234';
      const lookup=async(path,options)=>{
        assert.equal(path,'/api/referrals/resolve?chain='+chainId+(ref===polygon.root?'':'&ref='+ref));
        assert.equal(options.cache,'no-store');
        return Response.json({chainId,registry,ref,signature});
      };
      const code='/membership/?chain='+chainId+'&ref='+ref+'&sig='+signature+'&next=https://other.example';
      const plain=origin+'/one-touch/?chain='+chainId+'&ref='+ref;
      assert.deepEqual(await verifyInvite(ethers,ref,chainId,origin,lookup),{ref,url:plain});
      assert.deepEqual(await verifyInvite(ethers,code,chainId,origin,lookup),{ref,url:plain+'&sig='+signature});
      await assert.rejects(verifyInvite(ethers,code.replace(signature,'0xabcd'),chainId,origin,lookup),/invite/);
    }
  }
});

test('unexpected referral source, wrong network, unissued or replaced invites fail closed',async()=>{
  const code='/?ref='+owner;
  for(const raw of [code,code+'&ref='+owner,'https://other.example'+code,'/?chain=56&ref='+owner,ethers.ZeroAddress])
    await assert.rejects(verifyInvite(ethers,raw,137,origin,()=>assert.fail('unexpected lookup')),/invite|network/);
  const reply={ref:owner,chainId:677,registry:bot.registry,signature:'0x1234'};
  for(const change of [{chainId:137},{registry:polygon.registry},{ref:polygon.root},{signature:'0x'}])
    await assert.rejects(verifyInvite(ethers,code,677,origin,()=>Response.json({...reply,...change})),/invite/);
  for(const status of [409,503])
    await assert.rejects(verifyInvite(ethers,owner,677,origin,()=>new Response(null,{status})),status===409?/invite/:/unavailable/);
});

test('a member amount is consumed once and stays bound to the owner, chain and sale',()=>{
  const store=new Map();
  globalThis.sessionStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
  try{
    saveQuote(owner,bot,'120.5');
    assert.equal(takeQuote(owner,bot),'120.5');
    assert.equal(takeQuote(owner,bot),'');
    for(const [account,route] of [[polygon.root,bot],[owner,{...bot,chainId:137}],[owner,{...bot,sale:polygon.registry}]]){
      saveQuote(owner,bot,'120');
      assert.equal(takeQuote(account,route),'');
      assert.equal(store.size,0);
    }
    for(const patch of [{value:'-1'},{value:'1e5'},{at:Date.now()-120001},{at:Date.now()+10000}]){
      saveQuote(owner,bot,'120');
      const [[k,v]]=store;
      store.set(k,JSON.stringify({...JSON.parse(v),...patch}));
      assert.equal(takeQuote(owner,bot),'');
    }
  }finally{delete globalThis.sessionStorage;}
});

test('one-touch has one wallet entry, optional sharing and no member selector',async()=>{
  const html=await file('one-touch/index.html'),entry=await file('one-touch/entry.mjs');
  const panel=await file('one-touch/workspace.mjs');
  assert.doesNotMatch(panel+html+await file('membership/index.html'),/신규 회원 전용|신규 전용 원터치|신규 지갑 가입|id="member-link"|ot-switch|data-ot="(?:member|signup)"/);
  assert.match(panel,/<details data-ot="share"/);
  assert.match(html,/id="ref-fields" hidden/);
  assert.match(html,/id="ref"[^>]+disabled required/);
  assert.match(entry,/mode:'member',order:s.order/);
  assert.match(entry,/data.step==='join'/);
});

test('one-touch checks the signed wallet without passing invitation data to status',async()=>{
  for(const id of [137,677])for(const joined of [true,false]){
    const wallet={address:owner,chainId:BigInt(id)};
    const value={...status,chainId:String(id),joined};
    const result=await participationStatus(wallet,id,(path,options)=>{
      assert.equal(path,'/api/referrals/status');
      assert.equal(options.body,'{}');
      assert.equal(options.cache,'no-store');
      return Response.json(value);
    });
    assert.deepEqual(result,value);
  }
});

test('failed lookups and changes to wallet or network cannot trigger signup',async()=>{
  const wallet={address:owner,chainId:137n};
  for(const change of [{joined:'false'},{joined:null},{address:polygon.root},{chainId:'677'}])
    await assert.rejects(participationStatus(wallet,137,()=>Response.json({...status,...change})),/signin|unavailable/);
  for(const code of [401,503])
    await assert.rejects(participationStatus(wallet,137,()=>new Response(null,{status:code})),code===401?/signin/:/unavailable/);
  for(const change of [{address:polygon.root},{chainId:677n}]){
    const active={...wallet};
    await assert.rejects(participationStatus(active,137,()=>{
      Object.assign(active,change);
      return Response.json({...status,joined:false});
    }),/signin/);
  }
});

test('an invitation cannot route a signed member to enrollment or open signup during an outage',async t=>{
  const html=await file('one-touch/index.html');
  const elements=Object.fromEntries([...html.matchAll(/ id="([^"]+)"/g)].map(([,id])=>[id,{
    children:[],setAttribute(){},removeAttribute(){},classList:{toggle(){}}
  }]));
  elements.steps.children=[1,2,3].map(()=>({...elements.steps}));
  const wallet={address:owner,chainId:137n,async switchNetwork(...args){assert.deepEqual(args,[137n]);}};
  const jumps=[];
  const globals={
    ethers,window:{AegoraAccount:wallet,addEventListener(){}},
    document:{getElementById:id=>elements[id],querySelector:()=>({})},
    location:{origin,href:origin+'/one-touch/?chain=137&ref='+polygon.root,replace:path=>jumps.push(path)},
    fetch:async()=>new Response(null,{status:503})
  };
  for(const [key,value] of Object.entries(globals)){
    const previous=Object.getOwnPropertyDescriptor(globalThis,key);
    t.after(()=>{if(previous)Object.defineProperty(globalThis,key,previous);else delete globalThis[key];});
    globalThis[key]=value;
  }
  await import('../site/one-touch/entry.mjs');
  const submit=()=>elements.signup.onsubmit({preventDefault(){}});
  await submit();
  assert.equal(elements['ref-fields'].hidden,true);
  assert.equal(elements.sign.disabled,false);
  assert.deepEqual(jumps,[]);
  const lookups=[];
  globalThis.fetch=async path=>{lookups.push(path);return Response.json(status);};
  await submit();
  assert.deepEqual(lookups,['/api/referrals/status']);
  assert.deepEqual(jumps,['/dashboard/#one-touch']);
  assert.equal(elements['ref-fields'].hidden,true);
});

test('one-touch retries only one unavailable status read for the same wallet',async()=>{
  const wallet={address:owner,chainId:137n};
  const calls=[];
  const result=await participationStatus(wallet,137,(path,options)=>{
    calls.push({path,options});
    return calls.length===1?Response.json({error:'verification_unavailable'},{status:503}):Response.json(status);
  });
  assert.deepEqual(result,status);
  assert.equal(calls.length,2);
  assert.equal(calls[0].options.signal,calls[1].options.signal);
  for(const {path,options} of calls){
    assert.equal(path,'/api/referrals/status');
    assert.equal(options.body,'{}');
    assert.equal(options.cache,'no-store');
  }
});

test('one-touch never retries a refusal, unrelated outage or a changed wallet',async()=>{
  for(const [code,error,change] of [[401,'verification_unavailable'],[409,'verification_unavailable'],
    [503,'other'],[503,'verification_unavailable',{address:polygon.root}],[503,'verification_unavailable',{chainId:677n}]]){
    let count=0;
    const wallet={address:owner,chainId:137n};
    await assert.rejects(participationStatus(wallet,137,()=>{
      count++;
      Object.assign(wallet,change);
      return Response.json({error},{status:code});
    }),code===401||change?/signin/:/unavailable/);
    assert.equal(count,1);
  }
});

test('a network change during the retry delay cancels the second status lookup',async()=>{
  const wallet={address:owner,chainId:137n};
  let count=0;
  const pending=participationStatus(wallet,137,()=>{
    count++;
    setImmediate(()=>{wallet.chainId=677n;});
    return Response.json({error:'verification_unavailable'},{status:503});
  });
  await assert.rejects(pending,/signin/);
  assert.equal(count,1);
});
