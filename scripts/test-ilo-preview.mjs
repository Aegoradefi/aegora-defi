import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {iloPreview,bindIloPreview} from '../site/one-touch/ilo-preview.mjs';

test('Polygon ILO preview matches direct issuance without allocating the reserve to personal USDR',()=>{
  assert.deepEqual(iloPreview('120'),{paid:120000000n,usdr:108000000n,agr:20000000000n,reserve:12000000n});
  assert.deepEqual(iloPreview('100'),{paid:100000000n,usdr:90000000n,agr:16666666666n,reserve:10000000n});
  assert.deepEqual(iloPreview('50000'),{paid:50000000000n,usdr:45000000000n,agr:8333333333333n,reserve:5000000000n});
  for(const value of ['0','99','-120','120.00','120.5','1e3','120 ','0120','50,000','50001','100000','',120,null])
    assert.throws(()=>iloPreview(value),/amount/);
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
  fields.paid.value='50000';
  fields.paid.onchange();
  assert.equal(fields.figures.hidden,false);
  assert.equal(fields.error.hidden,true);
  assert.equal(fields.paid['aria-invalid'],'false');
  assert.equal(fields.agr.textContent,'8,333.333333333 AGR');
  show(false);
  assert.equal(panel.hidden,true);
  show(true);
  assert.equal(panel.hidden,false);
  assert.equal(fields.paid.value,'120');
  assert.equal(fields.agr.textContent,'20 AGR');
});

test('preview lives outside payment forms inside ILO and stays independent of wallet code',async()=>{
  const read=path=>readFile(new URL('../site/one-touch/'+path,import.meta.url),'utf8');
  const html=await read('index.html');
  const panel=html.match(/<section class="card" id="ilo-preview"[\s\S]*?<\/section>/)[0];
  assert.match(panel,/납입 개시 전/);
  assert.match(panel,/공동 준비금/);
  assert.match(panel,/data-ot="amount" inputmode="numeric"/);
  assert.doesNotMatch(panel,/<(?:button|form)\b|gsAGR/);
  assert.ok(html.indexOf(panel)>html.lastIndexOf('</form>'));
  assert.ok(html.indexOf(panel)<html.indexOf('id="staking"'));
  assert.doesNotMatch(await read('ilo-preview.mjs'),/\bimport\b|fetch\(|provider|eth_send|personal_sign|\bstorage\b/i);
});
