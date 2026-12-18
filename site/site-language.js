'use strict';
(() => {
  const options={ko:['ko','한국어'],en:['en','English'],zh:['zh-Hans','简体中文'],ja:['ja','日本語'],fr:['fr','Français'],ru:['ru','Русский']};
  const key='aegora.language';
  const labels={ko:'언어 선택',en:'Select language',zh:'选择语言',ja:'言語を選択',fr:'Choisir la langue',ru:'Выбрать язык'};
  const here=new URL(location.href);
  const localeOf=url=>url.pathname.match(/^\/(ko|en|zh|ja|fr|ru)(?=\/|$)/)?.[1]||url.searchParams.get('lang');
  const supports=value=>Object.hasOwn(options,value);
  let inherited,saved;
  try {
    const to=here.searchParams.get('next');
    if(to){const dest=new URL(to,here);if(dest.origin===here.origin)inherited=localeOf(dest);}
    saved=localStorage.getItem(key);
  } catch {}
  const locale=[localeOf(here),inherited,saved].find(supports)||'ko';
  try { localStorage.setItem(key,locale); } catch {}
  const source=document.querySelector('[data-site-language-messages]');
  if(!source)return;
  const dictionary=JSON.parse(source.textContent)[locale]||{};
  if(locale==='en')Object.assign(dictionary,{
  "이 ILO에서 발행하는 USDR에는 USDT 자동 상환 기능이 없습니다.": "USDR issued in this ILO cannot be automatically redeemed for USDT.",
  "gsAGR 금리 상한": "gsAGR rate cap",
  "금리 투표 기준": "Rate vote criteria",
  "기간별 소각률과 수령액 확인": "Check burn rates and amounts received by period",
  "배포 거래의 블록 확인을 기다리고 있습니다. 이전 거래를 확인한 뒤 다시 검토하세요.": "Waiting for block confirmation of the deployment transaction. Check the previous transaction before trying again.",
  "일반 금리 상한": "Standard rate cap",
  "프로토콜 금리와 생태계 예산 제안을 살펴보세요.": "Review protocol rate and ecosystem budget proposals.",
  "활성 sAGR 지분을 기준으로 금리 변경에 참여하는 전용 투표입니다. 설계안은 1:1 gsAGR 전환과 다음 에포크 적용을 포함합니다.": "This vote on rate changes is based on active sAGR stake. The proposal includes 1:1 conversion to gsAGR and implementation in the next epoch."
});
  function translate(text){
    const trimmed=text.trim();
    return Object.hasOwn(dictionary,trimmed)?text.replace(trimmed,()=>dictionary[trimmed]):text;
  }
  document.documentElement.lang=options[locale][0];
  const select=document.createElement('select');
  select.dataset.siteLanguage='';
  select.setAttribute('aria-label',labels[locale]);
  for(const [code,[lang,label]] of Object.entries(options)){
    const opt=document.createElement('option');opt.value=code;opt.lang=lang;opt.textContent=label;opt.selected=locale===code;select.append(opt);
  }
  select.addEventListener('change',()=>{
    if(!supports(select.value))return;
    try{localStorage.setItem(key,select.value);}catch{}
    const target=new URL(here);
    target.searchParams.set('lang',select.value);
    // Set the language on an existing safe destination without dropping its query or fragment.
    const next=target.searchParams.get('next');
    if(next){
      try{
        const dest=new URL(next,here);
        if(dest.origin===here.origin){
          dest.pathname=dest.pathname.replace(/^\/(ko|en|zh|ja|fr|ru)(?=\/|$)/, '/'+select.value);
          dest.searchParams.set('lang',select.value);
          target.searchParams.set('next',dest.pathname+dest.search+dest.hash);
        }
      }catch{}
    }
    location.assign(target.href);
  });
  const host=document.querySelector('.service-top nav,.aegora-top nav,header nav,header,main');
  if(host&&!document.querySelector('[data-aegora-language], [data-home-language], [data-language]'))host.append(select);
  if(here.pathname.startsWith('/whitepapers/terms')&&locale!=='ko'){
    const notice={
      en:'Translation for reference. Check the Korean original for the source wording.',
      zh:'译文仅供参考。原文措辞请查看韩语版本。',
      ja:'翻訳は参考用です。原文の表現は韓国語版をご確認ください。',
      fr:'Traduction à titre indicatif. Consultez la version coréenne pour le texte original.',
      ru:'Перевод носит справочный характер. Исходная формулировка приведена в корейской версии.'
    };
    const hint=document.createElement('p');
    hint.className='document-language-notice';
    hint.textContent=notice[locale]+' ';
    const original=document.createElement('a');
    original.href=here.pathname+'?lang=ko'+here.hash;
    original.textContent='한국어';
    original.lang='ko';
    hint.append(original);
    document.querySelector('main')?.prepend(hint);
  }
  const attributes=['aria-label','title','placeholder','aria-valuetext'];
  function refresh(root=document.body){
    const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    for(let node=walk.nextNode();node;node=walk.nextNode()){
      if(node.parentElement?.closest('script,style,code,pre,textarea,option,[contenteditable]'))continue;
      const value=translate(node.nodeValue);if(value!==node.nodeValue)node.nodeValue=value;
    }
    for(const el of root.querySelectorAll('[aria-label],[title],[placeholder],[aria-valuetext]')){
      for(const attr of attributes){
        const old=el.getAttribute(attr);if(old!==null){const value=translate(old);if(value!==old)el.setAttribute(attr,value);}
      }
    }
    for(const a of root.querySelectorAll('a[href]')){
      const href=a.getAttribute('href');if(!href||href.startsWith('#')||a.hasAttribute('download'))continue;
      const target=new URL(a.href,here);
      if(target.origin!==here.origin || !/^\/(?:$|(?:ko|en|zh|ja|fr|ru|ilo|dashboard|membership|settlement|rwa-launch|ilo-access|ilo-launch)(?:\/|$)|whitepapers\/terms(?:\/|$))/.test(target.pathname))continue;
      target.pathname=target.pathname.replace(/^\/(ko|en|zh|ja|fr|ru)(?=\/|$)/,'/'+locale);
      if(!target.searchParams.has('lang'))target.searchParams.set('lang',locale);
      else if(target.searchParams.get('lang')!==locale)continue;
      if(a.href!==target.href)a.href=target.href;
    }
    const title=translate(document.title);
    if(title!==document.title)document.title=title;
  }
  refresh();
  let pending=false;
  new MutationObserver(()=>{
    if(pending)return;pending=true;
    queueMicrotask(()=>{pending=false;refresh();});
  }).observe(document.body,{subtree:true,childList:true,characterData:true});
  // Older dashboard scripts can keep their existing integration, including the menu selector.
  window.AegoraSiteLanguage=Object.freeze({locale,translate});
})();
