import {checkPolygonTargets} from './polygon-config.mjs';
import {sharedDashboardFiles,siteFiles} from '../worker/site-files.mjs';
import {cp, mkdir, mkdtemp, readFile, rename, rm, writeFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';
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
  // Never publish a purchase target to older clients, which use bot-usdt.sale
  // to enable deposits. Workers keep the original addresses for membership and claims.
  if (polygon.vault || polygon.agr) throw Error('Polygon intake is preview-only pending vault verification');
  const bot=config['bot-usdt'];
  config['bot-usdt']={sale:null,gsAGR:null,vault:null,agr:null,
    legacy:{sale:bot.sale,gsAGR:bot.gsAGR,vault:bot.vault,agr:bot.agr}};
  await writeFile(join(stage,'ilo-config.json'),JSON.stringify(config,null,2)+'\n');
  await buildLocales(stage);
  // The protocol introduction owns /. The Worker routes localized landing URLs.
  for (const path of siteFiles) {
    const dest=join(stage,path);
    await mkdir(dirname(dest),{recursive:true});
    await cp(join(root,'site',path),dest);
  }
  await rm(join(root,'dist'),{recursive:true,force:true});
  await rename(stage,join(root,'dist'));
} finally { await rm(stage,{recursive:true,force:true}); }
