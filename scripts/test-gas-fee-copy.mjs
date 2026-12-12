import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');
const dist=path=>read('dist/'+path);
const destination=/수익금\s*지갑|수익금고|대행 수입|순수수료|0x524b999661ca6b83d39c03c79cb279ab634f9598/i;

test('gas fee screens show charges without publishing a revenue allocation or wallet',async()=>{
  for(const path of ['membership/index.html','membership/member.mjs','membership/gas.mjs',
    'membership/gas-api.mjs','membership/fee-review.mjs','admin/index.html','admin/gas-admin.mjs','one-touch/index.html']){
    const content=await dist(path);
    assert.doesNotMatch(content,destination,path);
    assert.doesNotMatch(content,/fee-address|(?:row\(|textContent\s*=|rows\.push\()[^;\n]*(?:revenueVault|AegoraRevenueWallet)/,path);
  }
  const review=await dist('membership/fee-review.mjs');
  assert.match(review,/실제 가스비의 50%/);
  assert.match(review,/지갑에서 나갈 예상 합계/);
  assert.match(await dist('membership/member.mjs'),/실제 가스비의 50%/);
  assert.match(await dist('membership/index.html'),/환산 가스비의 50%/);
});

test('gas fee terms and the introduction deck describe current costs without revenue routing',async()=>{
  const terms=await dist('whitepapers/terms/index.html');
  const gasTerms=terms.split('<section id="operating-principles">')[0];
  const deck=await read('docs/introduction-deck.ko.html');
  for(const content of [gasTerms,deck]){
    assert.doesNotMatch(content,destination);
    assert.doesNotMatch(content,/대행 수수료 5%/);
    assert.match(content,/가스비의 50%/);
    assert.match(content,/대행 수수료/);
  }
});
