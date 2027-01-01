import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import ethers from '../public/evm/ethers.umd.min.js';
import {memberRoute,estimate,feeSummary,verifyInvite,mount} from '../site/one-touch/workspace.mjs';
import {polygon} from '../site/one-touch/polygon.mjs';
import {route as bot,participationStatus,saveQuote,takeQuote} from '../site/one-touch/flow.mjs';

const origin='https://aegora-defi.com';
const owner=ethers.Wallet.createRandom().address;
const file=path=>readFile(new URL('../dist/'+path,import.meta.url),'utf8');
const status={address:owner,chainId:'137',joined:true,localMember:false};

test('one-touch opens inside the member dashboard next to the dashboard link',async()=>{
  const html=await file('dashboard/index.html'),app=await file('app.js');
  assert.match(html,/\/one-touch\/workspace\.css/);
  assert.match(app,/nav\('dashboard'\),[^\n]*nav\('one-touch'\)[^\n]*\n\s*\['stake'/);
  assert.match(await file('aegora-dashboard-mode.js'),/id="one-touch-panel"/);
  assert.match(app,/import\('\/one-touch\/workspace\.mjs/);
  assert.doesNotMatch(await file('one-touch/workspace.mjs'),/eth_sendTransaction|personal_sign|\/api\/one-touch/);
});

test('disabled member transactions explain that no wallet approval or signature will be requested',async()=>{
  const app=await file('app.js'),locale=await file('aegora-preview-language.js');
  assert.match(app,/aria-describedby="transaction-unavailable"/);
  assert.match(app,/id="transaction-unavailable"[^>]*role="status"[^>]*>이 거래는 준비 중입니다\. 현재는 견적만 확인할 수 있으며 지갑 승인이나 서명을 요청하지 않습니다\./);
  assert.doesNotMatch(app,/토큰 사용 승인이 필요한 거래는 승인과 실행에 각각 서명합니다/);
  assert.match(locale,/"이 거래는 준비 중입니다\. 현재는 견적만 확인할 수 있으며 지갑 승인이나 서명을 요청하지 않습니다\."\s*:\s*\[[^\]]+\]/);
});

test('opening the terms from the one-touch header leaves the form in its original tab',async()=>{
  const html=await file('one-touch/index.html');
  const header=html.match(/<header>[\s\S]*?<\/header>/)[0];
  const terms=header.match(/<a\b[^>]*\bhref="\/whitepapers\/terms\/"[^>]*>[^<]*<\/a>/)?.[0];
  assert.ok(terms,'missing participation terms link');
  assert.match(terms,/\btarget="_blank"/);
  assert.match(terms,/\brel="noopener"/);
  assert.match(terms,/새 탭/);
});

test('only a local member on a released sale gets a referral-free one-touch link',()=>{
  const local={...status,localMember:true,registry:polygon.registry};
  const release={...polygon,sale:owner};
  assert.equal(memberRoute(local,owner,137,null).url,null);
  assert.equal(memberRoute(status,owner,137,release).url,null);
  assert.equal(memberRoute({...local,registry:bot.registry},owner,137,release).url,null);
  assert.equal(memberRoute(local,owner,137,release).url,'/one-touch/?mode=member&chain=137');
  for(const lang of ['ko','zh','ja','fr','ru'])
    assert.equal(memberRoute(local,owner,137,release,lang).url,'/one-touch/?mode=member&chain=137&lang='+lang);
  assert.equal(memberRoute(local,owner,137,release,'en').url,'/one-touch/?mode=member&chain=137');
  for(const id of [677,56])assert.equal(memberRoute({...local,chainId:String(id)},owner,id,release).url,null);
  for(const change of [{address:polygon.root},{chainId:'677'},{joined:false},{joined:'true'}])
    assert.throws(()=>memberRoute({...status,...change},owner,137),/session/);
  assert.throws(()=>memberRoute({...status,chainId:'1'},owner,1),/session/);
});

test('new preview amounts must be whole payments in every locale, without rounding calculated outputs',()=>{
  for(const id of [137,677,56]){
    assert.deepEqual(estimate('120',id),{value:'120',usdr:'108000000',reward:'20000000000'});
    assert.deepEqual(estimate(' 121 ',id),{value:'121',usdr:'108900000',reward:'20166666666'});
    for(const bad of ['', '0','-1','1.5','120.0','100.000001','1,003','120,0','1e3','010','１２１'])
      assert.throws(()=>estimate(bad,id),/amount/);
  }
  assert.equal(estimate('20000',137).usdr,'18000000000');
  for(const n of ['99','20001','50000','50001'])assert.throws(()=>estimate(n,137),/amount/);
  assert.throws(()=>estimate('120',1),/network/);
});

test('dashboard mock renders localized whole-number input and clears stale estimates on decimal paste',async t=>{
  const script=await file('aegora-preview-language.js');
  const message='0보다 큰 정수 금액을 입력하세요 (소수점 제외).';
  const calls=[];
  const element=()=>({value:'',hidden:false,textContent:'',
    attrs:{},setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];},after(){},focus(){}});
  const wallet={address:owner,chainId:137n,provider:{request(){assert.fail('preview must not request wallet actions');}}};
  const globals={
    ethers,window:{AegoraAccount:wallet},
    document:{documentElement:{lang:'ko'},createElement:element},
    fetch:async(path,options)=>{
      calls.push(path);assert.equal(options.body,'{}');
      return Response.json({...status,chainId:String(wallet.chainId),localMember:true,
        registry:wallet.chainId===137n?polygon.registry:bot.registry});
    }
  };
  for(const [key,value] of Object.entries(globals)){
    const previous=Object.getOwnPropertyDescriptor(globalThis,key);
    t.after(()=>{if(previous)Object.defineProperty(globalThis,key,previous);else delete globalThis[key];});
    globalThis[key]=value;
  }
  for(const locale of ['ko','zh','ja','fr','ru']){
    const sandbox={URL,location:{href:origin+'/dashboard/?lang='+locale},window:{},
      document:{documentElement:{},addEventListener(){},querySelectorAll:()=>[],title:''},
      MutationObserver:class{observe(){}}};
    runInNewContext(script,sandbox);
    const translated=sandbox.window.AegoraPreviewLocale.translate(message);
    if(locale!=='ko')assert.notEqual(translated,message);
    window.AegoraPreviewLocale=sandbox.window.AegoraPreviewLocale;
    document.documentElement.lang=sandbox.document.documentElement.lang;
    for(const id of [137,677,56]){
      wallet.chainId=BigInt(id);
      const elements=new Map();
      const buttons=[100,120,300,500].map(n=>({...element(),dataset:{value:String(n)}}));
      const panel={isConnected:true,
        set innerHTML(html){
          this.html=html;
          for(const match of html.matchAll(/<[^>]*data-ot="([^"]+)"[^>]*>/g))
            elements.set(match[1],{...element(),hidden:/\bhidden\b/.test(match[0])});
        },
        querySelector:selector=>elements.get(selector.match(/"([^"]+)"/)[1]),
        querySelectorAll:()=>buttons
      };
      await mount(panel);
      assert.match(panel.html,/data-ot="amount"[^>]+inputmode="numeric"[^>]+placeholder="0"/);
      assert.ok(panel.html.includes(translated));
      assert.equal(elements.get('state').textContent,window.AegoraPreviewLocale.translate('지갑 확인 완료'));
      if(id===137){
        assert.equal(elements.get('ilo').href,'/dashboard/pol-ilo/?chain=137');
        assert.doesNotMatch(elements.get('availability').textContent,/개시 전/);
        elements.get('ilo').onclick({preventDefault:()=>assert.fail()});
      }else assert.notEqual(elements.get('ilo').href,'/dashboard/pol-ilo/?chain=137');
      const amount=elements.get('amount'),error=elements.get('error');
      buttons[1].onclick();
      assert.equal(amount.value,'120');
      assert.equal(error.hidden,true);
      assert.equal(elements.get('usdr').textContent,'108');
      assert.equal(elements.get('reward').textContent,'20');
      assert.equal(elements.has('new-ilo-limits'),id===137);
      if(id===137){
        assert.match(panel.html,/data-ot="new-ilo-limits">[^<]*80,000 USDC[^<]*20,000 USDC/);
        assert.equal(elements.get('reserve').textContent,'12');
        amount.value='20001';amount.oninput();
        assert.equal(error.hidden,false);
        assert.match(error.textContent,/100–20,000 USDC/);
        for(const key of ['usdr','reward','reserve'])assert.equal(elements.get(key).textContent,'—');
        amount.value='20000';amount.oninput();
        assert.equal(error.hidden,true);
        assert.equal(elements.get('reserve').textContent,'2000');
      }
      for(const invalid of ['120.5','120,5','120.0','1e2']){
        amount.value=invalid;amount.oninput();
        assert.equal(amount.value,invalid); // no silent truncation
        assert.equal(amount.attrs['aria-invalid'],'true');
        assert.equal(error.hidden,false);
        assert.equal(elements.get('usdr').textContent,'—');
        assert.equal(elements.get('reward').textContent,'—');
        if(id===137)assert.equal(elements.get('reserve').textContent,'—');
      }
      amount.value='121';amount.oninput();
      assert.equal(error.hidden,true);
      assert.equal(amount.attrs['aria-invalid'],'false');
      assert.equal(elements.get('usdr').textContent,['fr','ru'].includes(locale)?'108,9':'108.9');
      assert.equal(elements.get('check').hidden,true); // no released sale
    }
  }
  assert.deepEqual(calls,Array(15).fill('/api/referrals/status'));
});

test('preflight shows the same per-step and total fee as the payment confirmation',()=>{
  assert.equal(feeSummary(1,'4 POL'),'$0.50 × 1 = $0.50 · 4 POL');
  assert.equal(feeSummary(2,'8 POL'),'$0.50 × 2 = $1.00 · 8 POL');
  assert.equal(feeSummary(3,'12 POL'),'$0.50 × 3 = $1.50 · 12 POL');
  assert.equal(feeSummary(4,'16 POL'),'$0.50 × 4 = $2.00 · 16 POL');
  for(const count of [0,-1,1.5,Number.MAX_SAFE_INTEGER+1])assert.throws(()=>feeSummary(count,'4 POL'));
});

test('new wallets receive only verified POL or BOT referrals, never an arbitrary redirect',async()=>{
  for(const {chainId,registry} of [polygon,bot]){
    for(const ref of [polygon.root,owner]){
      const signature='0x1234';
      const lookup=async(path,options)=>{
        assert.equal(path,'/api/referrals/resolve?chain='+chainId+(ref===polygon.root?'':'&ref='+ref));
        assert.equal(options.cache,'no-store');
        return Response.json({chainId,registry,ref,signature});
      };
      const code='/membership/?chain='+chainId+'&ref='+ref+'&sig='+signature+'&next=https://other.example';
      const plain=origin+'/one-touch/?chain='+chainId+'&ref='+ref;
      assert.deepEqual(await verifyInvite(ethers,ref,chainId,origin,lookup),{ref,url:plain});
      assert.deepEqual(await verifyInvite(ethers,code,chainId,origin,lookup),{ref,url:plain+'&sig='+signature});
      await assert.rejects(verifyInvite(ethers,code.replace(signature,'0xabcd'),chainId,origin,lookup),/invite/);
    }
  }
});

test('unexpected referral source, wrong network, unissued or replaced invites fail closed',async()=>{
  const code='/?ref='+owner;
  for(const raw of [code,code+'&ref='+owner,'https://other.example'+code,'/?chain=56&ref='+owner,ethers.ZeroAddress])
    await assert.rejects(verifyInvite(ethers,raw,137,origin,()=>assert.fail('unexpected lookup')),/invite|network/);
  const reply={ref:owner,chainId:677,registry:bot.registry,signature:'0x1234'};
  for(const change of [{chainId:137},{registry:polygon.registry},{ref:polygon.root},{signature:'0x'}])
    await assert.rejects(verifyInvite(ethers,code,677,origin,()=>Response.json({...reply,...change})),/invite/);
  for(const status of [409,503])
    await assert.rejects(verifyInvite(ethers,owner,677,origin,()=>new Response(null,{status})),status===409?/invite/:/unavailable/);
});

test('a member amount is consumed once and stays bound to the owner, chain and sale',()=>{
  const store=new Map();
  globalThis.sessionStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
  try{
    saveQuote(owner,bot,'120.5');
    assert.equal(takeQuote(owner,bot),'120.5');
    assert.equal(takeQuote(owner,bot),'');
    for(const [account,route] of [[polygon.root,bot],[owner,{...bot,chainId:137}],[owner,{...bot,sale:polygon.registry}]]){
      saveQuote(owner,bot,'120');
      assert.equal(takeQuote(account,route),'');
      assert.equal(store.size,0);
    }
    for(const patch of [{value:'-1'},{value:'1e5'},{at:Date.now()-120001},{at:Date.now()+10000}]){
      saveQuote(owner,bot,'120');
      const [[k,v]]=store;
      store.set(k,JSON.stringify({...JSON.parse(v),...patch}));
      assert.equal(takeQuote(owner,bot),'');
    }
  }finally{delete globalThis.sessionStorage;}
});

test('one-touch has one wallet entry, optional sharing and no member selector',async()=>{
  const html=await file('one-touch/index.html'),entry=await file('one-touch/entry.mjs');
  const panel=await file('one-touch/workspace.mjs');
  assert.doesNotMatch(panel+html+await file('membership/index.html'),/신규 회원 전용|신규 전용 원터치|신규 지갑 가입|id="member-link"|ot-switch|data-ot="(?:member|signup)"/);
  assert.match(panel,/<details data-ot="share"/);
  assert.match(html,/id="ref-fields" hidden/);
  assert.match(html,/id="ref"[^>]+disabled required/);
  assert.match(entry,/mode:'member',order:s.order/);
  assert.match(entry,/data.step==='join'/);
});

test('one-touch checks the signed wallet without passing invitation data to status',async()=>{
  for(const id of [137,677])for(const joined of [true,false]){
    const wallet={address:owner,chainId:BigInt(id)};
    const value={...status,chainId:String(id),joined};
    const result=await participationStatus(wallet,id,(path,options)=>{
      assert.equal(path,'/api/referrals/status');
      assert.equal(options.body,'{}');
      assert.equal(options.cache,'no-store');
      return Response.json(value);
    });
    assert.deepEqual(result,value);
  }
});

test('failed lookups and changes to wallet or network cannot trigger signup',async()=>{
  const wallet={address:owner,chainId:137n};
  for(const change of [{joined:'false'},{joined:null},{address:polygon.root},{chainId:'677'}])
    await assert.rejects(participationStatus(wallet,137,()=>Response.json({...status,...change})),/signin|unavailable/);
  for(const code of [401,503])
    await assert.rejects(participationStatus(wallet,137,()=>new Response(null,{status:code})),code===401?/signin/:/unavailable/);
  for(const change of [{address:polygon.root},{chainId:677n}]){
    const active={...wallet};
    await assert.rejects(participationStatus(active,137,()=>{
      Object.assign(active,change);
      return Response.json({...status,joined:false});
    }),/signin/);
  }
});

async function entryFixture(t,wallet,href=origin+'/one-touch/?chain=137&lang=zh&ref='+polygon.root){
  const html=await file('one-touch/index.html');
  const elements=Object.fromEntries([...html.matchAll(/ id="([^"]+)"/g)].map(([,id])=>[id,{
    children:[],setAttribute(){},removeAttribute(){},classList:{toggle(){}}
  }]));
  elements.steps.children=[1,2,3].map(()=>({...elements.steps}));
  const jumps=[];
  const globals={
    ethers,window:{AegoraAccount:wallet,addEventListener(){}},
    document:{getElementById:id=>elements[id],querySelector:()=>({})},
    location:{origin,href,replace:path=>jumps.push(path)},
    history:{replaceState(_state,_title,next){globalThis.location.href=next.href;}},
    fetch:async()=>new Response(null,{status:503})
  };
  for(const [key,value] of Object.entries(globals)){
    const previous=Object.getOwnPropertyDescriptor(globalThis,key);
    t.after(()=>{if(previous)Object.defineProperty(globalThis,key,previous);else delete globalThis[key];});
    globalThis[key]=value;
  }
  return {elements,jumps};
}

test('an invitation cannot route a signed member to enrollment or open signup during an outage',async t=>{
  const wallet={address:owner,chainId:137n,async switchNetwork(...args){assert.deepEqual(args,[137n]);}};
  const {elements,jumps}=await entryFixture(t,wallet);
  await import('../site/one-touch/entry.mjs');
  const submit=()=>elements.signup.onsubmit({preventDefault(){}});
  await submit();
  assert.equal(elements['ref-fields'].hidden,true);
  assert.equal(elements.sign.disabled,false);
  assert.deepEqual(jumps,[]);
  const lookups=[];
  globalThis.fetch=async path=>{lookups.push(path);return Response.json(status);};
  await submit();
  assert.deepEqual(lookups,['/api/referrals/status']);
  assert.deepEqual(jumps,['/dashboard/?lang=zh#one-touch']);
  assert.equal(elements['ref-fields'].hidden,true);
});

test('returning from the staking panel restores focus to the ILO tab without a wallet request',async t=>{
  const wallet={switchNetwork(){assert.fail('Unexpected wallet connection');}};
  const {elements}=await entryFixture(t,wallet);
  const iloTab=elements['tab-ilo'];
  let focused;
  iloTab.focus=()=>{focused=iloTab;};
  await import('../site/one-touch/entry.mjs?staking-return');

  elements['tab-staking'].onclick();
  assert.equal(elements.staking.hidden,false);
  focused=elements.return;
  elements.return.onclick();
  assert.equal(elements.staking.hidden,true);
  assert.equal(elements.ilo.hidden,false);
  assert.equal(iloTab.tabIndex,0);
  assert.equal(focused,iloTab);
});

test('one-touch status retries only a recognized read-only 503 and never an authorization failure',async()=>{
  for(const id of [677,137,56]){
    const wallet={address:owner,chainId:BigInt(id)};
    let calls=0;
    const result=await participationStatus(wallet,id,(path,options)=>{
      assert.equal(path,'/api/referrals/status');
      assert.equal(options.body,'{}');
      return ++calls===1?Response.json({error:'verification_unavailable'},{status:503}):
        Response.json({...status,chainId:String(id),joined:true});
    });
    assert.equal(calls,2);
    assert.equal(result.joined,true);
  }
  for(const code of [401,403,503]){
    let calls=0;
    await assert.rejects(participationStatus({address:owner,chainId:137n},137,()=>{
      calls++;return Response.json({error:'unexpected'},{status:code});
    }),code===401?/signin/:/unavailable/);
    assert.equal(calls,1);
  }
});

test('BOT signup fallback preserves the selected language and only the matching invitation',async t=>{
  const linkFor=(url)=>new URL(url,origin);
  const wallet={switchNetwork(){assert.fail('Fallback navigation must not request wallet connection');}};
  const supported=['ko','zh','ja','fr','ru'];
  const cases=[...supported,undefined,'en','fr\u200b','ｆｒ','FR'];
  for(const [index,lang] of cases.entries()){
    await t.test('locale '+String(lang),async sub=>{
      const url=new URL('/one-touch/?chain=677',origin);
      if(lang!==undefined)url.searchParams.set('lang',lang);
      url.searchParams.set('ref',owner);
      url.searchParams.set('sig','0x1234');
      const {elements}=await entryFixture(sub,wallet,url.href);
      globalThis.fetch=()=>assert.fail('Fallback navigation must not query or submit anything');
      await import('../site/one-touch/entry.mjs?bot-signup='+index);
      const link=elements['bot-signup'];
      assert.equal(link.hidden,false);
      const header=elements['account-link'];
      assert.equal(header.href,link.href);
      let next=linkFor(link.href);
      assert.equal(next.pathname,'/membership/');
      assert.deepEqual([...next.searchParams],[
        ['chain','677'],...(supported.includes(lang)?[['lang',lang]]:[]),
        ['ref',owner],['sig','0x1234']
      ]);

      elements.pol.onclick();
      assert.equal(link.hidden,true);
      assert.deepEqual([...linkFor(header.href).searchParams],[
        ['chain','137'],...(supported.includes(lang)?[['lang',lang]]:[])
      ]);
      elements.bot.onclick();
      assert.equal(header.href,link.href);
      assert.equal(link.hidden,false);
      next=linkFor(link.href);
      assert.equal(next.searchParams.get('lang'),supported.includes(lang)?lang:null);
      assert.equal(next.searchParams.get('ref'),owner);
      assert.equal(next.searchParams.get('sig'),'0x1234');
    });
  }
  await t.test('switching from a POL invite does not forward its ref or signature',async sub=>{
    const {elements}=await entryFixture(sub,wallet,origin+'/one-touch/?chain=137&lang=fr&ref='+owner+'&sig=0x1234');
    globalThis.fetch=()=>assert.fail('Fallback navigation must not query or submit anything');
    await import('../site/one-touch/entry.mjs?bot-signup=pol');
    assert.deepEqual([...linkFor(elements['account-link'].href).searchParams],[
      ['chain','137'],['lang','fr'],['ref',owner],['sig','0x1234']
    ]);
    assert.equal(elements['bot-signup'].hidden,true);
    elements.bot.onclick();
    assert.equal(elements['account-link'].href,elements['bot-signup'].href);
    const next=linkFor(elements['bot-signup'].href);
    assert.deepEqual([...next.searchParams],[['chain','677'],['lang','fr']]);
  });
});

test('one-touch header uses only the current validated link and keeps member navigation separate',async t=>{
  const wallet={switchNetwork(){assert.fail('unexpected wallet request');}};
  for(const [name,query,expected] of [
    ['legacy','recommId='+owner+'&sig=0x1234','/membership/?chain=677&lang=ja&ref='+owner+'&sig=0x1234'],
    ['invalid','chain=137&ref='+owner+'&sig=0x12\u200b34','/membership/?chain=137&lang=ja'],
    ['duplicate','chain=137&ref='+owner+'&recommId='+owner,'/membership/?chain=137&lang=ja'],
    ['zero','chain=677&ref='+ethers.ZeroAddress,'/membership/?chain=677&lang=ja'],
    ['member','mode=member&chain=137','/dashboard/?lang=ja']
  ]){
    await t.test(name,async sub=>{
      const {elements}=await entryFixture(sub,wallet,origin+'/one-touch/?lang=ja&'+query);
      globalThis.fetch=()=>assert.fail('unexpected lookup');
      await import('../site/one-touch/entry.mjs?header='+name);
      const header=elements['account-link'];
      assert.equal(new URL(header.href,origin).href,origin+expected);
      if(name==='legacy'){
        elements.ref.value='';
        elements.ref.oninput();
        assert.equal(header.href,origin+'/membership/?chain=677&lang=ja');
        assert.equal(elements['bot-signup'].href,header.href);
      }
    });
  }
});

test('editing a one-touch invite retires it from history without saving the draft',async t=>{
  const wallet={switchNetwork(){assert.fail('unexpected wallet request');}};
  for(const [name,query,chain] of [
    ['manual','chain=137&ref='+owner,'137'],
    ['default','chain=137&recommId='+owner,'137'],
    ['legacy','recommId='+owner,'677'],
    ['invalid','chain=137&ref='+owner+'%E2%80%8B','137']
  ]){
    await t.test(name,async sub=>{
      const base=origin+'/one-touch/?lang=fr&source=menu&';
      const {elements}=await entryFixture(sub,wallet,base+query+'&sig=0x1234#principal-plan');
      await import('../site/one-touch/entry.mjs?edit='+name);
      const state={from:'menu'};
      history.state=state;
      let writes=0;
      history.replaceState=(saved,_,next)=>{
        assert.equal(saved,state);
        writes++;
        location.href=next.href;
      };
      if(name==='default')elements['default-ref'].onclick();
      else{
        elements.ref.value='초대 招待 ０x\u200B';
        elements.ref.oninput();
      }
      assert.equal(elements.ref.value,name==='default'?polygon.root:'초대 招待 ０x\u200B');
      const expected=base+'chain='+chain+'#principal-plan';
      assert.equal(location.href,expected);
      elements.ref.value=polygon.root;
      elements.ref.oninput();
      assert.equal(writes,1);
      assert.equal(location.href,expected);
      await import('../site/one-touch/entry.mjs?reload='+name);
      assert.equal(elements['account-link'].href,origin+'/membership/?chain='+chain+'&lang=fr');
      elements[chain==='137'?'bot':'pol'].onclick();
      elements[chain==='137'?'pol':'bot'].onclick();
      assert.equal(location.href,expected);
      assert.equal(elements.ref.value,'');
    });
  }
});
