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
    getElementById:id=>element('#'+id),addEventListener:(name,fn)=>events.set(name,fn)
  };
  const fail=()=>assert.fail('A staking estimate must not call the wallet or network');
  const window={AegoraAccount:{paint(){},provider:{request:fail}},addEventListener(){}};
  const location=new URL('https://example.test/dashboard/?lang='+lang+'#stake');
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
    unstake(){
      events.get('click')({target:{closest:()=>({matches:()=>false,dataset:{tab:'stake',value:'exit'}})}});
    }
  };
}


for(const [lang,valid,invalid] of [['ko','12.6','0.0000000001'],['fr','12,6','0,0000000001']]){
  test(lang+' staking quote reports excess fractional digits and recovers after correction',()=>{
    const t=dashboard(lang);
    const amount=valid+' sAGR';
    assert.ok(t.quote(valid).html.includes(amount));
    const excessive=t.quote(invalid);
    assert.equal(excessive.error,'수량을 확인하세요. 소수점은 최대 9자리까지 입력할 수 있습니다.');
    assert.equal(excessive.html,'');
    assert.equal(excessive.invalid,'true');
    assert.equal(t.quote('').error,'');
    assert.ok(t.quote(valid).html.includes(amount));
    assert.equal(t.quote(valid).error,'');
    assert.equal(t.quote(valid).invalid,'false');
    assert.equal(t.quote('0').invalid,'false');
    t.unstake();
    assert.equal(t.quote(invalid).html,'');
    assert.equal(t.quote(valid).error,'');
    assert.ok(t.quote(valid).html.includes((lang==='fr'?'11,97':'11.97')+' AGR'));
  });
}
