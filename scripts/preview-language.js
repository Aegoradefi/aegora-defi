'use strict';
(() => {
  const messages = /*__LOCALE_BUNDLE__*/ {};
  const options={ko:['ko','한국어'],zh:['zh-Hans','简体中文'],ja:['ja','日本語'],fr:['fr','Français'],ru:['ru','Русский']};
  const key='aegora.language';
  const url=new URL(location.href);
  const supported=code=>Object.hasOwn(options,code);
  let saved;
  try{saved=localStorage.getItem(key);}catch{}
  const explicit=url.searchParams.get('lang');
  const locale=supported(explicit)?explicit:supported(saved)?saved:'ko';
  const dictionary=messages[locale]||{};
  const translate=str=>{const core=str.trim();return Object.hasOwn(dictionary,core)?str.replace(core,()=>dictionary[core]):str;};
  const attrs=['aria-label','title','placeholder'];
  function refresh(root=document.body){
    if(!root||locale==='ko')return;
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    for(let node=walker.nextNode();node;node=walker.nextNode()){
      if(node.parentElement.closest('script,style,textarea,option,pre,code'))continue;
      const value=translate(node.nodeValue);
      if(value!==node.nodeValue)node.nodeValue=value;
    }
    const candidates=[root,...root.querySelectorAll('[aria-label],[title],[placeholder]')];
    for(const el of candidates)for(const attr of attrs){
      const current=el.getAttribute?.(attr);
      if(current!==null&&current!==undefined){const value=translate(current);if(value!==current)el.setAttribute(attr,value);}
    }
  }
  function control(){
    return '<span class="locale-switch"><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg><select class="locale-choice" data-aegora-language aria-label="언어 선택">'
      + Object.entries(options).map(([value,[lang,label]])=>'<option value="'+value+'" lang="'+lang+'"'+(value===locale?' selected':'')+'>'+label+'</option>').join('')
      + '</select></span>';
  }
  window.AegoraPreviewLocale=Object.freeze({control,translate});
  document.documentElement.lang=options[locale][0];
  document.addEventListener('change',e=>{
    const select=e.target.closest('select[data-aegora-language]');
    if(!select||!supported(select.value))return;
    try{localStorage.setItem(key,select.value);}catch{}
    url.searchParams.set('lang',select.value);location.assign(url.toString());
  });
  function apply(){
    document.querySelectorAll('[data-aegora-language-slot]').forEach(slot=>{if(!slot.firstElementChild)slot.innerHTML=control();});
    refresh();
    if(locale!=='ko'){
      const title=translate(document.title.replace(/ · Aegora$/,''));
      if(title!==document.title.replace(/ · Aegora$/,'')) document.title=title+' · Aegora';
    }
  }
  apply();
  const observer=new MutationObserver(records=>{
    if(records.some(r=>r.type==='childList'&&r.addedNodes.length||r.type==='characterData'))apply();
  });
  observer.observe(document.body,{childList:true,subtree:true,characterData:true});
  observer.observe(document.head,{childList:true,subtree:true,characterData:true});
})();
