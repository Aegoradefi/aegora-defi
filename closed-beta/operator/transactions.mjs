import {operator,USDT,chainId,tokenABI} from '../bot.mjs';
export {operator,USDT,chainId,tokenABI,treasury,network} from '../bot.mjs';
export const operatingWallet='0x1fb7376BE2fCf9c02D4F59f6A8f46D023ba66489';
export const exitReserveWallet='0x04BB135F464671d5F61Dc10b3348C13aFa4d80bb';
export const saleEnd=1801785600;
export const saleABI=['function gsAGR() view returns(address)','function settlement() view returns(address)',
  'function sponsor() view returns(address)','function endsAt() view returns(uint64)','function settleBy() view returns(uint64)',
  'function poolBps() view returns(uint256)','function totalRaised() view returns(uint256)','function HARD_CAP() view returns(uint256)','function SOFT_CAP() view returns(uint256)',
  'function rewardBudget() view returns(uint256)','function fundRewards()','function finalized() view returns(bool)','function finalize()'];
// Recovery only. Pin the previous release by its complete creation code (without constructor arguments).
// New transactions always use the current artifact, never a recovered bytecode prefix.
const previousInit = new Map([
  [2, {length:54010,hash:'0x849fbe574eeaa17300760f6da46e258aabe5125ff7371e09e32198571d4fdff2'}],
  [1, {length:89582,hash:'0x2a869a3c3344bda77d79bc38934e43da8e4bae8e424403f2932b7d44c356a215'}]
]);
function matchesInit(data,artifact,count) {
  if (!ethers.isHexString(data,true) || !previousInit.has(count)) return false;
  const init=data.slice(0,-64*count);
  if (init.toLowerCase()===artifact.bytecode.toLowerCase()) return true;
  const prior=previousInit.get(count);
  const constructor=artifact.abi.find(item=>item.type==='constructor');
  return constructor?.inputs.length===count && init.length===prior.length && ethers.keccak256(init)===prior.hash;
}
export async function deployed(provider,hash,artifact,argumentCount,expectedSender=operator) {
  if (!ethers.isHexString(hash,32)) throw Error('배포 거래 해시를 확인해 주세요.');
  const [tx,r]=await Promise.all([provider.getTransaction(hash),provider.getTransactionReceipt(hash)]);
  if (!r) throw Error('배포 거래의 블록 확인을 기다리고 있습니다.');
  if (!tx || tx.chainId!==chainId || tx.to!==null || tx.from!==expectedSender ||
      !matchesInit(tx.data,artifact,argumentCount))
    throw Error('현재 ILO 버전과 운영 지갑의 배포 거래인지 확인해 주세요.');
  if(r.status!==1)throw Object.assign(Error('이 배포 거래는 실패했습니다.'),{failedReceipt:true});
  if(!r.contractAddress || await provider.getCode(r.contractAddress)==='0x')throw Error('배포된 계약 코드를 찾을 수 없습니다.');
  return new ethers.Contract(r.contractAddress,artifact.abi,provider);
}
export async function fundingPlan(who,provider,settle,saleAddr,now) {
  const sale=new ethers.Contract(saleAddr,saleABI,provider);
  if(await sale.finalized())return {done:'ILO 정산이 완료됐습니다.'};
  const [end,limit]=await Promise.all([sale.endsAt(),sale.settleBy()]);
  if (limit===0n && now>=end && await sale.totalRaised()===0n)
    return {label:'납입 0건으로 모집 마감',tx:await sale.finalize.populateTransaction()};
  if (settle.interface.hasFunction('bindSale')) {
    // The recovered transaction can refer to a fixed-price deployment predating this selector.
    let linked;
    try { linked=await settle.sale(); }
    catch (error) { if (error.code!=='CALL_EXCEPTION' || error.data!=='0x') throw error; }
    if (linked===ethers.ZeroAddress) {
      if (await settle.inventorySponsor()!==who) throw Error('배포한 지갑에서 모집 계약을 연결하세요.');
      return {label:'모집 계약 연결',tx:await settle.bindSale.populateTransaction(saleAddr)};
    }
    if (linked && linked!==saleAddr) throw Error('정산 계약에 연결된 모집 주소가 다릅니다.');
  }
  const immediate = settle.interface.hasFunction('issueSubscription');
  if(immediate || await sale.sponsor()!==ethers.ZeroAddress) {
    const [raised,soft,hard]=await Promise.all([sale.totalRaised(),sale.SOFT_CAP(),sale.HARD_CAP()]);
    const expired=limit!==0n && now>=limit;
    if(raised>=soft && !expired && (now>=end || raised===hard))
      return {label:'실제 모집액 정산 · 추천 재원 10% · 운용금 63% · 출금준비금 27%',tx:await sale.finalize.populateTransaction()};
    return {done:expired || (now>=end && raised<soft)?'모집이 종료되었습니다. 참여 화면에서 청구 가능한 금액을 확인하세요.':immediate?'BOT ILO와 정산 계약 연결 완료 · 누적 납입 '+ethers.formatUnits(raised,6).replace(/\.0$/,'')+' USDT. 웹 신규 납입은 중단 중입니다. 이 단계에 추가 서명은 없습니다.':'담보 예치가 완료됐습니다. 모집 일정에 따라 참여할 수 있습니다.'};
  }
  if(now>=await sale.endsAt())return {done:'모집이 마감되어 신규 담보 예치를 할 수 없습니다.'};
  const agr=new ethers.Contract(await settle.agr(),tokenABI,provider);
  const usdt=new ethers.Contract(USDT,tokenABI,provider);
  const [budget,balance]=await Promise.all([sale.rewardBudget(),agr.balanceOf(who)]);
  async function allowanceStep(token,spender,quantity,symbol,decimals) {
    const allowance=await token.allowance(who,spender);
    if(allowance>=quantity)return null;
    const value=allowance>0n?0n:quantity;
    return {label:symbol+' 사용 승인 '+ethers.formatUnits(value,decimals)+' · 승인 대상 '+spender,
      tx:await token.approve.populateTransaction(spender,value)};
  }
  if(balance<budget) {
    const price=await settle.usdtPerAgr();
    const amount=((budget-balance)*price+999999999n)/1000000000n;
    if(who===await settle.treasury())return {done:'금고와 다른 스폰서 계정에서 담보 AGR를 마련하세요. 필요 AGR '+ethers.formatUnits(budget,9)+' · 금고가 자신에게 USDT를 보내는 방식으로는 AGR를 발행할 수 없습니다.'};
    if(await usdt.balanceOf(who)<amount)return {done:'스폰서 담보가 부족합니다. 필요 AGR '+ethers.formatUnits(budget,9)+' · 현재 보유분에서 추가 취득 시 '+ethers.formatUnits(amount,6)+' USDT가 필요합니다.'};
    const approval=await allowanceStep(usdt,settle.target,amount,'USDT',6);
    if(approval)return approval;
    const id=ethers.solidityPackedKeccak256(['address','address','uint256','uint256'],[who,sale.target,balance,budget]);
    return {label:ethers.formatUnits(amount,6)+' USDT를 금고 '+await settle.treasury()+'로 보내 스폰서용 AGR 취득',
      tx:await settle.depositDirect.populateTransaction(id,amount)};
  }
  return (await allowanceStep(agr,sale.target,budget,'AGR',9)) ||
    {label:ethers.formatUnits(budget,9)+' AGR를 ILO에 스폰서 담보로 예치',tx:await sale.fundRewards.populateTransaction()};
}
