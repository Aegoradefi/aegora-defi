import {route,legacyRoute} from '../site/one-touch/flow.mjs';
import {checkPolygonTargets} from './polygon-config.mjs';
import {sharedDashboardFiles,siteFiles} from '../worker/site-files.mjs';
import {cp, mkdir, mkdtemp, readFile, writeFile, rename, rm} from 'node:fs/promises';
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
  const bot=config['bot-usdt'];
  if(bot.sale!==route.sale || bot.receiptVersion!==route.receiptVersion)
    throw Error('One-touch and ILO must use one BOT release');
  if(route!==legacyRoute){
    const addresses=[route.sale,route.settlement,route.gsAGR,route.agrToken,route.usdrToken,route.stable,route.registry];
    if(route.receiptVersion!==1 || route.previousSale!==legacyRoute.sale || bot.previousSale!==route.previousSale ||
       ['gsAGR','registry','settlement','agrToken','usdrToken'].some(key=>bot[key]!==route[key]) || !addresses.every(valid) || new Set(addresses.map(x=>x.toLowerCase())).size!==addresses.length ||
       route.chainId!==677 || route.registry!==legacyRoute.registry || route.stable!==legacyRoute.stable ||
       bot.vault!=null || bot.agr!=null ||
       addresses.slice(0,5).some(a=>[legacyRoute.sale,legacyRoute.settlement,legacyRoute.agrToken,
         legacyRoute.usdrToken,legacyRoute.gsAGR].some(b=>a.toLowerCase()===b.toLowerCase())))
      throw Error('Invalid BOT receipt release');
  }
  await buildLocales(stage,route.receiptVersion===1);
  // The protocol introduction owns /. The Worker routes localized landing URLs.
  // In-app browsers can retain the previous wallet script across deploys.
  const walletVersion=createHash('sha256').update(await readFile(join(stage,'l/ko/tokenpocket.js'))).digest('hex').slice(0,12);
  for (const path of siteFiles) {
    const dest=join(stage,path);
    await mkdir(dirname(dest),{recursive:true});
    const source=join(root,'site',path);
    if(path.endsWith('.html')){
      let html=await readFile(source,'utf8');
      if(route.receiptVersion===1 && path==='whitepapers/terms/index.html'){
        const prior='108 USDR와 20 AGR가 지갑에 발행됩니다.';
        if(!html.includes(prior))throw Error('Review BOT receipt terms');
        html=html.replace(prior,'108 USDR와 20 gsAGR이 지갑에 발행됩니다. gsAGR은 AGR로 1대1 담보되며 양도가 불가능합니다. AGR로 교환 시 5%가 소각됩니다. 이전 판매의 USDR·AGR·gsAGR과 신규 발행 자산의 계약 주소는 다르며 자동 교환되지 않습니다.');
      }
      await writeFile(dest,html.replace(/(\/l\/ko\/tokenpocket\.js)\?v=[\w-]+/g,'$1?v='+walletVersion));
    }else await cp(source,dest);
  }
  await rm(join(root,'dist'),{recursive:true,force:true});
  await rename(stage,join(root,'dist'));
} finally { await rm(stage,{recursive:true,force:true}); }
