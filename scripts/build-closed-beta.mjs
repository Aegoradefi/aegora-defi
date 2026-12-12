import {checkPolygonTargets} from './polygon-config.mjs';
import {sharedDashboardFiles,siteFiles} from '../worker/site-files.mjs';
import {cp, mkdir, mkdtemp, readFile, rename, rm} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildLocales} from './build-locales.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const stage = await mkdtemp(join(root, '.beta-build-'));
try {
  const sources = {
    public: [...sharedDashboardFiles,'mark.svg','aegora-hex.png','theme.css','chains.js','evm/ethers.umd.min.js','evm/wallet-session.js'],
    'closed-beta': ['bot.mjs','ilo-access/index.html','ilo-access/wallet.mjs','ilo-access/login.mjs','account.css','access.js','language.css','language.js','beta.css','wallet.svg','tokenpocket.js','operator/rwa-launch.json','usdr.mjs','sale.mjs','polygon-order.mjs','ilo.mjs','ilo-config.json']
  };
  for (const [folder, files] of Object.entries(sources)) {
    for (const name of files) {
      await mkdir(dirname(join(stage,name)), {recursive:true});
      await cp(join(root,folder,name),join(stage,name));
    }
  }
  await cp(join(root,'closed-beta/operator/operator.css'),join(stage,'operator.css'));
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
  if (Object.keys(config).length !== 3 || !config['bnb-usdt'] || Object.keys(config['bnb-usdt']).some(key=>key!=='intake')) throw Error('Unsupported ILO payment asset');
  if (config['pol-usdc'].sale !== null || config['pol-usdc'].gsAGR !== null) {
    throw Error('Polygon is a source-network route. The ILO contract must settle on BOT.');
  }
  checkPolygonTargets(config['pol-usdc']);
  const intake=config['pol-usdc'].intake;
  if (intake != null && (!valid(config['bot-usdt'].sale) || ![intake.source,intake.gateway,intake.settlement].every(valid)))
    throw Error('Incomplete Polygon intake deployment');
  const bnb=config['bnb-usdt'].intake;
  if (bnb != null && (!valid(config['bot-usdt'].sale) || ![bnb.source,bnb.gateway,bnb.settlement].every(valid) ||
      (intake && (bnb.gateway.toLowerCase()===intake.gateway.toLowerCase() || bnb.settlement.toLowerCase()!==intake.settlement.toLowerCase()))))
    throw Error('Invalid BNB USDT intake deployment');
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
