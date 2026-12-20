import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const source=await readFile(new URL('../dist/app.js',import.meta.url),'utf8');
const explorerActivity=source.match(/function explorerActivity\(\)\{[\s\S]*?\n\}/)?.[0];
assert.ok(explorerActivity,'dashboard activity renderer is present');

function render(address,chainId){
  const context={
    window:{AegoraAccount:{address,chainId}},
    AegoraChains:{bot:{id:677n,explorer:'https://scan.botchain.ai'}}
  };
  vm.runInNewContext(explorerActivity+';result=explorerActivity()',context);
  return context.result;
}

test('dashboard activity explains that a wallet is required',()=>{
  assert.match(render(null,null),/지갑을 연결하면 BOT 탐색기/);
});

test('dashboard activity does not send Polygon members to the BOT explorer',()=>{
  const html=render('0x0000000000000000000000000000000000000001',137n);
  assert.match(html,/BOT 메인넷을 선택/);
  assert.doesNotMatch(html,/href=/);
});

test('dashboard activity links a connected BOT member to the read-only explorer',()=>{
  const account='0x0000000000000000000000000000000000000001';
  const html=render(account,677n);
  assert.match(html,new RegExp('href="https://scan\\.botchain\\.ai/address/'+account+'"'));
  assert.match(html,/target="_blank" rel="noopener noreferrer"/);
});
