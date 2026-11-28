import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {join, dirname} from 'node:path';

const languages = {ko:['ko','한국어'], zh:['zh-Hans','简体中文'], ja:['ja','日本語'], fr:['fr','Français'], ru:['ru','Русский']};
const scripts = ['app.js','simulator.js','lab.js','scenarios.js','browse.js','developer.js','tokenpocket.js','evm/wallet-session.js','ilo.mjs','sale.mjs','operator/operator.mjs','operator/transactions.mjs','program.mjs','program-api.mjs','operator/program.mjs','ags-api.mjs','ags.mjs','core/guide.mjs','core/invite.mjs','operator/ags.mjs'];
const documents = ['index.html','ilo/index.html','operator/index.html','signin/index.html','core/index.html','404.html'];
const legacyViews = {'contract':'console','regression':'regression','intake':'intake','bot-test':'bottest'};

function translator(messages) {
  const keys = Object.keys(messages).sort((a,b) => b.length-a.length);
  const pattern = new RegExp(keys.map(k => k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'gu');
  return (source,html) => source.replace(pattern, key => {
    const text = messages[key];
    if (html) return text.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
    return text.replaceAll('\\','\\\\').replaceAll("'", "\\'").replaceAll('"','\\"');
  });
}

function routes(text, prefix) {
  return text.replaceAll('href="/#','href="'+prefix+'dashboard/#')
    .replace(/(src|href)="(mark\.svg|treasury\.webp|aegora-logo\.webp|aegora-hex\.png|theme\.css|style\.css)(?=["?])/g,'$1="/$2')
    .replace(/href="\/(#|ilo\/|core\/(?=")|")/g,(_,end) => 'href="'+prefix+end)
    .replaceAll("location.replace('/ilo/')", "location.replace('"+prefix+"ilo/')")
    .replace(/href="(contract|regression|intake|bot-test)\.html(?:#[\w-]+)?"/g,(_,name) => 'href="'+prefix+'dashboard/#'+legacyViews[name]+'"');
}

export async function buildLocales(stage) {
  const sources = new Map(await Promise.all([...scripts,...documents].map(async name =>
    [name,await readFile(join(stage,name),'utf8')])));
  async function save(path, content) {
    await mkdir(dirname(path),{recursive:true});
    await writeFile(path,content);
  }
  for (const [code,[tag]] of Object.entries(languages)) {
    const messages = code==='ko' ? null : JSON.parse(await readFile(new URL('./locales/'+code+'.json',import.meta.url),'utf8'));
    const translate = messages ? translator(messages) : text => text;
    const prefix = '/'+code+'/';
    const choices = Object.entries(languages).map(([value,[lang,label]]) =>
      '<option value="'+value+'" lang="'+lang+'"'+(code===value?' selected':'')+'>'+label+'</option>').join('');
    const languageLabel = messages?.['언어 선택'] || '언어 선택';
    const select = '<span class="locale-switch" title="'+languageLabel+'">'+
      '<svg aria-hidden="true" focusable="false" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">'+
      '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg>'+
      '<select class="locale-choice" data-language aria-label="'+languageLabel+'">'+choices+'</select></span>';
    for (const name of scripts) {
      const text = routes(translate(sources.get(name),false),prefix);
      if (code!=='ko' && /[가-힣]/u.test(text)) throw Error('Missing '+code+' translation in '+name+': '+text.match(/.{0,32}[가-힣].{0,32}/u)[0]);
      await save(join(stage,'l',code,name),text);
    }
    for (const name of documents) {
      let html = routes(translate(sources.get(name),true),prefix).replace('lang="ko"','lang="'+tag+'"');
      if (code!=='ko' && /[가-힣]/u.test(html)) throw Error('Missing '+code+' translation in '+name);
      for (const script of scripts) {
        html = html.replace(new RegExp('src="/?'+script.replaceAll('.','\\.')+'"','g'),'src="/l/'+code+'/'+script+'"');
      }
      const imports = name==='core/index.html' ? '<link rel="stylesheet" href="/language.css"><script src="/language.js"></script>' : '<link rel="stylesheet" href="/access.css"><script src="/access.js"></script><link rel="stylesheet" href="/language.css"><script src="/language.js"></script>';
      if (name==='404.html') html = html.replace('<p>',imports+select+'<p>');
      else {
        html = html.replace('</head>',imports+'</head>');
        if (name==='index.html') html = html.replace('<body>','<body><template id="language-menu">'+select+'</template>');
        else html = html.replace('</div></header>',select+'</div></header>');
      }
      const output = name === 'index.html' ? 'dashboard/index.html' : name;
      const destinations = name === 'ilo/index.html' ? [output,'index.html'] : [output];
      for (const dest of destinations) {
        await save(join(stage,code,dest),html);
        if (code==='ko') await save(join(stage,dest),html);
      }
    }
  }
}
