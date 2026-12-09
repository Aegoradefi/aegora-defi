import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {join, dirname} from 'node:path';

const languages = {ko:['ko','한국어'], en:['en','English'], zh:['zh-Hans','简体中文'], ja:['ja','日本語'], fr:['fr','Français'], ru:['ru','Русский']};
const scripts = ['tokenpocket.js','evm/wallet-session.js','ilo.mjs','usdr.mjs','sale.mjs','polygon-order.mjs'];
const englishReview={
  "이 ILO에서 발행하는 USDR에는 USDT 자동 상환 기능이 없습니다.": "USDR issued in this ILO cannot be automatically redeemed for USDT.",
  "gsAGR 금리 상한": "gsAGR rate cap",
  "금리 투표 기준": "Rate vote criteria",
  "기간별 소각률과 수령액 확인": "Check burn rates and amounts received by period",
  "배포 거래의 블록 확인을 기다리고 있습니다. 이전 거래를 확인한 뒤 다시 검토하세요.": "Waiting for block confirmation of the deployment transaction. Check the previous transaction before trying again.",
  "일반 금리 상한": "Standard rate cap",
  "프로토콜 금리와 생태계 예산 제안을 살펴보세요.": "Review protocol rate and ecosystem budget proposals.",
  "활성 sAGR 지분을 기준으로 금리 변경에 참여하는 전용 투표입니다. 설계안은 1:1 gsAGR 전환과 다음 에포크 적용을 포함합니다.": "This vote on rate changes is based on active sAGR stake. The proposal includes 1:1 conversion to gsAGR and implementation in the next epoch."
};

function translator(messages) {
  const keys = Object.keys(messages).sort((a,b) => b.length-a.length);
  const pattern = new RegExp(keys.map(k => k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'gu');
  return (source,html) => source.replace(pattern, key => {
    const text = messages[key];
    if (html) return text.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
    return text.replaceAll('\\','\\\\').replaceAll("'", "\\'").replaceAll('"','\\"');
  });
}

export async function buildLocales(stage) {
  const sourceHtml = await readFile(new URL('../closed-beta/index.html',import.meta.url),'utf8');
  const sources = new Map(await Promise.all(scripts.map(async name => [name,await readFile(join(stage,name),'utf8')])));
  const iloMessages = JSON.parse(await readFile(new URL('./locales/ilo.json',import.meta.url),'utf8'));
  async function save(path, content) {
    await mkdir(dirname(path),{recursive:true});
    await writeFile(path,content);
  }
  for (const [code,[tag]] of Object.entries(languages)) {
    const messages = code==='ko' ? null : JSON.parse(await readFile(new URL('./locales/'+code+'.json',import.meta.url),'utf8'));
    const translate = messages ? translator({...messages,...iloMessages[code],...(code==='en'?englishReview:{})}) : text => text;
    const prefix = '/'+code+'/';
    const choices = Object.entries(languages).map(([value,[lang,label]]) =>
      '<option value="'+value+'" lang="'+lang+'"'+(code===value?' selected':'')+'>'+label+'</option>').join('');
    const languageLabel = messages?.['언어 선택'] || '언어 선택';
    const select = '<span class="locale-switch" title="'+languageLabel+'">'+
      '<svg aria-hidden="true" focusable="false" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">'+
      '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg>'+
      '<select class="locale-choice" data-language aria-label="'+languageLabel+'">'+choices+'</select></span>';
    for (const name of scripts) {
      const text = translate(sources.get(name),false);
      if (code!=='ko' && /[가-힣]/u.test(text)) throw Error('Missing '+code+' translation in '+name+': '+text.match(/.{0,32}[가-힣].{0,32}/u)[0]);
      await save(join(stage,'l',code,name),text);
    }
    let html = translate(sourceHtml,true).replace('lang="ko"','lang="'+tag+'"')
      .replaceAll('href="/dashboard/?','href="/dashboard/?lang='+code+'&amp;')
      .replaceAll('href="/dashboard/#','href="/dashboard/?lang='+code+'#')
      .replaceAll('href="/whitepapers/terms/#','href="/whitepapers/terms/?lang='+code+'#');
    if (code!=='ko' && /[가-힣]/u.test(html)) throw Error('Missing '+code+' translation in ILO HTML: '+html.match(/.{0,38}[가-힣].{0,60}/u)[0]);
    for (const name of scripts) html = html.replace('src="/'+name,'src="/l/'+code+'/'+name);
    html = html.replace('src="/l/'+code+'/ilo.mjs"','src="/l/'+code+'/ilo.mjs?v=invite-menu"');
    html = html.replace('</head>','<script src="/access.js?v=wallet-handoff"></script><link rel="stylesheet" href="/language.css"><script src="/language.js"></script></head>')
      .replace('</div></header>',select+'</div></header>');
    for (const dest of ['index.html','ilo/index.html']) {
      await save(join(stage,code,dest),html);
      if (code==='ko') await save(join(stage,dest),html);
    }
  }
}
