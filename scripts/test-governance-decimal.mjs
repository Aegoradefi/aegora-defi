import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const scripts=await Promise.all([
  'aegora-rate-governance.js','aegora-preview-language.js'
].map(path=>readFile(new URL('../dist/'+path,import.meta.url),'utf8')));

const errors={
  ko:'0보다 큰 수량을 입력하세요. 자리 구분 기호 없이 정수부 15자리, 소수부 9자리까지 입력할 수 있습니다.',
  zh:'请输入大于零的数量，不使用千位分隔符。整数部分最多 15 位，小数部分最多 9 位。',
  ja:'0 より大きい数量を入力してください。桁区切り記号は使わず、整数部は最大 15 桁、小数部は最大 9 桁まで入力できます。',
  fr:'Saisissez une quantité strictement positive, sans séparateur de milliers : 15 chiffres au maximum avant la virgule et 9 après.',
  ru:'Введите положительное количество без разделителей разрядов: не более 15 цифр в целой части и 9 в дробной.'
};

function preview(locale,{saved=false}={}){
  const events=new Map(),nodes=new Map();
  const node=id=>{
    if(!nodes.has(id)){
      const attrs=new Map();
      nodes.set(id,{textContent:'',querySelectorAll:()=>[],setAttribute:(key,value)=>attrs.set(key,value),getAttribute:key=>attrs.get(key)});
    }
    return nodes.get(id);
  };
  const document={
    documentElement:{lang:'ko'},title:'Aegora',body:node('body'),head:node('head'),
    querySelectorAll:()=>[],getElementById:node,
    addEventListener:(name,fn)=>events.set(name,[...events.get(name)||[],fn]),
    createTreeWalker:()=>({nextNode:()=>null})
  };
  const denied=()=>assert.fail('Preview must not request wallet or network operations');
  const window={ethereum:{request:denied}};
  const location=new URL('https://example.test/dashboard/'+(saved?'':'?lang='+locale)+'#gov');
  const context=vm.createContext({window,document,location,URL,fetch:denied,
    localStorage:{getItem:()=>saved?locale:null},NodeFilter:{SHOW_TEXT:4},
    MutationObserver:class{observe(){}}});
  for(const script of scripts)vm.runInContext(script,context);
  const governance=window.AegoraRateGovernance;
  return {
    html:governance.render(),
    quote(value){
      const input=node('rate-conversion-amount');
      input.id='rate-conversion-amount';
      input.value=value;
      for(const fn of events.get('input'))fn({target:input});
      const quote=node('rate-conversion-quote').textContent;
      assert.equal(quote,governance.conversionQuote(value),'rendered quote differs from public preview helper');
      return {quote,error:node('rate-conversion-error').textContent,invalid:input.getAttribute('aria-invalid')};
    }
  };
}

for(const locale of Object.keys(errors)){
  test(locale+' governance preview accepts the supported decimal separator and preserves exact 1:1 output',()=>{
    const t=preview(locale);
    const comma=['fr','ru'].includes(locale);
    assert.match(t.html,/<button class="primary" type="button" disabled>/);
    assert.match(t.html,/1 sAGR = 1 gsAGR/);
    assert.ok(t.html.includes('placeholder="'+(comma?'0,00':'0.00')+'"'));
    assert.match(t.html,/aria-describedby="rate-conversion-error"/);
    assert.match(t.html,/id="rate-conversion-error" role="alert"/);
    const valid=(value,quote)=>assert.deepEqual(t.quote(value),{quote,error:'',invalid:'false'});
    const invalid=value=>assert.deepEqual(t.quote(value),{quote:'—',error:errors[locale],invalid:'true'},JSON.stringify(value));
    valid('12.6','12.6');
    if(comma){
      valid('12,6','12.6');
      valid('999999999999999,123456789','999999999999999.123456789');
      valid(' 00012,6000 ','12.6');
      valid('0,000000001','0.000000001');
    }else invalid('12,6');
    valid('999999999999999.123456789','999999999999999.123456789');
    valid(' 00012.6000 ','12.6');
    valid('0.000000001','0.000000001');
    for(const bad of ['0','00.000','-12','−12','+12','1e2','12\u200b6','12\uFEFF6','１２','12，6','١٢','1,234.5','1.234,5','1,2,3','1\u202f234','1 234','1234567890123456','1.1234567890','12.','12,','abc','수량','数量','数量です','montant','количество'])invalid(bad);
    valid('','—');
    valid('   ','—');
    invalid('12\u200b6');
    valid(comma?'12,6':'12.6','12.6');
  });
}
test('saved French and Russian locale works without an explicit query',()=>{
  for(const locale of ['fr','ru']){
    const t=preview(locale,{saved:true});
    assert.deepEqual(t.quote('1,25'),{quote:'1.25',error:'',invalid:'false'});
    assert.deepEqual(t.quote('1,2,5'),{quote:'—',error:errors[locale],invalid:'true'});
  }
});
