import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';
import {inviteFrom,inviteLink,decision,phase} from '../closed-beta/sale.mjs';

globalThis.ethers=ethers;
const owner='0x'+'1'.repeat(40), parent='0x'+'2'.repeat(40), other='0x'+'3'.repeat(40);
const signature='0x'+'aa'.repeat(65);
const tick=()=>new Promise(resolve=>setImmediate(resolve));

test('invite aliases, conflicting addresses, and chain-specific sharing',()=>{
  const source='https://example.com/ko/ilo/?asset=pol-usdc&recommId='+parent;
  assert.deepEqual(inviteFrom(new URL(source)),{asset:'pol-usdc',address:parent,signature:null});
  assert.equal(inviteFrom(new URL(source+'&ref='+other)).address,null);
  assert.equal(inviteFrom(new URL(source+'&ref='+parent)).address,parent);
  for(const value of ['',ethers.ZeroAddress,'abc']){
    assert.equal(inviteFrom(new URL('https://example.com/?ref='+value)).address,null);
  }
  assert.equal(inviteFrom(new URL(source+'&sig=0x')).signature,null);
  assert.equal(inviteFrom(new URL(source+'&sig=0xaa&sig=0xbb')).signature,null);
  const link=inviteLink(source+'#old','bot-usdt',owner,signature);
  assert.equal(link,'https://example.com/ko/ilo/?asset=bot-usdt&ref='+owner+'&sig='+signature);
});

test('an unregistered wallet cannot enroll or subscribe without a verified invitation',()=>{
  const sale={now:1n,endsAt:2n,settleBy:3n,totalRaised:0n,HARD_CAP:5n,registry:{},inviteOnly:true,member:{level:0n}};
  assert.equal(decision(sale,1n)[0],null);
  assert.equal(decision({...sale,inviteValid:false},1n)[0],null);
  assert.equal(decision({...sale,inviteValid:true},1n)[0],'join');
  assert.equal(decision({...sale,inviteOnly:false,inviteValid:true},1n)[0],null);
});

test('invited wallet confirms its parent and joins without loading the removed genealogy',async()=>{
  const nodes=new Map(), tabs=['bot-usdt','pol-usdc','bnb-usdt'].map(element);
  function element(id){
    if(!nodes.has(id)) nodes.set(id,{id,value:'',setAttribute(){},addEventListener(){},
      replaceChildren(...items){this.items=items;},append(...items){this.items=(this.items||[]).concat(items);}});
    return nodes.get(id);
  }
  const calls=[];
  let registered=false,allowQuote=false,waitFailure='timeout',quotes=0,confirmedReceipt=null;
  const signJoin=async (ref,sig,options)=>{
    assert.equal(sig,signature);
    assert.equal(options.chainId,677n);
    calls.push(ref);
    return {hash:"0x"+"ab".repeat(32),wait:async()=>{
      if(waitFailure==='timeout')throw Error('provider receipt timeout');
      if(waitFailure==='revert')throw Object.assign(Error('transaction execution reverted'),{code:'CALL_EXCEPTION',receipt:{status:0}});
      registered=true;return {status:1};
    }};
  };
  signJoin.staticCall=async ref=>assert.equal(ref,parent);
  const registry={target:other,validInvite:async()=>true,members:async address=>({level:address===parent?1n:0n}),connect:()=>({join:signJoin})};
  const sale={connect(){return this;}};
  const state={registry,inviteOnly:true,sale,token:sale,startsAt:1n,now:2n,endsAt:3n,settleBy:4n,sponsor:parent,
    totalRaised:0n,SOFT_CAP:100n,HARD_CAP:200n,MIN_PER_CALL:1n,MAX_PER_ADDRESS:100n,
    gsAgrPerLot:2n,usdtPerLot:12n,contributed:0n,credit:0n,receipts:0n,referralCredit:0n};
  const readSale=async (_provider,_cfg,_chain,who,_offset,branch,invite)=>{
    assert.equal(branch,null);
    return {...state,inviteValid:invite?.address===parent && invite?.signature===signature,
      member:{level:registered?2n:0n,referrer:registered?parent:ethers.ZeroAddress}};
  };
  const wallet={address:owner,chainId:677n,provider:{request:async()=> '0x2a5'},paint(){}};
  const location={href:'https://example.com/ko/?asset=bot-usdt&recommId='+parent+'&sig='+signature};
  const context=vm.createContext({URL,location,inviteFrom,readSale,decision,phase,
    document:{documentElement:{lang:'ko'},getElementById:element,querySelectorAll:q=>q.startsWith('.asset-tabs')?tabs:[],
      createElement:tag=>({tag,append(...items){this.items=items;}})},
    setInterval(){},
    ethers:{...ethers,JsonRpcProvider:class {
      async getNetwork(){return {chainId:677n};}
      async getTransactionReceipt(){return confirmedReceipt;}
    },BrowserProvider:class {
      async getSigner(){return {signTypedData:async(domain,types,value)=>{
        assert.equal(domain.verifyingContract,other);assert.equal(domain.chainId,677n);assert.equal(value.referrer,owner);return signature;
      }};} async send(method){return method==='eth_chainId'?'0x2a5':[owner];}
    }},window:{AegoraAccount:wallet,AegoraGasFees:{consent:()=>true,track(){}},addEventListener(){}},AegoraChains:{bot:{id:677n,name:'BOT'},polygon:{id:137n}},
    fetch:async()=>({ok:true,json:async()=>({'bot-usdt':{sale:parent,gsAGR:other}})})});
  const script=await readFile(new URL('../dist/l/ko/ilo.mjs',import.meta.url),'utf8');
  vm.runInContext(script.replace(/^import [^;]+;/,''),context);
  await tick();
  context.fetch=async(path,init)=>{
    if(path==='/api/referrals/join-cost'){
      quotes++;
      assert.deepEqual(JSON.parse(init.body),{who:owner,chainId:677,registry:other,kind:'issued',ref:parent,inviteHash:ethers.keccak256(signature)});
      return {ok:allowQuote};
    }
    return {ok:true,json:async()=>({'bot-usdt':{sale:parent,gsAGR:other}})};
  };
  assert.equal(element('referrer').value,parent);
  assert.equal(element('action').textContent,'추천인 등록');
  assert.deepEqual(calls,[]);
  await element('action').onclick();
  assert.deepEqual(calls,[]);
  assert.equal(quotes,1);
  allowQuote=true;
  await element('action').onclick();
  assert.deepEqual(calls,[parent]);
  assert.equal(element('status').textContent,'거래가 전송됐지만 완료 상태를 확인하지 못했습니다. 다시 전송하지 말고 거래 내역에서 확인해 주세요.');
  assert.equal(element('tx').hidden,false);
  assert.equal(element('action').textContent,'거래 상태 확인');
  await element('action').onclick();
  assert.deepEqual(calls,[parent]);
  confirmedReceipt={status:0};
  await element('action').onclick();
  assert.deepEqual(calls,[parent]);
  assert.equal(element('status').textContent,'거래가 완료되지 않았습니다.');
  waitFailure='revert';
  await element('action').onclick();
  assert.deepEqual(calls,[parent,parent]);
  assert.equal(element('status').textContent,'거래가 완료되지 않았습니다.');
  waitFailure=false;
  await element('action').onclick();
  assert.deepEqual(calls,[parent,parent,parent]);
  assert.equal(element('registration').hidden,true);
  for(const id of ['my-referrals','copy-invite','branch-up','branch-home','children','terms'])assert.equal(nodes.has(id),false);
});

test('legacy BOT deposit hold keeps join, referral claim and refund available',()=>{
  const s={regularOpen:true,registry:{},member:{level:2n},finalized:false,depositPaused:true};
  assert.equal(decision(s,100n)[0],null);
  assert.equal(decision({...s,member:{level:0n},inviteOnly:true,inviteValid:true},100n)[0],'join');
  assert.equal(decision({...s,regularOpen:false,finalized:true,credit:0n,referralCredit:2n},100n)[0],'claimReferral');
  assert.equal(decision({...s,regularOpen:false,settleBy:1n,now:2n,contributed:1n},100n)[0],'refund');
});
