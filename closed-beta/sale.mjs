export const saleABI = [
  'function paymentToken() view returns(address)',
  'function USDT() view returns(address)', 'function gsAGR() view returns(address)', 'function agr() view returns(address)',
  'function directReferralBps() view returns(uint256)', 'function regularPrice() view returns(uint256)', 'function claimableReward(address) view returns(uint256)', 'function sponsor() view returns(address)', 'function finalized() view returns(bool)',
  'function startsAt() view returns(uint64)', 'function endsAt() view returns(uint64)', 'function settleBy() view returns(uint64)',
  'function MIN_PER_CALL() view returns(uint256)', 'function MAX_PER_ADDRESS() view returns(uint256)',
  'function SOFT_CAP() view returns(uint256)', 'function HARD_CAP() view returns(uint256)',
  'function usdtPerLot() view returns(uint256)', 'function gsAgrPerLot() view returns(uint256)', 'function treasury() view returns(address)', 'function totalRaised() view returns(uint256)',
  'function contributed(address) view returns(uint256)', 'function rewardCredit(address) view returns(uint256)',
  'function refunded(address) view returns(bool)', 'function usedOrder(address,bytes32) view returns(bool)',
  'function subscribe(bytes32,uint256)', 'function refund()', 'function claimRewards()'
];
const tokenABI = ['function decimals() view returns(uint8)','function balanceOf(address) view returns(uint256)',
  'function allowance(address,address) view returns(uint256)','function approve(address,uint256) returns(bool)'];
const receiptABI = ['function issuer() view returns(address)','function agr() view returns(address)',
  'function decimals() view returns(uint8)','function balanceOf(address) view returns(uint256)'];

export async function readSale(provider, cfg, chain, account) {
  const sale = new ethers.Contract(cfg.sale,saleABI,provider);
  const symbol = chain.id === 677n ? 'USDT' : null;
  const asset = chain.assets.find(asset => asset.symbol === symbol);
  if (!symbol || !asset) throw Error('참여 네트워크를 확인해 주세요.');
  const token = new ethers.Contract(asset.address,tokenABI,provider);
  const receipt = new ethers.Contract(cfg.gsAGR,receiptABI,provider);
  const network = await provider.getNetwork();
  if (network.chainId !== chain.id) throw Error('참여 네트워크를 확인해 주세요.');
  const block = await provider.getBlock('latest');
  if (!block) throw Error('최근 블록을 조회할 수 없습니다.');
  const options = {blockTag:block.number};
  const [usdt, gsAGR, agr, issuer, backing, usdtDecimals, receiptDecimals] = await Promise.all([
    (chain.id === 677n ? sale.USDT(options) : sale.paymentToken(options)), sale.gsAGR(options), sale.agr(options), receipt.issuer(options), receipt.agr(options),
    token.decimals(options), receipt.decimals(options)
  ]);
  if (usdt !== token.target || gsAGR !== receipt.target || issuer !== sale.target || agr !== backing ||
      usdtDecimals !== 6n || receiptDecimals !== 9n) throw Error('모집 계약과 참여 자산을 확인할 수 없습니다.');
  const names = ['regularPrice','directReferralBps','sponsor','finalized','startsAt','endsAt','settleBy','MIN_PER_CALL','MAX_PER_ADDRESS',
    'SOFT_CAP','HARD_CAP','usdtPerLot','gsAgrPerLot','treasury','totalRaised'];
  const values = await Promise.all(names.map(name=>sale[name](options)));
  const s = {...Object.fromEntries(names.map((name,i)=>[name,values[i]])), symbol,now:BigInt(block.timestamp),sale,token,receipt};
  if(s.regularPrice!==12000000n || s.directReferralBps!==1000n || s.usdtPerLot!==24000000n || s.gsAgrPerLot!==2000000000n ||
     (chain.id===677n && s.treasury!=='0x5dC9cd28dBe17DC11e3DcEB0623C22b551b102b4') ||
     s.treasury===ethers.ZeroAddress ||
     s.startsAt!==1796428800n || s.endsAt!==1801785600n) throw Error('공개한 모집 조건과 계약이 일치하지 않습니다.');
  if (account) {
    [s.contributed,s.credit,s.refunded,s.balance,s.allowance,s.receipts] = await Promise.all([
      sale.contributed(account,options), (s.finalized ? sale.claimableReward(account,options) : sale.rewardCredit(account,options)), sale.refunded(account,options),
      token.balanceOf(account,options), token.allowance(account,sale.target,options),new ethers.Contract(agr,tokenABI,provider).balanceOf(account,options)
    ]);
  }
  return s;
}
export function phase(s) {
  if (s.finalized) return '정산 완료';
  if (s.now >= s.settleBy || (s.now >= s.endsAt && s.totalRaised < s.SOFT_CAP)) return '환불 가능';
  if (s.now >= s.endsAt || s.totalRaised >= s.HARD_CAP) return '정산 대기';
  if (s.now < s.startsAt || s.sponsor === ethers.ZeroAddress) return '모집 준비 중';
  return '모집 중';
}
export function decision(s, amount) {
  const p=phase(s);
  if (p==='정산 완료' && s.credit>0n) return ['claimRewards','AGR 청구하기'];
  if (p==='환불 가능' && s.contributed>0n && !s.refunded) return ['refund',s.symbol+' '+ '환불받기'];
  if (p!=='모집 중') return [null,p];
  if (!amount) return [null,'참여 금액 입력'];
  if (amount<s.MIN_PER_CALL || amount+s.contributed>s.MAX_PER_ADDRESS || amount+s.totalRaised>s.HARD_CAP)
    return [null,'참여 한도를 확인하세요'];
  if (s.balance<amount) return [null,s.symbol+' '+ '잔액 부족'];
  if (s.allowance<amount) return s.allowance>0n ? ['reset','기존 승인 초기화'] : ['approve','입력 금액 승인'];
  return ['subscribe','ILO 참여하기'];
}
