import { cp, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildLocales } from './build-locales.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = resolve(root, 'dist');
const stage = await mkdtemp(join(root, '.beta-build-'));
try {
  await cp(join(root,'closed-beta'),stage,{recursive:true});
  await mkdir(join(stage,'ilo'));
  await rename(join(stage,'index.html'),join(stage,'ilo','index.html'));

  const cfg = JSON.parse(await readFile(join(stage,'ilo-config.json'),'utf8'));
  const valid = x => /^0x[0-9a-fA-F]{40}$/.test(x) && !/^0x0{40}$/i.test(x);
  const revenue = cfg.edition === 2;
  const projects = cfg.edition === 3;
  if (projects) {
    if ((cfg.hub !== null && !valid(cfg.hub)) || cfg.program || cfg.sale || cfg.gsAGR) throw Error('Invalid AGS registry configuration.');
    await cp(join(root,'scripts/templates/ags.html'),join(stage,'ilo/index.html'));
    await cp(join(root,'scripts/templates/ags-operator.html'),join(stage,'operator/index.html'));
  } else if (revenue) {
    if ((cfg.program !== null && !valid(cfg.program)) || cfg.sale || cfg.gsAGR) throw Error('Invalid program address or mixed editions.');
    await cp(join(root,'scripts/templates/program.html'),join(stage,'ilo/index.html'));
    await cp(join(root,'scripts/templates/program-operator.html'),join(stage,'operator/index.html'));
  } else if (cfg.edition !== undefined || !((cfg.sale === null && cfg.gsAGR === null) ||
        (valid(cfg.sale) && valid(cfg.gsAGR) && cfg.sale.toLowerCase()!==cfg.gsAGR.toLowerCase()))) {
    throw Error('Invalid legacy configuration.');
  }

  // Only publish presentation assets. Old wallet/contract test runners stay out of this build.
  for (const name of ['aegora-logo.webp','mark.svg','aegora-hex.png','treasury.webp','theme.css',
    'style.css','app.js','simulator.js','scenarios.js','lab.js','chains.js','evm/ethers.umd.min.js','evm/wallet-session.js']) {
    await mkdir(dirname(join(stage,name)),{recursive:true});
    await cp(join(root,'public',name),join(stage,name));
  }
  const shell = await readFile(join(root,'public','index.html'),'utf8');
  const browseShell = shell.replace('<script defer src="scenarios.js">','<script data-developer defer src="scenarios.js">')
    .replace('<script defer src="lab.js">','<script data-developer defer src="lab.js">').replace('<script defer src="app.js"></script>',
    '<link rel="stylesheet" href="/browse.css"><link rel="stylesheet" href="/account.css"><script defer src="/evm/ethers.umd.min.js"></script><script defer src="/evm/wallet-session.js"></script><script defer src="/chains.js"></script><script defer src="/tokenpocket.js"></script><script data-developer defer src="/developer.js"></script><script defer src="/browse.js"></script><script defer src="app.js"></script>');
  if (browseShell === shell) throw new Error('Dashboard script entry point missing.');
  await writeFile(join(stage,'index.html'),(projects || revenue) ? browseShell.replace('<html lang="ko"','<html data-program="'+cfg.edition+'" lang="ko"') : browseShell);
  const views = {contract:'console',regression:'regression',intake:'intake','bot-test':'bottest'};
  const redirects = Object.entries(views).flatMap(([path,view]) =>
    ['/'+path, '/'+path+'.html', '/'+path+'/'].map(url => url+' /dashboard/#'+view+' 302'));
  await writeFile(join(stage,'_redirects'),redirects.join('\n')+'\n');
  await writeFile(join(stage,'404.html'),'<!doctype html><html lang="ko"><meta charset="utf-8"><title>Aegora</title><p>페이지를 찾을 수 없습니다. <a href="/#dashboard">대시보드로 이동</a></p></html>');
  if (projects && !cfg.hub) {
    const guide=join(stage,'core/index.html');
    await writeFile(guide,(await readFile(guide,'utf8')).replace('<html lang="ko"','<html data-pending lang="ko"'));
  }
  await buildLocales(stage);
  if (!projects) {
    for (const locale of ['', 'ko/', 'fr/', 'ja/', 'ru/', 'zh/']) await rm(join(stage,locale,'core'),{recursive:true,force:true});
  }
  await rm(output,{recursive:true,force:true});
  await rename(stage,output);
} finally { await rm(stage,{recursive:true,force:true}); }
