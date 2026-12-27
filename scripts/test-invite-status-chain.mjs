import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';

const source=await readFile(new URL('../site/invitation/invite.js',import.meta.url),'utf8');
const owner=ethers.getAddress('0x'+'a'.repeat(40));
const other=ethers.getAddress('0x'+'b'.repeat(40));
const tick=()=>new Promise(resolve=>setImmediate(resolve));

function mount(chainId, response, lang='ko'){
  const nodes={},listeners={},signatures=[],draws=[],requests=[];
  const location=new URL('https://example.test/invitation/?lang='+lang);
  const panel={dataset:{},isConnected:true,querySelector:key=>nodes[key]??={}};
  const issue=panel.querySelector('[data-invite-action="issue"]');
  issue.dataset={inviteAction:'issue'};
  issue.closest=()=>panel;
  const document={getElementById:id=>id==='invite-panel'?panel:null,
    querySelectorAll:()=>[],addEventListener:(name,handler)=>{listeners[name]=handler;}};
  const wallet={address:owner,chainId,signReferral:async registry=>{signatures.push(registry);throw new Error('mock only');}};
  const window={AegoraAccount:wallet,addEventListener(){},AegoraInviteQR:{draw:(_,url)=>draws.push(url)}};
  vm.runInNewContext(source,{document,window,location,ethers,URL,navigator:{},
    fetch:async path=>{requests.push(path);return Response.json(response);}});
  return {nodes,wallet,draws,requests,signatures,async sync(){window.AegoraInvite.sync();await tick();},
    async issue(){await listeners.click({target:{closest:()=>issue}});}};
}
const state=(chainId,overrides={})=>({address:owner,chainId,joined:true,canIssue:true,issued:true,
  stakeConfigured:true,sharedLink:false,registry:other,...overrides});
const value=m=>m.nodes['[data-link-field]'].value;
const hidden=m=>m.nodes['[data-invite-action="issue"]'].hidden;
const failure=m=>m.nodes['[data-eligibility]'].textContent;

for(const [walletChain,sessionChain] of [[677n,'137'],[137n,'677']]){
  test('same owner, different session chain '+walletChain+'/'+sessionChain+' hides link and permits recovery',async()=>{
    const response=state(sessionChain);
    const m=mount(walletChain,response,'ja');
    await m.sync();
    assert.equal(value(m),'');
    assert.equal(m.draws.length,0);
    assert.equal(failure(m),'발급 상태를 확인하지 못했습니다. 다시 시도해 주세요.');
    response.issued=false;
    await m.sync();
    assert.equal(hidden(m),true);
    await m.issue();
    assert.deepEqual(m.signatures,[]);
    assert.ok(m.requests.every(path=>path==='/api/referrals/status'));
    response.chainId=String(walletChain);
    response.issued=true;
    await m.sync();
    const url=new URL(value(m));
    assert.equal(url.searchParams.get('ref'),owner);
    assert.equal(url.searchParams.get('chain'),walletChain===137n?'137':null);
    assert.equal(m.draws.at(-1),url.href);
  });
}

test('malformed or different status identity fails closed without a permanent loading message',async()=>{
  for(const overrides of [{address:other},{address:owner+'\u200b'},{address:owner.replace('A','Ａ')},
    {chainId:undefined},{chainId:'137\u200b'},{chainId:'１３７'}]){
    const m=mount(137n,state('137',overrides),'fr');
    await m.sync();
    assert.equal(value(m),'');
    assert.equal(hidden(m),true);
    assert.equal(failure(m),'발급 상태를 확인하지 못했습니다. 다시 시도해 주세요.');
  }
});

test('same-chain issued links retain their correct chain selection across supported locales',async()=>{
  for(const lang of ['ko','en','zh','ja','fr','ru']){
    for(const [chainId,shared,expected] of [[677n,false,null],[137n,false,'137'],[137n,true,null]]){
      const m=mount(chainId,state(String(chainId),{sharedLink:shared}),lang);
      await m.sync();
      const url=new URL(value(m));
      assert.equal(url.searchParams.get('ref'),owner);
      assert.equal(url.searchParams.get('chain'),expected);
      assert.equal(m.draws.at(-1),url.href);
    }
  }
});

test('a changed wallet chain cannot issue using cached status before resync',async()=>{
  const m=mount(137n,state('137',{issued:false}));
  await m.sync();
  assert.equal(hidden(m),false);
  m.wallet.chainId=677n;
  await m.issue();
  assert.deepEqual(m.signatures,[]);
});
