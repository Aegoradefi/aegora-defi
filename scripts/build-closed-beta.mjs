import { cp, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = resolve(root, 'dist');
const stage = await mkdtemp(join(root, '.beta-build-'));
try {
  await cp(join(root,'closed-beta'),stage,{recursive:true});
  for (const name of ['aegora-logo.webp','mark.svg','aegora-hex.png','theme.css','chains.js','evm/ethers.umd.min.js']) {
    await mkdir(dirname(join(stage,name)),{recursive:true});
    await cp(join(root,'public',name),join(stage,name));
  }
  const retired = ['contract','regression','intake','bot-test'];
  const redirects = retired.flatMap(name=>['/'+name, '/'+name+'.html', '/'+name+'/'].map(url=>url+' / 302'));
  await writeFile(join(stage,'_redirects'),[...redirects,'/ilo /#ilo 302','/ilo/ /#ilo 302'].join('\n')+'\n');
  // Keep Workers from treating missing beta assets and old lab entry points as SPA routes.
  await writeFile(join(stage,'404.html'),'<!doctype html><html lang="ko"><meta charset="utf-8"><title>Aegora</title><p>이 페이지는 클로즈 베타에서 제공되지 않아요. <a href="/">대시보드로 이동</a></p></html>');
  const cfg = JSON.parse(await readFile(join(stage,'ilo-config.json'),'utf8'));
  const valid = x => /^0x[0-9a-fA-F]{40}$/.test(x) && !/^0x0{40}$/i.test(x);
  if (!((cfg.sale === null && cfg.gsAGR === null) || (valid(cfg.sale) && valid(cfg.gsAGR) && cfg.sale.toLowerCase()!==cfg.gsAGR.toLowerCase()))) {
    throw new Error('Configure both BOT sale and gsAGR addresses together.');
  }
  await rm(output,{recursive:true, force:true});
  await rename(stage,output);
} finally { await rm(stage,{recursive:true,force:true}); }
