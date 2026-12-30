import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';

const scripts=await Promise.all(['chains.js','simulator.js','aegora-dashboard-mode.js','app.js']
  .map(path=>readFile(new URL('../dist/'+path,import.meta.url),'utf8')));

function dashboard(lang){
  const nodes=new Map(),events=new Map();
  const element=selector=>{
    if(['#clock','.hamb'].includes(selector))return null;
    if(!nodes.has(selector))nodes.set(selector,{
      classList:{toggle(){},contains(){return false;}},
      querySelectorAll:()=>[],addEventListener(){},setAttribute(name,value){this[name]=value;}
    });
    return nodes.get(selector);
  };
  const document={
    documentElement:{lang,hasAttribute:()=>false},
    body:element('body'),querySelector:element,
    querySelectorAll:()=>[],getElementById:id=>element('#'+id),addEventListener:(name,fn)=>events.set(name,fn)
  };
  const fail=()=>assert.fail('A reward estimate must not call the wallet or network');
  const window={AegoraAccount:{paint(){},provider:{request:fail}},addEventListener(){}};
  const location=new URL('https://example.test/dashboard/?lang='+lang+'#reward');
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
    day(day){
      events.get('click')({target:{closest:()=>({matches:()=>false,dataset:{day:String(day)}})}});
      return {html:element('#quote').innerHTML,error:element('#error').textContent,invalid:element('#amount')['aria-invalid']};
    },
    submit(){
      let prevented=false;
      events.get('submit')({target:{id:'operation'},preventDefault(){prevented=true;}});
      assert.ok(prevented);
    }
  };
}


for(const lang of ['ko','zh','ja','fr','ru']){
  test(lang+' reward quote uses the same amount when waiting period changes',()=>{
    const t=dashboard(lang);
    const amount=['fr','ru'].includes(lang)?'12,6':'12.6';
    for(const valid of ['120',amount]){
      t.quote(valid);
      const expected=t.day(30);
      assert.ok(expected.html && !expected.error);
      // The simulator's existing 30-day rate remains unchanged.
      assert.ok(expected.html.includes('5%'));
      if(valid==='120')assert.ok(expected.html.includes('114 AGR'));
      t.day(0);
      t.quote(' '+valid+' ');
      assert.deepEqual(t.day(30),expected);
    }
    assert.match(t.form(),/aria-describedby="error"/);
    t.submit();
  });

  test(lang+' invalid reward amount never shows a zero quote and survives waiting period change',()=>{
    const t=dashboard(lang);
    for(const invalid of ['12abc','1e2','-12','12.1234567890','99999999','9007199.999999999']){
      const entered=t.quote(invalid);
      assert.equal(entered.html,'',invalid);
      assert.ok(entered.error,invalid);
      assert.equal(entered.invalid,'true',invalid);
      assert.deepEqual(t.day(30),entered);
      assert.deepEqual(t.day(0),entered);
    }
    assert.equal(t.quote('').error,'');
    assert.equal(t.quote('0').invalid,'false');
    assert.ok(t.quote('12').html);
    assert.equal(t.quote('12').error,'');
    assert.equal(t.quote('12').invalid,'false');
    t.submit();
  });
}

const error='입력한 수량을 계산할 수 없습니다. 숫자 형식과 자릿수를 확인하세요.';
test('reward amount error is translated in every supported dashboard language',async()=>{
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
