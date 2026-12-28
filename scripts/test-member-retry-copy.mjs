import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';
import worker from '../worker/access.mjs';
import {rootReferrer} from '../worker/referrals.mjs';
import {registry as botRegistry} from '../contracts/operator/membership-gas.mjs';

const origin='https://example.test',key='a'.repeat(64);
const polRegistry='0x'+'4'.repeat(40);
const abi=new ethers.Interface(['function members(address) view returns(uint256,address)',
  'function rootReferrer() view returns(address)']);
const localized={
  ko:['회원 자격 확인이 지연되고 있습니다','다시 확인'],
  en:['Membership verification is temporarily unavailable','Try again'],
  fr:['La vérification de votre adhésion est momentanément indisponible','Réessayer'],
  ja:['会員資格を一時的に確認できません','再確認'],
  ru:['Проверка членства временно недоступна','Повторить'],
  zh:['暂时无法验证会员身份','重新验证']
};

function fixture(t){
  // A test-double session, no wallet or signature request.
  const session={kind:'session',origin,address:rootReferrer,chainId:'137',ownerKey:false,expiry:Date.now()+60000};
  const state={down:137,registered:true},reads=[],assets=[];
  const env={POLYGON_MEMBERSHIP:polRegistry,WALLET_ACCESS:{idFromName:k=>k,get:k=>({fetch:async(url,init)=>{
    assert.equal(k,key);
    assert.equal(new URL(url).pathname,'/get');
    assert.equal(init.method,'POST');
    return Response.json(session);
  }})},ASSETS:{fetch:async req=>{
    const url=new URL(req.url);assets.push(url.pathname+url.search);
    return new Response(await readFile(new URL('../dist'+url.pathname+'index.html',import.meta.url),'utf8'),
      {headers:{'Content-Type':'text/html','Cache-Control':'public, max-age=3600'}});
  }}};
  t.mock.method(globalThis,'fetch',async(endpoint,options)=>{
    const id=endpoint==='https://rpc.botchain.ai'?677:endpoint==='https://polygon-bor-rpc.publicnode.com'?137:null;
    assert.ok(id);
    const {method,params}=JSON.parse(options.body);
    reads.push({id,method});
    assert.ok(['eth_chainId','eth_getBlockByNumber','eth_call'].includes(method),'only mocked read calls');
    if(id===state.down)return new Response(null,{status:503});
    let result;
    if(method==='eth_chainId')result=ethers.toQuantity(id);
    else if(method==='eth_getBlockByNumber')result={hash:ethers.ZeroHash,number:'0x2000000',timestamp:'0x20'};
    else{
      assert.equal(params[0].to,id===677?botRegistry:polRegistry);
      const call=abi.parseTransaction({data:params[0].data});
      if(call.name==='rootReferrer')result=abi.encodeFunctionResult(call.name,[rootReferrer]);
      else {
        assert.equal(call.name,'members');
        assert.equal(call.args[0],rootReferrer);
        result=abi.encodeFunctionResult(call.name,[state.registered?1n:0n,ethers.ZeroAddress]);
      }
    }
    return Response.json({jsonrpc:'2.0',id:1,result});
  });
  const headers={Cookie:'__Host-aegora_session='+key,Accept:'text/html'};
  const request=(path,init={})=>worker.fetch(new Request(origin+path,{headers,...init}),env);
  return {session,state,reads,assets,headers,request};
}

async function retryPage(res,lang){
  assert.equal(res.status,503);
  assert.match(res.headers.get('Content-Type'),/^text\/html/);
  assert.equal(res.headers.get('Cache-Control'),'private, no-store');
  assert.equal(res.headers.get('Vary'),'Cookie, Accept');
  assert.equal(res.headers.get('Location'),null,'never redirect to another network or signup');
  const html=await res.text(),[title,button]=localized[lang];
  assert.ok(html.includes('<html lang="'+lang+'">'));
  assert.equal(html.match(/<title>([^<]+)<\/title>/)?.[1],title+' · Aegora');
  assert.equal(html.match(/<h1>([^<]+)<\/h1>/)?.[1],title);
  assert.equal(html.match(/<button[^>]*>([^<]+)<\/button>/)?.[1],button);
  assert.match(html,/<p>[^<]+<\/p>/);
  assert.doesNotMatch(html,/id="member-content"|data-member|href="\/membership\//);
  return html;
}

for(const lang of Object.keys(localized))test('membership outage copy stays accurate in '+lang+' for local and peer chain failures',async t=>{
  const f=fixture(t);
  const paths=['/dashboard/?lang='+lang+'&view=reward',
    lang==='en'?'/ilo/?lang=en&asset=pol-usdc':'/'+lang+'/ilo/?lang=en&asset=pol-usdc'];
  for(const [chain,owner,down,registered] of [
    ['137',false,137,true],['677',false,677,true],
    ['137',true,677,false],['677',true,137,false]
  ]){
    Object.assign(f.session,{chainId:chain,ownerKey:owner});
    Object.assign(f.state,{down,registered});
    for(const path of paths){
      const previous=f.reads.length;
      await retryPage(await f.request(path),lang);
      assert.ok(f.reads.slice(previous).some(r=>r.id===down));
      if(owner)assert.ok(f.reads.slice(previous).some(r=>r.id!==down),
        'the outage may be on the other chain rather than the signed chain');
    }
  }
  assert.equal(f.assets.length,0);
});

test('unknown, hidden-character and lookalike locale tokens retain the Korean fallback; HEAD/JSON stay unchanged',async t=>{
  const f=fixture(t);
  for(const lang of ['', 'xx', 'f\u200br','ｆｒ']){
    await retryPage(await f.request('/dashboard/?lang='+encodeURIComponent(lang)),'ko');
  }
  const path='/fr/ilo/?lang=ko&asset=pol-usdc';
  const head=await f.request(path,{method:'HEAD'});
  assert.equal(head.status,503);
  assert.match(head.headers.get('Content-Type'),/^text\/html/);
  assert.equal(head.headers.get('Cache-Control'),'private, no-store');
  assert.equal(await head.text(),'');
  const json=await f.request(path,{headers:{...f.headers,Accept:'application/json'}});
  assert.equal(json.status,503);
  assert.equal(json.headers.get('Vary'),'Cookie, Accept');
  assert.deepEqual(await json.json(),{error:'membership_verification_unavailable'});
  assert.equal(f.assets.length,0);
});

test('retry reloads the same localized page; recovery still requires current membership',async t=>{
  const f=fixture(t);
  const original='/fr/ilo/?asset=pol-usdc&lang=fr&ref='+encodeURIComponent('０x\u200b'+'1'.repeat(40));
  const url=origin+original+'#terms';
  const html=await retryPage(await f.request(original),'fr');
  const button={hidden:true};
  let reloads=0;
  const location={href:url,reload(){reloads++;}};
  const script=html.match(/<script>([^]*?)<\/script>/)?.[1];
  assert.ok(script);
  vm.runInNewContext(script,{document:{querySelector:s=>{assert.equal(s,'button');return button;}},location});
  assert.equal(button.hidden,false);
  button.onclick();
  assert.equal(reloads,1);
  assert.equal(location.href,url,'reload keeps the original query and fragment');
  assert.equal(f.assets.length,0);
  f.state.down=null;
  const recovered=await f.request(original);
  assert.equal(recovered.status,200);
  assert.match(await recovered.text(),/<div id="member-content" hidden inert>/);
  assert.deepEqual(f.assets,[original]);
  f.state.registered=false;
  const nonmember=await f.request(original);
  assert.equal(nonmember.status,303);
  const anonymous=await f.request(original,{headers:{Accept:'text/html'}});
  assert.equal(anonymous.status,303);
  for(const res of [nonmember,anonymous]){
    const gate=new URL(res.headers.get('Location'),origin);
    assert.equal(gate.pathname,'/membership/');
    assert.equal(gate.searchParams.get('next'),original);
    assert.equal(gate.searchParams.get('ref'),'０x\u200b'+'1'.repeat(40));
  }
  assert.deepEqual(f.assets,[original]);
});
