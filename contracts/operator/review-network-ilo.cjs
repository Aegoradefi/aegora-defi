'use strict';
// Read-only validation of the three new ILOs. No provider or live sale defaults.
const e = require('ethers');
const {compileNetworkILO} = require('./compile-network-ilo.cjs');
let compiled;
const policy=Object.freeze({
  caps:Object.freeze([60000,60000,80000]),
  walletCaps:Object.freeze([15000,15000,20000]),
  hash:'0xe7db9bd5e0c85b203374f298921298f130ad440a6cdd39d016264f49a101a11d'
});
const chains = [
  [677,'0xaBabc7Ddc03e501d190C676BF3d92ef0e6e87a3C','0x34b7b11AD27DDb2d0d0913838B6CBC974Ef65DF2'],
  [56,'0x55d398326f99059fF775485246999027B3197955',null],
  [137,'0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359','0xa102E3fdD64c88765A77F3a6B5DF20eef4a1512d']
];
const operator = '0x4697F6d7f01E04D2Ae066C3f8183415cAFe10D0C';
const root = '0xfba46849FF30982b7cF1747780f4B13669f122Cb';
const revenue = '0x524b999661CA6b83d39c03c79Cb279aB634f9598';
function check(ok,why) { if (!ok) throw Error(why); }

function allocation(caps,walletCaps) {
  for (const [values,limit] of [[caps,200000],[walletCaps,50000]]) {
    check(Array.isArray(values) && values.length===3 &&
      [...values].every(x=>Number.isSafeInteger(x) && x>=100 && x<=limit) &&
      values.reduce((a,b)=>a+b,0)<=limit,'allocation');
  }
  check(walletCaps.every((x,i)=>x<=caps[i]),'wallet allocation');
  const hash=e.keccak256(e.AbiCoder.defaultAbiCoder().encode(['uint256[3]','uint256[3]'],[caps,walletCaps]));
  check(hash===policy.hash,'allocation mismatch');
  return hash;
}

// Use one reviewed, finalized creation hash per chain. This checks the selected deployments,
// not the absence of other sales, RPC honesty, payment token upgrades or operational approvals.
async function reviewDeployments({sources,caps,walletCaps}) {
  const hash = allocation(caps,walletCaps);
  check(Array.isArray(sources) && sources.length===3,'three sources required');
  const build = compiled ??= compileNetworkILO();
  const factory = new e.ContractFactory(build.abi,build.bytecode);
  return Promise.all(chains.map(async ([chainId,asset,existing],i)=>{
    const source=sources.find(x=>x.chainId===chainId);
    check(source && e.isHexString(source.txHash,32),'missing deployment');
    const {provider,txHash}=source;
    const [network,tx,receipt,block] = await Promise.all([
      provider.send('eth_chainId',[]),provider.getTransaction(txHash),
      provider.getTransactionReceipt(txHash),provider.getBlock('finalized')
    ]);
    const id=BigInt(chainId);
    check(BigInt(network)===id && tx?.chainId===id && receipt?.status===1 && block &&
      tx.hash===txHash && receipt.hash===txHash && receipt.blockNumber<=block.number &&
      (await provider.getBlock(receipt.blockNumber))?.hash===receipt.blockHash,'chain or finality');
    const sale=e.getCreateAddress({from:operator,nonce:tx.nonce});
    const expected=await factory.getDeployTransaction(chainId,caps,walletCaps);
    check(tx.from===operator && tx.to===null && tx.value===0n && tx.data===expected.data &&
      receipt.contractAddress===sale,'creation or allocation mismatch');
    if(chainId===137){
      const {verifyPriorV2}=await import('./polygon-ilo-order.mjs');
      const {verifyPolygonReceipt}=require('./polygon-ilo-receipt.cjs');
      const read=(method,params)=>provider.send(method,params);
      await verifyPriorV2(read,source.v2TxHash,tx.nonce,receipt.blockNumber);
      const recorded=await verifyPolygonReceipt(read,txHash,build);
      check(recorded.blockHash===receipt.blockHash && BigInt(recorded.blockNumber)===BigInt(receipt.blockNumber),
        'conflicting Polygon ILO blocks');
    }
    const child=nonce=>e.getCreateAddress({from:sale,nonce});
    const registry=existing || child(1), usdr=child(existing?1:2), agr=child(existing?2:3);
    const ledger=new e.Contract(sale,build.abi,provider);
    const members=new e.Contract(registry,build.membershipABI,provider);
    const unit=chainId===56?10n**18n:10n**6n;
    const terms={allocationHash:hash,receiptVersion:4n,custodyOnly:true,EXTERNAL_BPS:0n,
      operator,revenueVault:revenue,paymentToken:asset,membershipRegistry:registry,usdr,agr,
      paymentScale:unit/1000000n,MIN_PER_CALL:100n*unit,MAX_PER_ADDRESS:BigInt(walletCaps[i])*unit,
      HARD_CAP:BigInt(caps[i])*unit,startsAt:0n,endsAt:1801785600n,totalRaised:0n,finalized:false,
      commonReserve:0n,outstandingPrincipal:0n,subscriptionReady:false};
    const at={blockTag:block.number};
    check(block.timestamp<Number(terms.endsAt),'expired');
    await Promise.all(Object.entries(terms).map(async ([name,value])=>{
      check(await ledger[name](at)===value,'unexpected '+name);
    }));
    const [level,parent]=await members.members(root,at);
    check(await members.rootReferrer(at)===root && level===1n && parent===e.ZeroAddress,'registry');
    const payment=new e.Contract(asset,['function decimals() view returns(uint8)'],provider);
    check(await payment.decimals(at)===(chainId===56?18n:6n),'payment precision');
    const [stable,units]=await ledger.quote(120n*unit,at);
    check(stable===108000000n && units===20000000000n,'quote');
    for (const [address,precision] of [[usdr,6n],[agr,9n]]) {
      const receiptToken=new e.Contract(address,build.assetABI,provider);
      check(await receiptToken.issuer(at)===sale && await receiptToken.decimals(at)===precision &&
        await receiptToken.totalSupply(at)===0n,'issued token');
    }
    check((await provider.getBlock(block.number))?.hash===block.hash &&
      BigInt(await provider.send('eth_chainId',[]))===id,'block or chain changed');
    return {chainId,block:block.number,blockHash:block.hash,sale,registry,asset,usdr,agr,allocationHash:hash};
  }));
}
function networkIdentity(chainId) {
  const row=chains.find(([id])=>id===chainId);
  check(row,'unsupported chain');
  return {operator,asset:row[1],registry:row[2]};
}
module.exports={allocation,reviewDeployments,networkIdentity,policy};
