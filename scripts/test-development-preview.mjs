import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';

const read=(path)=>readFile(new URL('../'+path,import.meta.url),'utf8');

test('release remains ILO-only; development routes are independent',async()=>{
  const [prod,dev,ilo,home]=await Promise.all(['dist/index.html','dist-dev/dashboard/index.html','dist-dev/ilo/index.html','dist-dev/index.html'].map(read));
  assert.doesNotMatch(prod,/비공개 개발본|aegora-dev\.js/);
  assert.doesNotMatch(dev,/비공개 개발본|실제 거래 없음/);
  assert.match(dev,/aegora-dashboard-mode\.js/);
  assert.match(dev,/src="\/app\.js"/);
  assert.equal(home,ilo);
  assert.match(home,/<a class="brand" href="\/dashboard\/" aria-label="전체 대시보드">/);
  assert.doesNotMatch(home,/dashboard-entry|>전체 대시보드<\/a>/);
  const ath=ilo.split('id="ath-note"')[1].split('id="stable-form"')[0];
  assert.match(ath,/Polygon ATH → gsATH/);
  assert.doesNotMatch(ath,/USDR|ath-quote/);
  assert.match(ath,/지금은 참여할 수 없습니다/);
  assert.match(dev,/href="\/account\.css"/);
  assert.match(ilo,/href="\/account\.css"/);
  const css=await read('dist-dev/aegora-dev.css');
  assert.match(css,/html button\[data-tp-connect\]::before\{display:block\}/);
  assert.match(css,/\.toptools \.beta-ilo\{display:inline-flex/);
  assert.doesNotMatch(prod,/aegora-preview-wallet\.js/);
  assert.doesNotMatch(prod,/href="\/dashboard\/"/);
  assert.doesNotMatch(ilo,/테스트 지갑 연결|비공개 개발본|실제 거래 없음/);
  assert.match(ilo,/2026-12-05T00:00:00Z/);
  assert.match(ilo,/id="bot-usdt"[\s\S]*id="pol-usdc"[\s\S]*id="bnb-usdt"[\s\S]*class="ilo-ath-tab" id="pol-ath"/);
  assert.match(ilo,/id="unit-price">6</);
  assert.doesNotMatch(prod,/id="bnb-usdt"/);
  assert.match(ilo,/10%/);
  assert.doesNotMatch(ilo,/모집 실패 시 납입액 전액을 환불받을 수 있습니다/);
  assert.match(prod,/모집 실패 시 납입액 전액을 환불받을 수 있습니다/);
  assert.match(ilo,/id="action"[^>]*disabled/);
  assert.doesNotMatch(ilo,/src="\/(?:tokenpocket\.js|ilo\.mjs|usdr\.mjs)/);
});

async function fixture(chain) {
  const handlers={}, objects={}, calls=[];
  const make = (k) => objects[k] ??= {textContent:k==='unit-price'?'6':'',value:'',setAttribute(){},addEventListener(type,cb){handlers[k+':'+type]=cb;}};
  make('connect').querySelector=make;
  const addr='0x1111111111111111111111111111111111111111';
  const env={
    document:{getElementById:make,querySelector:s=>s.startsWith('#connect')?make('connect'):make(s),querySelectorAll:()=>[]},
    window:{ethereum:{async request(p){calls.push(p);if(p.method==='eth_chainId')return chain;if(p.method==='eth_requestAccounts')return [addr];if(p.method==='personal_sign')return 'test-signature';throw Error('Unexpected method '+p.method);}}},
    ethers:{verifyMessage:()=>addr,hexlify:()=> '0x00',toUtf8Bytes:()=>new Uint8Array()},
    crypto:{getRandomValues:x=>x}, location:{origin:'https://dev.example.invalid'}
  };
  for(const file of ['preview-wallet.js','preview-only.js'])runInNewContext(await read('scripts/'+file),env);
  return {handlers,objects,calls,make};
}
test('stable quote retains the ILO price and Polygon ATH has no fabricated quote',async()=>{
  const f=await fixture('0x13882');
  f.make('amount').value='144';f.make('vesting-days').value='0';f.handlers['amount:input']();assert.equal(f.make('quote').textContent,'24');
  assert.deepEqual(['immediate','daily','cliff','available','locked'].map(k=>f.make('ilo-'+k).textContent),['12','6','6','12','12']);
  let prior=0n, sum=0n;
  for(let d=1;d<=360;d++){
    f.make('vesting-days').value=String(d);f.handlers['vesting-days:input']();
    const [whole,frac='']=f.make('ilo-dailyUnlock').textContent.split('.');
    const units=BigInt(whole)*1000000000n+BigInt(frac.padEnd(9,'0'));
    assert.ok(units>prior);prior=units;sum+=units;
    if(d===180)assert.ok(Math.abs(Number(f.make('ilo-available').textContent)-(12+6*180*181/(360*361)))<1e-9);
  }
  assert.equal(sum,6000000000n);assert.equal(f.make('ilo-available').textContent,'18');
  const term = Number(f.make('vesting-days').max);
  f.make('vesting-days').value=String(term-1);f.handlers['vesting-days:input']();
  assert.equal(f.make('ilo-available').textContent,'18');
  f.make('vesting-days').value=String(term);f.handlers['vesting-days:input']();
  assert.equal(f.make('ilo-available').textContent,'24');assert.equal(f.make('ilo-locked').textContent,'0');
  f.handlers['pol-ath:click']();assert.equal(f.make('network-name').textContent,'Polygon · ATH');
  assert.equal(f.make('ath-note').hidden,false);assert.equal(f.make('stable-form').hidden,true);
  assert.ok(!f.handlers['ath-amount:input']);
  f.handlers['bnb-usdt:click']();
  assert.equal(f.make('network-name').textContent,'BNB · USDT');
  assert.equal(f.make('bnb-note').hidden,false);
  assert.equal(f.make('stable-form').hidden,true);
  assert.equal(f.make('ath-note').hidden,true);
  f.handlers['pol-usdc:click']();
  assert.equal(f.make('stable-form').hidden,false);
  assert.equal(f.make('bnb-note').hidden,true);
});
test('mainnet requests never ask the wallet for an account or signature',async()=>{
  const f=await fixture('0x89');
  await f.handlers['connect:click']();
  assert.deepEqual(f.calls.map(x=>x.method),['eth_chainId']);
});
test('test-network confirmation never requests transaction submission',async()=>{
  const f=await fixture('0x13882');
  await f.handlers['connect:click']();
  assert.deepEqual(f.calls.map(x=>x.method),['eth_chainId','eth_requestAccounts','eth_chainId','personal_sign','eth_chainId']);
  assert.match(f.make('[data-tp-status]').textContent,/자금 이동 없음/);
});

async function dashboardFixture(hash) {
  const nodes=new Map();
  const node=(s)=>{
    if(!nodes.has(s))nodes.set(s,{innerHTML:'',setAttribute(){},addEventListener(){},querySelectorAll(){return []},classList:{toggle(){}}});
    return nodes.get(s);
  };
  const document={
    documentElement:{lang:'ko',dataset:{access:'developer'}},
    getElementById:()=>null,
    querySelector:s=>['#clock','#progress','#language-menu','#connect[data-tp-connect]'].includes(s)?null:node(s),
    querySelectorAll:()=>[],
    addEventListener(){},
    body:{classList:{toggle(){}}}
  };
  const world={document,location:{hash,replace(){}},localStorage:{getItem(){return null;},setItem(){}},addEventListener(){},console};
  world.window=world;
  for(const file of ['aegora-preview-wallet.js','aegora-dashboard-mode.js','aegora-swap-preview.js','aegora-rate-governance.js','simulator.js','scenarios.js','lab.js','app.js']){
    runInNewContext(await read('dist-dev/'+file),world);
  }
  return {world,nodes};
}
test('normal routes use real-facing labels and developer fixtures stay in the lab',async()=>{
  for(const hash of ['#dashboard','#stake','#swap','#reward','#gov','#activity']){
    const d=await dashboardFixture(hash);
    const nav=d.nodes.get('#top').innerHTML;
    const content=d.nodes.get('#main').innerHTML;
    assert.match(nav,/<a class="beta-ilo" href="\/ilo\/" aria-label="ILO 모집">ILO<\/a>/);
    const ilo=await read('dist-dev/index.html');
    const button=/<button[^>]*data-tp-connect[^>]*><span data-tp-label>지갑 연결<\/span><\/button>/;
    assert.equal(nav.match(button)?.[0],ilo.match(button)?.[0].replace(' id="connect"',''));
    assert.doesNotMatch(nav+content,/계정 [AB]|모의 거래|비공개 개발본|실제 거래 없음|모의 안건/);
    assert.match(d.nodes.get('#rail').innerHTML,/개발 도구/);
    const disallowed={matches:()=>true};
    assert.equal(d.world.AegoraBeta.canUse(disallowed),false);
  }
  const stake=await dashboardFixture('#stake');
  assert.match(stake.nodes.get('#main').innerHTML,/data-value="deposit"[^>]*>스테이킹<\/button>/);
  assert.match(stake.nodes.get('#main').innerHTML,/data-value="exit"[^>]*>언스테이킹<\/button>/);
  assert.match(stake.nodes.get('#main').innerHTML,/스테이킹 확인/);
  assert.doesNotMatch(stake.nodes.get('#main').innerHTML,/정산 기준|원금 출금|원금 전송|받는 주소|출금 견적/);
  const dashboard=await dashboardFixture('#dashboard');
  assert.doesNotMatch(dashboard.nodes.get('#main').innerHTML,/원금 전송|출금 견적/);
  const body=dashboard.nodes.get('#main').innerHTML;
  const hero=body.split('</section>',1)[0];
  const keys=[...hero.matchAll(/data-wallet-balance="([^"]+)"/g)].map(x=>x[1]);
  assert.deepEqual(keys,['usdr-principal','agr','sagr','gsagr','vesting']);
  assert.match(hero,/USDR 예치 원금/);
  assert.match(body,/AGR 스테이킹 원금<\/div><div class="mvalue">—<span class="unit">AGR<\/span>/);
  for(const k of ['agr','sagr','gsagr','vesting']) assert.ok(hero.includes('data-wallet-balance="'+k+'" aria-label="잔액 미확인">—'));
  assert.doesNotMatch(hero,/USDT|data-action="(?:exit|deposit)"|heroactions/);
  assert.match(body,/보상 청구/);
  assert.match(body,/빠른 실행[\s\S]*보상 청구[\s\S]*토큰 스왑[\s\S]*data-action="deposit"[\s\S]*<strong>스테이킹<\/strong>/);
  const lab=await dashboardFixture('#lab');
  assert.match(lab.nodes.get('#main').innerHTML,/계정 A/);
  assert.equal(lab.world.AegoraBeta.canUse({matches:()=>true}),true);
});

test('swap previews 10% fees and net USDR on all three networks, without transactions', async () => {
  const handlers={};
  const env={window:{},document:{addEventListener:(k,fn)=>handlers[k]=fn}};
  runInNewContext(await read('dist-dev/aegora-swap-preview.js'),env);
  const output={sent:{},fee:{},received:{},'fee-value':{},'agr-value':{},'agr-received':{}};
  const root={innerHTML:'',querySelector:s=>s==='[data-swap-wallet-status]'?null:output[s.slice(11,-1)]||{focus(){}}};
  const click=(id)=>handlers.click({target:{closest:s=>s==='[data-swap-network]'&&id?{dataset:{swapNetwork:id},closest:()=>root}:s==='[data-swap-reverse]'&&!id?{closest:()=>root}:null}});
  const initial=env.window.AegoraSwapPreview.render();
  for(const label of ['Polygon','BNB','BOT']) assert.ok(initial.includes('>'+label+'</button>'));
  assert.doesNotMatch(initial,/>[^<>]*메인넷<\/button>/);
  assert.match(initial,/USDC → USDR/);
  for(const [id,asset] of [['bnb','USDT'],['bot','USDT'],['polygon','USDC']]){
    await click(id);
    assert.ok(root.innerHTML.includes('aria-labelledby="swap-network-'+id+'"'));
    assert.ok(root.innerHTML.includes(asset+' → USDR'));
    assert.match(root.innerHTML,/스왑 수수료 \(10%\)/);
    assert.match(root.innerHTML,/방향 바꾸기/);
    assert.match(root.innerHTML,/사용자 지갑 USDR 지급 예상량/);
    assert.match(root.innerHTML,/사용자 지갑 AGR 지급 예상량/);
    assert.doesNotMatch(root.innerHTML,/금고 USDR 예치 예상량/);
    assert.match(root.innerHTML,/<button class="primary" type="button" disabled>/);
    handlers.input({target:{id:'swap-amount',value:'100',closest:()=>root}});
    assert.equal(output.sent.textContent,'100');
    assert.equal(output.fee.textContent,'10');
    assert.equal(output.received.textContent,'90');
    assert.equal(output['agr-value'].textContent,'100');
    assert.equal(output['agr-received'].textContent,'8.333333333');
    await click();
    assert.ok(root.innerHTML.includes('USDR → '+asset));
    assert.match(root.innerHTML,/지갑에서 상환할 수량/);
    assert.match(root.innerHTML,/사용자 지갑 예상 수령량/);
    assert.doesNotMatch(root.innerHTML,/사용자 지갑 USDR 지급 예상량/);
    assert.match(root.innerHTML,/AGR 소각 예상량/);
    assert.match(root.innerHTML,/data-swap-fee>—<\/output> AGR/);
    assert.doesNotMatch(root.innerHTML,/스왑 수수료 \(10%\)/);
    handlers.input({target:{id:'swap-amount',value:'100',closest:()=>root}});
    assert.equal(output.sent.textContent,'100');
    assert.equal(output.fee.textContent,'8.333333334');
    assert.equal(output.received.textContent,'100');
    assert.equal(output['fee-value'].textContent,'100');
    await click();
  }
  const quote=env.window.AegoraSwapPreview.previewAmount;
  assert.deepEqual({...quote('0.000001')},{sent:'0.000001',fee:'0.0000001',received:'0.0000009',agrValue:'0.000001',agrReceived:'0.000000083'});
  assert.deepEqual({...quote('123.456789')},{sent:'123.456789',fee:'12.3456789',received:'111.1111101',agrValue:'123.456789',agrReceived:'10.28806575'});
  assert.deepEqual({...quote('100',true)},{sent:'100',fee:'8.333333334',received:'100',feeValue:'100'});
  const nodes = Object.fromEntries(['#pool-in','#pool-out','[data-pool-result]','[data-pool-net]','[data-pool-price]','#swap-amount'].map(k=>[k,{value:''}]));
  nodes['#swap-amount'].value='126';
  root.querySelector = s=>nodes[s] || output[s.slice(11,-1)];
  const closePeriod=async(inflow,outflow)=>{
    nodes['#pool-in'].value=inflow;nodes['#pool-out'].value=outflow;
    await handlers.click({target:{closest:s=>s==='[data-pool-close]'?{closest:()=>root}:null}});
  };
  await closePeriod('1200','200');assert.equal(nodes['[data-pool-price]'].textContent,'13.2');
  await closePeriod('600','100');assert.equal(nodes['[data-pool-price]'].textContent,'12.6');
  assert.equal(output['agr-received'].textContent,'10');assert.equal(quote('126',true).fee,'10');
  await closePeriod('500','0');assert.match(nodes['[data-pool-result]'].textContent,/유지/);
  await closePeriod('-1','0');assert.equal(quote('126').agrReceived,'10');
  await closePeriod('0','2000');assert.equal(nodes['[data-pool-price]'].textContent,'10');
  await closePeriod('0','0');assert.equal(nodes['[data-pool-price]'].textContent,'12');
  for(const value of ['-1','1e3','0','0.0000001','<script>',''])assert.equal(quote(value),null);
  assert.doesNotMatch(await read('dist/index.html'), /aegora-swap-preview/);
});

test('wallet checks match chain and never request signing, sending, or auto-adding networks',async()=>{
  const env={window:{},document:{addEventListener(){}}};
  runInNewContext(await read('dist-dev/aegora-swap-preview.js'),env);
  const ui=env.window.AegoraSwapPreview;
  const address='0x1111111111111111111111111111111111111111';
  const calls=[];
  let chain='0x89';
  const wallet={async request(p){calls.push(p);switch(p.method){
    case 'eth_chainId': return chain;
    case 'eth_accounts': case 'eth_requestAccounts': return [address];
    case 'wallet_switchEthereumChain': chain=p.params[0].chainId; return null;
    default: throw Error('Unwanted request: '+p.method);
  }}};
  assert.equal((await ui.walletState('polygon')).kind,'missing');
  assert.equal((await ui.walletState('bnb',wallet,true)).kind,'wrong');
  assert.deepEqual(calls.splice(0).map(x=>x.method),['eth_chainId']);
  assert.equal((await ui.walletState('polygon',wallet)).address,address);
  assert.deepEqual(calls.splice(0).map(x=>x.method),['eth_chainId','eth_accounts','eth_chainId']);
  await ui.requestNetwork('bnb',wallet);
  assert.equal(calls[0].params[0].chainId,'0x38');
  assert.equal((await ui.walletState('bnb',wallet,true)).kind,'ready');
  assert.deepEqual(calls.splice(0).map(x=>x.method),['wallet_switchEthereumChain','eth_chainId','eth_requestAccounts','eth_chainId']);
  await ui.requestNetwork('bot',wallet);
  assert.equal(calls[0].params[0].chainId,'0x2a5');
  assert.equal((await ui.walletState('bot',wallet)).kind,'ready');
});

test('reward labels are consistent and locale control sits to the right of wallet connection', async()=>{
  const app=await read('dist-dev/app.js');
  assert.doesNotMatch(app,/터빈|동적수당/);
  assert.match(app,/static:'정적 보상',dynamic:'동적 수당'/);
  const header=app.split("$('#top').innerHTML=")[1].split('function button')[0];
  assert.ok(header.indexOf('data-tp-connect')<header.indexOf('AegoraPreviewLocale?.control()'));
  const ilo=await read('dist-dev/ilo/index.html');
  assert.match(ilo,/data-tp-connect[^>]*>[\s\S]*?<\/button><span data-aegora-language-slot>/);
  const hooks={};let assigned,saved;
  const document={title:'보상 센터 · Aegora',documentElement:{},head:{},body:{querySelectorAll:()=>[]},
    querySelectorAll:()=>[],createTreeWalker:()=>({nextNode:()=>null}),addEventListener:(k,f)=>hooks[k]=f};
  const env={window:{},document,NodeFilter:{SHOW_TEXT:4},MutationObserver:class{observe(){}},URL,
    location:{href:'https://example.invalid/dashboard/?lang=ja#reward',assign:v=>assigned=v},localStorage:{getItem:()=>null,setItem:(_,v)=>saved=v}};
  runInNewContext(await read('dist-dev/aegora-preview-language.js'),env);
  assert.equal(document.documentElement.lang,'ja');
  assert.equal(env.window.AegoraPreviewLocale.translate('동적 수당'),'変動手当');
  assert.match(env.window.AegoraPreviewLocale.control(),/value="ja" lang="ja" selected/);
  hooks.change({target:{closest:()=>({value:'fr'})}});
  assert.equal(saved,'fr');
  assert.equal(assigned,'https://example.invalid/dashboard/?lang=fr#reward');
});


test('governance shows only the rate proposal, with no executable ballot',async()=>{
  const gov=await dashboardFixture('#gov');
  const body=gov.nodes.get('#main').innerHTML;
  assert.match(body,/금리 투표/);
  assert.match(body,/현재 에포크 금리/);
  assert.match(body,/제안 금리/);
  assert.match(body,/<button class="primary" type="button" disabled>gsAGR로 전환/);
  assert.match(body,/sAGR → gsAGR 전환/);
  assert.match(body,/1 sAGR = 1 gsAGR/);
  assert.doesNotMatch(body,/내 투표|>찬성<|>반대<|>기권</);
  assert.equal(gov.world.AegoraRateGovernance.conversionQuote('001.002300000'),'1.0023');
  assert.equal(gov.world.AegoraRateGovernance.conversionQuote('0.000000001'),'0.000000001');
  for(const input of ['','0','0.000000000','-1','1e3','1.0000000001','<script>']) assert.equal(gov.world.AegoraRateGovernance.conversionQuote(input),'—');
  assert.doesNotMatch(body,/예산 투표|출금 제한|매도 한도/);
  for(const dir of ['dist','dist-dev']){
    const files=await readdir(new URL('../'+dir+'/',import.meta.url),{recursive:true});
    assert.ok(!files.some(file=>file.includes('withdrawal-limit-ballot')));
  }
});
