import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';

const code=(await readFile(new URL('../dist/membership/fee-review.mjs',import.meta.url),'utf8')).replace(/^import [^;]+;/,'');
const payer=ethers.getAddress(ethers.toBeHex(1,20));
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const record=(chainId,target=chainId)=>({chainId,target,payer,hash:ethers.id(chainId+'-'+target)});
async function mount({local=[],remote=[]}={}){
  const calls=[],window=new EventTarget(),body=new Set(),walletLinks=new Set();
  const wallet={address:payer,chainId:137n};
  window.AegoraAccount=wallet;
  const localStorage={getItem(key){return this[key];}};
  for(const entry of local)localStorage['aegora.fee.v1.'+entry.chainId+'.'+payer+'.'+entry.hash]=JSON.stringify(entry);
  const details={after:el=>walletLinks.add(el),close(){}};
  const element=tag=>{
    const nodes=new Map();
    return {tag,open:false,closest:()=>details,append(){},replaceChildren(){},
      get isConnected(){return body.has(this)||walletLinks.has(this);},
      remove(){body.delete(this);walletLinks.delete(this);},
      showModal(){this.open=true;},close(){this.open=false;this.onclose?.();},
      querySelector(selector){
        if(!nodes.has(selector))nodes.set(selector,element('field'));
        return nodes.get(selector);
      }};
  };
  const document={createElement:element,body:{append:(...els)=>els.forEach(el=>body.add(el))},
    querySelector:s=>s==='.tp-dialog [data-tp-detail]'?details:null};
  const api=async(action,data)=>{
    if(action==='fee-pending')return remote.filter(x=>x.target===data.targetChainId);
    calls.push([action,data.hash]);
    throw Error('pending');
  };
  vm.runInNewContext(code,{document,window,localStorage,ethers,api,symbol:id=>({56:'BNB',677:'BOT',137:'POL'})[id]});
  await tick();
  return {calls,dialog:[...body].find(el=>el.id==='fee-review'),walletLinks,
    floating:()=>[...body].find(el=>el.id==='fee-open'),
    change:async(id,address=payer)=>{wallet.chainId=BigInt(id);wallet.address=address;window.dispatchEvent(new Event('aegora:account'));await tick();}};
}

test('restoring Polygon fees never adds a floating control or sends a transaction',async()=>{
  const a=record(137),b=record(137,677);
  for(const options of [{local:[a]},{remote:[a]},{remote:[b]}]){
    const ui=await mount(options);
    assert.equal(ui.floating(),undefined);
    assert.equal(ui.dialog.open,false);
    assert.deepEqual(ui.calls,[]);
    const [link]=ui.walletLinks;
    assert.equal(link.tag,'a');
    await link.onclick({preventDefault(){}});
    assert.equal(ui.dialog.open,true);
    assert.deepEqual(ui.calls,[['fee-review',(options.local||options.remote)[0].hash]]);
    ui.dialog.close();
    assert.equal(ui.floating(),undefined);
    assert.equal(ui.walletLinks.size,1);
    await ui.change(137,ethers.ZeroAddress);
    assert.equal(ui.walletLinks.size,0);
  }
});

test('only BOT and BNB keep their existing floating control when switching chains',async()=>{
  const ui=await mount({local:[record(137),record(677),record(56,137)]});
  for(const [chain,name] of [[677,'BOT'],[56,'BNB']]){
    await ui.change(chain);
    assert.equal(ui.floating().textContent,name+' · 건별 수수료 확인');
    assert.equal(ui.walletLinks.size,0);
    await ui.change(137);
    assert.equal(ui.floating(),undefined);
    assert.equal(ui.walletLinks.size,1);
  }
  assert.deepEqual(ui.calls,[]);
});
