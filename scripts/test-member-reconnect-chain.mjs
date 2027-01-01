import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {readMembershipStatus} from '../site/membership/status.mjs';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';
import worker from '../worker/access.mjs';
import {rootReferrer} from '../worker/referrals.mjs';

const origin='https://example.test';
const file=path=>readFile(new URL('../dist/'+path,import.meta.url),'utf8');
const tick=()=>new Promise(resolve=>setImmediate(resolve));

function reconnect(access,location,chain){
  const window=new EventTarget(), link={}, prompt={querySelector:()=>link}, content={hidden:true,inert:true};
  const root={dataset:{account:rootReferrer,chain,expires:String(Date.now()+60000)},hasAttribute:name=>['data-access','data-member'].includes(name)};
  const document=Object.assign(new EventTarget(),{documentElement:root,readyState:'complete',getElementById:id=>id==='member-content'?content:prompt});
  let redirect,calls=[];
  vm.runInNewContext(access,{
    window,document,URLSearchParams,location:{pathname:location.pathname,search:location.search,hash:location.hash,replace:url=>redirect=url},
    fetch:async path=>{calls.push(path);assert.equal(path,'/auth/logout');return Response.json(true);},
    setTimeout:()=>1,clearTimeout(){}
  });
  return {link,content,calls,lock:async()=>{await window.AegoraAccess.lock();return redirect;}};
}

async function membership(source,href,joined=true){
  const location=new URL(href,origin), nodes=new Map(), window=new EventTarget(), switches=[], calls=[];
  const choices=[137,677,56].map(id=>({dataset:{signupChain:String(id)},setAttribute(name,value){this[name]=value;}}));
  const el=id=>{
    if(!nodes.has(id))nodes.set(id,{querySelectorAll:()=>id==='gas-networks'?choices:[]});
    return nodes.get(id);
  };
  const account=window.AegoraAccount={address:null,chainId:null,
    async switchNetwork(id){
      switches.push(id);
      // Test double for the completed authentication; no wallet approval, signature or send.
      account.address=rootReferrer;account.chainId=id;
      window.dispatchEvent(new Event('aegora:account'));
    }
  };
  const storage={getItem:()=>null,setItem(){},removeItem(){}};
  vm.runInNewContext(source,{
    window,document:{getElementById:el},URL,location,ethers,AbortSignal,localStorage:storage,sessionStorage:storage,
    readMembershipStatus,refreshGas:async()=>null,setGasInvite(){},fetch:async path=>{
      calls.push(path);
      assert.equal(path,'/api/referrals/status');
      return Response.json({address:rootReferrer,chainId:String(account.chainId),joined,localMember:joined,compare:false,root:rootReferrer,registry:null});
    }
  });
  return {el,choices,switches,calls,async connect(){
    await el('connect-wallet').onclick({stopPropagation(){}});await tick();
  }};
}

test('member reconnect keeps BOT or POL as the default network without replacing an explicit route',async t=>{
  const access=await file('access.js');
  const member=(await file('membership/member.mjs')).replace(/^import [^;]+;/gm,'');
  const key='a'.repeat(64), session={kind:'session',origin,address:rootReferrer,ownerKey:true,chainId:'677',expiry:Date.now()+60000};
  const iface=new ethers.Interface(['function members(address) view returns(uint256,address)']);
  t.mock.method(globalThis,'fetch',async(endpoint,options)=>{
    assert.equal(endpoint,'https://rpc.botchain.ai');
    const {method,params}=JSON.parse(options.body);
    if(method==='eth_chainId')return Response.json({result:'0x2a5'});
    if(method==='eth_getBlockByNumber')return Response.json({result:{hash:ethers.ZeroHash,number:'0x2000000',timestamp:'0x20'}});
    assert.equal(method,'eth_call');
    assert.equal(iface.decodeFunctionData('members',params[0].data)[0],rootReferrer);
    return Response.json({result:iface.encodeFunctionResult('members',[1n,ethers.ZeroAddress])});
  });
  const env={
    WALLET_ACCESS:{idFromName:id=>id,get:id=>({fetch:async()=>Response.json(id===key?session:null)})},
    ASSETS:{fetch:async req=>new Response(await file(new URL(req.url).pathname.slice(1)+'index.html'),{headers:{'Content-Type':'text/html'}})}
  };
  for(const [chain,path,hint,expected] of [
    ['677','/dashboard/?lang=fr&menu=open#reward','677',677n],
    ['137','/dashboard/?lang=ja#dashboard','137',137n],
    ['677','/fr/ilo/?lang=fr#ilo','677',677n],
    ['677','/fr/ilo/?lang=fr&asset=pol-usdc#ilo',null,137n],
    ['677','/dashboard/?chain=137&lang=ru#reward',null,137n],
    ['137','/dashboard/?lang=fr&ref=example&sig=proof#reward',null,677n],
    ['137','/fr/ilo/?asset=bot-usdt&ref=example&sig=proof#ilo',null,677n],
    ['677','/fr/ilo/?asset=bnb-usdt#ilo',null,56n],
    ['56','/dashboard/?lang=ko#reward',null,137n]
  ]){
    const url=new URL(path,origin);session.chainId=chain;
    const response=await worker.fetch(new Request(origin+url.pathname+url.search,{headers:{Cookie:'__Host-aegora_session='+key}}),env);
    assert.equal(response.status,200);
    const html=await response.text();
    const serverHref=html.match(/<section id="member-connection">[^]*?<a href="([^"]+)"/)?.[1];
    assert.ok(serverHref);
    const serverGate=new URL(serverHref.replaceAll('&amp;','&'),origin);
    const view=reconnect(access,url,chain);
    const gate=new URL(view.link.href,origin);
    const page=await membership(member,gate.href);
    assert.equal(page.choices.find(choice=>choice['aria-pressed']==='true').dataset.signupChain,String(expected),path+' initial membership selection');
    assert.equal(serverGate.searchParams.get('chain'),hint,path+' server network');
    assert.equal(serverGate.searchParams.get('next'),url.pathname+url.search);
    assert.equal(gate.searchParams.get('chain'),hint,path+' browser network');
    assert.equal(gate.searchParams.get('next'),path);
    assert.equal(await view.lock(),view.link.href);
    assert.deepEqual(view.content,{hidden:true,inert:true});
    assert.deepEqual(view.calls,['/auth/logout']);
    assert.equal(page.el('enter').hidden,true);
    assert.deepEqual(page.switches,[]);
    // Only the two direct member cases simulate a completed membership check.
    if(hint){
      await page.connect();
      assert.deepEqual(page.switches,[expected]);
      assert.equal(page.el('enter').hidden,false);
      assert.equal(page.el('enter').href,origin+path);
    }
  }
  const response=await worker.fetch(new Request(origin+'/dashboard/?lang=fr'),env);
  assert.equal(response.status,303);
  assert.equal(new URL(response.headers.get('Location'),origin).searchParams.has('chain'),false);
  const unverified=await membership(member,'/membership/?chain=137&next=%2Fdashboard%2F',false);
  assert.equal(unverified.el('enter').hidden,true);
  await unverified.connect();
  assert.equal(unverified.el('enter').hidden,true);
  assert.deepEqual(unverified.calls,['/api/referrals/status']);
});

test('membership logo and introduction return only the selected public home language',async()=>{
  const html=await file('membership/index.html');
  const member=(await file('membership/member.mjs')).replace(/^import [^;]+;/gm,'');
  for(const [lang,next,expected] of [
    ['fr','/dashboard/?lang=ja#reward','fr'],
    ['en','','en'],
    ['ko','','ko'],
    ['', '/dashboard/?lang=ru#staking','ru'],
    ['', '/zh/ilo/?lang=ja&asset=bot-usdt','zh'],
    ['f\u200br','/ja/ilo/','ja'],
    ['ｆｒ','https://other.test/dashboard/?lang=ru',null],
    ['', '/unknown/?lang=fr',null],
    ['', '',null]
  ]){
    const gate=new URL('/membership/?chain=677&ref='+rootReferrer+'&sig=0x1234',origin);
    if(lang)gate.searchParams.set('lang',lang);
    if(next)gate.searchParams.set('next',next);
    const page=await membership(member,gate);
    for(const id of ['member-home','member-intro']){
      assert.ok(html.includes('id="'+id+'" href="/"'));
      assert.equal(page.el(id).href,expected?'/?lang='+expected:undefined,gate.href);
    }
    assert.equal(page.el('enter').hidden,true);
    assert.deepEqual(page.switches,[]);
    assert.deepEqual(page.calls,[]);
  }
});
