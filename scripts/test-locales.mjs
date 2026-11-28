import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import {createRequire} from 'node:module';

const ethers=createRequire(import.meta.url)('../dist/evm/ethers.umd.min.js');

const file = path => readFile(new URL('../dist/'+path,import.meta.url),'utf8');
const languages = {ko:'ko',zh:'zh-Hans',ja:'ja',fr:'fr',ru:'ru'};
const views = ['dashboard','stake','swap','reward','gov','activity','lab','intake','console','regression','bottest'];

for (const [lang,tag] of Object.entries(languages)) {
  test(lang+' documents, dashboard views, and simulator', async () => {
    const base = lang+'/';
    const shell = await file(base+'dashboard/index.html');
    assert.equal(await file(base+'index.html'),await file(base+'ilo/index.html'));
    assert.doesNotMatch(await file(base+'index.html'), /<aside\b|<nav\b/);
    assert.ok((await file(base+'index.html')).includes('/'+lang+'/dashboard/#dashboard'));
    for (const page of ['index.html','dashboard/index.html','ilo/index.html','operator/index.html','404.html']) {
      const html = await file(base+page);
      assert.ok(html.includes('lang="'+tag+'"'));
      assert.match(html,new RegExp('value="'+lang+'"[^>]+selected'));
      const languageMenu=html.match(/<select [^>]*data-language[^>]*>([\s\S]*?)<\/select>/)?.[1];
      assert.equal((languageMenu?.match(/<option /g)||[]).length,5);
      assert.match(html,/<span class="locale-switch"[^>]+><svg aria-hidden="true"/);
      assert.match(html,/<select [^>]*data-language aria-label="[^"]+"/);
      if (page==='ilo/index.html') assert.match(html,/<a class="brand"[^>]*aria-label="[^"]+"[^>]*><img [^>]+><span class="ilo-wordmark">AEGORA<\/span><\/a>/);
      if (page==='operator/index.html') assert.match(html,/<a class="brand"[^>]*aria-label="[^"]+"[^>]*><img [^>]+><\/a>/);
      for (const [,path] of html.matchAll(/(?:href|src)="(\/[^"?#]*)(?:[?#][^"]*)?"/g)) {
        await file(path.slice(1)+(path.endsWith('/')?'index.html':''));
      }
    }
    const nodes = new Map();
    function node(id) {
      if (!nodes.has(id)) nodes.set(id,{innerHTML:'',style:{},querySelectorAll:()=>[],addEventListener(){}});
      return nodes.get(id);
    }
    node('language-menu').innerHTML = shell.match(/<template id="language-menu">(.+?)<\/template>/)[1];
    const location = {hash:''};
    const sandbox = {
      location, navigator:{userAgent:'test'}, Event,
      document:{documentElement:{lang:tag,dataset:{access:"developer"}},body:{append(){}},createElement:()=>({setAttribute(){}}),
        querySelectorAll:()=>[],querySelector:node,getElementById:node,addEventListener(){}},
      addEventListener(){},dispatchEvent(){}
    };
    sandbox.window = sandbox;
    const ctx = vm.createContext(sandbox);
    for (const [,src] of shell.matchAll(/<script (?:data-developer )?defer src="([^"]+)"/g)) {
      vm.runInContext(await file(src.slice(1)),ctx,{filename:src});
    }
    for (const view of views) {
      location.hash='#'+view;
      vm.runInContext('render()',ctx);
      assert.match(node('#main').innerHTML,/<h1>[^<]+<\/h1>/);
      assert.ok(node('#top').innerHTML.includes('href="/'+lang+'/ilo/"'));
      assert.match(node('#rail').innerHTML,/<a class="brand"[^>]+><img [^>]+><b>Aegora<\/b><\/a>/);
      assert.match(node('#top').innerHTML,/<a class="top-brand"[^>]+><img [^>]+><\/a>/);
      assert.doesNotMatch(node('#top').innerHTML, /deskcrumb|<strong>/);
      if (view==='dashboard') assert.match(node('#main').innerHTML,/<img class="art" src="\/aegora-hex\.png/);
      if (lang!=='ko') assert.doesNotMatch(node('#main').innerHTML,/[가-힣]/);
    }
    const failed = vm.runInContext('Scenarios.cases.map((_,i)=>Scenarios.run(i)).filter(r=>!r.passed)',ctx);
    assert.equal(failed.length,0,JSON.stringify(failed));
    const example = lang==='fr'||lang==='ru'?'12,5':'12.5';
    assert.equal(vm.runInContext('readAmount('+JSON.stringify(example)+')',ctx),12_500_000_000);
  });
  test(lang+' signed regular account sees only member routes',async()=>{
    const shell=await file(lang+'/dashboard/index.html');
    const nodes=new Map();
    function element(k){
      if(!nodes.has(k))nodes.set(k,{innerHTML:'',style:{},addEventListener(){},querySelectorAll:()=>[]});
      return nodes.get(k);
    }
    const location={hash:'#stake',replace(hash){this.hash=hash;}};
    const ctx=vm.createContext({location,Event,navigator:{userAgent:'test'},
      document:{documentElement:{lang:tag,dataset:{access:'member'}},body:{append(){}},createElement:()=>({setAttribute(){}}),
        querySelector:element,getElementById:element,querySelectorAll:()=>[],addEventListener(){}},
      addEventListener(){},dispatchEvent(){}});
    ctx.window=ctx;
    for(const [,src] of shell.matchAll(/<script defer src="([^"]+)"/g))
      vm.runInContext(await file(src.slice(1)),ctx,{filename:src});
    for(const view of ['stake','swap','reward','intake','gov','activity','dashboard']){
      location.hash='#'+view;vm.runInContext('render()',ctx);
      assert.match(element('#main').innerHTML,/<h1>[^<]+<\/h1>/);
      assert.doesNotMatch(element('#rail').innerHTML,/href="#(?:lab|regression|console|bottest)"/);
    }
    for(const view of ['lab','regression','console','bottest']){
      location.hash='#'+view;vm.runInContext('render()',ctx);assert.equal(location.hash,'#dashboard');
    }
  });
  test(lang+' paid program routes and separate signed actions',async()=>{
    const page=await file(lang+'/ilo/index.html'), operator=await file(lang+'/operator/index.html');
    assert.ok(page.includes('src="/l/'+lang+'/ags.mjs"'));
    assert.ok(operator.includes('src="/l/'+lang+'/operator/ags.mjs"'));
    assert.match(page,/<select id="mode">\s*<option value="ilo">.*?<option value="buy">.*?<option value="stake">/);
    assert.match(page,/id="action" disabled/);
    assert.match(await file(lang+'/dashboard/index.html'),/data-program="3"/);
    assert.ok((await file('l/'+lang+'/app.js')).includes('/'+lang+'/ilo/#stake'));
  });
  test(lang+' ILO estimate before contract activation',async () => {
    const nodes=new Map();
    const getElementById=id=>{
      if (!nodes.has(id)) nodes.set(id,{value:'',textContent:'',addEventListener(_,fn){this.paint=fn;}});
      return nodes.get(id);
    };
    const document={documentElement:{lang:tag},getElementById};
    const ctx=vm.createContext({document,window:{AegoraAccount:{address:null,chainId:null,paint(){}},addEventListener(){}},AegoraChains:{bot:{}},ethers,
      fetch:async path=>{
        assert.equal(path,'/ilo-config.json');
        return {ok:true,json:async()=>({sale:null,gsAGR:null})};
      }});
    const code=await file('l/'+lang+'/ilo.mjs');
    vm.runInContext(code.replace(/^import [^;]+;/,''),ctx);
    const amount=getElementById('amount');
    amount.value=lang==='fr'||lang==='ru'?'12,6':'12.6';
    amount.paint();
    assert.equal(getElementById('quote').textContent,new Intl.NumberFormat(tag).format(2.1));
    amount.value='12.3.4';amount.paint();
    assert.equal(getElementById('quote').textContent,'—');
  });
  test(lang+' ILO conditions and status',async () => {
    const {decision} = await import('../dist/l/'+lang+'/sale.mjs');
    const s = {finalized:false,now:2n,startsAt:1n,endsAt:4n,settleBy:5n,sponsor:'sponsor',totalRaised:0n,SOFT_CAP:2n,HARD_CAP:100n,
      MIN_PER_CALL:1n,MAX_PER_ADDRESS:10n,contributed:0n,allowance:0n,balance:10n,credit:2n};
    globalThis.ethers=ethers;
    assert.equal(decision(s,2n)[0],'approve');
    assert.equal(decision({...s,allowance:2n},2n)[0],'subscribe');
    assert.equal(decision({...s,finalized:true},0n)[0],'claimRewards');
    assert.equal(decision({...s,now:4n,contributed:1n},0n)[0],'refund');
    assert.equal(decision({...s,now:0n},2n)[0],null);
  });
}

test('switch and revisit preserve the route, query and selected language',async () => {
  const source=await file('language.js');
  let current,change,redirect;
  const location={pathname:'/fr/ilo/',search:'?from=wallet',hash:'#terms',assign:v=>redirect=v,replace:v=>redirect=v};
  const localStorage={getItem:()=>current,setItem:(_,value)=>current=value};
  const document={addEventListener:(_,fn)=>change=fn};
  const run=()=>vm.runInNewContext(source,{location,localStorage,document});
  run();
  assert.equal(current,'fr');
  change({target:{value:'ja',matches:()=>true}});
  assert.equal(redirect,'/ja/ilo/?from=wallet#terms');
  location.pathname='/ja/ilo/';run();assert.equal(current,'ja');
  location.pathname='/';location.hash='#stake';run();
  assert.equal(redirect,'/ja/dashboard/?from=wallet#stake');
  location.pathname='/ko/';run();assert.equal(current,'ko');
});

test('home uses ILO without a redirect and preserves previous dashboard bookmarks',async()=>{
  const source=await file('language.js');
  for(const [path,search,hash,expected] of [
    ['/', '?utm_source=tokenpocket', '', null],
    ['/ko/', '?ref=member', '', null],
    ['/ko/', '?project=project', '#stake', null],
    ['/ja/', '?source=wallet', '#swap', '/ja/dashboard/?source=wallet#swap'],
    ['/ko/dashboard/', '', '#stake', null],
    ['/fr/ilo/', '', '#stake', null]
  ]){
    let result=null;
    vm.runInNewContext(source,{location:{pathname:path,search,hash,replace:value=>result=value},
      document:{addEventListener(){}},localStorage:{getItem(){},setItem(){}}});
    assert.equal(result,expected);
  }
  assert.equal(await file('index.html'),await file('ilo/index.html'));
});
