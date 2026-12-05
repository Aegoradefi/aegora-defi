export const FACTORY='0x117115f3B72C8d1989178089A67D0C26f8EE0AA3';
export const USDT='0xaBabc7Ddc03e501d190C676BF3d92ef0e6e87a3C';
export const chainId=677n;
export const treasury='0x5dC9cd28dBe17DC11e3DcEB0623C22b551b102b4';
export const operator='0x4697F6d7f01E04D2Ae066C3f8183415cAFe10D0C';
export const saleEnd=1801785600;
export const poolBps=2000n;
export const settlementDeadline=0;
export const tokenABI=['function balanceOf(address) view returns(uint256)','function decimals() view returns(uint8)',
  'function allowance(address,address) view returns(uint256)','function approve(address,uint256) returns(bool)'];
export const saleABI=['function gsAGR() view returns(address)','function settlement() view returns(address)',
  'function sponsor() view returns(address)','function endsAt() view returns(uint64)','function settleBy() view returns(uint64)',
  'function poolBps() view returns(uint256)','function totalRaised() view returns(uint256)','function HARD_CAP() view returns(uint256)','function SOFT_CAP() view returns(uint256)',
  'function rewardBudget() view returns(uint256)','function fundRewards()','function finalized() view returns(bool)','function finalize()'];
export function units(raw,decimals) {
  const s=String(raw).trim();
  if(!/^\d+(\.\d+)?$/.test(s)) throw Error('양수로 금액과 비율을 입력해 주세요.');
  const n=ethers.parseUnits(s,decimals);
  if(n<=0n)throw Error('0보다 큰 값을 입력해 주세요.');
  return n;
}
export function terms(input,now) {
  const pool=units(input.pool,2);
  if(pool!==poolBps || (input.grace != null && String(input.grace)!=='0') ||
     now>=saleEnd) throw Error('풀 배분율, 정산 기한 또는 모집 마감 시각을 확인해 주세요.');
  return [pool,settlementDeadline];
}
export async function network(provider) {
  if((await provider.getNetwork()).chainId!==chainId)throw Error('TokenPocket에서 BOT 메인넷(677)을 선택해 주세요.');
  const [u,f,d]=await Promise.all([provider.getCode(USDT),provider.getCode(FACTORY),new ethers.Contract(USDT,tokenABI,provider).decimals()]);
  if(u==='0x'||f==='0x'||d!==6n)throw Error('BOT USDT 또는 BDEX V2 팩토리를 확인할 수 없습니다.');
}
export async function deployed(provider,hash,artifact,previousInitHashes=[],constructorBytes=0) {
  if(!ethers.isHexString(hash,32))throw Error('배포 거래 해시를 확인해 주세요.');
  const [tx,r]=await Promise.all([provider.getTransaction(hash),provider.getTransactionReceipt(hash)]);
  if(!r)throw Error('배포 거래의 블록 확인을 기다리고 있습니다. 이전 거래를 확인한 뒤 다시 검토하세요.');
  const originalInit=tx && tx.data.length>2+2*constructorBytes
    ? tx.data.slice(0,tx.data.length-2*constructorBytes) : null;
  if(!tx || tx.chainId!==chainId || tx.to!==null ||
     (!tx.data.toLowerCase().startsWith(artifact.bytecode.toLowerCase()) &&
      !(originalInit && previousInitHashes.includes(ethers.keccak256(originalInit)))))throw Error('해당 버전의 BOT 계약 배포 거래인지 확인해 주세요.');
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
  if(await sale.sponsor()!==ethers.ZeroAddress) {
    const [raised,soft,hard]=await Promise.all([sale.totalRaised(),sale.SOFT_CAP(),sale.HARD_CAP()]);
    const expired=limit!==0n && now>=limit;
    if(raised>=soft && !expired && (now>=end || raised===hard))
      return {label:'모집액 정산 및 유동성 풀 생성',tx:await sale.finalize.populateTransaction()};
    return {done:expired || (now>=end && raised<soft)?'모집이 종료되었습니다. 참여 화면에서 청구 가능한 금액을 확인하세요.':'담보 예치가 완료됐습니다. 모집 일정에 따라 참여할 수 있습니다.'};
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
