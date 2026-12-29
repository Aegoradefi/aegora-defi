import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import ethers from '../public/evm/ethers.umd.min.js';
import {operator} from '../closed-beta/bot.mjs';

const page=await readFile(new URL('../dist/admin/index.html',import.meta.url),'utf8');
const source=await readFile(new URL('../dist/admin/console.mjs',import.meta.url),'utf8');
function screen(){
  const nodes=new Map();
  function getElementById(id){
    assert.ok(page.includes('id="'+id+'"'), id);
    if(!nodes.has(id))nodes.set(id,{dataset:{},replaceChildren(){},append(){}});
    return nodes.get(id);
  }
  const code=source.slice(source.indexOf('const el='),source.indexOf('async function refresh('));
  const draw=vm.runInNewContext(code+'\nnetwork=137n;draw',{document:{getElementById},ethers,operator,handoffKey:'test'});
  const bot={gas:'0',memberVerified:true,info:{raised:'0'}};
  return {el:getElementById,update:polygon=>draw({bot,polygon})};
}
test('an unavailable POL reading is distinct from zero, does not erase BOT, and clears after a refresh',()=>{
  const {el,update}=screen();
  for(const record of [null,{gas:null,stage:'ready'}]){
    update(record);
    assert.equal(el('polygon-gas').textContent,'조회 지연');
    assert.equal(el('polygon-unit').hidden,true);
    assert.equal(el('bot-gas').textContent,'0');
    assert.equal(el('polygon-notice').hidden,false);
    assert.equal(el('polygon-wallet').href,'https://polygonscan.com/address/'+operator);
    assert.equal(el('polygon-wallet').hidden,false);
  }
  update({gas:'0',stage:'ready'});
  assert.equal(el('polygon-gas').textContent,'0');
  assert.equal(el('polygon-unit').hidden,false);
  assert.equal(el('polygon-notice').hidden,true);
  assert.match(el('asof').textContent,/최근 조회/);
});
test('a good POL balance remains visible during membership failures and mismatch suppresses the separate success panel',()=>{
  const {el,update}=screen();
  for(const stage of ['registry_error','invite_error','mismatch']){
    update({gas:'17091704084000000000',stage});
    assert.equal(el('polygon-gas').textContent,'17.091704');
    assert.equal(el('polygon-notice').hidden,false);
    assert.equal(el('polygon-wallet').hidden,true);
    assert.equal(el('pol-progress').hidden,stage==='mismatch');
    assert.notEqual(el('polygon-badge').textContent,'가입 가능');
    assert.match(el('asof').textContent,/일부 조회/);
  }
  update({stage:'ready',gas:'1'});
  assert.equal(el('pol-progress').hidden,false);
  assert.equal(el('polygon-gas').textContent,'<0.000001');
  assert.equal(el('polygon-reason').textContent,'');
});
