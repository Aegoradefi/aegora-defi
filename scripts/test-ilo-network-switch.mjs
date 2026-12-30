import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';

const ref='0x'+'2'.repeat(40), address='0x'+'1'.repeat(40), sig='0x'+'ab'.repeat(65);
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const file=path=>readFile(new URL('../dist/'+path,import.meta.url),'utf8');

async function screen(lang,tag){
  const nodes=new Map();
  const element=id=>{
    if(!nodes.has(id))nodes.set(id,{id,value:'',textContent:'',setAttribute(key,value){this[key]=value;},addEventListener(key,fn){this[key]=fn;}});
    return nodes.get(id);
  };
  const tabs=['pol-usdc','bot-usdt','bnb-usdt'].map(element);
  const location={href:'https://example.test/'+lang+'/ilo/?lang='+lang+'&asset=bot-usdt&ref='+ref+'&sig='+sig+'#terms'};
  const calls=[], pending=[];
  const wallet={address,chainId:137n,paint(){},
    provider:{request(){assert.fail('No wallet RPC, signature or transaction may be requested');}},
    connect(){assert.fail('Already connected');},
    switchNetwork(id){calls.push(id);return new Promise((resolve,reject)=>pending.push({resolve,reject}));}};
  const document={documentElement:{lang:tag},getElementById:element,querySelectorAll:q=>q.startsWith('.asset-tabs')?tabs:[]};
  const mockReadSale=async(_reader,_config,chain,who,_offset,_branch,invite)=>{
    assert.equal(chain.id,677n);assert.equal(who,null);
    assert.equal(invite.address,ref);assert.equal(invite.signature,sig);
    return {registry:{},depositPaused:true,finalized:false,now:2n,startsAt:1n,endsAt:3n,settleBy:0n,
      totalRaised:0n,HARD_CAP:200000n,usdtPerLot:24000000n,gsAgrPerLot:4000000000n,directAgr:true,immediate:true};
  };
  const context=vm.createContext({document,URL,location,history:{replaceState(_a,_b,url){location.href=url.href;}},
    window:{AegoraAccount:wallet,addEventListener(){}},ethers:{...ethers,JsonRpcProvider:class {destroy(){}}},
    AegoraChains:{bot:{name:'BOT Chain',id:677n},polygon:{name:'Polygon PoS',id:137n}},mockReadSale,setInterval(){},
    fetch:async path=>{assert.equal(path,'/ilo-config.json');return {ok:true,json:async()=>({'bot-usdt':{sale:ref,gsAGR:address},'pol-usdc':{sale:null,gsAGR:null}})};}});
  vm.runInContext((await file('l/'+lang+'/sale.mjs')).replaceAll('export ',''),context);
  vm.runInContext('readSale=mockReadSale',context);
  vm.runInContext((await file('l/'+lang+'/ilo.mjs')).replace(/^import [^;]+;/,''),context);
  await tick();
  assert.equal(element('action').disabled,false);
  const reject=(code=4001)=>pending.shift().reject(Object.assign(Error('mock wallet error'),{code}));
  return {element,location,calls,reject};
}

const messages={
  ko:['ko','지갑에서 네트워크 전환을 취소했습니다. 다시 시도해 주세요.'],
  zh:['zh-Hans','您已在钱包中取消切换网络。请重试。'],
  ja:['ja','ウォレットでネットワークの切り替えをキャンセルしました。再試行してください。'],
  fr:['fr','Vous avez annulé le changement de réseau dans le portefeuille. Veuillez réessayer.'],
  ru:['ru','Вы отменили смену сети в кошельке. Повторите попытку.']
};
for(const [lang,[tag,message]] of Object.entries(messages)){
  test(lang+' same-tab network rejection retains the invite, selection and retry',async()=>{
    const s=await screen(lang,tag);
    assert.ok((await file(lang+'/ilo/index.html')).includes('/ilo.mjs?v=release-20261228-ilo-recovery'));
    const before=s.location.href;
    const request=s.element('action').onclick();
    s.reject();await request;
    assert.equal(s.element('status').textContent,message);
    assert.equal(s.location.href,before);
    assert.equal(s.element('referrer').value,ref);
    assert.equal(s.element('bot-usdt')['aria-selected'],'true');
    assert.equal(s.element('action').disabled,false);
    assert.deepEqual(s.calls,[677n]);
    const retry=s.element('action').onclick();
    s.reject('ACTION_REJECTED');await retry;
    assert.equal(s.element('status').textContent,message);
    assert.deepEqual(s.calls,[677n,677n]);
  });
  test(lang+' late rejection after switching to a different asset cannot overwrite that tab',async()=>{
    const s=await screen(lang,tag);
    const request=s.element('action').onclick();
    s.element('pol-usdc').onclick();
    s.element('source-amount').value='120';s.element('source-amount').input();
    const before=s.location.href, status=s.element('status').textContent;
    s.reject();
    await assert.doesNotReject(request);
    assert.equal(s.element('status').textContent,status);
    assert.equal(s.element('source-quote').textContent,'120');
    assert.equal(s.element('action').disabled,true);
    assert.equal(s.location.href,before);
    const url=new URL(before);
    assert.equal(url.searchParams.get('lang'),lang);
    assert.equal(url.searchParams.get('asset'),'pol-usdc');
    assert.equal(url.searchParams.get('refAsset'),'bot-usdt');
    assert.equal(url.searchParams.get('ref'),ref);
    assert.equal(url.searchParams.get('sig'),sig);
    assert.equal(url.hash,'#terms');
    assert.deepEqual(s.calls,[677n]);
  });
}

test('late rejection does not overwrite a newly selected instance of the BOT tab',async()=>{
  const s=await screen('ko','ko');
  const request=s.element('action').onclick();
  s.element('bnb-usdt').onclick();
  s.element('bot-usdt').onclick();
  await tick();
  const before=s.location.href, status=s.element('status').textContent;
  s.reject();await request;
  assert.equal(s.element('status').textContent,status);
  assert.equal(s.location.href,before);
  assert.equal(s.element('referrer').value,ref);
  assert.equal(s.element('action').disabled,false);
});

test('a non-cancellation switch failure keeps the original check-network guidance',async()=>{
  const s=await screen('ko','ko');
  const request=s.element('action').onclick();
  s.reject(4900);await request;
  assert.equal(s.element('status').textContent,'BOT Chain · 참여 네트워크를 확인해 주세요.');
  assert.equal(s.element('action').disabled,false);
});
