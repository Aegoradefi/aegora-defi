import {checkPolygonTargets} from './polygon-config.mjs';
import {sharedDashboardFiles,siteFiles} from '../worker/site-files.mjs';
import {cp, mkdir, mkdtemp, readdir, readFile, writeFile, rename, rm} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {buildLocales} from './build-locales.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const stage = await mkdtemp(join(root, '.beta-build-'));
try {
  const sources = {
    public: [...sharedDashboardFiles,'mark.svg','aegora-hex.png','theme.css','chains.js','evm/ethers.umd.min.js','evm/wallet-session.js'],
    'closed-beta': ['bot.mjs','ilo-access/index.html','ilo-access/wallet.mjs','ilo-access/login.mjs','account.css','access.js','language.css','language.js','beta.css','wallet.svg','tokenpocket.js','operator/rwa-launch.json','usdr.mjs','sale.mjs','ilo.mjs','ilo-config.json']
  };
  for (const [folder, files] of Object.entries(sources)) {
    for (const name of files) {
      await mkdir(dirname(join(stage,name)), {recursive:true});
      await cp(join(root,folder,name),join(stage,name));
    }
  }
  await cp(join(root,'closed-beta/operator/operator.css'),join(stage,'operator.css'));
  await cp(join(root,'site/admin'),join(stage,'admin'),{recursive:true});
  // A wallet browser can reuse an old admin module even after the panel is
  // reopened. Give the entry and every V2 import the same content version.
  const reviewFiles=['ilo-access/index.html','ilo-access/login.mjs','admin/index.html',
    'admin/console.mjs','admin/polygon-v2.mjs','admin/polygon-v2-review.mjs'];
  const reviewHash=createHash('sha256');
  for(const name of [...reviewFiles,'admin/console.css','admin/polygon-v2-plan.mjs','admin/polygon-ilo.mjs']){
    reviewHash.update(name).update(await readFile(join(stage,name)));
  }
  const reviewVersion=reviewHash.digest('hex').slice(0,12);
  for(const name of reviewFiles){
    const file=join(stage,name),source=await readFile(file,'utf8');
    if(!source.includes('__REVIEW_BUILD__'))throw Error('Missing V2 version in '+name);
    await writeFile(file,source.replaceAll('__REVIEW_BUILD__',reviewVersion));
  }
  const launchDir = join(stage,'ilo-launch');
  await mkdir(launchDir);
  for (const name of ['index.html','operator.css','operator.mjs','transactions.mjs','deploy-artifacts.json']) {
    await cp(join(root,'closed-beta/operator',name),join(launchDir,name==='deploy-artifacts.json' ? 'artifacts.json' : name));
  }
  const config = JSON.parse(await readFile(join(stage,'ilo-config.json'),'utf8'));
  const valid = value => /^0x[0-9a-f]{40}$/i.test(value) && !/^0x0{40}$/i.test(value);
  for (const asset of ['bot-usdt','pol-usdc']) {
    const entry = config[asset];
    if (!entry || !(entry.sale === null && entry.gsAGR === null ||
      valid(entry.sale) && valid(entry.gsAGR) && entry.sale.toLowerCase() !== entry.gsAGR.toLowerCase())) {
      throw Error('Invalid ILO contract pair for '+asset);
    }
    if (!(entry.vault == null && entry.agr == null ||
      valid(entry.vault) && valid(entry.agr) && entry.vault.toLowerCase() !== entry.agr.toLowerCase())) {
      throw Error('Invalid USDR vault and AGR pair for '+asset);
    }
  }
  const polygon=config['pol-usdc'],bnb=config['bnb-usdt'];
  if (Object.keys(config).length!==3 || !bnb || bnb.constructor!==Object || Object.keys(bnb).length)
    throw Error('Unsupported ILO payment asset');
  if (polygon.sale!==null || polygon.gsAGR!==null ||
      Object.keys(polygon).some(key=>!['sale','gsAGR','vault','agr'].includes(key)))
    throw Error('Polygon ILO deposits are disabled');
  checkPolygonTargets(polygon);
  await buildLocales(stage);
  // The protocol introduction owns /. The Worker routes localized landing URLs.
  // In-app browsers can retain the previous wallet script across deploys.
  const walletVersion=createHash('sha256').update(await readFile(join(stage,'l/ko/tokenpocket.js'))).digest('hex').slice(0,12);
  for (const path of siteFiles) {
    const dest=join(stage,path);
    await mkdir(dirname(dest),{recursive:true});
    const source=join(root,'site',path);
    if(path.endsWith('.html')){
      const html=await readFile(source,'utf8');
      await writeFile(dest,html.replace(/(\/l\/ko\/tokenpocket\.js)\?v=[\w-]+/g,'$1?v='+walletVersion));
    }else await cp(source,dest);
  }
  // Use the same dashboard symbol for all built pages, including localized ILOs.
  const icons = [
    '<link rel="shortcut icon" href="/favicon.ico?v=lavender-1">',
    '<link rel="icon" type="image/png" sizes="192x192" href="/aegora-lavender-192.png">',
    '<link rel="apple-touch-icon" href="/aegora-lavender-192.png">',
    '<link rel="manifest" href="/site.webmanifest?v=lavender-1">'
  ].join('');
  for (const name of await readdir(stage,{recursive:true})) {
    if (!name.endsWith('.html')) continue;
    const file=join(stage,name);
    const html=await readFile(file,'utf8');
    await writeFile(file,html.replace(/<link rel="icon"[^>]*>/g,'').replace('</head>',icons+'</head>'));
  }
  await rm(join(root,'dist'),{recursive:true,force:true});
  await rename(stage,join(root,'dist'));
} finally { await rm(stage,{recursive:true,force:true}); }
