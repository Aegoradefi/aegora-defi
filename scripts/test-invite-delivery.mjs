import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';

const source=await readFile(new URL('../site/invitation/invite.js',import.meta.url),'utf8');
const strings=await readFile(new URL('../site/invitation/strings.js',import.meta.url),'utf8');
const owner=ethers.getAddress('0x'+'a'.repeat(40));
const other=ethers.getAddress('0x'+'b'.repeat(40));
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const copied='초대 링크를 복사했습니다.';
const manual='길게 눌러 선택된 링크를 복사하세요.';
const shareFailed='공유 창을 열 수 없습니다. 링크 복사를 이용하세요.';
const denied=()=>Object.assign(new Error('denied'),{name:'NotAllowedError'});
const cancelled=()=>Object.assign(new Error('cancelled'),{name:'AbortError'});
function deferred(){
  let resolve,reject;
  const promise=new Promise((res,rej)=>{resolve=res;reject=rej;});
  return {promise,resolve,reject};
}
function mount({lang='ko',address=owner,inviter=other,fallback=false}={}){
  const nodes={},listeners={},calls={clipboard:[],share:[],fallback:0,select:0};
  const location=new URL('https://example.test/dashboard/?lang='+lang+'&ref='+encodeURIComponent(inviter)+'#invite');
  const panel={dataset:{},isConnected:true,querySelector:key=>nodes[key]??={}};
  const field=panel.querySelector('[data-link-field]');
  Object.assign(field,{focus(){},select(){calls.select++;},setSelectionRange(start,end){assert.equal(start,0);assert.equal(end,this.value.length);}});
  const document={getElementById:id=>id==='invite-panel'?panel:null,
    querySelectorAll:()=>[],addEventListener:(name,handler)=>{listeners[name]=handler;},
    execCommand(cmd){assert.equal(cmd,'copy');calls.fallback++;return fallback;}};
  const wallet={address,chainId:137n,signReferral(){assert.fail('no wallet signature allowed');}};
  const provider={clipboard:{writeText:async link=>{calls.clipboard.push(link);}},share:async data=>{calls.share.push(data);}};
  const window={AegoraAccount:wallet,addEventListener(){},AegoraInviteQR:{draw(){}}};
  vm.runInNewContext(strings,{window});
  const translate=message=>window.AegoraInviteStrings[lang]?.[message]??message;
  window.AegoraPreviewLocale={translate};
  vm.runInNewContext(source,{document,window,location,ethers,URL,navigator:provider,
    fetch:async path=>{
      assert.equal(path,'/api/referrals/status');
      return Response.json({address:wallet.address,chainId:String(wallet.chainId),joined:true,issued:true,canIssue:true,stakeConfigured:true,sharedLink:true});
    }});
  return {wallet,provider,calls,panel,nodes,translate,get message(){return nodes['[data-message]'].textContent;},
    get link(){return field.value;},async sync(){window.AegoraInvite.sync();await tick();},
    act(action){const button={dataset:{inviteAction:action},closest:()=>panel};return listeners.click({target:{closest:()=>button}});}};
}

test('a late share failure cannot overwrite a newer confirmed copy',async()=>{
  const m=mount();await m.sync();
  const share=deferred();m.provider.share=()=>share.promise;
  const pending=m.act('share');
  await m.act('copy');assert.equal(m.message,copied);
  share.reject(denied());await pending;
  assert.equal(m.message,copied);
});

test('a late clipboard rejection cannot start fallback selection after the next share is cancelled',async()=>{
  const m=mount();await m.sync();
  const copy=deferred();m.provider.clipboard.writeText=()=>copy.promise;
  const pending=m.act('copy');
  m.provider.share=()=>Promise.reject(cancelled());
  await m.act('share');assert.equal(m.message,'');
  copy.reject(denied());await pending;
  assert.equal(m.calls.fallback,0);
  assert.equal(m.calls.select,0);
  assert.equal(m.message,'');
});

test('returning to the same invitation link after switching wallets ignores older delivery callbacks',async()=>{
  for(const action of ['copy','share']){
    const m=mount();await m.sync();const link=m.link;
    const old=deferred();
    if(action==='copy')m.provider.clipboard.writeText=()=>old.promise;
    else m.provider.share=()=>old.promise;
    const pending=m.act(action);
    m.wallet.address=other;await m.sync();assert.notEqual(m.link,link);
    m.wallet.address=owner;await m.sync();assert.equal(m.link,link);
    if(action==='copy')old.resolve();
    else old.reject(denied());
    await pending;
    assert.equal(m.message,'');
  }
});

test('cancelling share clears an older copy success without implying a new share succeeded',async()=>{
  const m=mount();await m.sync();
  await m.act('copy');assert.equal(m.message,copied);
  m.provider.share=()=>Promise.reject(cancelled());
  await m.act('share');
  assert.equal(m.message,'');
});

test('current share failure and copy fallback preserve the existing localized guidance',async()=>{
  for(const lang of ['ko','zh','ja','fr','ru','en']){
    for(const fallback of [false,true]){
      const m=mount({lang,fallback});await m.sync();
      const url=new URL(m.link);assert.equal(url.searchParams.get('ref'),owner);
      assert.equal(m.nodes['[data-inviter]'].textContent,other);
      m.provider.share=()=>Promise.reject(denied());
      await m.act('share');assert.equal(m.message,m.translate(shareFailed));
      m.provider.clipboard.writeText=()=>Promise.reject(denied());
      await m.act('copy');assert.equal(m.message,m.translate(fallback?copied:manual));
      assert.equal(m.calls.select,1);assert.equal(m.calls.fallback,1);
      m.provider.clipboard.writeText=async link=>{assert.equal(link,m.link);};
      await m.act('copy');assert.equal(m.message,m.translate(copied));
      assert.equal(m.calls.fallback,1);
    }
  }
});

test('invalid hidden/confusable wallet or invite address cannot become a delivery link',async()=>{
  for(const address of [owner+'\u200b',owner.replace('A','Ａ'),'0x'+'0'.repeat(40)]){
    const m=mount({address,inviter:address,lang:'ja'});await m.sync();
    assert.equal(m.link,'');assert.equal(m.nodes['[data-invalid]'].hidden,false);
    await m.act('copy');await m.act('share');
    assert.deepEqual(m.calls.clipboard,[]);assert.deepEqual(m.calls.share,[]);
  }
});

test('a detached panel cannot receive fallback or status from a pending clipboard request',async()=>{
  const m=mount();await m.sync();
  const req=deferred();m.provider.clipboard.writeText=()=>req.promise;
  const pending=m.act('copy');m.panel.isConnected=false;
  req.reject(denied());await pending;
  assert.equal(m.calls.fallback,0);assert.equal(m.message,'');
});
