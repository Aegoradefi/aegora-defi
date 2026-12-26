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
      querySelectorAll:()=>[],addEventListener(){}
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
      events.get('input')({target:{id:'amount',value:amount}});
      return element('#quote').innerHTML;
    },
    unstake(){
      events.get('click')({target:{closest:()=>({matches:()=>false,dataset:{tab:'stake',value:'exit'}})}});
    }
  };
}

for(const lang of ['fr','ru']){
  test(lang+' staking quotes preserve all supported fractional digits',()=>{
    const t=dashboard(lang);
    const display=(whole,fraction)=>new Intl.NumberFormat(lang).format(whole)+','+fraction;
    assert.ok(t.quote('12,6').includes('12,6 sAGR'));
    assert.ok(t.quote('8388608,000000001').includes(display(8388608,'000000001')+' sAGR'));
    assert.ok(t.quote('8388608,000000002').includes(display(8388608,'000000002')+' sAGR'));
    t.unstake();
    const quote=t.quote('8388608,000000001');
    assert.ok(quote.includes(display(8388608,'000000001')+' AGR'));
    assert.ok(quote.includes(display(419430,'4')+' AGR'));
    assert.ok(quote.includes(display(7969177,'600000001')+' AGR'));
  });
}
