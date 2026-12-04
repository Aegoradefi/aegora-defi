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
const requireText = (source, part) => { if (!source.includes(part)) throw new Error('Unexpected source template: '+part); return source; };

try {
  await mkdir(join(stage,'ilo'));
  await mkdir(join(stage,'dashboard'));
  await mkdir(join(stage,'evm'));
  for (const file of ['style.css','theme.css','mark.svg','aegora-hex.png','treasury.webp','simulator.js','scenarios.js','lab.js']) {
    await cp(join(root,'public',file),join(stage,file));
  }
  for (const file of ['account.css','beta.css','language.css','wallet.svg']) {
    await cp(join(root,'dist',file),join(stage,file));
  }
  await cp(join(root,'dist','evm/ethers.umd.min.js'),join(stage,'evm/ethers.umd.min.js'));
  const devRoot = requireText(await read('public/index.html'),'</body>')
    .replace('<html lang="ko">','<html lang="ko" data-access="developer">')
    .replace('<head>','<head>'+marks+'<link rel="stylesheet" href="/account.css"><script defer src="/evm/ethers.umd.min.js"></script><script defer src="/aegora-preview-wallet.js"></script><script defer src="/aegora-dashboard-mode.js"></script><script defer src="/aegora-swap-preview.js"></script><script defer src="/aegora-rate-governance.js"></script><link rel="stylesheet" href="/language.css"><script defer src="/aegora-preview-language.js"></script>');
  await save('dashboard/index.html',devRoot.replace(/(src|href)="(?![\/#])([^":]+)"/g,'$1="/$2"'));
  const localeFiles = ['zh','ja','fr','ru'];
  const iloDictionary = JSON.parse(await read('scripts/locales/ilo.json'));
  const previewExtras = JSON.parse(await read('scripts/locales/preview-extras.json'));
  const dictionary = Object.fromEntries(await Promise.all(localeFiles.map(async code =>
    [code,{...JSON.parse(await read('scripts/locales/'+code+'.json')),...iloDictionary[code],...previewExtras[code]}])));
  await save('aegora-preview-language.js',(await read('scripts/preview-language.js'))
    .replace('/*__LOCALE_BUNDLE__*/ {}',()=>JSON.stringify(dictionary)));
  const walletBalances = '<div class="wallet-usdr"><p id="wallet-usdr-label">USDR 예치 원금</p>'
    + '<div class="amount" aria-labelledby="wallet-usdr-label"><b data-wallet-balance="usdr-principal" aria-label="원금 미확인">—</b><em>USDR</em></div></div>'
    + '<dl class="wallet-breakdown" aria-label="자산별 잔액">'
    + [['agr','AGR','지갑'],['sagr','sAGR','스테이킹'],['gsagr','gsAGR','거버넌스'],['vesting','채권 베스팅','락업 중']]
      .map(([key,label,detail])=>'<div><dt>'+label+' <small>'+detail+'</small></dt><dd data-wallet-balance="'+key+'" aria-label="잔액 미확인">—</dd></div>').join('')
    + '</dl><p class="wallet-balance-note">잔액과 채권 정보가 연결되면 표시됩니다.</p>';
  const ui = requireText(await read('public/app.js'),'intake.html')
    .replace('<span class="ilo-label">1차 ILO 모집</span><span class="ilo-short" aria-hidden="true">ILO</span>','ILO')
    .replace('class="beta-ilo" href="/ilo/" aria-label="1차 ILO 모집"','class="beta-ilo" href="/ilo/" aria-label="ILO 모집"')
    .replace("+'</div>'}\nfunction button","+(window.AegoraPreviewLocale?.control()||'')+'</div>'}\nfunction button")
    .replaceAll('터빈 동적수당','동적 수당')
    .replace('정적 보상과 터빈 보상의 청구 상태를 확인하세요.','정적 보상과 동적 수당의 청구 상태를 확인하세요.')
    .replace('터빈 연동 대기 중입니다. 지급 조건과 계산식이 확정되면 이곳에서 적립량과 청구 가능액을 확인할 수 있습니다.','동적 수당은 지급 조건과 계산식이 확정되면 적립량과 청구 가능액을 표시합니다.')
    .replace("nav('intake')", "'<a href=\"/ilo/\" class=\"nav\">'+icon('wallet')+'1차 ILO 모집</a>'")
    .replace("'1차 사전 참여':'모의 거래'","'':'모의 거래'")
    .replace("['lab','console','bottest'].map(nav).join('')","nav('lab')")
    .replace("(budget?'모의 제안':'설계 미리보기')","(budget?'예산 제안':'금리 제안')")
    .replace("토큰포켓을 연결하면 BOT 탐색기에서 거래 내역을 확인할 수 있습니다.","연결된 거래 내역이 없습니다.")
    .replace("예치·출금 조건과 원금 전송 화면을 살펴보세요.","AGR 스테이킹과 언스테이킹을 확인하세요.")
    .replace("const labels={deposit:'예치',exit:'원금 출금',transfer:'원금 전송'};","const labels={deposit:'스테이킹',exit:'언스테이킹'};")
    .replace("kind==='exit'||kind==='claim'?'출금 수령 주소'","kind==='exit'?'AGR 수령 주소':kind==='claim'?'출금 수령 주소'")
    .replace("kind==='deposit'?'입금 출처 주소'","kind==='deposit'?'연결 주소'")
    .replace("{deposit:'예치',exit:'출금',transfer:","{deposit:'스테이킹',exit:'언스테이킹',transfer:")
    .replace("['보상 금고 수수료 · 5%'","['예상 수수료 · 5%'")
    .replace(/\+info\('정산 기준',[\s\S]*?(?=\+'<\/div><\/div>'})/,'')
    .replaceAll("'전송 가능 원금'","'예치 원금'")
    .replace("metric('coins','예치 원금',(beta?'—':fmt(state.principal))+'<span class=\"unit\">sAGR</span>'","metric('coins',beta?'AGR 스테이킹 원금':'예치 원금',(beta?'—':fmt(state.principal))+'<span class=\"unit\">'+(beta?'AGR':'sAGR')+'</span>'")
    .replace('<div class="note">계정 간 전송 수수료 0%</div>','<div class="note">리베이스 보상 제외</div>')
    .replace("button(icon('plus')+'예치하기','deposit','prime')","button(icon('plus')+'스테이킹','deposit','prime')")
    .replace("button('출금 견적','exit','outline')","button('언스테이킹','exit','outline')")
    .replace("action('transfer','원금 전송','다른 주소로 sAGR 원금 보내기','transfer')+","")
    .replace("action('swap','토큰 스왑','AGR와 USDC 교환 견적','swap','violet')","action('swap','토큰 스왑','USDR 교환 견적','swap','violet')+action('stake','스테이킹','AGR 스테이킹 화면 열기','deposit')")
    .replace("case 'deposit':case 'exit':case 'transfer':go('stake',d.action);","case 'deposit':case 'exit':go('stake',d.action);")
    .replace("if(d.tab==='stake')stakeMode=d.value;","if(d.tab==='stake'&&Object.hasOwn(labels,d.value))stakeMode=d.value;")
    .replace('교환 방향을 선택하고 참고 견적을 확인하세요.','네트워크별 USDR 스왑과 수수료를 확인하세요.')
    .replace('프로토콜 금리와 생태계 예산 제안을 살펴보세요.','리베이스 금리 변경 안건과 투표 현황을 확인하세요.')
    .replace('function govern(){const budget=','function govern(){if(beta)return window.AegoraRateGovernance.render();const budget=')
    .replace('function swapPage(){return','function swapPage(){if(beta)return window.AegoraSwapPreview.render();return')
    .replace("beta.lockControls($('#main'));window.AegoraAccount.paint();","beta.lockControls($('#main'));window.AegoraAccount.paint();if(k==='swap')window.AegoraSwapPreview.check(document.getElementById('swap-preview'),{prompt:'wrong'});")
    .replace("BOT 메인넷 잔액","지갑 잔액")
    .replace("연결한 토큰포켓 계정의 BOT USDT 잔액을 확인하세요.","연결 지갑과 예치 현황을 확인하세요.")
    .replace("연결한 주소의 거래 내역을 확인하세요.","연결 지갑의 활동을 확인하세요.")
    .replace("별도 예산 금고에서 개발 도구 개선에 1,000 AGR를 배정하는 모의 안건입니다. 계정당 한 표를 기준으로 합니다.","현재 투표할 수 있는 안건이 없습니다.")
    .replace("에포크 보상률 0.01%p 인상","금리 변경 안내")
    .replace("개발 도구 개선","생태계 개선")
    .replace("format(now());$('#main').innerHTML","format(k==='lab'?now():Date.now());$('#main').innerHTML")
    .replace("window.AegoraAccount.chainId!==AegoraChains.bot.id","true")
    .replace("거래 내역을 보려면 BOT 메인넷을 선택해 주세요.","연결된 거래 내역이 없습니다.")
    .replace(/<a href="(?:contract|bot-test)\.html(?:#[^"]+)?"[^>]*>(.*?)<\/a>/g,'<span>$1</span>');
  const heroStart = "function dashboard(){return '<section class=\"hero\">";
  const heroBody = `+'<\/div><div class="amount">'+(beta?'<b data-tp-balance>—</b><em>USDT</em>':'<b>'+fmt(summed())+'</b><em>sAGR</em>')+'</div><div class="heroactions">'+button(icon('plus')+'스테이킹','deposit','prime')+button('언스테이킹','exit','outline')+'</div></div></section>`;
  const dashboardUI = requireText(requireText(ui,heroStart),heroBody)
    .replace(heroStart,"function dashboard(){return '<section class=\"hero'+(beta?' wallet-balances':'')+'\">")
    .replace(heroBody,`+'</div>'+(beta?${JSON.stringify(walletBalances)}:'<div class="amount"><b>'+fmt(summed())+'</b><em>sAGR</em></div><div class="heroactions">'+button(icon('plus')+'스테이킹','deposit','prime')+button('언스테이킹','exit','outline')+'</div>')+'</div></section>`);
  await save('app.js',dashboardUI.replace(/src="(mark\.svg|aegora-hex\.png)(?=[?"])/g,'src="/$1'));
  await save('lab.js',(await read('public/lab.js')).replaceAll('src="treasury.webp"','src="/treasury.webp"'));
  const raw = requireText(await read('closed-beta/index.html'),'data-tp-connect');
  const vesting = await read('scripts/ilo-vesting-preview.html');
  const ilo = raw.replace(/<script\b[^>]*><\/script>/g,'')
    .replace('<head>','<head>'+marks+'<script defer src="/evm/ethers.umd.min.js"></script><script defer src="/aegora-preview-wallet.js"></script><script defer src="/aegora-dev.js"></script><link rel="stylesheet" href="/language.css"><script defer src="/aegora-preview-language.js"></script>')
    .replace('<p class="note">모집 실패 시 납입액 전액을 환불받을 수 있습니다.</p>','')
    .replace('</div></header>','<span data-aegora-language-slot></span></div></header>')
    .replace('>POL USDC</button>','>Polygon USDC</button>')
    .replace('    <button type="button" role="tab" id="pol-ath"', '    <button type="button" role="tab" id="bnb-usdt" tabindex="-1" aria-selected="false" aria-controls="asset-panel">BNB USDT <small>준비 중</small></button>\n    <button type="button" role="tab" class="ilo-ath-tab" id="pol-ath"')
    .replace('>POL ATH <small>','>Polygon ATH <small>')
    .replace('<div id="ath-note" hidden>', '<div id="bnb-note" hidden><p>BNB USDT는 준비 중입니다. 지금은 납입하거나 견적을 받을 수 없습니다.</p></div>\n  <div id="ath-note" hidden>')
    .replace('<p class="tp-line">참여 및 수령 지갑',vesting+'\n  <p class="tp-line">참여 및 수령 지갑')
    .replace('<span id="unit-price">24</span>', '<span id="unit-price">6</span>')
    .replace('<span id="lot-output">1 AGR</span>', '<span id="lot-output">1 gsATH</span>')
    .replace('<b id="output-symbol">AGR</b>', '<b id="output-symbol">gsATH</b>')
    .replace('예상 발행량</span>','ILO 총 배정량</span>')
    .replace('ILO 마감과 정산이 모두 끝나면 1 AGR당 12 <span data-unit>USDT</span>로 일반 판매가 열립니다.', '일반 풀의 시작가는 1 AGR당 12 USD입니다. ILO에서는 같은 금액으로 2배를 배정하며, 1 AGR 상당을 1 gsATH로 지급합니다.')
    .replace('>계약 확인 중</span>','>모집 준비 중</span>')
    .replace('메인넷 모집 계약 연결을 기다리고 있습니다.','현재 참여를 신청할 수 없습니다.')
    .replace('href="/" aria-label="Aegora 홈"','href="/dashboard/" aria-label="전체 대시보드"')
    .replace('<p>1 ATH = 10 USDR</p>', '<p>Polygon ATH → gsATH</p>')
    .replace('Polygon의 Aegis ATH를 납입하고 BOT 체인에서 USDR을 받는 방식입니다. 현재는 예상 수령량만 확인할 수 있습니다.', 'Polygon ATH 납입 경로의 ILO 지급 자산은 gsATH입니다.')
    .replace(/    <div class="fields">[\s\S]*?<p id="ath-error" hidden>[^<]*<\/p>/, '    <p>gsATH 교환 비율과 수령 네트워크는 확정 후 안내합니다. 지금은 참여할 수 없습니다.</p>');
  if (/\b(?:src="\/tokenpocket\.js|src="\/ilo\.mjs)/.test(ilo)) throw new Error('Live scripts must not appear in preview');
  await save('index.html',ilo);
  await save('ilo/index.html',ilo);
  await cp(join(root,'scripts/preview-wallet.js'),join(stage,'aegora-preview-wallet.js'));
  await cp(join(root,'scripts/preview-only.js'),join(stage,'aegora-dev.js'));
  await cp(join(root,'scripts/dashboard-mode.js'),join(stage,'aegora-dashboard-mode.js'));
  await cp(join(root,'scripts/swap-preview.js'),join(stage,'aegora-swap-preview.js'));
  await cp(join(root,'scripts/rate-governance-preview.js'),join(stage,'aegora-rate-governance.js'));
  await save('aegora-dev.css',`.pool-period[open]{display:grid;gap:.6rem}.pool-period summary{cursor:pointer}.pool-period .secondary{justify-self:start}.ilo-allocations{margin:12px 0}.ilo-allocations>div{display:flex;align-items:baseline;justify-content:space-between;gap:1rem;padding:.4rem 0;border-bottom:1px solid var(--border)}.ilo-allocations dd{margin:0;text-align:end;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.ilo-bar.bar{grid-template-columns:minmax(0,1fr) auto auto}
html button[data-tp-connect]::before{display:block}
html .toptools .beta-ilo{display:inline-flex;align-items:center;justify-content:center;min-height:44px;min-width:44px;padding:.5rem clamp(.75rem, 2.2vw, 1.15rem);border:1px solid transparent;border-radius:999px;background:linear-gradient(105deg,#176bc6,#253fba);color:white;font:650 clamp(.875rem, .82rem + .22vw, 1rem)/1.2 var(--ui-font);text-decoration:none;white-space:nowrap}
html .toptools .beta-ilo:hover{background:var(--blue-hover)}
html .toptools .beta-ilo:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
@media(max-width:400px){html .toptools .beta-ilo{padding-inline:.5rem;font-size:.8125rem}}
.formtabs.swap-networks{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}.swap-networks button{min-height:44px;padding:.45rem .3rem}.swap-route{display:grid;gap:.8rem;margin-top:1.25rem}.swap-route [data-swap-reverse]{justify-self:center;min-height:44px}.swap-route p{margin:0}.swap-route button:disabled{opacity:.58}.swap-wallet-tools{display:flex;flex-wrap:wrap;align-items:center;gap:.65rem}.swap-wallet-tools button{min-height:44px}.swap-wallet-tools [hidden]{display:none}.hero.wallet-balances{min-height:0;align-items:stretch}.hero.wallet-balances>div{position:relative;width:min(100%,36rem);min-width:0}.hero.wallet-balances .art{top:10px;right:14px;width:clamp(56px,11vw,108px);height:auto;z-index:-1}.hero.wallet-balances .herolabel{font-size:1rem;font-weight:650;min-height:50px;padding-right:74px}.hero.wallet-balances .wallet-usdr{margin:.35rem 0 .85rem}.wallet-usdr p{margin:0;color:#b8c9e6;font-size:.875rem}.hero.wallet-balances .wallet-usdr .amount{margin:.2rem 0 0;gap:.6rem}.hero.wallet-balances .wallet-usdr .amount b{font-size:clamp(2.1rem,7vw,3rem);line-height:1.12}.hero.wallet-balances .wallet-usdr .amount em{font-size:clamp(1.15rem,4.4vw,1.65rem);font-style:normal}.wallet-breakdown{margin:.25rem 0 0}.wallet-breakdown>div{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.75rem;align-items:center;min-height:44px;border-bottom:1px solid #a5bde83b}.wallet-breakdown dt{font-weight:650;min-width:0}.wallet-breakdown dt small{color:#b8c9e6;margin-left:.3rem;font-size:.875rem;font-weight:400}.wallet-breakdown dd{margin:0;font:650 1rem var(--ui-font);font-variant-numeric:tabular-nums}.wallet-balance-note{color:#b8c9e6;font-size:.875rem;margin:.75rem 0 0}
.rate-governance .titleline{justify-content:space-between}.rate-governance .chips button{min-height:44px;opacity:.6}.asset-tabs .ilo-ath-tab{grid-column:1 / -1}.mode:empty{display:none}.preview-quote-only{margin-top:8px}.dev-feedback{position:fixed;right:12px;bottom:12px;z-index:1000;padding:10px 14px;border-radius:8px;background:#102951;color:white}\n`);
  await rm(join(root,'dist-dev'),{recursive:true,force:true});
  await rename(stage,join(root,'dist-dev'));
} finally { await rm(stage,{recursive:true,force:true}); }
