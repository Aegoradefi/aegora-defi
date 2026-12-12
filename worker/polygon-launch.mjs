import ethers from '../public/evm/ethers.umd.min.js';
import {operator,treasury,operatingWallet,exitReserveWallet,saleEnd} from '../closed-beta/operator/transactions.mjs';
import {revenueVault} from './ai-deployment.mjs';
import {polygon} from '../site/one-touch/polygon.mjs';
import artifacts from '../contracts/operator/polygon-release.json' with {type:'json'};
import {rpc,finalized} from './operating-settlement.mjs';

const endpoint='https://polygon-bor-rpc.publicnode.com';
export const polygonRPC=(method,params)=>rpc(method,params,endpoint);
// Confirmed creation transactions are recovery hints only. Both still require verifyLaunch.
const recoveryTx={checkout:'0x2d1369ab951cd18195a6a76befabbebb9708ddd59e9ed74df41c46f15ca3000a',
  receipts:'0xb6f00dade4dfdea2b46af4ae86c2c8743d845b90471dfaf80bd858edb549c757'};

// Only server-selected reads. Bound batch size and match by id, never by array position.
async function readMany(query,calls){
  if(query!==polygonRPC)return Promise.all(calls.map(([method,params])=>query(method,params)));
  const batches=[];
  for(let i=0;i<calls.length;i+=10)batches.push(calls.slice(i,i+10));
  const results=await Promise.all(batches.map(async group=>{
    const requests=group.map(([method,params],id)=>({jsonrpc:'2.0',id,method,params}));
    const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
      signal:AbortSignal.timeout(10000),body:JSON.stringify(requests)});
    if(!res.ok)throw Error('Polygon read failed');
    const replies=await res.json();
    if(!Array.isArray(replies) || replies.length!==requests.length)throw Error('Incomplete batch');
    return requests.map(({id})=>{
      const item=replies.find(r=>r?.id===id);
      if(item?.jsonrpc!=='2.0' || item.error || !Object.hasOwn(item,'result'))throw Error('Invalid batch item');
      return item.result;
    });
  }));
  return results.flat();
}
export const rootReferrer='0xfba46849FF30982b7cF1747780f4B13669f122Cb';
const abi=new ethers.Interface(['function rootReferrer() view returns(address)',
  'function members(address) view returns(uint256,address)']);
const reply=(body,status=200)=>Response.json(body,{status,headers:{
  'Cache-Control':'private, no-store','Vary':'Cookie','X-Content-Type-Options':'nosniff'}});
const validHash=value=>typeof value==='string' && /^0x[0-9a-f]{64}$/i.test(value);
function store(env,kind){
  const binding=env.WALLET_ACCESS;
  return binding.get(binding.idFromName('polygon-launch:137:'+kind+':v1'));
}
export async function deployment(env,kind='membership'){
  if(kind==='membership' && env.POLYGON_MEMBERSHIP){
    const address=ethers.getAddress(env.POLYGON_MEMBERSHIP);
    if(address===ethers.ZeroAddress)throw Error('Invalid registry');
    return {address,configured:true};
  }
  const result=await store(env,kind).fetch('https://internal/polygon/read',{method:'GET'});
  if(!result.ok)throw Error('Polygon registry unavailable');
  return result.json();
}

// One durable record per release. Never replace a previous deployment with a second transaction.
export async function launchRecord(storage,req){
  if(req.method==='GET')return reply(await storage.get('deployment')??null);
  const entry=await req.json();
  const stored=await storage.transaction(async tx=>{
    const existing=await tx.get('deployment');
    if(existing)return existing;
    await tx.put('deployment',entry);
    return entry;
  });
  return stored.txHash===entry.txHash?reply(stored):reply({error:'already_registered'},409);
}

// Match the reviewed creation nonce and the exact contract graph at a single finalized block.
const expectedAddress=kind=>ethers.getCreateAddress({from:operator,nonce:artifacts[kind].nonce});
const checkoutAbi=new ethers.Interface(['function quote(uint80) view returns(uint80,uint256,uint256,uint256)']);
async function checkoutReady(address,block,query){
  if(address!==expectedAddress('checkout'))return false;
  const [code,raw]=await readMany(query,[['eth_getCode',[address,block.number]],
    ['eth_call',[{to:address,data:checkoutAbi.encodeFunctionData('quote',[0])},block.number]]]);
  return validCheckout(code,raw,block);
}
function validCheckout(code,raw,block){
  if(ethers.keccak256(code)!==artifacts.checkout.runtimeHash)return false;
  const [round,price,until,fee]=checkoutAbi.decodeFunctionResult('quote',raw);
  const now=BigInt(block.timestamp);
  return round>0n && price>0n && until>now+30n && until<=now+900n && fee===(50000000n*10n**18n-1n)/price+1n;
}
function issuedAssets(sale){
  const issued=nonce=>ethers.getCreateAddress({from:sale,nonce});
  return {usdrToken:issued(1),agrToken:issued(2),gsAGR:issued(3)};
}
async function checkReceipts(sale,block,query){
  if(sale!==expectedAddress('receipts'))return false;
  const {usdrToken,agrToken,gsAGR}=issuedAssets(sale);
  const expected={receiptVersion:1n,HARD_CAP:BigInt(artifacts.receipts.cap),endsAt:BigInt(saleEnd),
    operator,treasury,operatingWallet,exitReserveWallet,revenueVault,paymentToken:polygon.stable,referralRegistry:polygon.registry,
    usdr:usdrToken,agr:agrToken,gsAGR,MIN_PER_CALL:100000000n,MAX_PER_ADDRESS:50000000000n,
    usdcPerLot:24000000n,gsAgrPerLot:4000000000n};
  const checks=Object.entries(expected).map(([name,v])=>[sale,name,v]);
  checks.push([gsAGR,'issuer',sale],[gsAGR,'agr',agrToken],[gsAGR,'ballotAuthority',treasury],
    [usdrToken,'issuer',sale],[agrToken,'issuer',sale],[usdrToken,'decimals',6n],[agrToken,'decimals',9n],[gsAGR,'decimals',9n]);
  const responses=await readMany(query,checks.map(([to,name])=>
    ['eth_call',[{to,data:ethers.id(name+'()').slice(0,10)},block]]));
  return checks.every(([,,expected],i)=>ethers.isHexString(responses[i],32) && BigInt(responses[i])===BigInt(expected));
}

export async function checkContract(kind,address,block,query){
  if(kind==='receipts')return checkReceipts(address,block,query);
  const call=async(method,args=[])=>{
    const data=abi.encodeFunctionData(method,args);
    const result=await query('eth_call',[{to:address,data},block]);
    return abi.decodeFunctionResult(method,result);
  };
  if(kind!=='membership')return false;
  const [[root],[level,parent]]=await Promise.all([call('rootReferrer'),call('members',[rootReferrer])]);
  return root===rootReferrer && level===1n && parent===ethers.ZeroAddress;
}

export async function verifyLaunch(kind,hash,query=polygonRPC){
  if(!Object.hasOwn(artifacts,kind) || !validHash(hash))return {error:'invalid_deployment'};
  const transactionReads=[['eth_getTransactionByHash',[hash]],['eth_getTransactionReceipt',[hash]]];
  const [[tx,receipt],block]=await Promise.all([
    kind==='membership' ? Promise.all(transactionReads.map(([method,params])=>query(method,params))) : readMany(query,transactionReads),
    finalized(query,137n)
  ]);
  if(!tx || !receipt)return {error:'awaiting_finality'};
  if(tx.hash?.toLowerCase()!==hash.toLowerCase() || receipt.transactionHash?.toLowerCase()!==hash.toLowerCase() ||
     tx.to!==null || receipt.to!==null || BigInt(tx.chainId)!==137n ||
     ethers.getAddress(tx.from)!==operator || ethers.getAddress(receipt.from)!==operator ||
     BigInt(tx.value)!==0n || tx.input?.toLowerCase()!==artifacts[kind].bytecode ||
     !validHash(tx.blockHash) || tx.blockHash!==receipt.blockHash || tx.blockNumber!==receipt.blockNumber)
    return {error:'invalid_deployment'};
  if(BigInt(receipt.blockNumber)>BigInt(block.number))return {error:'awaiting_finality'};
  if(BigInt(receipt.status)!==1n)return {error:'reverted'};
  const address=ethers.getCreateAddress({from:operator,nonce:tx.nonce});
  if(!ethers.isAddress(receipt.contractAddress) || ethers.getAddress(receipt.contractAddress)!==address ||
     (kind!=='membership' && address!==expectedAddress(kind)))return {error:'invalid_deployment'};
  const reads=[['eth_getBlockByNumber',[receipt.blockNumber,false]],['eth_getCode',[address,block.number]]];
  if(kind==='checkout')reads.push(['eth_call',[{to:address,data:checkoutAbi.encodeFunctionData('quote',[0])},block.number]]);
  const [mined,code,raw]=kind==='membership'
    ? await Promise.all(reads.map(([method,params])=>query(method,params))) : await readMany(query,reads);
  if(mined?.hash!==receipt.blockHash || mined.number!==receipt.blockNumber ||
     !ethers.isHexString(code,true) || code.length<=2 || !(kind==='checkout'
       ? validCheckout(code,raw,block) : await checkContract(kind,address,block.number,query)))
    return {error:'invalid_deployment'};
  return {address,...(kind==='receipts'?issuedAssets(address):{}),txHash:hash.toLowerCase(),blockNumber:receipt.blockNumber,blockHash:receipt.blockHash,
    codeHash:ethers.keccak256(code),chainId:137,kind};
}

export async function launchRoute(req,env,readSession,query=polygonRPC){
  const url=new URL(req.url);
  if(req.method!=='POST' || req.headers.get('Origin')!==url.origin ||
     req.headers.get('Content-Type')?.split(';')[0]!=='application/json')return reply(null,403);
  const session=await readSession(req,env);
  if(!session?.ownerKey || session.address!==operator || session.chainId!=='137')return reply(null,403);
  const raw=await req.text();
  if(raw.length>300)return reply(null,413);
  let input;
  try{input=JSON.parse(raw);}catch{return reply(null,400);}
  const {kind,txHash}=input??{};
  if(typeof kind!=='string' || !Object.hasOwn(artifacts,kind))return reply(null,400);
  try{
    const current=await deployment(env,kind);
    // Restore existing registrations without generating a plan or querying Polygon on page load.
    if(url.pathname==='/api/polygon/status'){
      if(!current && Object.hasOwn(recoveryTx,kind))return reply({current:null,candidate:recoveryTx[kind]});
      return reply({current});
    }
    if(kind==='receipts' && !current){
      const payment=await deployment(env,'checkout');
      if(!payment || !await checkoutReady(payment.address,await finalized(query,137n),query))
        return reply({error:'checkout_required'},409);
    }
    if(kind!=='membership' && !current && ['/api/polygon/plan','/api/polygon/estimate'].includes(url.pathname)){
      const membership=await deployment(env);
      if(membership?.address!==polygon.registry)return reply({error:'registry_required'},409);
      const block=await finalized(query,137n);
      if(BigInt(block.timestamp)>=BigInt(saleEnd))return reply({error:'expired'},409);
      const [nonce,code,valid]=await Promise.all([query('eth_getTransactionCount',[operator,'pending']),
        query('eth_getCode',[expectedAddress(kind),'latest']),checkContract('membership',polygon.registry,block.number,query)]);
      if(!valid)return reply({error:'registry_required'},409);
      if(BigInt(nonce)!==BigInt(artifacts[kind].nonce) || code!=='0x')return reply({error:'nonce_changed'},409);
    }
    if(url.pathname==='/api/polygon/plan'){
      if(current)return reply({current});
      return reply({kind,operator,rootReferrer,chainId:137,...artifacts[kind]});
    }
    if(url.pathname==='/api/polygon/estimate'){
      if(current)return reply({current});
      if(BigInt(await query('eth_chainId',[]))!==137n)throw Error('Expected Polygon');
      // Only estimate the pinned creation transaction. No user-supplied call data or RPC methods.
      const tx={from:operator,data:artifacts[kind].bytecode,value:'0x0'};
      const [gas,price,balance]=await Promise.all([
        query('eth_estimateGas',[tx]),query('eth_gasPrice',[]),query('eth_getBalance',[operator,'latest'])
      ]);
      if(![gas,price,balance].every(x=>typeof x==='string' && /^0x[0-9a-f]{1,64}$/i.test(x))
         || !BigInt(gas) || !BigInt(price))throw Error('Invalid estimate');
      return reply({chainId:137,operator,kind,hash:artifacts[kind].hash,gas,price,balance});
    }
    if(url.pathname!=='/api/polygon/register')return reply(null,404);
    if(!validHash(txHash))return reply({error:'invalid_deployment'},400);
    if(current)return current.txHash===txHash.toLowerCase()?reply(current):reply({error:'already_registered'},409);
    const record=await verifyLaunch(kind,txHash,query);
    if(record.error)return reply(record,409);
    return await store(env,kind).fetch('https://internal/polygon/register',{method:'POST',body:JSON.stringify(record)});
  }catch{return reply({error:'verification_unavailable'},503);}
}
