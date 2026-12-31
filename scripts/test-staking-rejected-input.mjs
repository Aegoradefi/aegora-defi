import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';

const scripts=await Promise.all(['chains.js','simulator.js','aegora-dashboard-mode.js','aegora-preview-language.js','app.js','whole-input.js']
  .map(path=>readFile(new URL('../dist/'+path,import.meta.url),'utf8')));
const notice='숫자(0~9)만 입력할 수 있습니다. 입력이 반영되지 않았으며 이전 수량을 유지합니다.';

function dashboard(lang,mode='deposit'){
  const nodes=new Map(),events=new Map();
  const element=selector=>{
    if(['#clock','.hamb'].includes(selector))return null;
    if(!nodes.has(selector))nodes.set(selector,{
      classList:{toggle(){},contains(){return false;}},
      querySelectorAll:()=>[],addEventListener(){},getAttribute(name){return this[name]??null;},
      setAttribute(name,value){this[name]=value;},
    });
    return nodes.get(selector);
  };
  const document={
    documentElement:{lang,hasAttribute:()=>false},title:'Aegora',
    body:element('body'),head:element('head'),querySelector:element,
    querySelectorAll:()=>[],createTreeWalker:()=>({nextNode:()=>null}),
    getElementById:id=>element('#'+id),
    addEventListener(name,fn,capture=false){
      if(!events.has(name))events.set(name,[]);
      events.get(name).push([capture===true,fn]);
    }
  };
  // Mock the actual capture/bubble order, including nested guard events.
  function deliver(event,target){
    if(!event.target)Object.defineProperty(event,'target',{value:target});
    const handlers=events.get(event.type)||[];
    for(const capture of [true,false])for(const [registered,fn] of handlers)if(registered===capture)fn(event);
    return event.defaultPrevented;
  }
  const fail=()=>assert.fail('Preview must never request a wallet action or network access');
  const window={AegoraAccount:{paint(){},provider:{request:fail}},addEventListener(){}};
  const location=new URL('https://example.test/dashboard/?lang='+lang+'#stake');
  const context=vm.createContext({ethers,URL,URLSearchParams,document,window,location,fetch:fail,CustomEvent,
    localStorage:{getItem:()=>null},NodeFilter:{SHOW_TEXT:4},MutationObserver:class{observe(){}}});
  for(const script of scripts)vm.runInContext(script,context);
  if(mode==='exit'){
    const before=location.hash;
    deliver({type:'click',target:{closest:()=>({matches:()=>false,dataset:{tab:'stake',value:'exit'}})}});
    // Also accommodate the pending URL-backed unstaking-tab fix (#131).
    if(location.hash!==before)vm.runInContext('render()',context);
  }
  const input=element('#amount');
  Object.assign(input,{id:'amount',tagName:'INPUT',inputmode:'numeric',value:'',
    selectionStart:0,selectionEnd:0,selectionDirection:'none',
    setSelectionRange(start,end,direction){Object.assign(this,{selectionStart:start,selectionEnd:end,selectionDirection:direction});},
    dispatchEvent(event){return !deliver(event,this);}
  });
  const emit=(type,args={},target=input)=>{
    const event={type,target,cancelable:true,defaultPrevented:false,
      preventDefault(){if(this.cancelable)this.defaultPrevented=true;},...args};
    return deliver(event,target);
  };
  const state=()=>({value:input.value,quote:element('#quote').innerHTML,notice:element('#error').textContent,invalid:input['aria-invalid']});
  return {input,emit,state,translate:window.AegoraPreviewLocale.translate,
    valid(value){input.value=value;emit('input',{inputType:'insertText',data:value,isTrusted:true});},
    submit(){return emit('submit',{}, {id:'operation'});}
  };
}

for(const lang of ['ko','zh','ja','fr','ru'])for(const mode of ['deposit','exit']){
  test(lang+' '+mode+': blocked mobile keyboard/paste/drop explains the unchanged estimate',()=>{
    const t=dashboard(lang,mode);
    t.valid('12');t.emit('focusin');
    const initial=t.state();
    assert.ok(initial.quote.includes(mode==='exit'?(['fr','ru'].includes(lang)?'11,4 AGR':'11.4 AGR'):'12 sAGR'));
    const expected=t.translate(notice);
    assert.equal(expected===notice,lang==='ko','missing locale');
    for(const text of ['12.5','12,5','12\u200b','\uFEFF12','１２','١٢','1e2']){
      for(const [type,key] of [['paste','clipboardData'],['drop','dataTransfer']]){
        assert.equal(t.emit(type,{[key]:{getData:()=>text}}),true,text);
        assert.deepEqual(t.state(),{...initial,notice:expected},text);
      }
      assert.equal(t.emit('beforeinput',{data:text,inputType:'insertText'}),true,text);
      assert.deepEqual(t.state(),{...initial,notice:expected},text);
    }
    assert.equal(t.emit('keydown',{key:'.'}),true);
    assert.deepEqual(t.state(),{...initial,notice:expected});
    // Valid edit clears the notice and updates the quote, never a transaction.
    assert.equal(t.emit('paste',{clipboardData:{getData:()=> '13'}}),false);
    t.valid('13');
    assert.equal(t.state().notice,'');
    assert.equal(t.state().invalid,'false');
    assert.notEqual(t.state().quote,initial.quote);
    assert.equal(t.submit(),true);
  });
  test(lang+' '+mode+': non-cancelable composition rolls back exactly and retains feedback',()=>{
    const t=dashboard(lang,mode);
    t.valid('120');t.emit('focusin');
    t.input.setSelectionRange(1,2,'forward');
    const initial=t.state();
    assert.equal(t.emit('beforeinput',{data:'.',inputType:'insertCompositionText',cancelable:false}),false);
    t.input.value='1.0';
    t.input.setSelectionRange(2,2,'none');
    t.emit('input',{data:'.',inputType:'insertCompositionText',isTrusted:true,cancelable:false});
    assert.deepEqual(t.state(),{...initial,notice:t.translate(notice)});
    assert.deepEqual([t.input.selectionStart,t.input.selectionEnd,t.input.selectionDirection],[1,2,'forward']);
    t.valid('121');
    assert.equal(t.state().notice,'');
  });
}
