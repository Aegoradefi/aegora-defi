import assert from 'node:assert/strict';
import {access,readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';

const file=path=>readFile(new URL('../dist/'+path,import.meta.url),'utf8');
const languages={ko:'ko',zh:'zh-Hans',ja:'ja',fr:'fr',ru:'ru'};
const ids=['pol-usdc','bot-usdt','bnb-usdt'];
for(const [lang,tag] of Object.entries(languages)){
  test(lang+' serves a localized ILO with three asset tabs and a dashboard link',async()=>{
    const html=await file(lang+'/index.html');
    assert.equal(html,await file(lang+'/ilo/index.html'));
    assert.doesNotMatch(html,/<input[^>]*type="file"/i);
    assert.match(html,/<p id="bnb-note" hidden>[^<]+<\/p>/);
    assert.match(html,/<p id="pol-preview" class="note">[^<]*Polygon[^<]*<\/p>/);
    assert.doesNotMatch(html,/id="source-(?:ilo|regular)-agr"/);
    assert.match(html,/<time id="ilo-start" datetime="2026-12-06T00:00:00Z">2026-12-06 00:00 UTC<\/time>/);
    assert.match(html,/<time id="ilo-official" datetime="2026-12-14">2026-12-14<\/time>/);
    assert.match(html,/<span id="unit-price">24<\/span>/);
    assert.match(html,/<span id="lot-output">4 AGR \+ 21\.6 USDR<\/span>/);
    assert.match(html,/<p id="regular-price-info">[^<]*12/);
    assert.ok(html.includes('href="/dashboard/?lang='+lang+'&amp;menu=open"'));
    assert.ok(!html.includes('view=invite'));
    assert.match(html,/<section id="ilo"[^>]*>\s*<div class="heading"><h1 id="ilo-title">/);
    assert.doesNotMatch(html,/id="(?:terms|my-referrals|invite-link|copy-invite|branch-[^"]+|child-count|children[^"]*)"/);
    assert.match(html,/<p id="referral-terms">[^<]*10\s*%/);
    assert.match(html,new RegExp('lang="'+tag+'"'));
    assert.doesNotMatch(html,/Polygon ATH|operator|\/core|<aside/);
    assert.ok(html.includes('href="/dashboard/?lang='+lang+'#dashboard"'));
    assert.deepEqual([...html.matchAll(/role="tab" id="([^"]+)"/g)].map(match=>match[1]),ids);
    assert.equal([...html.match(/<select[^>]*data-language[^>]*>([\s\S]*?)<\/select>/)[1].matchAll(/<option /g)].length,5);
    for(const [,path] of html.matchAll(/(?:href|src)="(\/[^"?#]*)(?:[?#][^"]*)?"/g)){
      await access(new URL('../dist'+path+(path.endsWith('/')?'index.html':''),import.meta.url));
    }
    for(const path of ['dashboard/index.html','operator/index.html','signin/index.html','core/index.html']){
      await assert.rejects(file(lang+'/'+path),{code:'ENOENT'});
    }
  });
  test(lang+' quotes stablecoins at par and keeps undeployed routes closed',async()=>{
    const nodes=new Map();
    function element(id){
      if(!nodes.has(id))nodes.set(id,{id,value:'',textContent:'',setAttribute(key,value){this[key]=value;},addEventListener(key,fn){this[key]=fn;},focus(){}});
      return nodes.get(id);
    }
    const tabs=ids.map(element),unit=element('unit');
    const document={documentElement:{lang:tag},getElementById:element,querySelectorAll:s=>s.startsWith('.asset-tabs')?tabs:[unit]};
    const location={href:'https://example.com/'+lang+'/?asset=pol-usdc&ref=abc'};
    let fetched=0;
    const context=vm.createContext({document,URL,location,history:{replaceState:(_,__,url)=>{location.href=url.href;}},setInterval(){},
      window:{AegoraAccount:{address:null,paint(){}},addEventListener(){}},ethers,
      AegoraChains:{bot:{name:'BOT Chain',id:677n},polygon:{name:'Polygon PoS',id:137n}},
      fetch:async path=>{assert.equal(path,'/ilo-config.json');fetched++;return {ok:true,json:async()=>({'bot-usdt':{sale:null,gsAGR:null},'pol-usdc':{sale:null,gsAGR:null}})};}});
    vm.runInContext((await file('l/'+lang+'/sale.mjs')).replaceAll('export ',''),context);
    vm.runInContext((await file('l/'+lang+'/ilo.mjs')).replace(/^import [^;]+;/,''),context);
    await new Promise(r=>setImmediate(r));
    assert.equal(element('source-note').hidden,false);
    const phase=element('phase').textContent;
    assert.ok(phase);
    assert.equal(unit.textContent,'USDC');assert.equal(element('stable-form').hidden,true);assert.equal(element('action').disabled,true);
    const sourceAmount=element('source-amount');
    sourceAmount.value='120';sourceAmount.input();
    assert.equal(element('source-quote').textContent,'120');
    assert.equal(nodes.has('source-ilo-agr'),false);
    assert.equal(nodes.has('source-regular-agr'),false);
    element('bot-usdt').onclick();
    const input=element('amount');input.value=['fr','ru'].includes(lang)?'12,6':'12.6';input.input();
    assert.equal(element('quote').textContent,new Intl.NumberFormat(tag).format(2.1));
    assert.equal(element('output-symbol').textContent,'AGR');
    input.value='120';input.input();
    assert.equal(element('quote').textContent,'20');
    assert.equal(element('bot-gross').textContent,'120');
    assert.equal(element('issued-usdr').textContent,'108');
    assert.equal(element('exit-reserve').textContent,new Intl.NumberFormat(tag).format(32.4));
    assert.equal(element('immediate-issue').hidden,false);
    assert.equal(element('vesting').hidden,true);
    assert.equal(element('source-note').hidden,true);
    tabs[2].onclick();assert.equal(element('bnb-note').hidden,false);
    assert.equal(element('phase').textContent,phase);
    assert.equal(element('pol-asset-note').hidden,true);
    assert.equal(element('action').disabled,true);
    sourceAmount.value='120';sourceAmount.input();
    assert.equal(element('source-quote').textContent,'108');
    assert.equal(nodes.has('source-ilo-agr'),false);
    assert.equal(nodes.has('source-regular-agr'),false);
    assert.equal(element('stable-form').hidden,true);
    await element('action').onclick();
    element('bot-usdt').onclick();
    assert.equal(unit.textContent,'USDT');
    assert.equal(element('stable-form').hidden,false);
    assert.equal(input.value,'');
    assert.equal(new URL(location.href).searchParams.get('ref'),'abc');
    assert.equal(fetched,1);
  });
}
test('the language switch preserves referral and selected payment asset',async()=>{
  const source=await file('language.js');let change,result;
  const location={pathname:'/ko/ilo/',search:'?asset=pol-usdc&ref=x',hash:'',assign:url=>result=url};
  vm.runInNewContext(source,{location,URLSearchParams,localStorage:{setItem(){}},document:{addEventListener:(_,fn)=>change=fn}});
  change({target:{value:'fr',matches:()=>true}});
  assert.equal(result,'/fr/ilo/?asset=pol-usdc&ref=x');
});

test('explicit ILO return language wins over saved preferences and works without storage',async()=>{
  const source=await file('language.js');
  const cases=[
    {path:'/ilo/',query:'lang=fr',saved:null,want:'/fr/ilo/'},
    {path:'/ilo/',query:'lang=ja',saved:'ru',want:'/ja/ilo/'},
    {path:'/ilo/',query:'lang=zh',blocked:true,want:'/zh/ilo/'},
    {path:'/ilo/',query:'lang=ko',saved:'fr',want:null},
    {path:'/ilo/',query:'lang=unknown',saved:'ru',want:'/ru/ilo/'},
    {path:'/ilo/',query:'',blocked:true,want:null},
    {path:'/ilo/',query:'',saved:'fr',want:'/fr/ilo/'},
    {path:'/fr/ilo/',query:'lang=ko',saved:'ru',want:null}
  ];
  for(const {path,query,saved,blocked,want} of cases){
    const search='?'+[query,'asset=pol-usdc','ref=example','sig=proof'].filter(Boolean).join('&');
    const hash='#ilo';
    let result=null;
    const localStorage={
      getItem(){if(blocked)throw Error('Storage unavailable');return saved;},
      setItem(){if(blocked)throw Error('Storage unavailable');}
    };
    vm.runInNewContext(source,{
      URLSearchParams,localStorage,location:{pathname:path,search,hash,replace:url=>result=url},
      document:{addEventListener(){}}
    });
    assert.equal(result,want===null?null:want+search+hash,path+search+' (saved='+saved+', blocked='+blocked+')');
  }
});

test('home wallet button is network-neutral and preserves direct and invitation routes',async()=>{
  const source=await file('introduction/home.js');
  const html=await file('index.html');
  assert.match(html,/<a class="button primary" href="\/membership\/\?chain=137" data-app-link>지갑 연결<\/a>/);
  const labels={ko:'지갑 연결',en:'Connect wallet',zh:'连接钱包',ja:'ウォレットを接続',
    fr:'Connecter un portefeuille',ru:'Подключить кошелёк'};
  const cases=[['','137'],['ref=old&sig=proof',null],['recommId=old',null],
    ['ref=new&chain=137','137'],['chain=677','677'],['chain=56','56']];
  for(const [lang,label] of Object.entries(labels)){
    for(const [query,route] of cases){
      const params=new URLSearchParams(query);
      if(lang!=='ko') params.set('lang',lang);
      const button={href:'https://example.org/membership/?chain=137',matches:()=>true,hasAttribute:()=>false};
      const element={setAttribute(){},addEventListener(){}};
      const document={documentElement:{},querySelector:()=>element,querySelectorAll:()=>[button],addEventListener(){},
        createTreeWalker:()=>({nextNode:()=>null}),title:''};
      vm.runInNewContext(source,{URL,URLSearchParams,document,NodeFilter:{SHOW_TEXT:4},location:{search:params.toString()}});
      const url=new URL(button.href);
      assert.equal(url.pathname,'/membership/');
      assert.equal(url.searchParams.get('chain'),route);
      assert.equal(button.textContent,label);
      for(const [key,value] of params) assert.equal(url.searchParams.get(key),value);
    }
  }
});

test('only the BOT tab has a purchase contract and the other tabs cannot load extra transaction modules',async()=>{
  const config=JSON.parse(await file('ilo-config.json'));
  assert.ok(ethers.isAddress(config['bot-usdt'].sale));
  assert.deepEqual(config['bnb-usdt'],{});
  assert.deepEqual(Object.keys(config['pol-usdc']).sort(),['agr','gsAGR','sale','vault']);
  assert.equal(config['pol-usdc'].sale,null);
  for(const language of Object.keys(languages)){
    const html=await file(language+'/ilo/index.html');
    const modules=[...html.matchAll(/<script type="module" src="([^"?]+)/g)].map(m=>m[1]);
    assert.deepEqual(modules,['/l/'+language+'/usdr.mjs','/l/'+language+'/ilo.mjs','/membership/fee-review.mjs']);
  }
});
