import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';
import worker from '../worker/access.mjs';
import {rootReferrer} from '../worker/referrals.mjs';

const origin='https://example.test';
const file=path=>readFile(new URL('../dist/'+path,import.meta.url),'utf8');

test('dashboard wallet restoration prompt follows the selected language without changing the gated destination',async t=>{
  // Use only an injected membership session and deterministic read-only RPC replies.
  const key='a'.repeat(64), session={kind:'session',origin,address:rootReferrer,chainId:'677',expiry:Date.now()+60000};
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
    ASSETS:{fetch:async()=>new Response(await file('dashboard/index.html'),{headers:{'Content-Type':'text/html'}})}
  };
  const script=await file('aegora-preview-language.js'), access=await file('access.js');
  const labels={
    ko:['지갑 연결을 확인하고 있습니다.','지갑 다시 연결'],
    zh:['正在确认钱包连接…','重新连接钱包'],
    ja:['ウォレットの接続を確認しています。','ウォレットを再接続'],
    fr:['Vérification du portefeuille…','Reconnecter le portefeuille'],
    ru:['Проверяем подключение кошелька…','Подключить кошелёк снова']
  };
  const path='/dashboard/?menu=open';
  const unauthenticated=await worker.fetch(new Request(origin+path),env);
  assert.equal(unauthenticated.status,303);
  assert.equal(new URL(unauthenticated.headers.get('Location'),origin).searchParams.get('next'),path);
  for(const [saved,explicit,expected,blocked,hash='#reward'] of [
    ['zh',null,'zh'],['ja',null,'ja'],['fr',null,'fr'],['ru',null,'ru'],
    ['fr','unknown','fr'],['ru','fr','fr'],['fr','ko','ko'],[null,null,'ko',true],['ko','ja','ja',true],
    ['fr','fr','fr',false,'#stake/exit']
  ]){
    const url=new URL(origin+path);
    if(explicit)url.searchParams.set('lang',explicit);
    const response=await worker.fetch(new Request(url,{headers:{Cookie:'__Host-aegora_session='+key}}),env);
    assert.equal(response.status,200);
    const html=await response.text();
    assert.match(html,/<div id="member-content" hidden inert>/);
    const prompt=html.match(/<section id="member-connection"><p role="status">([^<]+)<\/p><a href="([^"]+)">([^<]+)<\/a><\/section>/);
    assert.ok(prompt);
    const [,waiting,href,reconnect]=prompt;
    const parentElement={closest:()=>null};
    const nodes=[waiting,reconnect].map(nodeValue=>({nodeValue,parentElement}));
    const link={href}, content={hidden:true,inert:true}, connection={querySelector:()=>link};
    const root={lang:'ko',dataset:{account:session.address,chain:session.chainId,expires:String(session.expiry)},
      hasAttribute:name=>['data-access','data-member'].includes(name)};
    const document=Object.assign(new EventTarget(),{
      documentElement:root,title:'Aegora',body:{querySelectorAll:()=>[]},head:{},readyState:'complete',
      getElementById:id=>id==='member-content'?content:connection,
      querySelectorAll:()=>[],
      createTreeWalker(){let index=0;return {nextNode:()=>nodes[index++]||null};}
    });
    url.hash=hash;
    const context=vm.createContext({
      window:new EventTarget(),document,URL,URLSearchParams,location:url,NodeFilter:{SHOW_TEXT:4},
      localStorage:{getItem(){if(blocked)throw Error('storage unavailable');return saved;}},
      MutationObserver:class{observe(){}},
      setTimeout:()=>1,clearTimeout(){},fetch:()=>assert.fail('No browser request expected')
    });
    vm.runInContext(access,context);
    vm.runInContext(script,context);
    const selected=expected==='zh'?'zh-Hans':expected;
    assert.equal(document.documentElement.lang,selected);
    assert.deepEqual(nodes.map(node=>node.nodeValue),labels[expected],`saved=${saved}, explicit=${explicit}, blocked=${blocked}`);
    assert.equal(new URL(href,origin).searchParams.get('next'),url.pathname+url.search);
    assert.equal(new URL(link.href,origin).searchParams.get('next'),url.pathname+url.search+url.hash);
    assert.equal(connection.hidden,false);
    assert.deepEqual(content,{hidden:true,inert:true});
  }
});
