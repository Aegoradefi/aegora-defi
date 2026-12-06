const {ethers}=require('ethers');
const artifacts=require('../../closed-beta/operator/deploy-artifacts.json');
const config=require('../../closed-beta/ilo-config.json');

async function verifiedConfig(provider, settlementTx, launchTx) {
  globalThis.ethers=ethers;
  const {network,deployed,operatingWallet,exitReserveWallet,treasury,operator,USDT}=await import('../../closed-beta/operator/transactions.mjs');
  await network(provider);
  const [settle, launch, block]=await Promise.all([
    deployed(provider,settlementTx,artifacts.BotSettlement,2),
    deployed(provider,launchTx,artifacts.ClosedBetaLaunch,1),
    provider.getBlock('finalized')
  ]);
  if (!block) throw Error('Awaiting a finalized BOT block.');
  const at={blockTag:block.number};
  const [sale,gsAGR,linked,operating,reserve,authority,sponsor,payment,stable,agr]=await Promise.all([
    launch.sale(at),launch.gsAGR(at),settle.sale(at),settle.operatingWallet(at),
    settle.exitReserveWallet(at),settle.treasury(at),settle.inventorySponsor(at),
    settle.USDT(at),settle.usdr(at),settle.agr(at)
  ]);
  if (linked!==sale || operating!==operatingWallet || reserve!==exitReserveWallet ||
      authority!==treasury || sponsor!==operator || payment!==USDT)
    throw Error('The finalized sale binding or settlement wallets do not match this release.');
  const {saleABI}=await import('../../closed-beta/sale.mjs');
  const offering=new ethers.Contract(sale,saleABI,provider);
  const receipt=new ethers.Contract(gsAGR,['function issuer() view returns(address)'],provider);
  const [back,issued,receiptAddr,issuer,stableAddr,ready]=await Promise.all([
    offering.settlement(at),offering.agr(at),offering.gsAGR(at),receipt.issuer(at),
    offering.subscriptionUSDR(at),offering.subscriptionReady(at)
  ]);
  if (back!==settle.target || issued!==agr || receiptAddr!==gsAGR || issuer!==sale ||
      stableAddr!==stable || !ready) throw Error('The sale and issued tokens are not linked at the finalized block.');
  const existing=config['bot-usdt'];
  if ((existing.sale && existing.sale!==sale) || (existing.gsAGR && existing.gsAGR!==gsAGR))
    throw Error('Existing BOT registration differs from the verified deployment.');
  return {...config,'bot-usdt':{...existing,sale,gsAGR}};
}

module.exports={verifiedConfig};
if (require.main===module) {
  const provider=new ethers.JsonRpcProvider('https://rpc.botchain.ai');
  verifiedConfig(provider,...process.argv.slice(2)).then(result=>console.log(JSON.stringify(result,null,2)))
    .catch(err=>{console.error(err.shortMessage||err.message);process.exitCode=1;})
    .finally(()=>provider.destroy());
}
