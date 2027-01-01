import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const languageSource=await readFile(new URL('../site/aegora-preview-language.js',import.meta.url),'utf8');
const dashboardSource=await readFile(new URL('../site/aegora-dashboard-mode.js',import.meta.url),'utf8');
const translations={
  zh:[
    ['지갑 주소가 담긴 링크로 친구를 아고라에 초대하세요.','通过包含钱包地址的链接邀请朋友加入 Aegora。'],
    ['아고라 프로토콜의 한국어 기술 백서입니다. 최신판과 이전 판을 PDF로 내려받을 수 있습니다.','Aegora 协议的韩文技术白皮书。可下载最新版和旧版 PDF。'],
    ['현재 실행할 수 없습니다.','当前无法执行此操作。'],
    ['표시할 이력이 없습니다.','暂无可显示的记录。']
  ],
  ja:[
    ['지갑 주소가 담긴 링크로 친구를 아고라에 초대하세요.','ウォレットアドレスを含むリンクで友だちをAegoraに招待できます。'],
    ['아고라 프로토콜의 한국어 기술 백서입니다. 최신판과 이전 판을 PDF로 내려받을 수 있습니다.','Aegoraプロトコルの韓国語版技術ホワイトペーパーです。最新版と旧版をPDFでダウンロードできます。'],
    ['현재 실행할 수 없습니다.','現在は実行できません。'],
    ['표시할 이력이 없습니다.','表示できる履歴がありません。']
  ],
  fr:[
    ['지갑 주소가 담긴 링크로 친구를 아고라에 초대하세요.','Invitez vos amis sur Aegora avec un lien contenant l’adresse du portefeuille.'],
    ['아고라 프로토콜의 한국어 기술 백서입니다. 최신판과 이전 판을 PDF로 내려받을 수 있습니다.','Livre blanc technique du protocole Aegora en coréen. Les versions actuelle et précédentes sont disponibles en PDF.'],
    ['현재 실행할 수 없습니다.','Cette action est actuellement indisponible.'],
    ['표시할 이력이 없습니다.','Aucun historique à afficher.']
  ],
  ru:[
    ['지갑 주소가 담긴 링크로 친구를 아고라에 초대하세요.','Пригласите друзей в Aegora по ссылке с адресом кошелька.'],
    ['아고라 프로토콜의 한국어 기술 백서입니다. 최신판과 이전 판을 PDF로 내려받을 수 있습니다.','Технический документ протокола Aegora на корейском языке. Текущую и предыдущие версии можно скачать в PDF.'],
    ['현재 실행할 수 없습니다.','Сейчас это действие недоступно.'],
    ['표시할 이력이 없습니다.','Нет истории для отображения.']
  ]
};

function translator(locale){
  const root={querySelectorAll(){return [];}};
  const context={
    URL,
    NodeFilter:{SHOW_TEXT:4},
    MutationObserver:class {observe(){}},
    localStorage:{getItem(){return null;},setItem(){}},
    location:{href:'https://aegora-defi.com/dashboard/?lang='+locale,search:'?lang='+locale,assign(){}},
    document:{
      body:root,head:root,title:'Aegora',documentElement:{lang:'ko'},
      addEventListener(){},querySelectorAll(){return [];},
      createTreeWalker(){return {nextNode(){return null;}};}
    },
    window:{}
  };
  vm.runInNewContext(languageSource,context);
  return context.window.AegoraPreviewLocale.translate;
}

for(const [locale,cases] of Object.entries(translations)){
  test(locale+' translates dashboard content added after initial render',()=>{
    const translate=translator(locale);
    for(const [source,expected] of cases){
      assert.ok(dashboardSource.includes(source),source+' must remain tied to a dashboard state');
      assert.equal(translate(source),expected);
    }
  });
}
