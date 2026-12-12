// Exercise both sides of the cutover without changing the checked-in release
// or writing a test-only address into the deployable output.
import {cp,mkdtemp,readFile,readdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {basename,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {legacyRoute} from '../site/one-touch/flow.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const target=await mkdtemp(join(tmpdir(),'gsagr-web-'));
const run=(...args)=>spawnSync(process.execPath,args,{cwd:target,encoding:'utf8'});
const build=()=>run('scripts/build-closed-beta.mjs');
try{
  for(const f of ['public','site','closed-beta','contracts','scripts','worker','package.json','wrangler.jsonc'])
    await cp(join(root,f),join(target,f),{recursive:true,filter:p=>basename(p)!=='node_modules'});
  const configPath=join(target,'closed-beta/ilo-config.json');
  const config=JSON.parse(await readFile(configPath,'utf8'));
  const address=digit=>'0x'+digit.repeat(40);
  const receipt={receiptVersion:1,previousSale:legacyRoute.sale,registry:legacyRoute.registry,sale:address('1'),
    settlement:address('2'),gsAGR:address('3'),agrToken:address('4'),usdrToken:address('5')};
  await writeFile(join(target,'site/one-touch/release.mjs'),'export default '+JSON.stringify(receipt)+';');
  config['bot-usdt']={...receipt,gsAGR:legacyRoute.sale,vault:null,agr:null};
  await writeFile(configPath,JSON.stringify(config));
  assert.match(build().stderr,/Invalid BOT receipt release/);
  Object.assign(config['bot-usdt'],receipt);
  await writeFile(configPath,JSON.stringify(config));
  const built=build();
  assert.equal(built.status,0,built.stderr);
  const terms=await readFile(join(target,'dist/whitepapers/terms/index.html'),'utf8');
  assert.match(terms,/108 USDR와 20 gsAGR/);
  const files=(await readdir(join(target,'scripts'))).filter(f=>/^test-.*\.mjs$/.test(f));
  assert(files.includes('test-one-touch.mjs'));
  const tests=run('--test',...files.map(f=>'scripts/'+f));
  console.log(tests.stdout);
  assert.equal(tests.status,0,tests.stderr);
}finally{
  await rm(target,{recursive:true,force:true});
}
