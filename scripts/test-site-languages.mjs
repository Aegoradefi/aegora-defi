import {readFile} from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/access.mjs';
const get=path=>readFile(new URL('../dist/'+path, import.meta.url),'utf8');
const pages=['membership/index.html','dashboard/index.html','whitepapers/terms/index.html','settlement/index.html','rwa-launch/index.html','ilo-access/index.html','ilo-launch/index.html'];
test('every service page includes six-language support without new access routes',async()=>{
  for(const name of pages){
    const text=await get(name);
    const m=text.match(/<script type="application\/json" data-site-language-messages>([\s\S]+?)<\/script>/);
    assert.ok(m,name);
    const d=JSON.parse(m[1]);
    assert.deepEqual(Object.keys(d),['en','zh','ja','fr','ru']);
    assert.ok(Object.values(d).every(messages=>Object.keys(messages).length>0));
    assert.match(text,/src="\/site-language\.js\?v=1"/);
  }
});
test('English ILO stays behind the same member policy and retains its original locale',async()=>{
  for(const path of ['/en/ilo/?asset=pol-usdc','/dashboard/?lang=en','/rwa-launch/?lang=fr','/settlement/?lang=ja']){
    const result=await worker.fetch(new Request('https://example.com'+path),{});
    assert.equal(result.status,303);
    const gate=new URL(result.headers.get('Location'),'https://example.com');
    assert.equal(gate.pathname,'/membership/');
    assert.equal(gate.searchParams.get('next'),path);
  }
});
test('built signup quotes and principal labels preserve reviewed meanings',async()=>{
  const dict=async page=>JSON.parse((await get(page+'/index.html')).match(/<script type="application\/json" data-site-language-messages>([\s\S]+?)<\/script>/)[1]);
  const signup=await dict('membership');
  const dashboard=await dict('dashboard');
  const quote=Object.keys(signup.en).find(k=>k.startsWith('운영자가 환율을 입력하면 15분'));
  assert.ok(quote);
  const labels={
    en:['Request signup fee quote','Per 1 BOT','Pending redemptions','Requested principal','Principal withdrawal · Net amount received'],
    zh:['申请注册费用报价','每 1 BOT','待赎回记录','申请提取的本金','本金提取 · 实际到账金额'],
    ja:['登録費用の見積もりを依頼','1 BOTあたり','償還待ちの明細','出金申請元本','元本出金 · 実際の受取額'],
    fr:['Demander un devis pour les frais d’inscription','Par BOT','Remboursements en attente','Montant du principal demandé','Retrait du principal · Montant net reçu'],
    ru:['Запросить расчёт стоимости регистрации','За 1 BOT','Ожидающие погашения','Запрошенная сумма основного капитала','Вывод основной суммы · К получению'],
  };
  const separateGas={
    en:'Transaction gas on the payment network is charged separately.',
    zh:'付款网络的交易 Gas 费另计。',
    ja:'支払いネットワークの取引ガス代は別途かかります。',
    fr:'Le gas de la transaction sur le réseau de paiement est facturé séparément.',
    ru:'Комиссия за транзакцию в сети оплаты взимается отдельно.',
  };
  for(const lang of Object.keys(labels)){
    const s=signup[lang],d=dashboard[lang];
    assert.deepEqual([s['가입비 견적 요청'],s['1 BOT당'],d['상환 대기 내역'],d['요청 원금'],d['원금 출금 · 실수령']],labels[lang],lang);
    assert.match(s[quote],/15/);
    assert.match(s[quote],/5\s*%/);
    assert.ok(s[quote].endsWith(separateGas[lang]),lang);
  }
  assert.match(signup.en[quote],/converted signup gas cost and a 5% service fee/);
  assert.doesNotMatch(signup.en[quote],/refund/i);
});
test('built service dictionaries contain no known raw template or misspelled BOT tokens',async()=>{
  for(const page of pages){
    const m=(await get(page)).match(/<script type="application\/json" data-site-language-messages>([\s\S]+?)<\/script>/);
    for(const [lang, d] of Object.entries(JSON.parse(m[1]))){
      for(const [key,value] of Object.entries(d)){
        assert.doesNotMatch(value,/\{\{|Shopify\.formatMoney|filesizeHumanReadable|\bBOTM\b/i,page+' '+lang+' '+key);
      }
    }
  }
});
