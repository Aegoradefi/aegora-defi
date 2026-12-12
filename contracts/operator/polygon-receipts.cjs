// Offline constructor preparation and read-only verification. No signer or broadcast.
const {ethers:e}=require('ethers');
const {compilePolygonReceipts}=require('./compile.cjs');
function requireMatch(ok,label){if(!ok)throw Error('Polygon verification failed: '+label);}
async function plan(artifacts,cap){
  const {operator}=await import('../../closed-beta/bot.mjs');
  requireMatch(cap>=100000000n && cap<=200000000000n,'USDC allocation');
  const a=artifacts.PolygonReceiptILO;
  const tx=await new e.ContractFactory(a.abi,a.bytecode).getDeployTransaction(cap);
  return {chainId:'0x89',from:operator,value:'0x0',data:tx.data};
}
async function verify(provider,artifacts,cap,hash,activation){
  const {polygon,polygonSale}=await import('../../site/one-touch/polygon.mjs');
  const {operator,treasury,operatingWallet,exitReserveWallet}=await import('../../closed-beta/operator/transactions.mjs');
  const {revenueVault}=await import('../../worker/ai-deployment.mjs');
  const block=await provider.getBlock('finalized');
  requireMatch(block?.hash && (await provider.getNetwork()).chainId===137n,'network or finality');
  const at={blockTag:block.number};
  async function confirmed(id,to,data){
    requireMatch(e.isHexString(id,32),'transaction hash');
    const [tx,r]=await Promise.all([provider.getTransaction(id),provider.getTransactionReceipt(id)]);
    requireMatch(tx && r && tx.chainId===137n && tx.from===operator && tx.to===to && tx.value===0n &&
      tx.data.toLowerCase()===data.toLowerCase() && tx.hash.toLowerCase()===id.toLowerCase() && r.hash===tx.hash &&
      r.status===1 && r.blockNumber<=block.number && tx.blockHash===r.blockHash &&
      (await provider.getBlock(r.blockNumber))?.hash===r.blockHash,'transaction and bytecode');
    return r;
  }
  const receipt=await confirmed(hash,null,(await plan(artifacts,cap)).data);
  const sale=receipt.contractAddress;
  requireMatch(sale && sale!==e.ZeroAddress,'sale');
  const tokenAt=nonce=>e.getCreateAddress({from:sale,nonce});
  const record={sale,usdrToken:tokenAt(1),agrToken:tokenAt(2),gsAGR:tokenAt(3),cap:String(cap)};
  const route=polygonSale(record);
  const offer=new e.Contract(sale,artifacts.PolygonReceiptILO.abi,provider);
  const gs=new e.Contract(route.gsAGR,artifacts.ILOGsAGR.abi,provider);
  const agr=new e.Contract(route.agrToken,artifacts.PolygonIssuedAsset.abi,provider);
  const usdr=agr.attach(route.usdrToken);
  const checks=[
    [offer,'receiptVersion',1n],[offer,'revenueVault',revenueVault],[offer,'operator',operator],[offer,'treasury',treasury],
    [offer,'operatingWallet',operatingWallet],[offer,'exitReserveWallet',exitReserveWallet],
    [offer,'referralRegistry',polygon.registry],[offer,'paymentToken',polygon.stable],
    [offer,'agr',route.agrToken],[offer,'usdr',route.usdrToken],[offer,'gsAGR',route.gsAGR],
    [offer,'HARD_CAP',cap],[offer,'MIN_PER_CALL',100000000n],[offer,'MAX_PER_ADDRESS',50000000000n],
    [offer,'usdcPerLot',24000000n],[offer,'gsAgrPerLot',4000000000n],[offer,'finalized',false],
    [gs,'issuer',sale],[gs,'agr',route.agrToken],[gs,'ballotAuthority',treasury],[agr,'issuer',sale],[usdr,'issuer',sale],
    [agr,'decimals',9n],[usdr,'decimals',6n],[gs,'decimals',9n]
  ];
  await Promise.all(checks.map(async([c,k,v])=>requireMatch(await c[k](at)===v,k)));
  const data=offer.interface.encodeFunctionData('activate');
  requireMatch(BigInt(block.timestamp)<await offer.endsAt(at),'offering deadline');
  if(!activation){
    requireMatch(await offer.startsAt(at)===0n && await offer.totalRaised(at)===0n &&
      await gs.totalSupply(at)===0n && await usdr.totalSupply(at)===0n && await agr.totalSupply(at)===0n,'not unopened');
    await offer.activate.staticCall({from:operator,...at});
    return {block:block.number,active:false,activation:{chainId:'0x89',from:operator,to:sale,data,value:'0x0'}};
  }
  await confirmed(activation,sale,data);
  requireMatch(await offer.subscriptionReady(at) && await agr.balanceOf(route.gsAGR,at)>=await gs.totalSupply(at),'readiness and backing');
  return {block:block.number,active:true,record};
}
async function main(){
  const [mode,amount,...hashes]=process.argv.slice(2);
  requireMatch(/^\d{1,6}(?:\.\d{1,6})?$/.test(amount) &&
    ((mode==='plan' && hashes.length===0)||(mode==='verify' && [1,2].includes(hashes.length))),
    'usage: plan CAP_USDC | verify CAP_USDC DEPLOY_TX [ACTIVATION_TX]');
  const cap=e.parseUnits(amount,6),artifacts=compilePolygonReceipts();
  if(mode==='plan')return console.log(JSON.stringify(await plan(artifacts,cap)));
  const provider=new e.JsonRpcProvider('https://polygon-bor-rpc.publicnode.com');
  try{console.log(JSON.stringify(await verify(provider,artifacts,cap,...hashes),null,2));}
  finally{provider.destroy();}
}
module.exports={plan,verify};
if(require.main===module)main().catch(err=>{console.error(err.shortMessage||err.message);process.exitCode=1;});
