import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const scripts=await Promise.all([
  'simulator.js','aegora-dashboard-mode.js','aegora-rate-governance.js',
  'aegora-preview-language.js','app.js'
].map(path=>readFile(new URL('../dist/'+path,import.meta.url),'utf8')));

const disabledNotice='견적만 확인할 수 있습니다. 전환 계약과 투표 안건은 아직 연결되지 않았습니다.';
const designNotice='현재 설계안에서 전환을 되돌릴 수 없으며, gsAGR를 AGR로 상환할 때 5%를 소각합니다. 전환 자체에 적용되는 소각률은 아닙니다.';
const tallyNotice='투표 기간에 sAGR를 gsAGR로 전환한 수량이 금리 인상에 대한 찬성으로 집계되는 방식입니다.';

const expected={
  ko:[disabledNotice,designNotice,tallyNotice],
  zh:[
    '仅可查看估算。转换合约和投票提案尚未接入。',
    '按照当前设计方案，转换不可逆；将 gsAGR 赎回为 AGR 时会销毁 5%。该销毁比例不适用于转换本身。',
    '投票期间从 sAGR 转换为 gsAGR 的数量将计为支持提高利率的票数。'
  ],
  ja:[
    '見積もりのみ確認できます。転換コントラクトと投票議案はまだ接続されていません。',
    '現時点の設計案では転換を元に戻せません。gsAGR を AGR に償還する際に 5% をバーンします。このバーン率は転換そのものには適用されません。',
    '投票期間中に sAGR から gsAGR に転換した数量を、報酬率引き上げへの賛成票として集計する方式です。'
  ],
  fr:[
    'Seule l’estimation est disponible. Le contrat de conversion et la proposition soumise au vote ne sont pas encore connectés.',
    'Dans la conception actuelle, la conversion est irréversible ; 5 % des jetons sont détruits lors du rachat de gsAGR en AGR. Ce taux de destruction ne s’applique pas à la conversion elle-même.',
    'Pendant la période de vote, la quantité convertie de sAGR en gsAGR est comptabilisée comme un vote en faveur de la hausse du taux.'
  ],
  ru:[
    'Доступен только расчёт. Контракт конвертации и предложение для голосования пока не подключены.',
    'Согласно текущему проекту правил, конвертация необратима, а при погашении gsAGR в AGR сжигается 5 %. Эта доля сжигания не относится к самой конвертации.',
    'Количество sAGR, конвертированное в gsAGR в период голосования, засчитывается как голоса за повышение ставки.'
  ]
};

function dashboard(locale,{saved=false}={}){
  const nodes=new Map(),events=new Map(),windowEvents=new Map(),observers=[];
  let visible=[],painted=0;
  const node=selector=>{
    if(!nodes.has(selector)){
      const el={
        textContent:'',classList:{contains:()=>false,toggle(){}},addEventListener(){},
        querySelectorAll:()=>[],setAttribute(){},focus(){}
      };
      let html='';
      Object.defineProperty(el,'innerHTML',{get:()=>html,set:value=>{
        html=value;
        if(selector==='#main'){
          // The renderer generates simple text nodes between tags; feed those nodes
          // through the actual locale MutationObserver/TreeWalker path.
          visible=[...html.matchAll(/>([^<>]+)</g)].map(match=>({
            nodeValue:match[1],parentElement:{closest:()=>null}
          }));
        }
      }});
      nodes.set(selector,el);
    }
    return nodes.get(selector);
  };
  const bind=(handlers,name,fn)=>handlers.set(name,[...handlers.get(name)||[],fn]);
  const document={
    documentElement:{lang:'ko',hasAttribute:()=>false},title:'Aegora',body:node('body'),head:node('head'),
    querySelector:selector=>['#clock','.hamb'].includes(selector)?null:node(selector),
    getElementById:id=>node('#'+id),querySelectorAll:()=>[],
    addEventListener:(name,fn)=>bind(events,name,fn),
    createTreeWalker(root){
      const items=root===this.body?visible:[];let i=0;
      return {nextNode:()=>items[i++]||null};
    }
  };
  const denied=()=>assert.fail('Governance preview must not request a wallet or network operation');
  const window={AegoraAccount:{paint(){painted++;},provider:{request:denied}},
    addEventListener:(name,fn)=>bind(windowEvents,name,fn),scrollTo(){}};
  const location=new URL('https://example.test/dashboard/'+(saved?'':'?lang='+locale)+'#gov');
  const context=vm.createContext({window,document,location,URL,URLSearchParams,fetch:denied,
    localStorage:{getItem:()=>saved?locale:null},NodeFilter:{SHOW_TEXT:4},
    MutationObserver:class{constructor(cb){observers.push(cb);}observe(){}}});
  for(const script of scripts)vm.runInContext(script,context);
  const refresh=()=>observers.forEach(cb=>cb([{type:'childList',addedNodes:[{}]}]));
  refresh();
  return {
    html:()=>node('#main').innerHTML,
    texts:()=>visible.map(x=>x.nodeValue.trim()).filter(Boolean),
    returnFromWallet(){
      const before=painted;
      windowEvents.get('aegora:account').forEach(fn=>fn());
      assert.equal(painted,before+1);
      refresh();
    },
    quote(value){
      for(const fn of events.get('input'))fn({target:{id:'rate-conversion-amount',value}});
      return node('#rate-conversion-quote').textContent;
    }
  };
}

for(const [locale,notices] of Object.entries(expected)){
  test(locale+' governance preview translates the rendered page and preserves the disabled design terms on wallet return',()=>{
    const t=dashboard(locale);
    assert.match(t.html(),/<button class="primary" type="button" disabled>gsAGR로 전환<\/button>/);
    assert.match(t.html(),/1 sAGR = 1 gsAGR/);
    assert.match(t.html(),/href="\/whitepapers\/terms\/#vault-governance"/);
    for(const text of [disabledNotice,designNotice,tallyNotice])assert.ok(t.html().includes(text));
    const verify=()=>{
      const rendered=t.texts();
      for(const notice of notices)assert.ok(rendered.includes(notice),'Missing localized notice: '+notice);
      if(locale!=='ko')assert.deepEqual(rendered.filter(text=>/[가-힣]/.test(text)),[],'Korean text remains in the rendered governance panel');
      else assert.ok(rendered.includes('전환할 수량'));
    };
    verify();
    assert.equal(t.quote('12.6'),'12.6');
    assert.equal(t.quote('12\u200b6'),'—');
    assert.equal(t.quote('１２'),'—');
    t.returnFromWallet();
    verify();
  });
}
test('saved French or Russian language also applies to governance without a lang query',()=>{
  for(const locale of ['fr','ru']){
    const t=dashboard(locale,{saved:true});
    for(const notice of expected[locale])assert.ok(t.texts().includes(notice),locale);
    assert.deepEqual(t.texts().filter(text=>/[가-힣]/.test(text)),[]);
  }
});
