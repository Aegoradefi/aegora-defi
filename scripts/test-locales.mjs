import assert from 'node:assert/strict';
import {access,readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';

const file=path=>readFile(new URL('../dist/'+path,import.meta.url),'utf8');
const languages={ko:'ko',zh:'zh-Hans',ja:'ja',fr:'fr',ru:'ru'};
const ids=['pol-usdc','bot-usdt','bnb-usdt'];
const wholeAmountMessages={
  ko:'소수점 없이 0보다 큰 정수 금액을 입력하세요.',
  zh:'请输入大于 0 的整数金额，不要使用小数。',
  ja:'小数点を使わず、0 より大きい整数の金額を入力してください。',
  fr:'Saisissez un montant entier supérieur à 0, sans décimales.',
  ru:'Введите целую сумму больше 0, без дробной части.'
};
const refundLabels={
  ko:['이 지갑은 이미 환급받았습니다.','이 지갑에 환급할 납입금이 없습니다.'],
  zh:['此钱包已收到退款。','此钱包没有可退还的缴款。'],
  ja:['このウォレットはすでに返金を受け取っています。','このウォレットに返金対象の払込金はありません。'],
  fr:['Ce portefeuille a déjà reçu le remboursement.','Ce portefeuille n’a aucun versement remboursable.'],
  ru:['Этот кошелёк уже получил возврат.','У этого кошелька нет взносов к возврату.']
};
for(const [lang,tag] of Object.entries(languages)){
  test(lang+' serves a localized ILO with three asset tabs and a dashboard link',async()=>{
    const html=await file(lang+'/index.html');
    assert.equal(html,await file(lang+'/ilo/index.html'));
    for(const id of ['source-amount','amount'])
      assert.match(html,new RegExp('<input id="'+id+'" inputmode="numeric"[^>]*aria-describedby="[^"]+"'));
    for(const id of ['source-error','amount-error'])
      assert.ok(html.includes('<p id="'+id+'" role="alert" hidden>'+wholeAmountMessages[lang]+'</p>'));
    assert.ok(html.includes('/ilo.mjs?v=release-20261227-ilo-whole'));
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
  test(lang+' checks asset tabs, quotes and switching languages after selecting a tab',async()=>{
    const nodes=new Map();
    function element(id){
      if(!nodes.has(id))nodes.set(id,{id,value:'',textContent:'',setAttribute(key,value){this[key]=value;},addEventListener(key,fn){this[key]=fn;},focus(){}});
      return nodes.get(id);
    }
    const tabs=ids.map(element),unit=element('unit');
    let change,nextUrl;
    const document={documentElement:{lang:tag},getElementById:element,querySelectorAll:s=>s.startsWith('.asset-tabs')?tabs:[unit],
      addEventListener(event,fn){if(event==='change')change=fn;}};
    const ref='0x0000000000000000000000000000000000000001';
    const location={
      href:'https://example.com/'+lang+'/ilo/?asset=pol-usdc&ref='+ref+'&sig=0x1234#ilo',
      get pathname(){return new URL(this.href).pathname;},
      get search(){return new URL(this.href).search;},
      get hash(){return new URL(this.href).hash;},
      assign(url){nextUrl=url;}
    };
    let fetched=0;
    const context=vm.createContext({document,URL,URLSearchParams,location,localStorage:{getItem(){},setItem(){}},
      history:{replaceState:(_,__,url)=>{location.href=url.href;}},setInterval(){},
      window:{AegoraAccount:{address:null,paint(){}},addEventListener(){}},ethers,
      AegoraChains:{bot:{name:'BOT Chain',id:677n},polygon:{name:'Polygon PoS',id:137n}},
      fetch:async path=>{assert.equal(path,'/ilo-config.json');fetched++;return {ok:true,json:async()=>({'bot-usdt':{sale:null,gsAGR:null},'pol-usdc':{sale:null,gsAGR:null}})};}});
    vm.runInContext(await file('language.js'),context);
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
    for(const invalid of ['120.5','120,5','120.0','120,0','120.','120,','1e2','+120','-120','0']){
      sourceAmount.value=invalid;sourceAmount.input();
      assert.equal(element('source-quote').textContent,'—',invalid);
      assert.equal(element('source-gross').textContent,'—',invalid);
      assert.equal(sourceAmount['aria-invalid'],'true',invalid);
      assert.equal(element('source-error').hidden,false,invalid);
    }
    sourceAmount.value='';sourceAmount.input();
    assert.equal(element('source-error').hidden,true);
    sourceAmount.value='120';sourceAmount.input();
    assert.equal(element('source-quote').textContent,'120');
    assert.equal(element('source-error').hidden,true);
    assert.equal(nodes.has('source-ilo-agr'),false);
    assert.equal(nodes.has('source-regular-agr'),false);
    element('bot-usdt').onclick();
    const input=element('amount');
    input.value='120';input.input();
    assert.equal(element('quote').textContent,'20');
    for(const invalid of ['120.5','120,5','120.0','120,0','120.','120,','1e2','+120','-120','0']){
      input.value=invalid;input.input();
      for(const id of ['quote','bot-gross','issued-usdr','exit-reserve','ilo-available'])
        assert.equal(element(id).textContent,'—',invalid+' '+id);
      assert.equal(input['aria-invalid'],'true',invalid);
      assert.equal(element('amount-error').hidden,false,invalid);
      assert.equal(element('action').disabled,true);
    }
    input.value='';input.input();
    assert.equal(element('amount-error').hidden,true);
    input.value='121';input.input();
    assert.equal(element('issued-usdr').textContent,new Intl.NumberFormat(tag).format(108.9));
    assert.equal(element('amount-error').hidden,true);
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
    const nextLanguage=lang==='fr'?'ko':'fr';
    change({target:{value:nextLanguage,matches:selector=>selector==='select[data-language]'}});
    assert.equal(nextUrl,'/'+nextLanguage+'/ilo/?asset=bnb-usdt&ref='+ref+'&sig=0x1234&refAsset=pol-usdc#ilo');
    assert.equal(element('phase').textContent,phase);
    assert.equal(element('pol-asset-note').hidden,true);
    assert.equal(element('action').disabled,true);
    sourceAmount.value='121';sourceAmount.input();
    assert.equal(element('source-quote').textContent,['fr','ru'].includes(lang)?'108,9':'108.9');
    sourceAmount.value='120.5';sourceAmount.input();
    assert.equal(element('source-quote').textContent,'—');
    assert.equal(element('source-error').hidden,false);
    sourceAmount.value='120';sourceAmount.input();
    assert.equal(element('source-quote').textContent,'108');
    assert.equal(element('source-error').hidden,true);
    assert.equal(nodes.has('source-ilo-agr'),false);
    assert.equal(nodes.has('source-regular-agr'),false);
    assert.equal(element('stable-form').hidden,true);
    await element('action').onclick();
    element('bot-usdt').onclick();
    assert.equal(unit.textContent,'USDT');
    assert.equal(element('stable-form').hidden,false);
    assert.equal(input.value,'');
    assert.equal(new URL(location.href).searchParams.get('ref'),ref);
    assert.equal(fetched,1);
    // Exercise the amount-dependent action with a local test double; never invoke it.
    const openSale={registry:{},member:{level:2n},regularOpen:true,regularPrice:12000000n,directAgr:true,
      immediate:true,finalized:false,depositPaused:false,settleBy:0n,now:1n,endsAt:2n,totalRaised:0n,
      HARD_CAP:200000000000n,balance:1000000000n,allowance:1000000000n};
    context.mockSale=openSale;
    vm.runInContext('loaded=mockSale; account="0x1111111111111111111111111111111111111111"; paint()',context);
    input.value='120';input.input();
    assert.equal(vm.runInContext('quantity()',context),120000000n);
    assert.equal(element('action').disabled,false);
    input.value='120.5';input.input();
    assert.equal(vm.runInContext('quantity()',context),0n);
    assert.equal(element('action').disabled,true);
    // A held deposit and legacy join/claims/refunds remain determined by the existing sale rules.
    context.mockSale={...openSale,depositPaused:true};
    vm.runInContext('loaded=mockSale; paint()',context);
    assert.equal(element('action').disabled,true);
    for(const sale of [
      {...openSale,depositPaused:true,finalized:true,credit:1n},
      {...openSale,depositPaused:true,finalized:true,credit:0n,referralCredit:1n},
      {...openSale,depositPaused:true,regularOpen:false,settleBy:1n,now:2n,contributed:1n,symbol:'USDT'}
    ]){
      context.mockSale=sale;
      vm.runInContext('loaded=mockSale; paint()',context);
      assert.equal(element('action').disabled,false);
      assert.equal(input.disabled,true);
    }
    const refundWindow={...openSale,depositPaused:true,regularOpen:false,endsAt:3n,settleBy:4n,now:4n,
      symbol:'USDT',contributed:120000000n,refunded:false};
    const view=sale=>{
      context.mockSale=sale;
      vm.runInContext('loaded=mockSale; paint()',context);
    };
    view(refundWindow);
    const refundPhase=element('phase').textContent;
    const refundAction=element('action').textContent;
    assert.equal(element('action').disabled,false);
    for(const [index,change] of [{refunded:true},{contributed:0n}].entries()){
      view({...refundWindow,...change});
      assert.equal(element('phase').textContent,refundPhase);
      assert.equal(element('action').disabled,true);
      assert.equal(element('action').textContent,refundLabels[lang][index]);
    }
    view(refundWindow);
    assert.equal(element('action').textContent,refundAction);
    assert.equal(element('action').disabled,false);
  });
}
test('the language switch preserves referral and selected payment asset',async()=>{
  const source=await file('language.js');let change,result;
  const location={pathname:'/ko/ilo/',search:'?asset=pol-usdc&ref=x',hash:'',assign:url=>result=url};
  vm.runInNewContext(source,{location,URLSearchParams,localStorage:{setItem(){}},document:{addEventListener:(_,fn)=>change=fn}});
  change({target:{value:'fr',matches:()=>true}});
  assert.equal(result,'/fr/ilo/?asset=pol-usdc&ref=x');
});

test('dashboard guide uses the same localized ILO route as its navigation',async()=>{
  const source=await file('app.js');
  assert.match(source,/모집 조건과 참여 상태는 <a href="'\+iloPath\(\)\+'">1차 ILO 모집<\/a>/);
  assert.doesNotMatch(source,/<a href="\/ilo\/">1차 ILO 모집<\/a>/);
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
