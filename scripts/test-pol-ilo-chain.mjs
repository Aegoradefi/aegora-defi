import test from 'node:test';
import assert from 'node:assert/strict';
import ethers from '../public/evm/ethers.umd.min.js';
import deployment from '../contracts/operator/polygon-ilo-receipt.json' with {type:'json'};
import {polygon} from '../site/one-touch/polygon.mjs';
import {createPolIloChain,polIloAbi,polIloRelease,polIloQuote,polIloExitQuote} from '../site/one-touch/pol-ilo-chain.mjs';

const {sale,agr,usdr,deploymentTx}=deployment,{stable,registry,root}=polygon;
const {ZeroAddress:zero,ZeroHash:empty,toQuantity:hex,id:hash}=ethers;
const operator='0x4697F6d7f01E04D2Ae066C3f8183415cAFe10D0C';
const revenue='0x524b999661CA6b83d39c03c79Cb279aB634f9598';
const owner=ethers.getAddress(ethers.dataSlice(hash('member'),12));
const abi=new ethers.Interface(polIloAbi);
const cap=80000000000n,max=20000000000n,min=100000000n,paid=120000000n;
const principal=108000000n,issued=20000000000n,reserve=12000000n,endsAt=1801785600n;
const allocationHash=ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(
  ['uint256[3]','uint256[3]'],[[60000,60000,80000],[15000,15000,20000]]));
const proof={
  activationTx:'0x93caba9c4db11528c70ba98e8f5a084e01eb40f8861d331887ff1174ca47f4e7',
  activationBlock:'0x5f4a600',
  activationBlockHash:'0xd0dc1246acdba0725444869842fc5531d96692b9b0511cfe88b04de410b20211',
  startsAt:'1798584576'
};
const {activationTx}=proof,memberTx=hash('mock member');
const release={mode:'network-ilo',chainId:137,cap:String(cap),max:String(max),
  sale,agr,usdr,allocationHash,deploymentTx,...proof};
const at=BigInt(proof.activationBlock)+100n,after=at-20n;
const next=contributed=>ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(
  ['uint256','address','address','uint256'],[137,sale,owner,contributed]));
const id=next(0n);
const subscribe={step:'subscribe',id,amount:paid,paid,after};
const approve={...subscribe,step:'approve'},reset={...subscribe,step:'reset',amount:0n};
const withdraw={step:'withdraw',id,amount:1080000n,after,net:1026000n,burn:200000000n};
const event=(address,name,...args)=>({address,...abi.encodeEventLog(abi.getEvent(name),args)});
const address={sale,usdr,agr,registry,stable};
const hashes={...deployment.hashes,
  registry:'0xe50bcdfc687268a61230b0adc7db730a1165b175b093b2c49dd8141bd02778e7',
  stable:'0x7dbf0ee7d6d69b563891ceb7056cf0ff0fa09d21a48e5f812d89981c2ef95944'};
const codes=Object.fromEntries(Object.values(address).map(a=>[a,hash('local code for '+a)]));
// Only substitute the hashes of these exact five mock byte strings.
const e={...ethers,keccak256:data=>{
  const key=Object.keys(address).find(k=>codes[address[k]]===data);
  return key?hashes[key]:ethers.keccak256(data);
}};
function include(block,transactionHash,from,to,data,events){
  const loc={blockNumber:block.number,blockHash:block.hash,transactionIndex:'0x0',transactionHash};
  const logs=events.map((event,i)=>({...event,...loc,logIndex:hex(i),removed:false}));
  return {tx:{...loc,hash:transactionHash,from,to,input:data,chainId:'0x89',value:'0x0'},
    receipt:{...loc,from,to,logs,status:'0x1'}};
}

function fixture(){
  const now=1798660800n,start=BigInt(proof.startsAt);
  const block=(n,stamp,transactions)=>({number:hex(n),timestamp:hex(stamp),hash:hash('block '+n),transactions});
  const head=block(at,now,[]),open=block(at-100n,start,[activationTx]),prior=block(at-10n,now-20n,[memberTx]);
  open.hash=proof.activationBlockHash;
  const opening=include(open,activationTx,operator,sale,hash('activate(bytes32)').slice(0,10)+allocationHash.slice(2),
    [event(sale,'Opened',start,endsAt,cap)]);
  const ledger={receiptVersion:4n,custodyOnly:true,EXTERNAL_BPS:0n,allocationHash,paymentScale:1n,
    operator,revenueVault:revenue,agr,usdr,paymentToken:stable,membershipRegistry:registry,
    HARD_CAP:cap,MAX_PER_ADDRESS:max,MIN_PER_CALL:min,startsAt:start,endsAt,
    subscriptionReady:true,depositsPaused:false,finalized:false,totalRaised:0n,contributed:0n,
    commonReserve:0n,outstandingPrincipal:0n,nextOrderId:id,usedOrder:false,
    positions:[principal,issued,0n,0n,0n,0n],reserveOf:reserve,vaultBalance:principal,orderGrossLimit:0n,
    burnQuote:withdraw.burn};
  const state={
    [sale]:ledger,[registry]:{members:[2n,root],rootReferrer:root},
    [stable]:{decimals:6n,balanceOf:max,allowance:paid},
    [agr]:{decimals:9n,balanceOf:0n,issuer:sale,restricted:true},
    [usdr]:{decimals:6n,balanceOf:0n,issuer:sale,restricted:false}
  };
  const f={now,head,prior,open,opening,ledger,state,codes:{...codes},account:owner,chainId:'0x89',
    calls:[],sims:[],approved:true,cash:0n};
  f.raise=(total,mine)=>{
    Object.assign(ledger,{totalRaised:total,contributed:mine,commonReserve:total/10n,
      outstandingPrincipal:total-total/10n,nextOrderId:next(mine)});
    f.cash=total;
  };
  f.settle=()=>{
    f.raise(cap,paid);
    Object.assign(ledger,{finalized:true,subscriptionReady:false,usedOrder:true,orderGrossLimit:principal/100n});
    state[usdr].balanceOf=principal;
    state[agr].balanceOf=issued;
  };
  f.include=(tx,logs)=>{f.payment=include(prior,memberTx,owner,tx.to,tx.data,logs);};
  const provider={async request({method,params:[first,tag]}){
    f.calls.push(method);
    if(f.beforeRead)await f.beforeRead(method);
    if(method===f.fail)throw Error('reverted');
    switch(method){
    case 'eth_chainId':return f.chainId;
    case 'eth_accounts':return [f.account];
    case 'eth_getBlockByNumber':
      if(first==='finalized')return f.finality?f.finality():head;
      if(f.numbered)f.numbered(first,tag);
      if(Object.hasOwn(f,"blockReply"))return f.blockReply;
      if(first===open.number)return open;
      if(first===prior.number)return prior;
      assert.equal(first,head.number);
      return f.reorg?{...head,hash:hash('other')}:head;
    case 'eth_getTransactionReceipt':return (first===activationTx?opening:f.payment)?.receipt;
    case 'eth_getTransactionByHash':return (first===activationTx?opening:f.payment)?.tx;
    case 'eth_getCode':assert.equal(tag,head.number);return f.codes[first];
    case 'eth_call':{
      assert.equal(tag,head.number);
      const {to,data}=first;
      const {name,args}=abi.parseTransaction({data});
      if(f.failRead===name)throw Error('private detail');
      if(first.from){
        f.sims.push(first);
        f.afterSimulation?.();
        return name==='approve'?abi.encodeFunctionResult(name,[f.approved]):'0x';
      }
      const result=(...values)=>abi.encodeFunctionResult(name,values);
      if(name==='members' && args[0]===root)return result(1n,zero);
      if(name==='quote')return result(args[0]*9n/10n,args[0]*issued/paid+(f.badQuote===args[0]?1n:0n));
      if(name==='balanceOf' && to===stable && args[0]===sale)return result(f.cash);
      if(args.length)assert.equal(args[0],owner);
      if(name==='allowance')assert.equal(args[1],sale);
      if(name==='usedOrder' && args[1]!==id)return result(false);
      if(args.length>=2 && name!=='allowance')assert.equal(args[1],id);
      const value=state[to][name];
      assert.notEqual(value,undefined,name);
      return Array.isArray(value)?result(...value):result(value);
    }
    default:throw Error('Unexpected RPC '+method);
    }
  }};
  f.make=release=>createPolIloChain(e,provider,release,owner,()=>f.now);
  f.api=f.make(release);
  return f;
}

test('Only the finalized Polygon ILO release may select a spender',()=>{
  assert.deepEqual(polIloRelease,release);assert.ok(Object.isFrozen(polIloRelease));
  const f=fixture();
  for(const record of [null,{},...Object.keys(release).map(k=>({...release,[k]:null})),
    {...release,mode:'custody-only'},{...release,chainId:56},{...release,sale:root},
    {...release,activationTx:hash('other')},{...release,activationBlockHash:empty},{...release,activationTx:empty},{...release,activationTx:deploymentTx}]){
    assert.throws(()=>f.make(record),{code:'release'});
  }
  assert.deepEqual(f.calls,[]);
});
test('A limited mobile provider can complete review and a rejected check stops the queue',async()=>{
  const f=fixture();
  let active=0,peak=0;
  f.beforeRead=async()=>{
    peak=Math.max(peak,++active);
    await new Promise(resolve=>setImmediate(resolve));
    active--;
    if(peak>=8)throw Error('provider overloaded');
  };
  assert.equal((await f.api.snapshot()).ready,true);
  assert.ok(peak<=6 && peak>=2);
  const blocked=fixture();
  blocked.fail='eth_getTransactionReceipt';
  await assert.rejects(blocked.api.prepare(subscribe),{code:'network'});
  await new Promise(resolve=>setImmediate(resolve));
  assert.ok(blocked.calls.length<16);
  assert.deepEqual(blocked.sims,[]);
});

test('Whole USDC only, 108 USDR and 20 AGR for 120 USDC, no rounding up AGR',()=>{
  assert.deepEqual(polIloQuote(paid),{paid,usdr:principal,agr:issued,reserve});
  assert.equal(polIloQuote(min).agr,16666666666n);
  assert.equal(polIloQuote(max).reserve,2000000000n);
  for(const amount of [0n,min-1n,paid+1n,max+1000000n,120,'120'])assert.throws(()=>polIloQuote(amount),{code:'amount'});
});
test('Order is bound to chain, vault, holder and cumulative amount; review is read-only',async()=>{
  const f=fixture(),s=await f.api.snapshot();
  assert.equal(f.api.sale,sale);assert.equal(f.api.owner,owner);
  assert.deepEqual([s.ready,s.member,s.nextOrderId,s.cap,s.max,s.min,s.commonReserve],[true,true,id,cap,max,min,0n]);
  const q=await f.api.prepare(subscribe);
  assert.deepEqual([q.usdr,q.agr,q.reserve],[principal,issued,reserve]);
  assert.deepEqual(q.tx,{from:owner,to:sale,value:'0x0',data:abi.encodeFunctionData('subscribe',[id,paid])});
  assert.deepEqual(f.sims,[q.tx]);
  assert.ok(!f.calls.some(x=>/sign|send|requestAccounts/i.test(x)));
  f.raise(paid,paid);
  await assert.rejects(f.api.prepare(subscribe),{code:'order'});
  f.state[stable].allowance=0n;
  await assert.rejects(f.api.prepare(approve),{code:'order'});
  await f.api.prepare({...approve,id:next(paid)});
});
test('Approval must be exact, mismatches reset before approval, revocation survives closure',async()=>{
  const f=fixture(),token=f.state[stable];
  token.allowance=paid+1n;
  for(const plan of [approve,subscribe])await assert.rejects(f.api.prepare(plan),{code:'allowance'});
  const expected=amount=>({from:owner,to:stable,value:'0x0',data:abi.encodeFunctionData('approve',[sale,amount])});
  assert.deepEqual((await f.api.prepare(reset)).tx,expected(0n));
  token.allowance=0n;
  await assert.rejects(f.api.prepare(subscribe),{code:'allowance'});
  assert.deepEqual((await f.api.prepare(approve)).tx,expected(paid));
  f.approved=false;
  await assert.rejects(f.api.prepare(approve),{code:'contract'});
  token.allowance=paid;f.approved=true;
  f.settle();
  await assert.rejects(f.api.prepare(subscribe),{code:'closed'});
  assert.deepEqual((await f.api.prepare({...reset,paid:undefined})).tx,expected(0n));
});
test('All five code pins, allocation, issuer roles, precision and quote must match',async()=>{
  for(const addr of Object.values(address)){
    const f=fixture();
    f.codes[addr]=hash('another deployment');
    await assert.rejects(f.api.snapshot(),{code:'contract'});
  }
  for(const patch of [{receiptVersion:2n},{custodyOnly:false},{EXTERNAL_BPS:7000n},{allocationHash:empty},
    {HARD_CAP:200000000000n},{MAX_PER_ADDRESS:50000000000n},{membershipRegistry:owner},{paymentScale:10n}]){
    const f=fixture();Object.assign(f.ledger,patch);
    await assert.rejects(f.api.snapshot(),{code:'contract'});
  }
  for(const patch of [f=>f.state[agr].issuer=usdr,f=>f.state[usdr].restricted=true,f=>f.state[stable].decimals=18n,
    f=>f.badQuote=paid,f=>f.state[registry].rootReferrer=owner]){
    const f=fixture();patch(f);
    await assert.rejects(f.api.snapshot(),{code:'contract'});
  }
  const f=fixture();f.badQuote=min;f.state[stable].allowance=min;
  await assert.rejects(f.api.prepare({...subscribe,amount:min,paid:min}),{code:'contract'});
});
test('A deployment is not an opening. Require successful operator call, canonical block, event, time and allocation',async()=>{
  for(const patch of [f=>f.opening.tx.from=owner,f=>f.opening.receipt.status='0x0',
    f=>f.opening.tx.input=hash('activate()').slice(0,10),f=>f.opening.tx.value='0x1',
    f=>f.opening.receipt.logs=[],f=>f.opening.receipt.logs[0].removed=true,
    f=>f.open.transactions=[memberTx],f=>f.ledger.startsAt=0n,f=>f.opening.receipt=null]){
    const f=fixture();patch(f);await assert.rejects(f.api.prepare(subscribe));assert.equal(f.sims.length,0);
  }
});
test('Reject stale blocks, wrong account/network, reorgs, pauses, non-members and depleted wallets',async()=>{
  for(const [patch,code] of [
    [f=>f.account=root,'wallet'],[f=>f.chainId='0x38','network'],[f=>f.now+=181n,'stale'],
    [f=>f.reorg=true,'stale'],[f=>f.afterSimulation=()=>f.account=root,'wallet'],
    [f=>f.afterSimulation=()=>f.now+=181n,'stale'],[f=>f.ledger.nextOrderId=hash('random'),'order'],
    [f=>f.state[registry].members=[0n,zero],'member'],[f=>f.state[stable].balanceOf=paid-1n,'balance'],
    [f=>Object.assign(f.ledger,{subscriptionReady:false,depositsPaused:true}),'closed'],
    [f=>f.ledger.subscriptionReady=false,'contract'],
    [f=>{f.head.timestamp=hex(endsAt);f.now=endsAt;f.ledger.subscriptionReady=false;},'closed']
  ]){
    const f=fixture();patch(f);
    await assert.rejects(f.api.prepare(subscribe),{code});
  }
});
test('Enforce remaining capacity, contributed limit, reserve and actual custody balance',async()=>{
  for(const [raised,mine] of [[cap-min,0n],[max-min,max-min]]){
    const f=fixture();f.raise(raised,mine);
    await assert.rejects(f.api.prepare({...subscribe,id:next(mine)}),{code:'amount'});
  }
  const f=fixture();f.raise(cap-min,max-min);
  f.state[stable].allowance=min;
  await f.api.prepare({...subscribe,id:next(max-min),amount:min,paid:min});
  f.cash--;
  await assert.rejects(f.api.snapshot(),{code:'contract'});
  f.cash++;f.ledger.commonReserve--;
  await assert.rejects(f.api.snapshot(),{code:'contract'});
});
test('Order principal excludes reserve. Daily gross limit, fee credit, balances and AGR burn are enforced',async()=>{
  const f=fixture();f.settle();
  const s=await f.api.snapshot(id);
  assert.equal(s.closedReason,'finalized');
  assert.deepEqual(s.position,{id,principal,issued,paid,reserve,redeemed:0n,remaining:principal,vault:principal,
    feeCredit:0n,limit:withdraw.amount,grossLimit:withdraw.amount});
  const plan=await f.api.prepare(withdraw);
  assert.deepEqual(plan,{tx:{from:owner,to:sale,value:'0x0',
    data:abi.encodeFunctionData('withdraw',[id,withdraw.amount,withdraw.net])},
    fee:54000n,net:withdraw.net,gross:withdraw.amount,burn:withdraw.burn});
  await assert.rejects(f.api.prepare({...withdraw,amount:withdraw.amount+1n}),{code:'limit'});
  f.state[usdr].balanceOf--;
  f.state[agr].balanceOf=withdraw.burn-1n;
  await assert.rejects(f.api.prepare(withdraw),{code:'balance'});
  f.state[agr].balanceOf=issued;
  f.state[usdr].balanceOf=withdraw.amount-1n;
  await assert.rejects(f.api.prepare(withdraw),{code:'limit'});
  f.state[usdr].balanceOf=principal;
  f.ledger.burnQuote++;
  await assert.rejects(f.api.prepare(withdraw),{code:'contract'});
  f.ledger.reserveOf--;
  await assert.rejects(f.api.snapshot(id),{code:'contract'});
});
test('Partial withdrawals use cumulative floors for AGR and cumulative ceilings for fees across UTC days',async()=>{
  const f=fixture();f.settle();
  const day=f.now/86400n,redeemed=17n;
  Object.assign(f.ledger,{positions:[principal,issued,redeemed,day,redeemed,1500n],
    vaultBalance:principal-redeemed,orderGrossLimit:withdraw.amount-redeemed,
    outstandingPrincipal:f.ledger.outstandingPrincipal-redeemed});
  const p=(await f.api.snapshot(id)).position;
  assert.equal(p.limit,withdraw.amount-redeemed);
  assert.deepEqual(polIloExitQuote(p,3n),{gross:3n,fee:0n,net:3n,burn:issued*20n/principal-issued*17n/principal});
  assert.equal(polIloExitQuote(p,0n),null);
  assert.equal(polIloExitQuote(p,p.remaining+1n),null);
  f.ledger.positions[3]--;
  await assert.rejects(f.api.snapshot(id),{code:'contract'});
  f.ledger.orderGrossLimit=withdraw.amount;
  assert.equal((await f.api.snapshot(id)).position.limit,withdraw.amount);
});
function paidFixture(){
  const f=fixture();
  f.include({to:sale,data:abi.encodeFunctionData('subscribe',[id,paid])},[
    event(stable,'Transfer',owner,sale,paid),event(stable,'Approval',owner,sale,0n),
    event(usdr,'Transfer',zero,owner,principal),event(agr,'Transfer',zero,owner,issued),
    event(sale,'ILOIssued',owner,id,paid,principal,issued,reserve)
  ]);
  return f;
}
test('Receipt recovery requires matching API intent, sender, contract, chain, calldata and canonical inclusion',async()=>{
  assert.equal(await paidFixture().api.verify(subscribe,memberTx),true);
  for(const patch of [f=>f.payment.tx.from=root,f=>f.payment.tx.chainId='0x38',
    f=>f.payment.tx.value='0x1',f=>f.payment.tx.to=usdr,f=>f.payment.tx.input+='00',
    f=>f.payment.receipt.transactionHash=activationTx,f=>f.payment.tx.transactionIndex='0x1',
    f=>f.prior.transactions=[],f=>f.payment.receipt.blockNumber=hex(after),f=>f.payment.receipt.status='0x2']){
    const f=paidFixture();patch(f);await assert.rejects(f.api.verify(subscribe,memberTx),{code:'mismatch'});
  }
  const f=paidFixture();
  await assert.rejects(f.api.verify({...subscribe,hash:hash('saved')},memberTx),{code:'mismatch'});
  await assert.rejects(f.api.verify({...subscribe,id:next(paid)},memberTx),{code:'mismatch'});
  f.prior.hash=hash('reorg');
  await assert.rejects(f.api.verify(subscribe,memberTx),{code:'stale'});
});
test('Each transfer, issue, reserve, payer, spender, approval depletion and log binding is exact',async()=>{
  for(const change of [logs=>logs[0].data=hex(paid+1n),logs=>logs[1].data=ethers.zeroPadValue('0x01',32),
    logs=>logs[2].topics[2]=ethers.zeroPadValue(root,32),logs=>logs[3].removed=true,
    logs=>logs[4].transactionHash=activationTx,logs=>logs[4].data=event(sale,'ILOIssued',owner,id,paid,principal,issued,0n).data,
    logs=>logs.splice(2,1),logs=>logs.push({...logs[3],logIndex:'0x8'}),
    logs=>logs.push({...logs[0],address:root,logIndex:'0x8'}),logs=>logs[4].logIndex='0x1']){
    const f=paidFixture();change(f.payment.receipt.logs);
    await assert.rejects(f.api.verify(subscribe,memberTx),{code:'mismatch'});
  }
  const f=paidFixture();f.payment.receipt.logs.splice(1,1);
  assert.equal(await f.api.verify(subscribe,memberTx),true);
});
test('Approval and reset verify only native USDC and the intended vault',async()=>{
  for(const intent of [approve,reset]){
    const f=fixture(),amount=intent.amount;
    f.include({to:stable,data:abi.encodeFunctionData('approve',[sale,amount])},[event(stable,'Approval',owner,sale,amount)]);
    assert.equal(await f.api.verify(intent,memberTx),true);
    f.payment.receipt.logs[0].topics[2]=ethers.zeroPadValue(registry,32);
    await assert.rejects(f.api.verify(intent,memberTx),{code:'mismatch'});
  }
});
test('Withdrawals require both burns, net, revenue transfer and matching ILOExited',async()=>{
  const f=fixture();f.settle();
  const {amount,net,burn}=withdraw,fee=amount-net;
  const tx=(await f.api.prepare(withdraw)).tx;
  const logs=[event(usdr,'Transfer',owner,zero,amount),event(agr,'Transfer',owner,zero,burn),
    event(stable,'Transfer',sale,owner,net),event(stable,'Transfer',sale,revenue,fee),
    event(sale,'ILOExited',owner,id,amount,burn,fee,net)];
  f.include(tx,logs);
  assert.equal(await f.api.verify(withdraw,memberTx),true);
  await assert.rejects(f.api.verify({...withdraw,burn:burn+1n},memberTx),{code:'mismatch'});
  for(let i=0;i<logs.length;i++){
    f.include(tx,logs.filter((_,j)=>j!==i));
    await assert.rejects(f.api.verify(withdraw,memberTx),{code:'mismatch'});
  }
});
test('Only confirmed status zero may unlock a retry; RPC failure and pending receipts do not',async()=>{
  const f=paidFixture();
  f.payment.receipt.status='0x0';
  await assert.rejects(f.api.verify(subscribe,memberTx),{code:'mismatch'});
  f.payment.receipt.logs=[];
  await assert.rejects(f.api.verify(subscribe,memberTx),{code:'reverted'});
  f.payment.receipt.blockNumber=hex(at+1n);
  await assert.rejects(f.api.verify(subscribe,memberTx),{code:'pending'});
  f.payment.receipt=null;
  await assert.rejects(f.api.verify(subscribe,memberTx),{code:'pending'});
  f.fail='eth_getTransactionReceipt';
  await assert.rejects(f.api.verify(subscribe,memberTx),{code:'network'});
});

test('snapshot labels failed reads without retaining wallet details or simulating a payment',async()=>{
  const invalid=fixture();
  invalid.head.number=null;
  await assert.rejects(invalid.api.snapshot(),{code:'network',stage:'finalityRead'});
  for(const [method,stage] of Object.entries({eth_accounts:'walletRead',eth_getBlockByNumber:'finalityRead',
    eth_getTransactionReceipt:'proofRead',eth_getCode:'codeRead',members:'registryRead',balanceOf:'balanceRead',
    allowance:'allowanceRead',subscriptionReady:'vaultRead'})){
    const f=fixture();
    if(method.startsWith('eth_'))f.fail=method;else f.failRead=method;
    await assert.rejects(f.api.snapshot(),{message:'network',code:'network',stage});
    assert.deepEqual(f.sims,[]);
  }
});

test('display can cross-check a finalized height without extending fallback to transaction preparation',async()=>{
  for(const missing of [()=>null,()=>{throw Object.assign(Error(),{code:-32602});}]){
    const f=fixture();f.finality=missing;
    let reads=0;
    const s=await f.api.snapshot(undefined,async()=>{reads++;return f.head;});
    assert.equal(s.ready,true);assert.equal(reads,1);assert.deepEqual(f.sims,[]);
    await assert.rejects(f.api.prepare(subscribe),{code:'network'});
    await assert.rejects(f.api.verify(subscribe,memberTx),{code:'network'});
    assert.deepEqual(f.sims,[]);
  }
});
test('reject disagreement, invalid evidence, account changes and refusals',async()=>{
  for(const change of ['hash','timestamp','account','chain','stale','offline','denied','normal','malformed']){
    const f=fixture();let reads=0;
    f.finality=()=>{
      if(change==='denied')throw Object.assign(Error(),{code:4001});
      if(change==='malformed')return {};
      return change==='normal'?f.head:null;
    };
    const task=f.api.snapshot(undefined,async()=>{
      reads++;
      const proof={...f.head};
      if(change==='offline')throw Error();
      if(change==='hash')proof.hash=hash('other');
      if(change==='timestamp')proof.timestamp=hex(f.now-1n);
      if(change==='stale')proof.timestamp=hex(f.now-181n);
      if(change==='account')f.account=root;
      if(change==='chain')f.chainId='0x38';
      return proof;
    });
    if(change==='normal')assert.ok((await task).ready);
    else if(change==='hash'||change==='timestamp')await assert.rejects(task,{code:'finalityMismatch'});
    else await assert.rejects(task);
    assert.equal(reads,['normal','denied','malformed'].includes(change)?0:1);
    assert.deepEqual(f.sims,[]);
  }
});

test('resolved unsupported tags recover for display only and never become finality evidence',async()=>{
  for(const value of ['','0x',{jsonrpc:'2.0',id:1,result:null},{jsonrpc:'2.0',id:1,error:{code:-32602}}]){
    const f=fixture();f.finality=()=>value;
    let reads=0;
    assert.equal((await f.api.snapshot(undefined,async()=>{reads++;return f.head;})).ready,true);
    assert.equal(reads,1);
    await assert.rejects(f.api.snapshot(),{stage:'finalityRead'});
    assert.deepEqual(f.sims,[]);
  }
  for(const value of [{jsonrpc:'2.0',error:{code:4001}},{jsonrpc:'2.0',result:null,error:{code:-32602}},
    {jsonrpc:'2.0',number:'0x1',error:{code:-32602}}]){
    const f=fixture();f.finality=()=>value;
    let called=false;
    await assert.rejects(f.api.snapshot(undefined,()=>{called=true;return f.head;}));
    assert.equal(called,false);
  }
});

test('numbered wallet reads distinguish finality, activation and closing failures without leaking provider text',async()=>{
  for(const phase of ['F3-F','F3-A','F3-R']){
    const f=fixture();
    if(phase==='F3-F')f.finality=()=>null;
    f.numbered=(number,full)=>{
      if(full!==false)throw Error('bad flag');
      if((number===f.open.number)===(phase==='F3-A')){
        throw Object.assign(Error('private detail'),{code:phase==='F3-A'?123456:'-32602'});
      }
    };
    await assert.rejects(f.api.snapshot(undefined,async()=>f.head),err=>{
      assert.equal(err.stage,'blockRead');assert.equal(err.phase,phase);
      assert.equal(err.rpcCode,phase==='F3-A'?undefined:-32602);
      assert.equal(err.outcome,'rejected');assert.ok(Number.isInteger(err.elapsedMs));
      assert.doesNotMatch(JSON.stringify(err),/private|123456/);
      return true;
    });
    assert.deepEqual(f.sims,[]);
    f.numbered=null;
    assert.equal((await f.api.snapshot(undefined,async()=>f.head)).ready,true);
  }
});
test('numbered requests use lowercase hex quantities with false even for uppercase evidence',async()=>{
  const f=fixture(),seen=[];
  f.finality=()=>null;f.numbered=(number,full)=>seen.push([number,full]);
  await f.api.snapshot(undefined,async()=>({...f.head,number:f.head.number.toUpperCase()}));
  assert.deepEqual(seen,[[f.head.number,false],[f.open.number,false],[f.head.number,false]]);
});
test('null and RPC error replies cannot stand in for the agreed block',async()=>{
  for(const blockReply of [null,{error:{code:-32005,message:'private'}}]){
    const f=fixture();f.finality=()=>null;f.blockReply=blockReply;
    await assert.rejects(f.api.snapshot(undefined,async()=>f.head),{
      code:'network',stage:'blockRead',phase:'F3-F',outcome:blockReply?'error':'empty',rpcCode:blockReply?.error.code
    });
    assert.deepEqual(f.sims,[]);
  }
});
