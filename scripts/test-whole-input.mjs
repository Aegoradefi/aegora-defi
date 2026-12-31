import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const file=path=>readFile(new URL('../dist/'+path,import.meta.url),'utf8');
const script=await file('whole-input.js');
function mount(){
  const events=new Map();
  const document={addEventListener(type,fn,capture){assert.equal(capture,true);events.set(type,fn);}};
  vm.runInNewContext(script,{document,CustomEvent});
  function field({id='amount',mode='numeric',attr='',value='120'}={}){
    return {tagName:'INPUT',id,mode,attr,value,selectionStart:1,selectionEnd:2,selectionDirection:'forward',
      dispatchEvent(){},
      getAttribute(name){return name==='inputmode'?this.mode:null;},
      matches(selectors){return !!this.attr&&selectors.includes(this.attr);},
      setSelectionRange(start,end,direction){Object.assign(this,{selectionStart:start,selectionEnd:end,selectionDirection:direction});}};
  }
  function emit(type,target,args={}){
    const event={target,defaultPrevented:false,preventDefault(){this.defaultPrevented=true;},...args};
    events.get(type)(event);return event.defaultPrevented;
  }
  return {field,emit};
}
test('each designated manual whole-number field rejects punctuation and accepts digits and editing',()=>{
  const {field,emit}=mount();
  for(const config of [{id:'source-amount'},{id:'amount'},{id:'',attr:'[data-plan="paid"]'},
    {id:'',attr:'[data-ot="amount"]'},{id:'',attr:'[data-v="amount"]'}]){
    const el=field(config);emit('focusin',el);
    for(const key of ['.',',','e','-','+',' '])assert.equal(emit('keydown',el,{key}),true);
    for(const key of ['0','1','9','Backspace','Delete','ArrowLeft','ArrowRight','Home','End','Tab','Enter'])assert.equal(emit('keydown',el,{key}),false);
    for(const key of ['a','c','v','x','z'])assert.equal(emit('keydown',el,{key,ctrlKey:true}),false);
    for(const data of ['0','12','000',''])assert.equal(emit('beforeinput',el,{inputType:'insertText',data}),false);
    for(const data of ['.','120.5','120,5','1e3'])assert.equal(emit('beforeinput',el,{inputType:'insertText',data}),true);
    assert.equal(emit('beforeinput',el,{inputType:'deleteContentBackward',data:null}),false);
  }
});
test('paste/drop are all-or-nothing; do not reinterpret an invalid amount',()=>{
  const {field,emit}=mount(),el=field();
  for(const type of ['paste','drop']){
    const key=type==='paste'?'clipboardData':'dataTransfer';
    for(const text of ['120.5','12,5','1e3','123x'])assert.equal(emit(type,el,{[key]:{getData:()=>text}}),true);
    assert.equal(emit(type,el,{[key]:{getData:()=> '123456'}}),false);
    assert.equal(el.value,'120');
  }
});
test('trusted non-cancelable mobile insertion restores exact previous value and selection',()=>{
  const {field,emit}=mount(),el=field();emit('focusin',el);
  emit('beforeinput',el,{inputType:'insertCompositionText',data:'.'});el.value='12.0';
  emit('input',el,{inputType:'insertCompositionText',data:'.',isTrusted:true});
  assert.deepEqual([el.value,el.selectionStart,el.selectionEnd,el.selectionDirection],['120',1,2,'forward']);
  emit('beforeinput',el,{inputType:'insertText',data:'9'});el.value='1290';
  emit('input',el,{inputType:'insertText',data:'9',isTrusted:true});assert.equal(el.value,'1290');
  // Programmatic invalid input remains visible for the existing validation.
  el.value='120.5';emit('input',el,{inputType:'insertText',data:'.',isTrusted:false});assert.equal(el.value,'120.5');
});
test('decimal withdrawal and income, unrelated numeric controls and fractional order snapshots are not changed',()=>{
  const {field,emit}=mount();
  for(const el of [field({mode:'decimal'}),field({id:'income',mode:'decimal'}),field({id:'ai-input-tokens'}),
    field({id:'',attr:'[data-v="amount"]',mode:'decimal'})]){
    assert.equal(emit('keydown',el,{key:'.'}),false);
    assert.equal(emit('beforeinput',el,{inputType:'insertText',data:'.'}),false);
  }
  const existing=field({id:'',attr:'[data-v="amount"]',value:'100.000001'});
  emit('focusin',existing);assert.equal(existing.value,'100.000001');
  assert.equal(emit('keydown',existing,{key:'Backspace'}),false);
  assert.equal(emit('beforeinput',existing,{inputType:'deleteContentBackward',data:null}),false);
  assert.equal(existing.value,'100.000001');
});
test('the three surfaces and all built localized ILOs load the shared guard',async()=>{
  for(const p of ['dashboard/index.html','one-touch/index.html','ilo/index.html','ko/ilo/index.html','zh/ilo/index.html','ja/ilo/index.html','fr/ilo/index.html','ru/ilo/index.html']){
    const html=await file(p);
    const version=p==='dashboard/index.html'?'stake-input-feedback':'1';
    assert.ok(html.includes('src="/whole-input.js?v='+version+'"'),p);
  }
  const dashboard=await file('dashboard/index.html');
  for(const path of ['app.js','aegora-preview-language.js'])assert.ok(dashboard.includes('src="/'+path+'?v=direct-ilo-stake-input-feedback"'),path);
  assert.match(await file('app.js'),/whole\?'numeric':'decimal'/);
  assert.match(await file('one-touch/deposit-v2.mjs'),/setAttribute\('inputmode',exit\?'decimal':'numeric'\)/);
});
