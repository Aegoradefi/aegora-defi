const test=require('node:test');
const assert=require('node:assert/strict');
const {ethers}=require('ethers');
const ganache=require('ganache');
const {compile,ags:entries}=require('../operator/compile.cjs');
const release=require('../../closed-beta/operator/ags-artifacts.json');
const fixtures=require('../../public/evm/bot-artifacts.json');
const U=n=>ethers.parseUnits(String(n),6), G=n=>ethers.parseUnits(String(n),9);
const stable='0xaBabc7Ddc03e501d190C676BF3d92ef0e6e87a3C';
const start=Date.parse('2026-12-05T00:00:00Z')/1000;
const day=86400;
const send=async tx=>(await tx).wait();
const sharesABI=[
 'function symbol() view returns(string)','function unitsOf(address) view returns(uint256)',
 'function shareWad(address) view returns(uint256)','function ownedAt(address,uint256) view returns(uint256)',
 'function balanceOf(address,uint256) view returns(uint256)','function safeTransferFrom(address,address,uint256,uint256,bytes)',
 'function list(uint256,uint256,uint256,uint256)','function offers(address,uint256) view returns(uint256 units,uint256 price,uint256 expiry,uint256 nonce)',
 'function buy(address,uint256,uint256,uint256)','function cancel(uint256)','function locks(address) view returns(uint256 units,uint256 until)'
];
test('independent AGS projects on BOT',async t=>{
  assert.deepEqual(compile(entries),release);
  const rpc=ganache.provider({chain:{chainId:677,hardfork:'shanghai',time:new Date('2026-12-01T00:00:00Z')},
    miner:{timestampIncrement:0},wallet:{deterministic:true},logging:{quiet:true}});
  const provider=new ethers.BrowserProvider(rpc,undefined,{cacheTimeout:-1,pollingInterval:15});
  t.after(async()=>{provider.destroy();await rpc.disconnect();});
  const [a,b,c,d,e]=await Promise.all([0,1,2,3,4].map(i=>provider.getSigner(i)));
  await rpc.request({method:'evm_setAccountCode',params:[stable,fixtures.SettlementTestToken.runtime]});
  const usdt=new ethers.Contract(stable,fixtures.SettlementTestToken.abi,a);
  await send(usdt.setDecimals(6));
  const deploy=async(name,...args)=>{const v=release[name];
    return (await new ethers.ContractFactory(v.abi,v.bytecode,a).deploy(...args)).waitForDeployment();};
  const impl=await deploy('AgsProject'),hub=await deploy('AgsHub',impl.target);
  const agr=new ethers.Contract(await hub.agr(),fixtures.AGR.abi,a);
  const join=(s,ref=ethers.ZeroAddress)=>send(hub.connect(s).join(ref));
  await join(a);await join(b,a.address);await join(c,b.address);await join(d);
  const project=async s=>new ethers.Contract(await hub.projectOf(s.address),release.AgsProject.abi,s);
  const p=await project(a),q=await project(d);
  const token=new ethers.Contract(await p.ags(),sharesABI,a);
  const leap=async seconds=>{await rpc.request({method:'evm_setTime',params:[seconds*1000]});await rpc.request({method:'evm_mine',params:[]});};
  const deposit=async(s,n)=>send(p.connect(s).subscribe(U(n),await p.stage(),await p.orders(s.address)));
  for(const s of [a,b,c,d,e]){
    await send(usdt.mint(s.address,U(500000)));
    for(const spender of [p.target,q.target,hub.target,token.target])await send(usdt.connect(s).approve(spender,U(500000)));
  }
  await leap(start);
  const isolated=(name,fn)=>t.test(name,async()=>{
    const snapshot=await rpc.request({method:'evm_snapshot',params:[]});
    try{await fn();}finally{await rpc.request({method:'evm_revert',params:[snapshot]});}
  });
  await isolated('immutable roots, two referral levels, pull payments and exact reserve reconciliation',async()=>{
    assert.notEqual(p.target,q.target);assert.notEqual(await p.ags(),await q.ags());
    assert.equal(await p.agr(),await q.agr());assert.equal(await p.founder(),a.address);
    assert.equal(await hub.referrerOf(a.address),ethers.ZeroAddress);
    await assert.rejects(hub.connect(e).join.staticCall(e.address));
    await assert.rejects(hub.connect(b).join.staticCall(d.address));
    await assert.rejects(hub.connect(d).issueAGR.staticCall(d.address,G(1)));
    await assert.rejects(p.connect(d).subscribe.staticCall(U(100),1,0));
    await deposit(a,1000);await deposit(b,1000);await deposit(c,1000);
    assert.equal(await p.referrals(a.address),U(50));assert.equal(await p.referrals(b.address),U(30));
    assert.equal((await p.series(1)).backing,U(1000));assert.equal((await p.series(2)).backing,U(970));
    assert.equal((await p.series(3)).backing,U(950));
    assert.equal(await p.collateral(),U(2920));assert.equal(await p.referralLiability(),U(80));
    const before=await usdt.balanceOf(b.address);await send(p.connect(b).collectReferral());
    assert.equal(await usdt.balanceOf(b.address),before+U(30));
    await assert.rejects(p.connect(b).collectReferral.staticCall());
    assert.equal(await usdt.balanceOf(p.target),await p.collateral()+await p.referralLiability());
    await join(e,c.address);await deposit(e,1000);
    assert.equal(await p.referrals(a.address),U(50));assert.equal(await p.referrals(c.address),U(30));
    assert.equal(await q.totalILO(),0n);assert.equal(await q.referralLiability(),0n);
  });
  await isolated('P2P floor, unrestricted upside, listing invalidation, transferable maturity and final collateral dust',async()=>{
    await deposit(c,120);assert.equal(await token.symbol(),'AGS');
    const id=1,units=G(100),floor=U(114);
    assert.equal(await p.minimumPrice(id,units),floor);
    await assert.rejects(token.connect(c).list.staticCall(id,units,floor-1n,start+day));
    await send(token.connect(c).list(id,G(50),U(5000),start+day));
    const offer=await token.offers(c.address,id);
    await assert.rejects(token.connect(e).buy.staticCall(c.address,id,offer.nonce,U(4999)));
    const before=await usdt.balanceOf(c.address);
    await send(token.connect(e).buy(c.address,id,offer.nonce,U(5000)));
    assert.equal(await usdt.balanceOf(c.address),before+U(5000));
    assert.equal(await token.ownedAt(e.address,0),1n);
    assert.equal(await token.shareWad(e.address),5n*10n**17n);
    await assert.rejects(token.connect(e).buy.staticCall(c.address,id,offer.nonce,U(5000)));
    await send(token.connect(c).list(id,G(20),U(24),start+day));const old=await token.offers(c.address,id);
    await send(token.connect(c).safeTransferFrom(c.address,b.address,id,G(1),'0x'));
    await assert.rejects(token.connect(e).buy.staticCall(c.address,id,old.nonce,U(24)));
    const unlock=Number((await p.series(id)).unlockAt);await leap(unlock-1);
    await assert.rejects(p.connect(e).claimILO.staticCall(id,G(50)));
    await leap(unlock);await send(p.connect(e).claimILO(id,1n));
    await send(p.connect(e).claimILO(id,G(50)-1n));await send(p.connect(c).claimILO(id,G(49)));await send(p.connect(b).claimILO(id,G(1)));
    assert.equal(await agr.balanceOf(e.address),G(50));assert.equal(await p.collateral(),0n);
    assert.equal(await usdt.balanceOf(await p.treasury()),floor);
    assert.equal(await p.referralLiability(),U(6));assert.equal(await usdt.balanceOf(p.target),U(6));
    await assert.rejects(p.connect(e).claimILO.staticCall(id,1));
  });
  await isolated('project ownership, bilateral linking and benefits follow current AGS balances',async()=>{
    await deposit(a,120);await send(q.subscribe(U(120),1,0));
    assert.equal(await token.shareWad(a.address),10n**18n);
    await assert.rejects(hub.connect(b).setLink.staticCall(q.target,true));
    await send(hub.setLink(q.target,true));assert.equal(await hub.linkedShare(p.target,q.target,a.address),0n);
    await send(hub.connect(d).setLink(p.target,true));
    assert.equal(await hub.linkedShare(p.target,q.target,a.address),10n**18n);
    await send(token.safeTransferFrom(a.address,e.address,1,G(75),'0x'));
    assert.equal(await hub.linkedShare(p.target,q.target,a.address),25n*10n**16n);
    assert.equal(await hub.linkedShare(p.target,q.target,e.address),75n*10n**16n);
    assert.equal(await p.founder(),a.address);
    await send(hub.connect(d).setLink(p.target,false));assert.equal(await hub.linkedShare(p.target,q.target,e.address),0n);
  });
  await isolated('0%, 25%, 50% and 100% holdings, 34% cap, funded terms and transfer locks',async()=>{
    await deposit(a,120000);assert.equal(await p.stakingOpen(),true);assert.equal(await q.stakingOpen(),false);
    const gross=G(10000);await leap(start+day);
    const max=await p.stakeQuote(a.address,gross,true);assert.equal(max.baseBps,3200n);assert.equal(max.bonus,G(200));
    assert.equal((await p.stakeQuote(e.address,gross,true)).bonus,0n);
    await send(token.safeTransferFrom(a.address,b.address,1,G(25000),'0x'));
    assert.equal((await p.stakeQuote(b.address,gross,true)).bonus,G(50));
    await send(token.safeTransferFrom(a.address,b.address,1,G(25000),'0x'));
    assert.equal((await p.stakeQuote(b.address,gross,true)).bonus,G(100));
    await assert.rejects(p.connect(b).stake.staticCall(U(120000),true,true,0,0));
    await send(hub.depositDirect(ethers.id('external revenue'),U(60000)));
    await send(agr.approve(p.target,G(5000)));await send(p.fundRewards(G(5000)));
    assert.equal(await q.freeRewards(),0n);
    await send(p.connect(b).stake(U(120000),true,true,G(3300),0));
    const lock=await token.locks(b.address);assert.equal(lock.units,G(50000));
    await assert.rejects(token.connect(b).safeTransferFrom.staticCall(b.address,c.address,1,1,'0x'));
    await send(token.safeTransferFrom(a.address,b.address,1,G(1),'0x'));
    await send(token.connect(b).safeTransferFrom(b.address,e.address,1,G(1),'0x'));
    assert.equal(await p.reservedRewards(),G(3300));assert.equal(await p.freeRewards(),G(1700));
    await leap(Number(lock.until));await send(p.connect(b).withdraw(0));
    assert.equal(await agr.balanceOf(b.address),G(12800));
    await send(token.connect(b).safeTransferFrom(b.address,e.address,1,G(50000),'0x'));
    assert.equal(await token.unitsOf(b.address),0n);
    await send(agr.connect(b).approve(p.target,G(100)));
    await send(p.connect(b).stake(G(100),false,false,0,1));
    assert.equal((await token.locks(b.address)).until,lock.until);
  });
  await isolated('participant screen joins by referral, approves, subscribes and lists an AGS series',async()=>{
    globalThis.ethers=ethers;
    const nodes=new Map(), handlers={};
    class Element {
      constructor(){this.value='';this.children=[];this.textContent='';this.checked=false;this.disabled=false;}
      get selectedOptions(){return [{textContent:this.value}];}
      replaceChildren(...children){this.children=children;}
      append(...children){this.children.push(...children);}
    }
    const el=id=>{if(!nodes.has(id))nodes.set(id,new Element());return nodes.get(id);};
    globalThis.document={getElementById:el,createElement:()=>new Element()};
    globalThis.location=new URL('https://example.test/ko/ilo/?project='+p.target+'&recommId='+b.address);
    globalThis.history={replaceState(){}};
    globalThis.window={addEventListener:(name,fn)=>{handlers[name]=fn;},AegoraAccount:{provider:rpc,address:e.address,chainId:677n}};
    globalThis.AegoraChains={bot:{id:677n,assets:[{address:stable}],explorer:'https://example.test'}};
    const original=globalThis.fetch;
    globalThis.fetch=async()=>({json:async()=>({edition:3,hub:hub.target})});
    async function until(fn){
      for(let i=0;i<400;i++){if(fn())return;await new Promise(r=>setTimeout(r,20));}
      assert.fail('UI timeout '+el('status').textContent+' / '+el('action').textContent);
    }
    try {
      await send(usdt.connect(e).approve(p.target,0));
      await import('../../closed-beta/ags.mjs');
      await until(()=>el('join').textContent==='프로젝트 가입' && !el('join').disabled);
      await el('join').onclick();
      assert.equal(await hub.referrerOf(e.address),b.address);
      const share=new URL(el('shareProject').href);
      assert.equal(share.pathname,'/ko/core/');
      assert.equal(share.searchParams.get('ref'),e.address);
      assert.equal(share.searchParams.get('project'),p.target);
      assert.equal(share.searchParams.has('recommId'),false);
      assert.equal(el('community-box').hidden,false);
      el('amount').value='120';el('amount').oninput();
      await until(()=>el('action').textContent==='입력 금액 승인'&&!el('action').disabled);
      await el('action').onclick();await until(()=>el('action').textContent==='ilo'&&!el('action').disabled);
      await el('action').onclick();assert.equal(await token.unitsOf(e.address),G(100));
      assert.equal(await p.referrals(b.address),U('3.6'));
      el('mode').value='list';el('series').value='1';el('amount').value='10';el('price').value='24';el('mode').onchange();
      await until(()=>el('action').textContent==='list'&&!el('action').disabled);
      await el('action').onclick();const offer=await token.offers(e.address,1);
      assert.equal(offer.price,U(24));
      const item=el('list').children[0];assert.match(item.children[0].href,/seller=/);
      const {registry,openProject}=await import('../../closed-beta/ags-api.mjs');
      const r=await registry(provider,hub.target,globalThis.AegoraChains.bot);
      await assert.rejects(openProject(r,impl.target));
    } finally {
      handlers.pagehide?.();globalThis.fetch=original;
      for(const key of ['document','window','location','history','AegoraChains'])delete globalThis[key];
    }
  });
  await isolated('independent calendar, leap-day receipt and final-stage votes',async()=>{
    const late=Date.parse('2028-02-29T14:35:00Z')/1000;await leap(late);
    await join(e);const lateProject=await project(e);
    assert.equal(await lateProject.start(),BigInt(late));assert.equal(await lateProject.stage(),1n);
    assert.equal(await p.stage(),3n);assert.equal(await lateProject.stakingOpen(),false);
    await send(usdt.connect(e).approve(lateProject.target,U(5000)));
    await send(lateProject.subscribe(U(120),1,0));
    assert.equal((await lateProject.series(1)).unlockAt,BigInt(Date.parse('2033-02-28T14:35:00Z')/1000));
    await leap(Number(await lateProject.stageBoundary(2))-1);assert.equal(await lateProject.stakingOpen(),false);
    await leap(Number(await lateProject.stageBoundary(2)));assert.equal(await lateProject.stakingOpen(),true);
    for(let i=2;i<10;i++){await leap(Number(await lateProject.stageBoundary(i)));assert.equal(await lateProject.stage(),BigInt(i+1));}
    await send(lateProject.subscribe(U(120),10,1));assert.equal((await lateProject.series(2)).units,G(10));
    const nft=new ethers.Contract(await lateProject.voting(),['function balanceOf(address) view returns(uint256)','function getVotes(address) view returns(uint256)'],provider);
    assert.equal(await nft.balanceOf(e.address),1n);assert.equal(await nft.getVotes(e.address),U(360));
    await leap(Number(await lateProject.stageBoundary(10)));await assert.rejects(lateProject.subscribe.staticCall(U(120),10,2));
  });
});
