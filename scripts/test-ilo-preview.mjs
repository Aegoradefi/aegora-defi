import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {iloPreview,chainPreview,bindIloPreview,iloLimits} from '../site/one-touch/ilo-preview.mjs';

test('Polygon ILO preview matches direct issuance without allocating the reserve to personal USDR',()=>{
  assert.deepEqual(iloPreview('120'),{paid:120000000n,usdr:108000000n,agr:20000000000n,reserve:12000000n});
  assert.deepEqual(iloPreview('100'),{paid:100000000n,usdr:90000000n,agr:16666666666n,reserve:10000000n});
  assert.deepEqual(iloPreview('50000'),{paid:50000000000n,usdr:45000000000n,agr:8333333333333n,reserve:5000000000n});
  for(const value of ['0','99','-120','120.00','120.5','1e3','120 ','0120','50,000','50001','100000','',120,null])
    assert.throws(()=>iloPreview(value),/amount/);
});

test('BOT and POL use six decimals and BNB uses eighteen only for the underlying payment and reserve',()=>{
  for(const id of [677,56,137]){
    const unit=id===56?10n**18n:1000000n;
    const limit=id===137?20000:15000;
    for(const value of ['100','101','120',String(limit-1),String(limit)]){
      const whole=BigInt(value);
      assert.deepEqual(chainPreview(id,value),{paid:whole*unit,reserve:whole*unit/10n,
        usdr:whole*900000n,agr:whole*20000000000n/120n});
    }
    for(const bad of ['99',String(limit+1),'50000','50001','120.5','1e3','-120','120 ','0120','',120,null])
      assert.throws(()=>chainPreview(id,bad),/amount/);
  }
  for(const bad of [0,1,97,80002,'56','137',null,NaN,undefined])
    assert.throws(()=>chainPreview(bad,'120'),/network/);
});

test('editing, invalid input and network reset cannot leave an obsolete direct ILO amount',()=>{
  const fields=Object.fromEntries(['paid','usdr','agr','reserve','daily','figures','error'].map(key=>[key,{}]));
  fields.paid={value:'120',setAttribute(name,v){this[name]=v;}};
  const panel={querySelector:q=>fields[q.split('"')[1]]};
  const show=bindIloPreview(panel);
  show(true);
  assert.equal(fields.usdr.textContent,'108 USDR');
  assert.equal(fields.agr.textContent,'20 AGR');
  assert.equal(fields.reserve.textContent,'12 USDC');
  assert.equal(fields.daily.textContent,'1.08 USDR');
  fields.paid.value='120.5';
  fields.paid.oninput();
  assert.equal(fields.figures.hidden,true);
  assert.equal(fields.error.hidden,false);
  assert.equal(fields.paid['aria-invalid'],'true');
  for(const key of ['usdr','agr','reserve','daily'])assert.equal(fields[key].textContent,'');
  fields.paid.value='20000';
  fields.paid.onchange();
  assert.equal(fields.figures.hidden,false);
  assert.equal(fields.error.hidden,true);
  assert.equal(fields.paid['aria-invalid'],'false');
  assert.equal(fields.agr.textContent,'3,333.333333333 AGR');
  show(false);
  assert.equal(panel.hidden,true);
  show(true);
  assert.equal(panel.hidden,false);
  assert.equal(fields.paid.value,'120');
  assert.equal(fields.agr.textContent,'20 AGR');
});

test('changing the local preview switches the visible asset without altering the input or mislabelling reserves',()=>{
  const fields=Object.fromEntries(['usdr','agr','reserve','daily','symbol','figures','error'].map(key=>[key,{}]));
  fields.paid={value:'101',setAttribute(name,v){this[name]=v;}};
  fields.network={value:'137',disabled:true};
  const show=bindIloPreview({querySelector:q=>fields[q.split('"')[1]]});
  show(true);
  assert.equal(fields.network.disabled,false);
  for(const [id,symbol] of [['137','USDC'],['56','USDT'],['677','USDT'],['137','USDC']]){
    fields.network.value=id;
    fields.network.onchange();
    assert.equal(fields.symbol.textContent,symbol);
    assert.equal(fields.reserve.textContent,'10.1 '+symbol);
    assert.equal(fields.usdr.textContent,'90.9 USDR');
    assert.equal(fields.agr.textContent,'16.833333333 AGR');
    assert.equal(fields.daily.textContent,'0.909 USDR');
    assert.equal(fields.paid.value,'101');
  }
  fields.network.value='97';
  fields.network.onchange();
  assert.equal(fields.figures.hidden,true);
  assert.equal(fields.symbol.textContent,'');
  assert.equal(fields.reserve.textContent,'');
  show(false);show(true);
  assert.equal(fields.network.value,'137');
  assert.equal(fields.reserve.textContent,'12 USDC');
});

test('preview lives outside payment forms inside ILO and stays independent of wallet code',async()=>{
  const read=path=>readFile(new URL('../site/one-touch/'+path,import.meta.url),'utf8');
  const html=await read('index.html');
  const panel=html.match(/<section class="card" id="ilo-preview"[\s\S]*?<\/section>/)[0];
  assert.match(panel,/현재 POL에서만 납입할 수 있습니다. BOT·BNB는 납입 개시 전/);
  const card=html.match(/<div id="pol-ilo-link"[^>]*>[\s\S]*?<\/div>/)[0];
  assert.match(card,/<h2>아고라 ILO<\/h2>/);
  assert.doesNotMatch(card,/Polygon|폴리곤/);
  const label=card.match(/id="ilo-member-link"[^>]*>([^<]+)<\/a>/)[1];
  assert.equal(label,'원터치 납입·상환');
  assert.ok(html.includes('가입 후 같은 지갑으로 위의 ‘'+label+'’을 선택하세요.'));
  assert.match(html,/href="\/dashboard\/\?chain=137#one-touch"/);
  assert.match(panel,/공동 준비금/);
  assert.match(panel,/서명이나 납입은 진행되지 않습니다/);
  assert.match(panel,/<select id="ilo-preview-network" data-ilo="network" [^>]*disabled>/);
  assert.match(panel,/<option value="137" selected>POL · USDC<\/option>/);
  assert.match(panel,/<option value="677">BOT · USDT<\/option>/);
  assert.match(panel,/<option value="56">BNB · Binance-Peg USDT<\/option>/);
  assert.match(panel,/data-ot="amount" inputmode="numeric"/);
  assert.doesNotMatch(panel,/<(?:button|form)\b|gsAGR/);
  assert.ok(html.indexOf(panel)>html.lastIndexOf('</form>'));
  assert.ok(html.indexOf(panel)<html.indexOf('id="staking"'));
  assert.doesNotMatch(await read('ilo-preview.mjs'),/\bimport\b|fetch\(|provider|eth_send|personal_sign|\bstorage\b/i);
});


test('published caps match the immutable allocation and its combined maximum',async()=>{
  assert.deepEqual(iloLimits,{677:{cap:60000,wallet:15000},56:{cap:60000,wallet:15000},137:{cap:80000,wallet:20000}});
  assert.ok(Object.isFrozen(iloLimits));
  const html=await readFile(new URL('../site/one-touch/index.html',import.meta.url),'utf8');
  const fmt=n=>n.toLocaleString('en-US');
  let all=0,perAddress=0;
  for(const [id,label] of [[677,'BOT · USDT'],[56,'BNB · USDT'],[137,'POL · USDC']]){
    assert.ok(Object.isFrozen(iloLimits[id]));
    const {cap,wallet}=iloLimits[id];
    all+=cap;perAddress+=wallet;
    assert.ok(html.includes(label+'</th><td>'+fmt(cap)+'</td><td>'+fmt(wallet)+'</td>'));
  }
  assert.deepEqual([all,perAddress],[200000,50000]);
  assert.ok(html.includes('세 체인 합계</th><td>'+fmt(all)+'</td><td>'+fmt(perAddress)+'</td>'));
});

test('switching to a lower cap clears prior amounts and switching back clears the alert',()=>{
  const fields=Object.fromEntries(['usdr','agr','reserve','daily','symbol','figures','error','range'].map(key=>[key,{}]));
  fields.paid={value:'20000',setAttribute(name,v){this[name]=v;}};
  fields.network={value:'137',disabled:true};
  const show=bindIloPreview({querySelector:q=>fields[q.split('"')[1]]});
  show(true);
  for(const id of ['677','56']){
    assert.equal(fields.usdr.textContent,'18,000 USDR');
    assert.match(fields.range.textContent,/20,000 USDC/);
    fields.network.value=id;fields.network.onchange();
    assert.equal(fields.paid.value,'20000');
    assert.equal(fields.paid['aria-invalid'],'true');
    assert.equal(fields.figures.hidden,true);
    assert.match(fields.error.textContent,/15,000 USDT/);
    assert.match(fields.range.textContent,/15,000 USDT/);
    for(const key of ['usdr','agr','reserve','daily'])assert.equal(fields[key].textContent,'');
    fields.network.value='137';fields.network.onchange();
    assert.equal(fields.error.hidden,true);
    assert.equal(fields.error.textContent,'');
    assert.equal(fields.figures.hidden,false);
    assert.equal(fields.paid['aria-invalid'],'false');
  }
});
