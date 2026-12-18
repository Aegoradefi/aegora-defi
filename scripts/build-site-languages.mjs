import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
export async function buildSiteLanguages(stage){
  const all=JSON.parse(await readFile(new URL('./locales/site.json', import.meta.url),'utf8'));
  for(const [file,dict] of Object.entries(all)){
    const path=join(stage,file);
    const html=await readFile(path,'utf8');
    const safe=JSON.stringify(dict).replaceAll('<','\\u003c');
    await writeFile(path,html.replace('</body>',()=>'<script type="application/json" data-site-language-messages>'+safe+'</script><script defer src="/site-language.js?v=1"></script></body>'));
  }
}
