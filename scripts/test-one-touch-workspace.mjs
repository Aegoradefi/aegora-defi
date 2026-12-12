import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import ethers from '../public/evm/ethers.umd.min.js';
import {memberRoute,estimate,verifyInvite} from '../site/one-touch/workspace.mjs';
import {polygon} from '../site/one-touch/polygon.mjs';
import {route as bot} from '../site/one-touch/flow.mjs';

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

test('member routes respect the authenticated address, chain, language and peer membership',()=>{
  for(const [id,asset] of [[137,'pol-usdc'],[677,'bot-usdt'],[56,'bnb-usdt']]){
    const current=memberRoute({...status,chainId:String(id)},owner,id,'fr');
    assert.equal(current.url,'/fr/ilo/?asset='+asset+'&from=one-touch');
    assert.equal(current.local,false);
    assert.equal(current.asset,asset);
  }
  assert.equal(memberRoute({...status,localMember:true},owner,137,'../').url,'/ko/ilo/?asset=pol-usdc&from=one-touch');
  for(const change of [{address:polygon.root},{chainId:'677'},{joined:false},{joined:'true'}])
    assert.throws(()=>memberRoute({...status,...change},owner,137,'ko'),/session/);
  assert.throws(()=>memberRoute({...status,chainId:'1'},owner,1,'ko'),/session/);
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

const draft={address:owner,chain:'137',asset:'pol-usdc',value:'120',at:Date.now()};
async function openIlo(data,{lang='ko',address=owner,chain='137',query='asset=pol-usdc&from=one-touch'}={}){
  const nodes=new Map();
  function el(id){
    if(!nodes.has(id))nodes.set(id,{id,value:'',setAttribute(){},addEventListener(){}});
    return nodes.get(id);
  }
  const tabs=['pol-usdc','bot-usdt','bnb-usdt'].map(el);
  const document={documentElement:{lang,dataset:{account:owner,chain}},getElementById:el,
    querySelectorAll:s=>s.startsWith('.asset-tabs')?tabs:[]};
  const sessionStorage=new Map([['aegora.ilo-prefill.v1',JSON.stringify(data)]]);
  sessionStorage.getItem=sessionStorage.get;
  sessionStorage.removeItem=sessionStorage.delete;
  const context=vm.createContext({document,sessionStorage,URL,ethers,location:{href:origin+'/'+lang+'/ilo/?'+query},
    AegoraChains:{bot:{name:'BOT',id:677n}},setInterval(){},
    window:{AegoraAccount:{address,chainId:BigInt(chain),paint(){}},addEventListener(){}},
    fetch:async path=>{assert.equal(path,'/ilo-config.json');return Response.json({});}});
  vm.runInContext((await file('l/'+lang+'/sale.mjs')).replaceAll('export ',''),context);
  vm.runInContext((await file('l/'+lang+'/ilo.mjs')).replace(/^import [^;]+;/,''),context);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(el('action').disabled,true);
  return {el,sessionStorage};
}

test('a draft fills only the matching ordinary ILO amount once and never submits it',async()=>{
  const pol=await openIlo(draft);
  assert.equal(pol.el('source-amount').value,'120');
  assert.equal(pol.el('source-quote').textContent,'108');
  assert.equal(pol.el('source-ilo-agr').textContent,'20');
  assert.equal(pol.sessionStorage.size,0);
  const bot=await openIlo({...draft,chain:'677',asset:'bot-usdt',value:'120.5'},
    {chain:'677',lang:'fr',query:'asset=bot-usdt&from=one-touch'});
  assert.equal(bot.el('amount').value,'120,5');
  assert.equal(bot.el('source-amount').value,'');
  assert.equal(bot.sessionStorage.size,0);
});

test('stale, switched and malformed quotes and URL amounts never populate the ILO form',async()=>{
  for(const patch of [{at:Date.now()-120001},{at:Date.now()+600000},{at:null},{chain:'677'},{asset:'bot-usdt'},
    {address:polygon.root},{value:'0'},{value:'1e3'},{value:'1.0000001'}]){
    const {el,sessionStorage}=await openIlo({...draft,...patch});
    assert.equal(el('source-amount').value,'');
    assert.equal(sessionStorage.size,0);
  }
  for(const opts of [{address:polygon.root},{query:'asset=pol-usdc&amount=120'},{query:'asset=pol-usdc&from=one-touch&ref='+owner},
    {query:'asset=bot-usdt&from=one-touch'}]){
    const {el}=await openIlo(draft,opts);
    assert.equal(el('source-amount').value,'');
    assert.equal(el('amount').value,'');
  }
});
