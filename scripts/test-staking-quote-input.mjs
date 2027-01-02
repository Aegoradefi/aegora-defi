import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';

const scripts=await Promise.all(['chains.js','simulator.js','aegora-dashboard-mode.js','app.js']
  .map(path=>readFile(new URL('../dist/'+path,import.meta.url),'utf8')));

function dashboard(lang,hash='#stake'){
  const nodes=new Map(),events=new Map(),pageEvents=new Map();
  const element=selector=>{
    if(['#clock','.hamb'].includes(selector))return null;
    if(!nodes.has(selector))nodes.set(selector,{
      classList:{toggle(){},contains(){return false;}},
      querySelectorAll:()=>[],addEventListener(){},focus(){},setAttribute(name,value){this[name]=value;}
    });
    return nodes.get(selector);
  };
  const document={
    documentElement:{lang,hasAttribute:()=>false},
    body:element('body'),querySelector:element,
    getElementById:id=>element('#'+id),addEventListener:(name,fn)=>events.set(name,fn)
  };
  const fail=()=>assert.fail('A staking estimate must not call the wallet or network');
  const window={AegoraAccount:{paint(){},provider:{request:fail}},addEventListener(name,fn){pageEvents.set(name,fn);},scrollTo(){}};
  const location=new URL('https://example.test/dashboard/?lang='+lang+'&ref=example'+hash);
  const context=vm.createContext({ethers,URL,URLSearchParams,document,window,location,fetch:fail});
  for(const script of scripts)vm.runInContext(script,context);
  return {
    quote(amount){
      const input = element('#amount');
      input.id = 'amount';
      input.value = amount;
      events.get('input')({target:input});
      return {html:element('#quote').innerHTML,error:element('#error').textContent,invalid:input['aria-invalid']};
    },
    form(){return element('#main').innerHTML;},
    reward(){location.hash='#reward';vm.runInContext('render()',context);},
    submit(){
      let prevented=false;
      events.get('submit')({target:{id:'operation'},preventDefault(){prevented=true;}});
      assert.equal(prevented,true);
    },
    location,
    navigate(hash){location.hash=hash;pageEvents.get('hashchange')();},
    selectStake(value){
      const before=location.hash;
      events.get('click')({target:{closest:()=>({matches:()=>false,dataset:{tab:'stake',value}})}});
      if(location.hash!==before)pageEvents.get('hashchange')();
    },
    unstake(){this.selectStake('exit');}
  };
}


const error='수량을 확인하세요. 소수점 없이 정수만 입력할 수 있습니다.';
for(const lang of ['ko','zh','ja','fr','ru']){
  test(lang+' staking and unstaking quotes accept integer inputs only',()=>{
    const t=dashboard(lang);
    assert.match(t.form(),/id="amount" type="text" inputmode="numeric" autocomplete="off" placeholder="0"/);
    assert.ok(t.quote('12').html.includes('12 sAGR'));
    for(const invalid of ['12.6','12,6','12.0','12,0','0.0000000001','0,0000000001','-12','1e2','12345678']){
      const result=t.quote(invalid);
      assert.equal(result.error,error,invalid);
      assert.equal(result.html,'',invalid);
      assert.equal(result.invalid,'true',invalid);
    }
    assert.equal(t.quote('').error,'');
    assert.ok(t.quote('12').html.includes('12 sAGR'));
    assert.equal(t.quote('12').error,'');
    assert.equal(t.quote('12').invalid,'false');
    assert.equal(t.quote('0').invalid,'false');
    t.unstake();
    assert.equal(t.quote('12.6').html,'');
    assert.equal(t.quote('12,6').html,'');
    const result=t.quote('12');
    assert.equal(result.error,'');
    // A whole-number input still incurs the exact fractional 5% fee.
    assert.ok(result.html.includes((['fr','ru'].includes(lang)?'11,4':'11.4')+' AGR'));
  });
}

test('the reward quote retains existing fractional computation',()=>{
  const t=dashboard('fr');
  t.reward();
  assert.match(t.form(),/inputmode="decimal"/);
  assert.equal(t.quote('12,6').error,'');
  assert.ok(t.quote('12,6').html);
});

test('integer-only staking input error is translated for all supported dashboard languages',async()=>{
  const src=await readFile(new URL('../dist/aegora-preview-language.js',import.meta.url),'utf8');
  for(const lang of ['ko','zh','ja','fr','ru']){
    const root={querySelectorAll:()=>[]};
    const document={documentElement:{},body:root,head:root,title:'Aegora',querySelectorAll:()=>[],addEventListener(){},createTreeWalker:()=>({nextNode:()=>null})};
    const context=vm.createContext({document,window:{},location:new URL('https://example.test/dashboard/?lang='+lang),URL,localStorage:{getItem:()=>null},NodeFilter:{SHOW_TEXT:4},MutationObserver:class{observe(){}}});
    vm.runInContext(src,context);
    const localized=context.window.AegoraPreviewLocale.translate(error);
    assert.equal(localized===error,lang==='ko');
    assert.ok(localized);
  }
});

test('member unstaking preview retains its tab across reconnect and mobile back/forward',()=>{
  const t=dashboard('fr');
  assert.match(t.form(),/data-value="deposit" aria-pressed="true"/);
  t.unstake();
  assert.equal(t.location.hash,'#stake/exit');
  assert.match(t.form(),/data-value="exit" aria-pressed="true"/);
  assert.equal(t.location.search,'?lang=fr&ref=example');
  assert.ok(t.quote('12').html.includes('11,4 AGR'));

  // A new page instance simulates the original hash being restored after login.
  const restored=dashboard('fr',t.location.hash);
  assert.match(restored.form(),/data-value="exit" aria-pressed="true"/);
  assert.ok(restored.quote('12').html.includes('11,4 AGR'));
  assert.match(restored.form(),/aria-describedby="transaction-unavailable"/);
  restored.submit(); // Even an implicit form submission must not invoke a wallet.
  restored.navigate('#stake');
  assert.match(restored.form(),/data-value="deposit" aria-pressed="true"/);
  assert.ok(restored.quote('12').html.includes('12 sAGR'));
  restored.navigate('#stake/exit');
  assert.match(restored.form(),/data-value="exit" aria-pressed="true"/);
  restored.selectStake('deposit');
  assert.equal(restored.location.hash,'#stake');
  assert.match(restored.form(),/data-value="deposit" aria-pressed="true"/);
});
