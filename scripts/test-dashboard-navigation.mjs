import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const files=await Promise.all(['simulator.js','aegora-dashboard-mode.js','app.js']
  .map(path=>readFile(new URL('../dist/'+path,import.meta.url),'utf8')));

function mobileDashboard(){
  const selectors={},menu=new Set(),events={},pageEvents={};
  const location=new URL('https://example.test/dashboard/?lang=fr#finance/currencies');
  const document={
    documentElement:{lang:'fr',hasAttribute:()=>false},
    body:{classList:{contains:key=>menu.has(key),toggle(key,on){if(on)menu.add(key);else menu.delete(key);}}},
    querySelector:id=>id==='#clock'?null:(selectors[id]??=node()),
    getElementById:()=>null,
    addEventListener:(name,fn)=>events[name]=fn
  };
  function node(){
    return {innerHTML:'',attributes:{},setAttribute(key,value){this.attributes[key]=value;},
      focus(){document.activeElement=this;},addEventListener(){},querySelectorAll:()=>[]};
  }
  const window={addEventListener:(name,fn)=>pageEvents[name]=fn,scrollTo(){},AegoraAccount:{paint(){}}};
  const context=vm.createContext({window,document,location,URL,URLSearchParams});
  for(const source of files)vm.runInContext(source,context);
  const main=document.querySelector('#main'),rail=document.querySelector('#rail'),toggle=document.querySelector('.hamb');
  const currentLink=node();
  rail.contains=target=>target===currentLink;
  const click=target=>events.click({target:{closest:()=>target}});
  function open(){
    click({matches:()=>false,dataset:{action:'menu'}});
    assert.equal(toggle.attributes['aria-expanded'],'true');
    currentLink.focus();
  }
  return {document,location,main,rail,toggle,menu,open,
    dismiss:()=>events.keydown({key:'Escape'}),
    selectCurrent:()=>click({matches:()=>true}),
    navigate:hash=>{location.hash=hash;pageEvents.hashchange();}};
}

test('dashboard hash navigation restores the previous submenu and moves focus to the content',()=>{
  const dashboard=mobileDashboard();
  dashboard.navigate('#finance/commodities');
  dashboard.open();
  dashboard.navigate('#finance/currencies');
  assert.equal(dashboard.location.search,'?lang=fr');
  assert.match(dashboard.rail.innerHTML,/href="#finance\/currencies" class="nav on" aria-current="page"/);
  assert.match(dashboard.main.innerHTML,/<h1>화폐<\/h1>/);
  assert.equal(dashboard.menu.has('menu'),false);
  assert.equal(dashboard.document.activeElement,dashboard.main);
});

for(const method of ['dismiss','selectCurrent']){
  test('closing the mobile dashboard menu with '+method+' restores focus to the menu button',()=>{
    const dashboard=mobileDashboard();
    dashboard.open();
    dashboard[method]();
    assert.equal(dashboard.location.hash,'#finance/currencies');
    assert.equal(dashboard.toggle.attributes['aria-expanded'],'false');
    assert.equal(dashboard.document.activeElement,dashboard.toggle);
  });
}
