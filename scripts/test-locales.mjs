import assert from 'node:assert/strict';
import {access,readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';

const file=path=>readFile(new URL('../dist/'+path,import.meta.url),'utf8');
const languages={ko:'ko',en:'en',zh:'zh-Hans',ja:'ja',fr:'fr',ru:'ru'};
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
    if(lang==='en')assert.match(html,/USDR issued in this ILO cannot be automatically redeemed for USDT\./);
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
    assert.equal([...html.match(/<select[^>]*data-language[^>]*>([\s\S]*?)<\/select>/)[1].matchAll(/<option /g)].length,6);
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

test('English ILO keeps new BOT contributions closed while existing member actions stay available',async()=>{
  const html=await file('en/ilo/index.html');
  assert.match(html,/<p class="note" id="bot-payment-note" hidden>New BOT contributions and the related USDT approvals are temporarily suspended\. Membership registration and access to existing history, claims, and refunds remain available\.<\/p>/);
  assert.match(html,/<p id="pol-preview" class="note">Polygon V2 preview: 1 USDC is assumed to issue 1 USDR and 1 AGR\. Contributions are not yet open\.<\/p>/);
  const ilo=await file('l/en/ilo.mjs');
  const sale=await file('l/en/sale.mjs');
  assert.match(ilo,/BOT new contributions temporarily suspended/);
  assert.match(sale,/BOT new contributions temporarily suspended/);
  assert.doesNotMatch(ilo,/BOT 신규 납입/);
  assert.doesNotMatch(sale,/BOT 신규 납입/);
});

test('English ILO states the actual-contribution settlement rule and hard cap',async()=>{
  const html=await file('en/ilo/index.html');
  assert.match(html,/<p id="settlement-terms" class="note">When the offering closes or reaches its hard cap, settlement is based on the actual amount contributed\. There is no minimum raise or separate settlement deadline\.<\/p>/);
  assert.doesNotMatch(html,/reaching high|set to be real money/);
});

test('English BOT immediate issuance labels identify contribution, USDR and reserve amounts',async()=>{
  const html=await file('en/ilo/index.html');
  assert.match(html,/<section id="immediate-issue" class="vesting">\s*<h3>Issued immediately<\/h3>/);
  assert.match(html,/<dt>Contribution value<\/dt><dd><output id="bot-gross"/);
  assert.match(html,/<dt>Estimated amount received<\/dt><dd><output id="issued-usdr"/);
  assert.match(html,/<dt>Withdrawal reserve allocation at settlement<\/dt><dd><output id="exit-reserve"/);
});

test('English ILO identifies the investment standards and pending collateral review',async()=>{
  const html=await file('en/ilo/index.html');
  assert.match(html,/<details class="investment-policy"><summary>Investment pool operating standards · Collateral ratio under review<\/summary>/);
  assert.match(html,/<p>27% of each new contribution is allocated to the withdrawal reserve\. The operational target is to maintain a reserve of at least 27% at all times\./);
  assert.match(html,/<p>We plan to diversify across Bybit, Binance, and on-chain venues on Polygon and BOT\. As of the same reference date, we reconcile unrecovered principal against withdrawable deposits\. Business collateral includes only the recoverable amount after deducting senior claims and disposal costs\. After excluding duplicate collateral, we disclose the valuation date and measured collateral ratio\.<\/p>/);
  assert.match(html,/<p>A system is classified as a risk if any one of the methods for investing, recovering funds, or adding capital cannot be verified\.<\/p>/);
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
