// Polygon Principal V2. Only the wallet UI sends transactions. No V1 balances,
// URL parameters or wallet-provided contract addresses define a V2 release.
import {polygon} from './polygon.mjs';

const operator='0x4697F6d7f01E04D2Ae066C3f8183415cAFe10D0C';
const revenue='0x524b999661CA6b83d39c03c79Cb279aB634f9598';
const registryHash='0xe50bcdfc687268a61230b0adc7db730a1165b175b093b2c49dd8141bd02778e7';
const stableHash='0x7dbf0ee7d6d69b563891ceb7056cf0ff0fa09d21a48e5f812d89981c2ef95944';
const min=100000000n,max=50000000000n,cap=200000000000n,endsAt=1801785600n;

export const v2Abi=Object.freeze([
  ...['receiptVersion','MAX_PER_ADDRESS','MIN_PER_CALL','HARD_CAP','EXTERNAL_BPS','startsAt','endsAt',
    'totalRaised'].map(name=>'function '+name+'() view returns(uint256)'),
  'function decimals() view returns(uint8)',
  ...['rootReferrer','membershipRegistry','operator','dao','governor','revenueVault','paymentToken','usdr',
    'agr','issuer'].map(name=>'function '+name+'() view returns(address)'),
  ...['subscriptionReady','depositsPaused','finalized','restricted','custodyOnly'].map(name=>'function '+name+'() view returns(bool)'),
  'function quote(uint256) pure returns(uint256,uint256)',
  'function members(address) view returns(uint256,address)',
  'function balanceOf(address) view returns(uint256)',
  'function allowance(address,address) view returns(uint256)',
  'function contributed(address) view returns(uint256)',
  'function usedOrder(address,bytes32) view returns(bool)',
  'function positions(address,bytes32) view returns(uint256,uint256,uint256,uint256,uint256,uint256,uint256)',
  'function allocations(address,bytes32) view returns(bytes32,uint256,uint256)',
  'function vaultBalance(address,bytes32) view returns(uint256)',
  'function orderGrossLimit(address,bytes32) view returns(uint256)',
  'function approve(address,uint256) returns(bool)',
  'function subscribe(bytes32,uint256)',
  'function withdraw(bytes32,uint256,uint256)',
  'event Approval(address indexed owner,address indexed spender,uint256 value)',
  'event Transfer(address indexed from,address indexed to,uint256 value)',
  'event PrincipalIssued(address indexed holder,bytes32 indexed id,uint256 paid,uint256 usdrOut,uint256 agrOut)',
  'event PrincipalExited(address indexed holder,bytes32 indexed id,uint256 gross,uint256 burned,uint256 fee,uint256 net)',
  'event OptedIn(address indexed holder,bytes32 indexed id,bytes32 indexed proposal,uint256 principal)'
]);

function check(ok,code='contract'){
  if(!ok)throw Object.assign(Error(code),{code});
}
const same=(a,b)=>typeof a==='string' && typeof b==='string' && a.toLowerCase()===b.toLowerCase();
const quantity=(v,code='network')=>{
  check(typeof v==='string' && /^0x(0|[1-9a-f][0-9a-f]*)$/i.test(v),code);
  return BigInt(v);
};

// Mirrors PrincipalExitFee.quote(gross, 0, credit) and _stranded. Never
// change a signed gross amount to absorb a one-unit rounding remainder.
export function exitQuote({remaining,feeCredit},gross){
  if(typeof gross!=='bigint' || gross<=0n || gross>remaining)return null;
  const fee=(gross*500n+9999n-feeCredit)/10000n;
  const credit=feeCredit+fee*10000n-gross*500n;
  if(gross<=fee || (remaining-gross===1n && credit<500n))return null;
  return {gross,fee,net:gross-fee,burn:gross*1000n};
}

export function createV2Chain(e,provider,release,account,clock=()=>Math.floor(Date.now()/1000)){
  const {stable,registry,root}=polygon;
  const custody=release?.mode==='custody-only';
  check(release?.chainId===137 && release.cap===String(cap) && release.hashes &&
    (release.mode===undefined || release.mode==='dao' || custody),'release');
  if(custody)check(!Object.hasOwn(release,'dao') && !Object.hasOwn(release,'governor') &&
    Object.keys(release.hashes).length===3 && !Object.hasOwn(release.hashes,'dao') && !Object.hasOwn(release.hashes,'governor'),'release');
  const contracts={stable,registry};
  const hashes={stable:stableHash,registry:registryHash};
  for(const key of custody?['sale','agr','usdr']:['sale','agr','usdr','dao','governor']){
    const hash=release.hashes[key];
    check(e.isAddress(release[key]) && e.isHexString(hash,32) && hash!==e.ZeroHash,'release');
    contracts[key]=e.getAddress(release[key]);
    hashes[key]=hash;
  }
  const distinct=[...Object.values(contracts),root,operator,revenue,e.ZeroAddress];
  check(new Set(distinct).size===distinct.length,'release');
  check(e.isAddress(account) && account!==e.ZeroAddress,'wallet');
  const {sale,agr,usdr,dao,governor}=contracts;
  const owner=e.getAddress(account);
  const abi=new e.Interface(v2Abi);
  async function rpc(method,...params){
    try{return await provider.request({method,params});}
    catch{
      // A transport error saying "reverted" is not a finalized status 0.
      // The caller must keep its pending intent in this case.
      check(false,'network');
    }
  }
  const validId=id=>e.isHexString(id,32) && id!==e.ZeroHash;
  async function wallet(){
    const [chain,accounts]=await Promise.all([rpc('eth_chainId'),rpc('eth_accounts')]);
    check(quantity(chain)===137n,'network');
    check(same(accounts?.[0],owner),'wallet');
  }
  async function finalizedBlock(){
    await wallet();
    const block=await rpc('eth_getBlockByNumber','finalized',false);
    check(quantity(block?.number)>0n && e.isHexString(block.hash,32) && block.hash!==e.ZeroHash,'network');
    const stamp=quantity(block.timestamp),now=BigInt(clock());
    check(stamp>=now-180n && stamp<=now+30n,'stale');
    return block;
  }
  async function canonical(number,hash){
    const block=await rpc('eth_getBlockByNumber',number,false);
    check(same(block?.number,number) && same(block.hash,hash),'stale');
  }
  async function read(at,to,name,...args){
    const data=abi.encodeFunctionData(name,args);
    const raw=await rpc('eth_call',{to,data},at);
    const result=abi.decodeFunctionResult(name,raw);
    check(same(raw,abi.encodeFunctionResult(name,result)));
    return result.length===1?result[0]:result;
  }
  async function identity(at){
    const expected=[
      [sale,'receiptVersion',2n],[sale,'paymentToken',stable],[sale,'membershipRegistry',registry],
      [sale,'operator',operator],[sale,'revenueVault',revenue],
      ...(custody?[[sale,'custodyOnly',true],[sale,'EXTERNAL_BPS',0n]]:
        [[sale,'dao',dao],[sale,'EXTERNAL_BPS',7000n],[dao,'governor',governor]]),
      [sale,'usdr',usdr],[sale,'agr',agr],[sale,'HARD_CAP',cap],[sale,'MIN_PER_CALL',min],
      [sale,'MAX_PER_ADDRESS',max],[sale,'endsAt',endsAt],[registry,'rootReferrer',root],
      [stable,'decimals',6n],[usdr,'issuer',sale],[usdr,'decimals',6n],[usdr,'restricted',false],
      [agr,'issuer',sale],[agr,'decimals',9n],[agr,'restricted',true]
    ];
    const [[level,parent],[cash,units]]=await Promise.all([
      read(at,registry,'members',root),read(at,sale,'quote',min),
      ...Object.entries(contracts).map(async ([key,address])=>{
        const code=await rpc('eth_getCode',address,at);
        check(e.isHexString(code,true) && code!=='0x' && same(e.keccak256(code),hashes[key]));
      }),
      ...expected.map(async ([to,name,value])=>check(await read(at,to,name)===value))
    ]);
    check(level===1n && parent===e.ZeroAddress && cash===min && units===min*1000n);
  }

  async function positionAt(at,id,usdrBalance,contributed,finalized){
    const order=name=>read(at,sale,name,owner,id);
    if(!await order('usedOrder'))return null;
    const [[principal,issued,redeemed,,,feeCredit],[,locked,outstanding],vault,gross]=await Promise.all([
      order('positions'),custody?[e.ZeroHash,0n,0n]:order('allocations'),order('vaultBalance'),order('orderGrossLimit')
    ]);
    const remaining=principal-redeemed;
    check(principal>=min && principal<=contributed && (!custody || principal%1000000n===0n) && issued===principal*1000n && feeCredit<10000n &&
      locked<=remaining && outstanding<=locked && vault===remaining-outstanding &&
      gross<=principal/100n && gross<=(outstanding===0n?vault-locked:vault) && (finalized || gross===0n));
    const position={id,principal,redeemed,remaining,locked,outstanding,vault,feeCredit};
    let limit=gross<usdrBalance?gross:usdrBalance;
    if(limit && !exitQuote(position,limit))limit--;
    if(limit && !exitQuote(position,limit))limit=0n;
    return {...position,grossLimit:gross,limit};
  }
  async function snapshot(id){
    check(id===undefined || validId(id),'order');
    const block=await finalizedBlock(),at=block.number;
    const [[level,parent],start,open,paused,finalized,raised,contributed,balance,allowance,usdrBalance,agrBalance]=
      await Promise.all([
        read(at,registry,'members',owner),read(at,sale,'startsAt'),read(at,sale,'subscriptionReady'),
        read(at,sale,'depositsPaused'),read(at,sale,'finalized'),read(at,sale,'totalRaised'),
        read(at,sale,'contributed',owner),read(at,stable,'balanceOf',owner),read(at,stable,'allowance',owner,sale),
        read(at,usdr,'balanceOf',owner),read(at,agr,'balanceOf',owner),identity(at)
      ]);
    const member=level>0n,stamp=BigInt(block.timestamp);
    check(!member || (owner===root ? level===1n && parent===e.ZeroAddress :
      level>=2n && parent!==owner && parent!==e.ZeroAddress));
    check(start<=stamp && raised<=cap && contributed<=max && contributed<=raised &&
      open===(start>0n && !paused && !finalized && stamp<endsAt && raised+min<=cap));
    const position=id ? await positionAt(at,id,usdrBalance,contributed,finalized) : null;
    await canonical(at,block.hash);
    await wallet();
    const now=BigInt(clock());
    check(stamp>=now-180n && stamp<=now+30n,'stale');
    const ready=open && now<endsAt;
    // Explain the same fail-closed gate with the already validated snapshot.
    // A terminal campaign state wins over a temporary operator pause.
    const deadlineReached=stamp>=endsAt || now>=endsAt;
    const closedReason=ready?null:finalized?'finalized':
      start===0n?(deadlineReached?'not-started-expired':'not-started'):
      deadlineReached?'deadline':raised+min>cap?'capacity':paused?'paused':null;
    return {member,ready,closedReason,paused,finalized,stable,agr,usdr,sale,owner,dao,custody,cap,min,max,
      raised,contributed,endsAt,balance,allowance,usdrBalance,agrBalance,position,block:at};
  }

  function intentTx({step,id,amount,net}){
    check(validId(id),'order');
    check(typeof amount==='bigint' && amount<=max && (step==='reset'?amount===0n:amount>0n),'amount');
    let to=sale,data;
    if(step==='approve' || step==='reset'){
      check(step==='reset' || (amount>=min && (!custody || amount%1000000n===0n)),'amount');
      to=stable;
      data=abi.encodeFunctionData('approve',[sale,amount]);
    }else if(step==='subscribe'){
      check(amount>=min && (!custody || amount%1000000n===0n),'amount');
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
      quote=exitQuote(s.position,amount);
      check(quote,'limit');
      check(s.agrBalance>=quote.burn,'balance');
    }else if(step==='reset' && paid===undefined){
      check(s.allowance>0n,'allowance');
    }else{
      check(['reset','approve','subscribe'].includes(step),'order');
      check(s.member,'member');
      check(s.ready,'closed');
      check(!s.position,'order');
      const principal=step==='reset'?paid:amount;
      check(typeof principal==='bigint' && principal>=min && (!custody || principal%1000000n===0n) && principal+s.contributed<=max &&
        principal+s.raised<=cap,'amount');
      check(principal<=s.balance,'balance');
      if(step==='reset')check(s.allowance>0n && s.allowance!==paid,'allowance');
      else check(s.allowance===(step==='approve'?0n:amount),'allowance');
    }
    const tx=intentTx({step,id,amount,net:quote.net});
    const result=await rpc('eth_call',tx,s.block);
    if(tx.to===stable)check(same(result,abi.encodeFunctionResult('approve',[true])));
    else check(result==='0x');
    await wallet();
    return {tx,...quote};
  }

  function verifyLogs({step,id,amount,net},logs){
    check(Array.isArray(logs),'mismatch');
    const expected=[];
    function expect(address,name,...args){
      expected.push({address,...abi.encodeEventLog(abi.getEvent(name),args)});
    }
    if(step==='approve' || step==='reset'){
      expect(stable,'Approval',owner,sale,amount);
    }else if(step==='subscribe'){
      expect(stable,'Transfer',owner,sale,amount);
      expect(usdr,'Transfer',e.ZeroAddress,owner,amount);
      expect(agr,'Transfer',e.ZeroAddress,owner,amount*1000n);
      expect(sale,'PrincipalIssued',owner,id,amount,amount,amount*1000n);
    }else{
      const fee=amount-net;
      expect(usdr,'Transfer',owner,e.ZeroAddress,amount);
      expect(agr,'Transfer',owner,e.ZeroAddress,amount*1000n);
      expect(stable,'Transfer',sale,owner,net);
      if(fee>0n)expect(stable,'Transfer',sale,revenue,fee);
      expect(sale,'PrincipalExited',owner,id,amount,amount*1000n,fee,net);
    }
    for(const log of logs){
      if(![sale,stable,usdr,agr].some(address=>same(address,log.address)))continue;
      // Polygon USDC may also emit Approval when using transferFrom. AGR
      // may unlock a staked portion on exit. Match every transfer and every
      // ledger event, so an opt-in or second payment cannot pass as ordinary.
      const transfer=same(log.topics?.[0],abi.getEvent('Transfer').topicHash);
      if(!same(log.address,sale) && !transfer &&
        !(same(log.address,stable) && (step==='approve'||step==='reset')))continue;
      const i=expected.findIndex(x=>same(x.address,log.address) && same(x.data,log.data) &&
        x.topics.length===log.topics?.length && x.topics.every((t,j)=>same(t,log.topics[j])));
      check(!log.removed && i>=0,'mismatch');
      expected.splice(i,1);
    }
    check(!expected.length,'mismatch');
  }

  // A hash entered for recovery is not evidence of payment. Even a reverted
  // receipt may unlock a retry only for the exact transaction after this intent.
  async function verify({step,id,amount,net,after},hash){
    const intent={step,id,amount,net};
    const expected=intentTx(intent);
    check(e.isHexString(hash,32) && hash!==e.ZeroHash && typeof after==='bigint' && after>0n,'mismatch');
    const block=await finalizedBlock();
    const receipt=await rpc('eth_getTransactionReceipt',hash);
    check(receipt,'pending');
    const number=quantity(receipt.blockNumber,'mismatch');
    check(number>after,'mismatch');
    check(number<=BigInt(block.number),'pending');
    const tx=await rpc('eth_getTransactionByHash',hash);
    check(tx && same(receipt.transactionHash,hash) && same(tx.hash,hash) &&
      same(receipt.from,owner) && same(receipt.to,expected.to) && same(tx.from,owner) && same(tx.to,expected.to) &&
      quantity(tx.chainId,'mismatch')===137n && quantity(tx.value,'mismatch')===0n && same(tx.input,expected.data) &&
      e.isHexString(receipt.blockHash,32) && receipt.blockHash!==e.ZeroHash &&
      same(tx.blockNumber,receipt.blockNumber) && same(tx.blockHash,receipt.blockHash),'mismatch');
    await identity(block.number);
    await canonical(receipt.blockNumber,receipt.blockHash);
    await canonical(block.number,block.hash);
    await wallet();
    const status=quantity(receipt.status,'mismatch');
    if(status===0n)check(Array.isArray(receipt.logs) && !receipt.logs.some(log=>
      [sale,stable,usdr,agr].some(address=>same(log.address,address))),'mismatch');
    check(status!==0n,'reverted');
    check(status===1n,'mismatch');
    verifyLogs(intent,receipt.logs);
    return true;
  }
  return Object.freeze({snapshot,prepare,verify});
}
