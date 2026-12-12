// Read-only verification and unsigned BOT deployment plans. Never loads a key,
// submits a transaction, or writes the application's active configuration.
const {ethers:e}=require('ethers');
const {compileReceiptRelease}=require('./compile.cjs');
const chainId=677n;
const make=(address,nonce)=>e.getCreateAddress({from:address,nonce});
const factory=(artifact)=>new e.ContractFactory(artifact.abi,artifact.bytecode);
const check=(condition,reason)=>{if(!condition)throw Error(reason);};

async function plan(artifacts,operator,previous,nonce){
  check(Number.isSafeInteger(nonce) && nonce>=0 && nonce<Number.MAX_SAFE_INTEGER-2,'Invalid starting nonce');
  const settlement=make(operator,nonce),launch=make(operator,nonce+1);
  const sale=make(launch,4),gsAGR=make(launch,3);
  const init=async(name,args)=>(await factory(artifacts[name]).getDeployTransaction(...args)).data;
  const bind=new e.Interface(artifacts.GsReceiptSettlement.abi).encodeFunctionData('bindSale',[sale]);
  const tx=(i,to,data)=>({from:operator,chainId:e.toQuantity(chainId),nonce:e.toQuantity(nonce+i),value:'0x0',...(to?{to}:{}),data});
  return {predicted:{settlement,launch,sale,gsAGR,agrToken:make(settlement,2),usdrToken:make(settlement,3)},
    transactions:[
      tx(0,null,await init('GsReceiptSettlement',[previous])),
      tx(1,null,await init('GsReceiptLaunch',[settlement,previous])),
      tx(2,settlement,bind)
    ]};
}

async function verify(provider,artifacts,operator,previous,hashes,prebind=false){
  const count=prebind?2:3;
  check(hashes.length===count && new Set(hashes).size===count && hashes.every(x=>e.isHexString(x,32)),'Invalid receipt hashes');
  const block=await provider.getBlock('finalized');
  check(block?.hash && (await provider.getNetwork()).chainId===chainId,'BOT finality unavailable');
  const transactions=await Promise.all(hashes.map(h=>provider.getTransaction(h)));
  const expected=await plan(artifacts,operator,previous.sale,transactions[0]?.nonce);
  const {settlement,launch,sale,gsAGR,usdrToken,agrToken}=expected.predicted;
  for(const [i,h] of hashes.entries()){
    const r=await provider.getTransactionReceipt(h),t=transactions[i],wanted=expected.transactions[i];
    check(t && r && r.status===1 && r.blockNumber<=block.number && t.blockHash===r.blockHash &&
      r.blockHash===(await provider.getBlock(r.blockNumber))?.hash && r.hash.toLowerCase()===h.toLowerCase() &&
      t.hash===r.hash && t.from===operator && t.chainId===chainId && t.value===0n &&
      t.nonce===Number(wanted.nonce) && t.to===(wanted.to??null) && t.data.toLowerCase()===wanted.data.toLowerCase() &&
      r.contractAddress===[settlement,launch,null][i], 'Unexpected or unfinalized transaction '+(i+1));
  }
  const at={blockTag:block.number};
  const gate=new e.Contract(settlement,artifacts.GsReceiptSettlement.abi,provider);
  const offer=new e.Contract(sale,artifacts.GsReceiptILO.abi,provider);
  const legacy=offer.attach(previous.sale);
  const receipt=new e.Contract(gsAGR,artifacts.ILOGsAGR.abi,provider);
  const launcher=new e.Contract(launch,artifacts.GsReceiptLaunch.abi,provider);
  const erc20=['function decimals() view returns(uint8)','function totalSupply() view returns(uint256)',
    'function balanceOf(address) view returns(uint256)','function paused() view returns(bool)'];
  const agr=new e.Contract(agrToken,erc20,provider),usdr=new e.Contract(usdrToken,erc20,provider);
  const links=[
    [gate,'inventorySponsor',operator],[gate,'sale',prebind?e.ZeroAddress:sale],[gate,'previousSale',previous.sale],[gate,'USDT',previous.stable],
    [gate,'agr',agrToken],[gate,'usdr',usdrToken],[offer,'settlement',settlement],[offer,'receiptVersion',1n],
    [legacy,'paymentToken',previous.stable],[offer,'subscriptionUSDR',usdrToken],[offer,'gsAGR',gsAGR],[offer,'agr',agrToken],[offer,'subscriptionReady',!prebind],
    [offer,'previousSale',previous.sale],[offer,'referralRegistry',previous.registry],[legacy,'referralRegistry',previous.registry],
    [legacy,'settlement',previous.settlement],[offer,'paymentToken',previous.stable],[launcher,'sale',sale],
    [launcher,'gsAGR',gsAGR],[receipt,'issuer',sale],[receipt,'agr',agrToken],[receipt,'decimals',9n],
    [agr,'decimals',9n],[agr,'paused',false],[usdr,'decimals',6n],[offer,'finalized',false],
    [offer,'usdtPerLot',24000000n],[offer,'gsAgrPerLot',4000000000n],[offer,'MIN_PER_CALL',100000000n],
    [offer,'MAX_PER_ADDRESS',50000000000n],[offer,'HARD_CAP',200000000000n]
  ];
  for(const key of ['operatingWallet','exitReserveWallet','treasury']){
    const original=await legacy[key](at);
    links.push([offer,key,original],[gate,key,original]);
  }
  await Promise.all(links.map(async([contract,method,value])=>
    check(await contract[method](at)===value,'Binding mismatch: '+method)));
  check(await agr.balanceOf(gsAGR,at)>=await receipt.totalSupply(at),'Insufficient backing');
  check(BigInt(block.timestamp)<await offer.endsAt(at) && (await offer.endsAt(at))===(await legacy.endsAt(at)),
    'Offering ended or deadline changed');
  const prior=await legacy.totalRaised(at),next=await offer.totalRaised(at);
  check(prior+next+await offer.MIN_PER_CALL(at)<=await offer.HARD_CAP(at),'No remaining capacity');
  check((await provider.getBlock(block.number))?.hash===block.hash,'Finalized block changed');
  if(prebind){
    const bind=expected.transactions[2];
    check(next===0n && await receipt.totalSupply(at)===0n && await usdr.totalSupply(at)===0n &&
      await agr.totalSupply(at)===0n,'Unexpected pre-bind issuance');
    check(await provider.getTransactionCount(operator,'pending')===Number(bind.nonce),'Operator nonce changed');
    await gate.bindSale.staticCall(sale,{from:operator,...at});
    return {block:block.number,predicted:expected.predicted,bind};
  }
  const route={receiptVersion:1,previousSale:previous.sale,registry:previous.registry,sale,settlement,gsAGR,usdrToken,agrToken};
  return {block:block.number,previousRaised:String(prior),newRaised:String(next),route};
}

async function main(){
  const [mode,...args]=process.argv.slice(2);
  const {legacyRoute:previous}=await import('../../site/one-touch/flow.mjs');
  const {operator}=await import('../../closed-beta/bot.mjs');
  check((mode==='plan' && args.length===1 && /^\d+$/.test(args[0])) || (mode==='prebind' && args.length===2) || (mode==='verify' && args.length===3),
    'Usage: gsagr-release.cjs plan NONCE | prebind SETTLEMENT_TX LAUNCH_TX | verify SETTLEMENT_TX LAUNCH_TX BIND_TX');
  const artifacts=compileReceiptRelease();
  if(mode==='plan'){
    console.log(JSON.stringify(await plan(artifacts,operator,previous.sale,Number(args[0])),null,2));
    return;
  }
  const provider=new e.JsonRpcProvider('https://rpc.botchain.ai');
  try{
    const verified=await verify(provider,artifacts,operator,previous,args,mode==='prebind');
    if(mode==='prebind'){
      console.log(JSON.stringify(verified,null,2));
      return;
    }
    const config=structuredClone(require('../../closed-beta/ilo-config.json'));
    check(config['bot-usdt'].sale===previous.sale && !config['bot-usdt'].vault && !config['bot-usdt'].agr,
      'Review the current token and vault configuration before switching');
    Object.assign(config['bot-usdt'],verified.route);
    console.log(JSON.stringify({...verified,config,releaseModule:'export default '+JSON.stringify(verified.route,null,2)+';'},null,2));
  }finally{provider.destroy();}
}
module.exports={plan,verify};
if(require.main===module)main().catch(err=>{console.error(err.shortMessage||err.message);process.exitCode=1;});
