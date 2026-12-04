import assert from 'node:assert/strict';
import {access,readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';

const file=path=>readFile(new URL('../dist/'+path,import.meta.url),'utf8');
const languages={ko:'ko',zh:'zh-Hans',ja:'ja',fr:'fr',ru:'ru'};
const ids=['bot-usdt','pol-usdc','bnb-usdt','pol-ath'];
for(const [lang,tag] of Object.entries(languages)){
  test(lang+' serves a localized ILO with four asset tabs and a dashboard link',async()=>{
    const html=await file(lang+'/index.html');
    assert.equal(html,await file(lang+'/ilo/index.html'));
    assert.match(html,new RegExp('lang="'+tag+'"'));
    assert.doesNotMatch(html,/operator|\/core|<aside/);
    assert.ok(html.includes('href="/dashboard/?lang='+lang+'#dashboard"'));
    assert.deepEqual([...html.matchAll(/role="tab" id="([^"]+)"/g)].map(match=>match[1]),ids);
    assert.equal([...html.matchAll(/<option /g)].length,5);
    for(const [,path] of html.matchAll(/(?:href|src)="(\/[^"?#]*)(?:[?#][^"]*)?"/g)){
      await access(new URL('../dist'+path+(path.endsWith('/')?'index.html':''),import.meta.url));
    }
    for(const path of ['dashboard/index.html','operator/index.html','signin/index.html','core/index.html']){
      await assert.rejects(file(lang+'/'+path),{code:'ENOENT'});
    }
  });
  test(lang+' changes the payment chain and disables the ATH transaction panel',async()=>{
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
    vm.runInContext((await file('l/'+lang+'/ilo.mjs')).replace(/^import [^;]+;/,''),context);
    await new Promise(r=>setImmediate(r));
    assert.equal(unit.textContent,'USDC');assert.equal(element('stable-form').hidden,true);assert.equal(element('action').disabled,true);tabs[0].onclick();
    const input=element('amount');input.value=['fr','ru'].includes(lang)?'12,6':'12.6';input.input();
    assert.equal(element('quote').textContent,new Intl.NumberFormat(tag).format(1.05));
    assert.equal(element('quote-token').textContent,'AGR');
    element('vesting-days').value='0';input.value='24';input.input();assert.equal(element('quote').textContent,'2');input.value='288';input.input();
    assert.equal(element('quote').textContent,'24');
    assert.equal(element('ilo-available').textContent,'12');
    let prior=0n, sum=0n;
    for(let day=1;day<=360;day++){
      element('vesting-days').value=String(day);element('vesting-days').input();
      const units=ethers.parseUnits(element('ilo-dailyUnlock').textContent.replace(',','.'),9);
      assert.ok(units>prior);prior=units;sum+=units;
      if(day===180)assert.equal(element('ilo-available').textContent.replace(',','.'),'13.504155124');
    }
    assert.equal(sum,6_000_000_000n);
    assert.equal(element('ilo-available').textContent,'18');
    element('vesting-days').value=element('vesting-days').max;element('vesting-days').input();
    assert.equal(element('ilo-available').textContent,'24');
    tabs[2].onclick();assert.equal(element('bnb-note').hidden,false);
    assert.equal(element('stable-form').hidden,true);
    tabs[3].onclick();
    assert.equal(element('stable-form').hidden,true);
    assert.equal(element('ath-note').hidden,false);
    assert.equal(element('action').disabled,true);
    assert.equal(tabs[3]['aria-selected'],'true');
    await element('action').onclick();
    tabs[0].onclick();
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
  vm.runInNewContext(source,{location,localStorage:{setItem(){}},document:{addEventListener:(_,fn)=>change=fn}});
  change({target:{value:'fr',matches:()=>true}});
  assert.equal(result,'/fr/ilo/?asset=pol-usdc&ref=x');
});
