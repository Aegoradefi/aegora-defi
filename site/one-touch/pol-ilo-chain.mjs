// Polygon NetworkCustodyILO (receipt v4). This adapter only reads, simulates
// and verifies. No wallet request to sign or broadcast is made here.
import {polygon} from './polygon.mjs';

// Keep the web gate independent of deployment and the V1/V2 release switches.
const record=Object.freeze({
  mode:'network-ilo',chainId:137,cap:'80000000000',max:'20000000000',
  sale:'0x16F831A1195469a26efe49bAd0A3Fb1f5F623Cf1',
  usdr:'0x2B432706A756eA5fEF48d57FCA4a168Fd048bF31',
  agr:'0xF6Ae52fE57bD6628f18b7B666b52dA10e7987e95',
  deploymentTx:'0xe2725ba95fdd9629f4453d8602791464d71694f92f301f49218b8330b4b008ee',
  allocationHash:'0xe7db9bd5e0c85b203374f298921298f130ad440a6cdd39d016264f49a101a11d'
});
// PublicNode and Tenderly agreed on the canonical Opened event. Recheck it
// against this exact block and the current finalized state on every review.
export const polIloRelease=Object.freeze({...record,
  activationTx:'0x93caba9c4db11528c70ba98e8f5a084e01eb40f8861d331887ff1174ca47f4e7',
  activationBlock:'0x5f4a600',
  activationBlockHash:'0xd0dc1246acdba0725444869842fc5531d96692b9b0511cfe88b04de410b20211',
  startsAt:'1798584576'
});
const hashes=Object.freeze({
  sale:'0x653bd2f41caac6413f88a72c28fd7ccee34e6d71d6e6f05abfdfec70e5937d77',
  usdr:'0x5dd118e31b7fcf011abc81bd626862a9a69ae99e6b82e9f53c149c22e380c029',
  agr:'0xc1d08268dc4e6c04dda6b970149dab9d0fbd7bae61bbc3dcead50aedc4a57b4d',
  registry:'0xe50bcdfc687268a61230b0adc7db730a1165b175b093b2c49dd8141bd02778e7',
  stable:'0x7dbf0ee7d6d69b563891ceb7056cf0ff0fa09d21a48e5f812d89981c2ef95944'
});
const {sale,usdr,agr,allocationHash}=record;
const {stable,registry,root}=polygon;
const contracts={sale,usdr,agr,stable,registry};
const deploymentBlock=0x5f4a0cbn;
const operator='0x4697F6d7f01E04D2Ae066C3f8183415cAFe10D0C';
const revenue='0x524b999661CA6b83d39c03c79Cb279aB634f9598';
const unit=1000000n,min=100n*unit,max=BigInt(record.max),cap=BigInt(record.cap),endsAt=1801785600n;

export const polIloAbi=Object.freeze([
  ...['receiptVersion','MAX_PER_ADDRESS','MIN_PER_CALL','HARD_CAP','EXTERNAL_BPS','paymentScale','startsAt',
    'endsAt','totalRaised','commonReserve','outstandingPrincipal'].map(k=>'function '+k+'() view returns(uint256)'),
  ...['rootReferrer','membershipRegistry','operator','revenueVault','paymentToken','usdr','agr',
    'issuer'].map(k=>'function '+k+'() view returns(address)'),
  ...['subscriptionReady','depositsPaused','finalized','restricted',
    'custodyOnly'].map(k=>'function '+k+'() view returns(bool)'),
  'function decimals() view returns(uint8)',
  'function allocationHash() view returns(bytes32)',
  'function quote(uint256) view returns(uint256,uint256)',
  'function members(address) view returns(uint256,address)',
  'function balanceOf(address) view returns(uint256)',
  'function allowance(address,address) view returns(uint256)',
  'function contributed(address) view returns(uint256)',
  'function nextOrderId(address) view returns(bytes32)',
  'function usedOrder(address,bytes32) view returns(bool)',
  'function positions(address,bytes32) view returns(uint256,uint256,uint256,uint256,uint256,uint256)',
  'function reserveOf(address,bytes32) view returns(uint256)',
  'function vaultBalance(address,bytes32) view returns(uint256)',
  'function orderGrossLimit(address,bytes32) view returns(uint256)',
  'function burnQuote(address,bytes32,uint256) view returns(uint256)',
  'function approve(address,uint256) returns(bool)',
  'function subscribe(bytes32,uint256)',
  'function withdraw(bytes32,uint256,uint256)',
  'event Approval(address indexed owner,address indexed spender,uint256 value)',
  'event Transfer(address indexed from,address indexed to,uint256 value)',
  'event Opened(uint256 start,uint256 end,uint256 cap)',
  'event ILOIssued(address indexed holder,bytes32 indexed id,uint256 paid,uint256 usdrOut,uint256 agrOut,uint256 reserve)',
  'event ILOExited(address indexed holder,bytes32 indexed id,uint256 gross,uint256 burned,uint256 fee,uint256 net)'
]);
function check(ok,code='contract'){
  if(!ok)throw Object.assign(Error(code),{code});
}
const same=(a,b)=>typeof a==='string' && typeof b==='string' && a.toLowerCase()===b.toLowerCase();
function quantity(v,code='network'){
  check(typeof v==='string' && /^0x(0|[1-9a-f][0-9a-f]*)$/i.test(v),code);
  return BigInt(v);
}
function rpcCode(value){
  return [-32700,-32600,-32601,-32602,-32603,-32000,-32001,-32002,-32004,-32005,4001,4100,4200,4900,4901]
    .find(code=>value===code || value===String(code));
}
export function blockReadLabel({phase,outcome,rpcCode:code,elapsedMs}){
  if(!['F3-F','F3-A','F3-R'].includes(phase) || !Number.isInteger(elapsedMs) || elapsedMs<0 || elapsedMs>120000)return '';
  const result=outcome==='rejected'?'요청 거절':outcome==='empty'?'응답값 없음':outcome==='error'?'오류 응답':'';
  return result?'['+[phase,result,rpcCode(code),elapsedMs+'ms'].filter(Boolean).join(' · ')+'] ':'';
}
export function polIloQuote(paid){
  check(typeof paid==='bigint' && paid>=min && paid<=max && paid%unit===0n,'amount');
  const reserve=paid/10n;
  return {paid,usdr:paid-reserve,agr:paid*20000000000n/120000000n,reserve};
}

// Match burnQuote's difference of two floors and PrincipalExitFee.quote's
// cumulative rounding. Neither is equivalent to rounding each exit alone.
export function polIloExitQuote({principal,issued,redeemed,remaining,feeCredit},gross){
  if(typeof gross!=='bigint' || gross<=0n || gross>remaining || principal<=0n ||
     remaining!==principal-redeemed || feeCredit<0n || feeCredit>=10000n)return null;
  const fee=(gross*500n+9999n-feeCredit)/10000n;
  const burn=issued*(redeemed+gross)/principal-issued*redeemed/principal;
  return gross<=fee?null:{gross,fee,net:gross-fee,burn};
}

export function createPolIloChain(e,provider,release,account,clock=()=>Math.floor(Date.now()/1000)){
  const validId=x=>e.isHexString(x,32) && x!==e.ZeroHash;
  check(release && Object.entries(polIloRelease).every(([key,value])=>release[key]===value) &&
    validId(release.activationTx) && !same(release.activationTx,record.deploymentTx),'release');
  const activationTx=release.activationTx;
  check(e.isAddress(account) && account!==e.ZeroAddress,'wallet');
  const owner=e.getAddress(account),abi=new e.Interface(polIloAbi);
  async function rpc(method,...params){
    try{return await provider.request({method,params});}
    catch(cause){
      // Never return provider text or request data.
      let stage='vaultRead';
      if(method==='eth_accounts' || method==='eth_chainId')stage='walletRead';
      else if(method==='eth_getBlockByNumber')stage=params[0]==='finalized'?'finalityRead':'blockRead';
      else if(method==='eth_getTransactionReceipt' || method==='eth_getTransactionByHash')stage='proofRead';
      else if(method==='eth_getCode')stage='codeRead';
      else if(method==='eth_call'){
        const name=abi.getFunction(params[0].data.slice(0,10))?.name;
        if(name==='members')stage='registryRead';
        if(name==='balanceOf')stage='balanceRead';
        if(name==='allowance')stage='allowanceRead';
      }
      const recoverable=stage==='finalityRead' && ![4001,4100,4900,4901].includes(Number(cause?.code));
      const error=Object.assign(Error('network'),{code:'network',stage,recoverable});
      if(stage==='blockRead')error.rpcCode=rpcCode(cause?.code);
      throw error;
    }
  }
  async function wallet(){
    const [chain,accounts]=await Promise.all([rpc('eth_chainId'),rpc('eth_accounts')]);
    let id;
    try{id=quantity(chain);}catch(err){throw Object.assign(err,{stage:'walletRead'});}
    if(id!==137n)throw Object.assign(Error('network'),{code:'network',stage:'wrongChain'});
    check(Array.isArray(accounts) && same(accounts[0],owner),'wallet');
  }
  function fresh(block){
    const stamp=quantity(block.timestamp),now=BigInt(clock());
    check(stamp>=now-180n && stamp<=now+30n,'stale');
  }
  function validateHead(block){
    try{
      check(quantity(block?.number)>deploymentBlock && validId(block.hash),'network');
      fresh(block);
    }catch(err){
      if(err.code==='network')err.stage='finalityRead';
      throw err;
    }
    return block;
  }
  async function finalizedBlock(displayFallback){
    await wallet();
    try{
      const block=await rpc('eth_getBlockByNumber','finalized',false);
      // Some bridges resolve an unsupported tag as an empty result or JSON-RPC
      // error. Never accept that response as a block or ignore conflicting fields.
      if(!displayFallback)return validateHead(block);
      const envelope=block?.jsonrpc==='2.0' && !Array.isArray(block) &&
        Object.keys(block).every(k=>['jsonrpc','id','error','result'].includes(k));
      const missing=block==null || block==='' || block==='0x' ||
        (envelope && block.result===null && !Object.hasOwn(block,'error')) ||
        (envelope && !Object.hasOwn(block,'result') && [-32601,-32602,4200].includes(block.error?.code));
      if(!missing)return validateHead(block);
    }catch(err){
      if(!displayFallback || !err.recoverable)throw err;
    }
    let agreed;
    try{agreed=validateHead(await displayFallback());}
    catch(err){
      const stage=['sessionRead','finalityAccess','finalityServer','finalityTimeout','finalityTransport'].includes(err?.stage)
        ?err.stage:'finalityEvidence';
      throw Object.assign(Error('network'),{code:'network',stage});
    }
    await wallet();
    const local=await canonical(agreed.number,agreed.hash,'F3-F','finalityMismatch');
    check(local.timestamp===agreed.timestamp,'finalityMismatch');
    return validateHead(local);
  }
  async function canonical(number,hash,phase,mismatchCode='stale'){
    const tag='0x'+quantity(number).toString(16),start=Date.now();
    const failure=(outcome,code)=>Object.assign(Error('network'),{
      code:'network',stage:'blockRead',phase,outcome,rpcCode:rpcCode(code),elapsedMs:Math.max(0,Date.now()-start)
    });
    let block;
    try{block=await rpc('eth_getBlockByNumber',tag,false);}
    catch(err){throw failure('rejected',err.rpcCode);}
    if(block==null || block==='' || block==='0x')throw failure('empty');
    if(Object.hasOwn(block,'error'))throw failure('error',block.error?.code);
    check(same(block?.number,number) && same(block.hash,hash),mismatchCode);
    return block;
  }
  async function recheck(block){
    await canonical(block.number,block.hash,'F3-R');
    await wallet();
    fresh(block);
  }
  async function read(at,to,name,...args){
    const raw=await rpc('eth_call',{to,data:abi.encodeFunctionData(name,args)},at);
    try{
      const result=abi.decodeFunctionResult(name,raw);
      check(same(raw,abi.encodeFunctionResult(name,result)));
      return result.length===1?result[0]:result;
    }catch{check(false);}
  }
  async function quoteAt(at,paid){
    const q=polIloQuote(paid);
    const [cash,units]=await read(at,sale,'quote',paid);
    check(cash===q.usdr && units===q.agr);
    return q;
  }
  // Limit parallel wallet requests. Each receipt check may briefly use two
  // RPCs (transaction + canonical block). No signatures or automatic retries.
  async function checkedReads(jobs){
    const results=[],until=Date.now()+90000;
    let next=0,stopped=false;
    async function worker(){
      try{
        while(!stopped && next<jobs.length){
          if(Date.now()>=until)throw Object.assign(Error('network'),{code:'network',stage:'queueTimeout'});
          const index=next++;
          results[index]=await jobs[index]();
        }
      }catch(error){stopped=true;throw error;}
    }
    await Promise.all(Array.from({length:4},worker));
    return results;
  }
  function identityReads(at){
    const expected=[
      [sale,'receiptVersion',4n],[sale,'custodyOnly',true],[sale,'EXTERNAL_BPS',0n],
      [sale,'allocationHash',allocationHash],[sale,'paymentScale',1n],[sale,'paymentToken',stable],
      [sale,'membershipRegistry',registry],[sale,'operator',operator],[sale,'revenueVault',revenue],
      [sale,'usdr',usdr],[sale,'agr',agr],[sale,'HARD_CAP',cap],[sale,'MIN_PER_CALL',min],
      [sale,'MAX_PER_ADDRESS',max],[sale,'endsAt',endsAt],[registry,'rootReferrer',root],
      [stable,'decimals',6n],[usdr,'issuer',sale],[usdr,'decimals',6n],[usdr,'restricted',false],
      [agr,'issuer',sale],[agr,'decimals',9n],[agr,'restricted',true]
    ];
    return [
      async()=>{
        const [level,parent]=await read(at,registry,'members',root);
        check(level===1n && parent===e.ZeroAddress);
      },
      ()=>quoteAt(at,120n*unit),
      ...Object.entries(contracts).map(([key,address])=>async()=>{
        const code=await rpc('eth_getCode',address,at);
        check(e.isHexString(code,true) && code!=='0x' && same(e.keccak256(code),hashes[key]));
      }),
      ...expected.map(([to,name,value])=>async()=>check(await read(at,to,name)===value))
    ];
  }

  const event=(address,name,...args)=>({address,...abi.encodeEventLog(abi.getEvent(name),args)});
  function matchLogs(receipt,expected,allowSpend=false){
    check(Array.isArray(receipt.logs),'mismatch');
    const matches=(log,x)=>same(x.address,log.address) && same(x.data,log.data) &&
      x.topics.length===log.topics?.length && x.topics.every((t,j)=>same(t,log.topics[j]));
    const seen=new Set();
    for(const log of receipt.logs){
      const index=quantity(log.logIndex,'mismatch');
      check(!log.removed && !seen.has(index) && same(log.transactionHash,receipt.transactionHash) &&
        same(log.transactionIndex,receipt.transactionIndex) && same(log.blockNumber,receipt.blockNumber) &&
        same(log.blockHash,receipt.blockHash),'mismatch');
      seen.add(index);
      // Exclude unrelated Polygon system logs, never ignore an extra ERC-20
      // Transfer, Approval or any event from the vault or its tokens.
      if(![sale,stable,usdr,agr].some(a=>same(a,log.address)) &&
        !['Transfer','Approval'].some(name=>same(log.topics?.[0],abi.getEvent(name).topicHash)))continue;
      // Some USDC implementations also log depletion of the exact allowance.
      if(allowSpend && matches(log,event(stable,'Approval',owner,sale,0n))){
        allowSpend=false;
        continue;
      }
      const i=expected.findIndex(x=>matches(log,x));
      check(i>=0,'mismatch');
      expected.splice(i,1);
    }
    check(!expected.length,'mismatch');
  }
  async function inclusion(head,hash,after,{from,to,data}){
    const receipt=await rpc('eth_getTransactionReceipt',hash);
    check(receipt,'pending');
    const number=quantity(receipt.blockNumber,'mismatch');
    check(number>after,'mismatch');
    check(number<=BigInt(head.number),'pending');
    const [tx,block]=await Promise.all([
      rpc('eth_getTransactionByHash',hash),canonical(receipt.blockNumber,receipt.blockHash,hash===activationTx?'F3-A':'receipt')
    ]);
    const index=quantity(receipt.transactionIndex,'mismatch');
    check(tx && same(receipt.transactionHash,hash) && same(tx.hash,hash) &&
      same(receipt.from,from) && same(receipt.to,to) && same(tx.from,from) && same(tx.to,to) &&
      quantity(tx.chainId,'mismatch')===137n && quantity(tx.value,'mismatch')===0n && same(tx.input,data) &&
      validId(receipt.blockHash) && same(tx.blockNumber,receipt.blockNumber) && same(tx.blockHash,receipt.blockHash) &&
      same(tx.transactionIndex,receipt.transactionIndex) && same(block.transactions?.[index],hash) &&
      (number!==BigInt(head.number) || same(head.hash,receipt.blockHash)),'mismatch');
    return {receipt,block,status:quantity(receipt.status,'mismatch')};
  }
  async function opening(head){
    // Read-only evidence for the operator's separate activation transaction.
    const data=e.id('activate(bytes32)').slice(0,10)+allocationHash.slice(2);
    const {receipt,block,status}=await inclusion(head,activationTx,deploymentBlock,{from:operator,to:sale,data});
    const start=quantity(block.timestamp);
    check(block.number===polIloRelease.activationBlock && same(block.hash,polIloRelease.activationBlockHash) &&
      start===BigInt(polIloRelease.startsAt),'release');
    check(status===1n && start>=1796428800n && start<=BigInt(head.timestamp) && start<endsAt,'release');
    matchLogs(receipt,[event(sale,'Opened',start,endsAt,cap)]);
    check(await read(head.number,sale,'startsAt')===start,'release');
    return {start,number:BigInt(block.number)};
  }

  async function positionAt(block,id,usdrBalance,contributed,finalized){
    const order=name=>read(block.number,sale,name,owner,id);
    if(!await order('usedOrder'))return null;
    const [[principal,issued,redeemed,day,today,feeCredit],reserve,vault,grossLimit]=await Promise.all([
      order('positions'),order('reserveOf'),order('vaultBalance'),order('orderGrossLimit')
    ]);
    const paid=principal+reserve,remaining=principal-redeemed;
    check(paid>=min && paid<=max && paid%unit===0n);
    const q=polIloQuote(paid),utcDay=BigInt(block.timestamp)/86400n;
    const daily=principal/100n-(day===utcDay?today:0n);
    check(paid<=contributed && principal===q.usdr && reserve===q.reserve && issued===q.agr &&
      vault===remaining && today<=principal/100n && today<=redeemed && day<=utcDay &&
      feeCredit===(10000n-redeemed*500n%10000n)%10000n &&
      (finalized || redeemed===0n) && grossLimit===(finalized?(daily<remaining?daily:remaining):0n));
    const p={id,principal,issued,paid,reserve,redeemed,remaining,vault,feeCredit,grossLimit};
    let limit=grossLimit<usdrBalance?grossLimit:usdrBalance;
    if(limit && !polIloExitQuote(p,limit))limit=0n;
    return {...p,limit};
  }
  async function snapshot(id,displayFallback){
    check(id===undefined || validId(id),'order');
    const block=await finalizedBlock(displayFallback),at=block.number,stamp=BigInt(block.timestamp);
    const [{start},[level,parent],open,paused,finalized,raised,contributed,nextOrderId,commonReserve,
      outstandingPrincipal,cash,balance,allowance,usdrBalance,agrBalance]=await checkedReads([
      ()=>opening(block),()=>read(at,registry,'members',owner),()=>read(at,sale,'subscriptionReady'),
      ()=>read(at,sale,'depositsPaused'),()=>read(at,sale,'finalized'),()=>read(at,sale,'totalRaised'),
      ()=>read(at,sale,'contributed',owner),()=>read(at,sale,'nextOrderId',owner),()=>read(at,sale,'commonReserve'),
      ()=>read(at,sale,'outstandingPrincipal'),()=>read(at,stable,'balanceOf',sale),()=>read(at,stable,'balanceOf',owner),
      ()=>read(at,stable,'allowance',owner,sale),()=>read(at,usdr,'balanceOf',owner),()=>read(at,agr,'balanceOf',owner),...identityReads(at)
    ]);
    const member=level>0n;
    check(owner===root?level===1n && parent===e.ZeroAddress:
      member?level>=2n && parent!==owner && parent!==e.ZeroAddress:parent===e.ZeroAddress);
    check(raised<=cap && raised%unit===0n && contributed<=max && contributed<=raised && contributed%unit===0n &&
      commonReserve===raised/10n && outstandingPrincipal+commonReserve<=raised &&
      (finalized || outstandingPrincipal+commonReserve===raised) && cash>=outstandingPrincipal+commonReserve &&
      (!finalized || stamp>=endsAt || raised+min>cap) &&
      open===(!paused && !finalized && stamp<endsAt && raised+min<=cap));
    const calculated=e.keccak256(e.AbiCoder.defaultAbiCoder().encode(
      ['uint256','address','address','uint256'],[137n,sale,owner,contributed]));
    check(validId(nextOrderId) && same(calculated,nextOrderId),'order');
    const position=id?await positionAt(block,id,usdrBalance,contributed,finalized):null;
    check(!position || (!same(id,nextOrderId) && position.remaining<=outstandingPrincipal));
    await recheck(block);
    const now=BigInt(clock()),ready=open && now<endsAt;
    const closedReason=ready?null:finalized?'finalized':stamp>=endsAt || now>=endsAt?'deadline':
      raised+min>cap?'capacity':'paused';
    return {member,ready,closedReason,paused,finalized,stable,agr,usdr,sale,owner,custody:true,cap,min,max,
      raised,contributed,startsAt:start,endsAt,balance,allowance,usdrBalance,agrBalance,position,block:at,
      blockHash:block.hash,timestamp:block.timestamp,nextOrderId,commonReserve,outstandingPrincipal};
  }

  function intentTx({step,id,amount,net}){
    check(validId(id),'order');
    check(typeof amount==='bigint' && amount<=max && (step==='reset'?amount===0n:amount>0n),'amount');
    let to=sale,data;
    if(step==='approve' || step==='reset'){
      if(step==='approve')polIloQuote(amount);
      to=stable;
      data=abi.encodeFunctionData('approve',[sale,amount]);
    }else if(step==='subscribe'){
      polIloQuote(amount);
      data=abi.encodeFunctionData('subscribe',[id,amount]);
    }else{
      check(step==='withdraw' && typeof net==='bigint' && net>0n && net<=amount,'amount');
      data=abi.encodeFunctionData('withdraw',[id,amount,net]);
    }
    return {from:owner,to,data,value:'0x0'};
  }
  async function prepare({step,id,amount,paid}){
    check(validId(id),'order');
    check(typeof amount==='bigint' && (step==='reset'?amount===0n:amount>0n),'amount');
    const s=await snapshot(id);
    let quote={gross:amount,fee:0n,net:0n,burn:0n};
    if(step==='withdraw'){
      check(s.finalized,'closed');
      check(s.position,'order');
      check(amount<=s.position.limit,'limit');
      quote=polIloExitQuote(s.position,amount);
      check(quote,'limit');
      check(s.agrBalance>=quote.burn,'balance');
      check(await read(s.block,sale,'burnQuote',owner,id,amount)===quote.burn);
    }else if(step==='reset' && paid===undefined){
      // Allow revocation after closure. It cannot transfer any USDC.
      check(s.allowance>0n,'allowance');
    }else{
      check(['reset','approve','subscribe'].includes(step),'order');
      check(s.member,'member');
      check(s.ready,'closed');
      check(!s.position && same(id,s.nextOrderId),'order');
      const value=step==='reset'?paid:amount;
      polIloQuote(value);
      check((paid===undefined || paid===value) && value+s.contributed<=max && value+s.raised<=cap,'amount');
      check(value<=s.balance,'balance');
      if(step==='reset')check(s.allowance>0n && s.allowance!==paid,'allowance');
      else check(s.allowance===(step==='approve'?0n:amount),'allowance');
      Object.assign(quote,await quoteAt(s.block,value));
    }
    const tx=intentTx({step,id,amount,net:quote.net});
    const result=await rpc('eth_call',tx,s.block);
    if(tx.to===stable)check(same(result,abi.encodeFunctionResult('approve',[true])));
    else check(result==='0x');
    await recheck({number:s.block,hash:s.blockHash,timestamp:s.timestamp});
    if(step!=='withdraw' && !(step==='reset' && paid===undefined))check(BigInt(clock())<endsAt,'closed');
    return {tx,...quote};
  }

  function verifyLogs({step,id,amount,net,burn},receipt){
    if(step==='approve' || step==='reset'){
      matchLogs(receipt,[event(stable,'Approval',owner,sale,amount)]);
    }else if(step==='subscribe'){
      const q=polIloQuote(amount);
      matchLogs(receipt,[
        event(stable,'Transfer',owner,sale,amount),event(usdr,'Transfer',e.ZeroAddress,owner,q.usdr),
        event(agr,'Transfer',e.ZeroAddress,owner,q.agr),event(sale,'ILOIssued',owner,id,amount,q.usdr,q.agr,q.reserve)
      ],true);
    }else{
      const fee=amount-net;
      check(typeof burn==='bigint' && burn>0n,'mismatch');
      matchLogs(receipt,[
        event(usdr,'Transfer',owner,e.ZeroAddress,amount),event(agr,'Transfer',owner,e.ZeroAddress,burn),
        event(stable,'Transfer',sale,owner,net),...(fee?[event(stable,'Transfer',sale,revenue,fee)]:[]),
        event(sale,'ILOExited',owner,id,amount,burn,fee,net)
      ]);
    }
  }

  // Only the precise, finalized, canonical transaction for the saved intent
  // can clear a journal entry. A failed RPC is never a reverted receipt.
  async function verify(intent,hash){
    const {after}=intent,expected=intentTx(intent);
    check(validId(hash) && (intent.hash==null || same(hash,intent.hash)) &&
      typeof after==='bigint' && after>deploymentBlock,'mismatch');
    const head=await finalizedBlock();
    const [{receipt,status},opened]=await checkedReads([
      ()=>inclusion(head,hash,after,expected),()=>opening(head),...identityReads(head.number)
    ]);
    check(after>=opened.number,'mismatch');
    if(status===0n)matchLogs(receipt,[]);
    else{
      check(status===1n,'mismatch');
      verifyLogs(intent,receipt);
    }
    await recheck(head);
    check(status!==0n,'reverted');
    return true;
  }
  return Object.freeze({sale,owner,snapshot,prepare,verify});
}
