import { cp, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
execFileSync(process.execPath, ['scripts/build-closed-beta.mjs'], { cwd: root, stdio: 'inherit' });
const stage = await mkdtemp(join(root, '.dev-build-'));
const read = path => readFile(join(root, path), 'utf8');
const save = (path, value) => writeFile(join(stage, path), value);
const marks = '<meta http-equiv="Content-Security-Policy" content="default-src \'self\'; script-src \'self\'; style-src \'self\' \'unsafe-inline\'; img-src \'self\' data:; connect-src \'none\'; form-action \'none\'; object-src \'none\'; base-uri \'none\'"><link rel="stylesheet" href="/aegora-dev.css">';
const bar = (href, label) => '<aside class="dev-stamp"><b>비공개 개발본 · 실제 거래 없음</b><a href="' + href + '">' + label + '</a></aside>';
const requireText = (source, part) => { if (!source.includes(part)) throw new Error('Unexpected source template: '+part); return source; };

try {
  await mkdir(join(stage,'ilo'));
  await mkdir(join(stage,'evm'));
  for (const file of ['style.css','theme.css','mark.svg','aegora-hex.png','treasury.webp','simulator.js','scenarios.js','lab.js']) {
    await cp(join(root,'public',file),join(stage,file));
  }
  for (const file of ['account.css','beta.css','language.css','wallet.svg']) {
    await cp(join(root,'dist',file),join(stage,file));
  }
  await cp(join(root,'dist','evm/ethers.umd.min.js'),join(stage,'evm/ethers.umd.min.js'));
  const devRoot = requireText(await read('public/index.html'),'</body>')
    .replace('<head>','<head>'+marks)
    .replace('</body>',bar('/ilo/','새 ILO 화면')+'</body>');
  await save('index.html',devRoot);
  const ui = requireText(await read('public/app.js'),'intake.html')
    .replace('href="intake.html"','href="/ilo/"')
    .replace(/<a href="(?:contract|bot-test)\.html(?:#[^"]+)?"[^>]*>(.*?)<\/a>/g,'<span>$1</span>');
  await save('app.js',ui);
  const raw = requireText(await read('closed-beta/index.html'),'data-tp-connect');
  const ilo = raw.replace(/<script\b[^>]*><\/script>/g,'')
    .replace('<head>','<head>'+marks+'<script defer src="/evm/ethers.umd.min.js"></script><script defer src="/aegora-dev.js"></script>')
    .replace('aria-label="지갑 연결"','aria-label="테스트 지갑 연결"')
    .replace('>지갑 연결</span>','>테스트 지갑 연결</span>')
    .replace('>계약 확인 중</span>','>개발 미리보기</span>')
    .replace('>모집 준비 중</button>','>신청 비활성화</button>')
    .replace('메인넷 모집 계약 연결을 기다리고 있습니다.','견적과 테스트 지갑 메시지 서명만 지원합니다. 입금 및 거래는 불가합니다.')
    .replace('</body>',bar('/','전체 대시보드')+'</body>');
  if (/\b(?:src="\/tokenpocket\.js|src="\/ilo\.mjs)/.test(ilo)) throw new Error('Live scripts must not appear in preview');
  await save('ilo/index.html',ilo);
  await cp(join(root,'scripts/preview-only.js'),join(stage,'aegora-dev.js'));
  await save('aegora-dev.css','body{padding-bottom:72px}.dev-stamp{position:fixed;bottom:12px;right:12px;z-index:1000;background:#102951;color:white;padding:12px;border-radius:10px;font:600 14px system-ui;display:flex;gap:12px;align-items:center}.dev-stamp a{background:#fff;color:#102951;border-radius:6px;padding:6px;white-space:nowrap}\n');
  await rm(join(root,'dist-dev'),{recursive:true,force:true});
  await rename(stage,join(root,'dist-dev'));
} finally { await rm(stage,{recursive:true,force:true}); }
