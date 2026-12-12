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
    assert.match(html,/<p id="pol-preview" class="note">[^<]+<\/p>/);
    assert.doesNotMatch(html,/id="(?:ilo-start|ilo-official|amount|immediate-issue|regular-price-info)"/);
    assert.match(html,/id="bot-contributed"/);
    assert.match(html,/id="bot-payment-note" hidden>[^<]+/);
    assert.match(html,/id="pol-preview" class="note">[^<]+USDC/);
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
    const tabs=ids.map(element),unit=element('polygon-unit');
    const document={documentElement:{lang:tag},getElementById:element,querySelectorAll:s=>s.startsWith('.asset-tabs')?tabs:[unit]};
    const location={href:'https://example.com/'+lang+'/ilo/'};
    let fetched=0;
    const context=vm.createContext({document,URL,location,history:{replaceState:(_,__,url)=>{location.href=url.href;}},setInterval(){},
      window:{AegoraAccount:{chainId:677n,address:null,paint(){}},addEventListener(){}},ethers,
      AegoraChains:{bot:{name:'BOT Chain',id:677n},polygon:{name:'Polygon PoS',id:137n}},
      fetch:async path=>{assert.equal(path,'/ilo-config.json');fetched++;return {ok:true,json:async()=>({'bot-usdt':{sale:null,gsAGR:null},'pol-usdc':{sale:null,gsAGR:null}})};}});
    vm.runInContext((await file('l/'+lang+'/sale.mjs')).replaceAll('export ',''),context);
    vm.runInContext((await file('l/'+lang+'/ilo.mjs')).replace(/^import [^;]+;/,''),context);
    await new Promise(r=>setImmediate(r));
    assert.equal(element('source-note').hidden,false);
    assert.equal(element('pol-usdc')['aria-selected'],'true');
    const phase=element('phase').textContent;
    assert.ok(phase);
    assert.equal(unit.textContent,'USDC');assert.equal(element('stable-form').hidden,true);assert.equal(element('action').disabled,true);
    const sourceAmount=element('source-amount');
    sourceAmount.value='120';sourceAmount.input();
    assert.equal(element('source-quote').textContent,'108');
    assert.equal(element('source-ilo-agr').textContent,'20');
    assert.equal(element('source-regular-agr').textContent,'10');
    element('bot-usdt').onclick();
    assert.equal(element('source-note').hidden,true);
    assert.equal(element('bot-payment-note').hidden,false);
    assert.equal(element('stable-form').hidden,false);
    assert.equal(element('action').disabled,true);
    await element('action').onclick();
    tabs[2].onclick();
    assert.equal(element('bnb-note').hidden,false);
    assert.equal(element('source-note').hidden,true);
    assert.equal(element('pol-asset-note').hidden,true);
    assert.equal(element('stable-form').hidden,true);
    assert.equal(element('action').disabled,true);
    await element('action').onclick();
    tabs[0].onclick();
    assert.equal(element('phase').textContent,phase);
    assert.equal(sourceAmount.value,'');
    sourceAmount.value=['fr','ru'].includes(lang)?'12,6':'12.6';sourceAmount.input();
    assert.equal(element('source-ilo-agr').textContent,['fr','ru'].includes(lang)?'2,1':'2.1');
    assert.equal(new URL(location.href).searchParams.get('asset'),'pol-usdc');
    assert.equal(fetched,1);
  });
}
test('the language switch preserves referral and selected payment asset',async()=>{
  const source=await file('language.js');let change,result;
  const location={pathname:'/ko/ilo/',search:'?asset=pol-usdc&ref=x',hash:'',assign:url=>result=url};
  vm.runInNewContext(source,{location,localStorage:{setItem(){}},document:{addEventListener:(_,fn)=>change=fn}});
  change({target:{value:'fr',matches:()=>true}});
  assert.equal(result,'/fr/ilo/?asset=pol-usdc&ref=x');
});

test('home uses a neutral wallet label and names the network on directed links',async()=>{
  const source=await file('introduction/home.js');
  for(const [search,route,label] of [['','137',''],['?ref=old&sig=proof',null,'BOT'],
      ['?recommId=old',null,'BOT'],['?ref=new&chain=137','137','Polygon'],['?chain=677','677','BOT'],['?chain=56','56','BNB']]){
    const button={href:'https://example.org/membership/?chain=137',matches:()=>true};
    const element={setAttribute(){},addEventListener(){}};
    const document={documentElement:{},querySelector:()=>element,querySelectorAll:()=>[button],addEventListener(){}};
    vm.runInNewContext(source,{URL,URLSearchParams,document,location:{search}});
    const url=new URL(button.href);
    assert.equal(url.searchParams.get('chain'),route);
    assert.equal(button.textContent,label ? label+' 지갑 연결' : '지갑 연결');
    for(const [key,value] of new URLSearchParams(search))assert.equal(url.searchParams.get(key),value);
  }
});

test('old clients see no purchase targets, while claims use the original BOT contracts',async()=>{
  const config=JSON.parse(await file('ilo-config.json'));
  const original=JSON.parse(await readFile(new URL('../closed-beta/ilo-config.json',import.meta.url),'utf8'));
  assert.ok(ethers.isAddress(config['bot-usdt'].legacy.sale));
  assert.deepEqual(config['bot-usdt'].legacy,original['bot-usdt']);
  for(const key of ['sale','gsAGR','vault','agr']){
    assert.equal(config['bot-usdt'][key],null);
    assert.equal(config['pol-usdc'][key],null);
  }
  assert.deepEqual(config['bnb-usdt'],{});
  assert.deepEqual(Object.keys(config['pol-usdc']).sort(),['agr','gsAGR','sale','vault']);
  assert.equal(config['pol-usdc'].sale,null);
  for(const language of Object.keys(languages)){
    const html=await file(language+'/ilo/index.html');
    const modules=[...html.matchAll(/<script type="module" src="([^"?]+)/g)].map(m=>m[1]);
    assert.deepEqual(modules,['/l/'+language+'/usdr.mjs','/l/'+language+'/ilo.mjs']);
  }
});

test('custody plans are distinct from current deposit availability', async()=>{
  const home=await file('index.html'),terms=await file('whitepapers/terms/index.html');
  const deck=await readFile(new URL('../docs/introduction-deck.ko.html',import.meta.url),'utf8');
  assert.doesNotMatch(home+terms+deck,/asset=bot-usdt|사전 납입 시작일|현재 ILO 납입은 BOT|신규 자금은 Polygon|BOT는 향후 확장용/);
  for(const page of [home,terms,deck]) assert.match(page,/POL·BNB·BOT[^<]*예치[^<]*계획/);
  assert.match(home,/href="\/whitepapers\/terms\/#collateral-plan"/);
  assert.match(terms,/id="collateral-plan"/);
  assert.match(terms,/현재 이 사이트에서는 신규 납입을 받지 않습니다/);
  assert.match(terms,/기존 BOT 계약은 체인에 남아/);
  assert.match(home,/네이티브 USDC 기준으로 예상 수량만/);
});

test('the homepage custody explanation and its whitepaper link are translated in every language',async()=>{
  const html=await file('index.html'),source=await file('introduction/home.js');
  const translations=vm.runInNewContext(source.slice(0,source.indexOf('const localeOptions'))+'\ntranslations');
  const sections=html.match(/<section class="protocol wrap"[^]*?<\/section>/)[0];
  const messages=[...sections.matchAll(/>([^<>]*[가-힣][^<>]*)</g)].map(m=>m[1].trim());
  for(const message of messages){
    const values=translations[message];
    assert.equal(values?.length,5,message);
    for(const value of values){
      assert.ok(value.trim().length>0 && !/[가-힣]/.test(value),value);
      if(message.includes('POL·BNB·BOT'))assert.match(value,/POL.*BNB.*BOT/);
    }
  }
});
