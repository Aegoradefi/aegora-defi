import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';

const file=path=>readFile(new URL('../dist/'+path,import.meta.url),'utf8');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const allocationOutputs=['bot-gross','issued-usdr','exit-reserve','ilo-immediate','ilo-daily',
  'ilo-cliff','ilo-dailyUnlock','ilo-available','ilo-locked'];
const member='0x'+'1'.repeat(40), sale='0x'+'2'.repeat(40);

async function screen(lang,tag,immediate){
  const nodes=new Map(), readers=[];
  const el=id=>{
    if(!nodes.has(id))nodes.set(id,{id,value:'',textContent:'',
      addEventListener(name,listener){this[name]=listener;},setAttribute(){}});
    return nodes.get(id);
  };
  const tabs=['bot-usdt','pol-usdc','bnb-usdt'].map(el);
  el('vesting-days').value='2';
  const location=new URL('https://example.test/'+lang+'/ilo/?asset=bot-usdt&lang='+lang+'#ilo');
  const document={documentElement:{lang:tag},getElementById:el,querySelectorAll:selector=>
    selector.startsWith('.asset-tabs')?tabs:[]};
  const wallet={address:member,chainId:677n,paint(){},
    provider:{request(){assert.fail('Refresh is a contract read, not a wallet request');}}};
  let refresh, interval;
  const state={registry:sale,member:{level:2n},depositPaused:true,finalized:false,
    now:2n,startsAt:1n,endsAt:3n,settleBy:0n,totalRaised:0n,HARD_CAP:200000n,
    usdtPerLot:24000000n,gsAgrPerLot:4000000000n,directAgr:immediate,immediate};
  const mockReadSale=(_reader,_config,chain,who)=>{
    assert.equal(chain.id,677n);
    assert.equal(who,member);
    return new Promise((resolve,reject)=>readers.push({resolve,reject}));
  };
  const context=vm.createContext({document,URL,location,window:{AegoraAccount:wallet,addEventListener(){}},
    ethers:{...ethers,JsonRpcProvider:class {destroy(){}}},AegoraChains:{bot:{name:'BOT Chain',id:677n}},
    mockReadSale,setInterval(fn,ms){refresh=fn;interval=ms;},
    fetch:async path=>{
      assert.equal(path,'/ilo-config.json');
      return Response.json({'bot-usdt':{sale,gsAGR:member}});
    }});
  vm.runInContext((await file('l/'+lang+'/sale.mjs')).replaceAll('export ',''),context);
  vm.runInContext('readSale=mockReadSale',context);
  vm.runInContext((await file('l/'+lang+'/ilo.mjs')).replace(/^import [^;]+;/,''),context);
  await tick();
  const resolve=async()=>{readers.shift().resolve(state);await tick();};
  await resolve();
  return {el,location,refresh,resolve,document,readers,interval,async fail(){readers.shift().reject(Error('mock RPC unavailable'));await tick();}};
}

const retryText={
  ko:'이 화면을 열어 두면 자동으로 다시 확인합니다.',
  zh:'请保持此页面打开，系统会自动重试。',
  ja:'この画面を開いたままにすると、自動で再確認します。',
  fr:'Gardez cette page ouverte pour une nouvelle vérification automatique.',
  ru:'Оставьте эту страницу открытой, чтобы проверка повторилась автоматически.'
};

for(const [lang,tag] of Object.entries({ko:'ko',zh:'zh-Hans',ja:'ja',fr:'fr',ru:'ru'})){
  test(lang+' BOT ILO clears stale figures while refreshing an existing member quote',async()=>{
    for(const immediate of [true,false]){
      const s=await screen(lang,tag,immediate);
      const input=s.el('amount'), days=s.el('vesting-days');
      const location=s.location.href;
      input.value='120';input.input();
      assert.equal(s.el('quote').textContent,'20');
      assert.ok(s.el(immediate?'issued-usdr':'ilo-available').textContent!=='—');

      const clear=()=>{
        for(const id of ['quote',...allocationOutputs])assert.equal(s.el(id).textContent,'—',id);
        assert.equal(input.value,'120');
        assert.equal(s.el('action').disabled,true);
      };
      s.refresh();
      clear();
      const pendingLabel=s.el('action').textContent;
      days.value='3';days.input();input.input();
      clear();
      await s.fail();
      clear();
      assert.ok(s.el('status').textContent.endsWith(retryText[lang]),s.el('status').textContent);
      assert.notEqual(s.el('action').textContent,pendingLabel);
      assert.equal(s.interval,30000);
      s.document.hidden=true;
      s.refresh();
      assert.equal(s.readers.length,0);
      s.document.hidden=false;
      s.refresh();
      assert.equal(s.readers.length,1);
      await s.resolve();
      assert.equal(input.value,'120');
      assert.equal(days.value,'3');
      assert.equal(s.el('quote').textContent,'20');
      assert.equal(s.location.href,location);
    }
  });
}
