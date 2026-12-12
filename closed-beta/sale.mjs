export const saleABI = [
  'function subscriptionUSDR() view returns(address)', 'function subscriptionReady() view returns(bool)',
  'function settlement() view returns(address)',
  'function referralRegistry() view returns(address)', 'function referralCredit(address) view returns(uint256)',
  'function claimReferral()', 'function regularPrice() view returns(uint256)', 'function regularOpen() view returns(bool)',
  'function directReferralBps() view returns(uint256)', 'function regularOrders(address) view returns(uint256)',
  'function referralRatesBps() view returns(uint16[10])',
  'function buyRegular(uint256,uint256)',
  'function receiptVersion() view returns(uint256)','function previousSale() view returns(address)',
  'function paymentToken() view returns(address)',
  'function USDT() view returns(address)', 'function gsAGR() view returns(address)', 'function agr() view returns(address)',
  'function sponsor() view returns(address)', 'function finalized() view returns(bool)',
  'function startsAt() view returns(uint64)', 'function endsAt() view returns(uint64)', 'function settleBy() view returns(uint64)',
  'function MIN_PER_CALL() view returns(uint256)', 'function MAX_PER_ADDRESS() view returns(uint256)',
  'function SOFT_CAP() view returns(uint256)', 'function HARD_CAP() view returns(uint256)',
  'function usdtPerLot() view returns(uint256)', 'function gsAgrPerLot() view returns(uint256)', 'function treasury() view returns(address)', 'function totalRaised() view returns(uint256)',
  'function contributed(address) view returns(uint256)', 'function rewardCredit(address) view returns(uint256)',
  'function refunded(address) view returns(bool)', 'function usedOrder(address,bytes32) view returns(bool)',
  'function claimableReward(address) view returns(uint256)', 'function subscribe(bytes32,uint256)', 'function refund()', 'function claimRewards()'
];
const tokenABI = ['function decimals() view returns(uint8)','function balanceOf(address) view returns(uint256)',
  'function allowance(address,address) view returns(uint256)','function approve(address,uint256) returns(bool)'];
const receiptABI = ['function issuer() view returns(address)','function agr() view returns(address)',
  'function decimals() view returns(uint8)','function balanceOf(address) view returns(uint256)'];

const registryABI = [
  'function members(address) view returns(uint256 level,address referrer)',
  'function referrerOf(address) view returns(address)',
  'function childrenOf(address,uint256,uint256) view returns(uint256 total,uint256 off,address[] page)',
  'function rootReferrer() view returns(address)',
  'function validInvite(address,bytes) view returns(bool)',
  'function join(address,bytes)'
];
export const rootReferrer = '0xfba46849FF30982b7cF1747780f4B13669f122Cb';
export function signInvite(signer,chainId,registry,referrer) {
  return signer.signTypedData({name:'Aegora ILO',version:'1',chainId,verifyingContract:registry},
    {ReferralInvite:[{name:'referrer',type:'address'}]}, {referrer});
}
export const pageSize = 10n;

export function inviteFrom(url) {
  const params = url.searchParams;
  const values = [...params.getAll('ref'), ...params.getAll('recommId')];
  if (!values.length) return null;
  const asset = params.get('refAsset') || params.get('asset') || 'bot-usdt';
  const first = values[0];
  const valid = values.every(value => ethers.isAddress(value) && ethers.getAddress(value) !== ethers.ZeroAddress &&
    value.toLowerCase() === first.toLowerCase());
  const signatures = params.getAll('sig');
  const signature = signatures.length === 1 && /^0x(?:[0-9a-f]{2})+$/i.test(signatures[0]) ? signatures[0] : null;
  return {asset, address:valid ? ethers.getAddress(first) : null, signature};
}

export function inviteLink(source, asset, who, signature) {
  const url = new URL(source);
  url.search = ''; url.hash = '';
  url.searchParams.set('asset',asset);
  url.searchParams.set('ref',who);
  url.searchParams.set('sig',signature);
  return url.href;
}

async function optionalAddress(read) {
  try {
    return await read;
  } catch (error) {
    // Earlier deployments lack this selector. Keep transport failures visible.
    if ((error.code === 'CALL_EXCEPTION' && error.data === '0x') ||
        (error.code === 'BAD_DATA' && error.value === '0x')) return null;
    throw error;
  }
}

export async function readSale(provider, cfg, chain, account, offset = 0n, branch = account, invite = null) {
  const sale = new ethers.Contract(cfg.sale,saleABI,provider);
  const symbol = chain.id === 677n ? 'USDT' : chain.id === 137n ? 'USDC' : null;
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
  const names = ['sponsor','finalized','startsAt','endsAt','settleBy','MIN_PER_CALL','MAX_PER_ADDRESS',
    'SOFT_CAP','HARD_CAP','usdtPerLot','gsAgrPerLot','treasury','totalRaised'];
  const values = await Promise.all(names.map(name=>sale[name](options)));
  const s = {...Object.fromEntries(names.map((name,i)=>[name,values[i]])), symbol,now:BigInt(block.timestamp),sale,token,receipt};
  s.assetAddress = agr;
  s.directAgr = s.usdtPerLot===24000000n && (s.gsAgrPerLot===1000000000n || (chain.id===677n && [2000000000n,4000000000n].includes(s.gsAgrPerLot)));
  if (s.directAgr) {
    [s.regularPrice,s.regularOpen,s.referralBps] = await Promise.all([
      sale.regularPrice(options),sale.regularOpen(options),sale.directReferralBps(options)
    ]);
    if (s.referralBps === 500n) {
      s.referralRates = await sale.referralRatesBps(options);
      const expected = [500n, 200n, 100n, 50n, 40n, 35n, 30n, 20n, 15n, 10n];
      if (s.SOFT_CAP !== 0n || s.settleBy !== 0n || !expected.every((bps, i) => s.referralRates[i] === bps))
        throw Error('공개한 모집 조건과 계약이 일치하지 않습니다.');
    }
    if ((s.gsAgrPerLot===4000000000n ? s.startsAt!==1796515200n : s.startsAt!==1796428800n) || s.regularPrice!==12000000n || (!s.referralRates && s.referralBps!==1000n) ||
        s.regularOpen!==(s.finalized && s.now>=s.endsAt)) throw Error('공개한 모집 조건과 계약이 일치하지 않습니다.');
  }
  if((!s.directAgr && (s.usdtPerLot!==12000000n || s.gsAgrPerLot!==2000000000n)) ||
     (chain.id===677n && s.treasury!=='0x5dC9cd28dBe17DC11e3DcEB0623C22b551b102b4') ||
     s.treasury===ethers.ZeroAddress ||
     ![1795824000n,1796428800n,1796515200n].includes(s.startsAt) || s.endsAt!==1801785600n) throw Error('공개한 모집 조건과 계약이 일치하지 않습니다.');
  const registryAddress = await optionalAddress(sale.referralRegistry(options));
  s.registry = registryAddress ? new ethers.Contract(registryAddress,registryABI,provider) : null;
  s.root = s.registry ? await optionalAddress(s.registry.rootReferrer(options)) : null;
  s.inviteOnly = s.root === rootReferrer;
  s.spender = sale.target;
  if (chain.id === 677n) {
    s.usdr = await optionalAddress(sale.subscriptionUSDR(options));
    if (s.usdr && s.usdr !== ethers.ZeroAddress) {
      const settlement = new ethers.Contract(await sale.settlement(options),[
        'function agr() view returns(address)', 'function usdr() view returns(address)', 'function USDT() view returns(address)'
      ],provider);
      const stable = new ethers.Contract(s.usdr,tokenABI,provider);
      const [issuedAgr, issuedUsdr, payment, decimals, ready] = await Promise.all([
        settlement.agr(options),settlement.usdr(options),settlement.USDT(options),stable.decimals(options),sale.subscriptionReady(options)
      ]);
      if (s.gsAgrPerLot !== 4000000000n || issuedAgr !== agr || issuedUsdr !== s.usdr || payment !== usdt || decimals !== 6n)
        throw Error('모집 계약과 참여 자산을 확인할 수 없습니다.');
      if(cfg.receiptVersion===1){
        if(await sale.receiptVersion(options)!==1n || await sale.previousSale(options)!==cfg.previousSale ||
          issuedAgr!==cfg.agrToken || issuedUsdr!==cfg.usdrToken || settlement.target!==cfg.settlement ||
          registryAddress!==cfg.registry)throw Error('모집 계약과 참여 자산을 확인할 수 없습니다.');
        s.receiptIlo=true;
        const old=new ethers.Contract(cfg.previousSale,saleABI,provider);
        [s.previousRaised,s.previousPaid]=await Promise.all([old.totalRaised(options),account?old.contributed(account,options):0n]);
      }
      s.immediate = true;
      s.ready = ready;
      s.spender = settlement.target;
      if (account) s.usdrBalance = await stable.balanceOf(account,options);
    }
  }
  if ((cfg.receiptVersion===1 && !s.receiptIlo) || (s.gsAgrPerLot === 4000000000n && !s.immediate)) throw Error('모집 계약과 참여 자산을 확인할 수 없습니다.');
  if (account) {
    [s.contributed,s.credit,s.refunded,s.balance,s.allowance,s.receipts] = await Promise.all([
      sale.contributed(account,options), (s.finalized && s.directAgr && s.gsAgrPerLot===2000000000n ? sale.claimableReward(account,options) : sale.rewardCredit(account,options)), sale.refunded(account,options),
      token.balanceOf(account,options), token.allowance(account,s.spender,options),receipt.balanceOf(account,options)
    ]);
    if (s.directAgr) {
      const tokenAGR=new ethers.Contract(agr,tokenABI,provider);
      [s.agrBalance,s.regularOrder]=await Promise.all([tokenAGR.balanceOf(account,options),sale.regularOrders(account,options)]);
    }
    if (s.registry) {
      [s.member,s.referralCredit] = await Promise.all([
        s.registry.members(account,options), sale.referralCredit(account,options)
      ]);
      if (s.inviteOnly && s.member.level === 0n && invite?.address && invite.signature && invite.address !== account)
        s.inviteValid = await s.registry.validInvite(invite.address,invite.signature,options);
      if (branch) {
        s.children = await s.registry.childrenOf(branch,offset,pageSize,options);
        s.branch = branch;
        s.branchParent = branch === account ? s.member.referrer : await s.registry.referrerOf(branch,options);
        s.grandparent = s.member.level > 2n ? await s.registry.referrerOf(s.member.referrer,options) : ethers.ZeroAddress;
      }
    }
  }
  return s;
}
export function phase(s) {
  if (s.regularOpen) return 'AGR 일반 판매';
  if (s.finalized) return '정산 완료';
  if ((s.settleBy !== 0n && s.now >= s.settleBy) || (s.now >= s.endsAt && s.totalRaised < s.SOFT_CAP)) return '납입금 청구 가능';
  if (s.now >= s.endsAt || s.totalRaised+(s.previousRaised??0n) >= s.HARD_CAP) return '정산 대기';
  if (s.now < s.startsAt || (s.immediate ? !s.ready : s.sponsor === ethers.ZeroAddress)) return '모집 준비 중';
  return '모집 중';
}
export function decision(s, amount) {
  const p=phase(s);
  if (s.finalized && s.credit>0n) return ['claimRewards',s.directAgr?'AGR 수령':'gsAGR 발행받기'];
  if (s.finalized && s.referralCredit > 0n) return ['claimReferral','추천 수당 수령'];
  if (p==='납입금 청구 가능' && s.contributed>0n && !s.refunded) return ['refund',s.symbol+' '+ '납입금 수령'];
  if (s.regularOpen || (s.now < s.endsAt && !s.finalized && s.totalRaised < s.HARD_CAP)) {
    if (s.registry && s.member?.level === 0n)
      return s.inviteOnly && s.inviteValid ? ['join','추천인 등록'] : [null,'유효한 추천 링크가 필요합니다.'];
    if (!s.registry && !s.contributed) return [null,'이 모집 계약은 추천 가입을 지원하지 않습니다.'];
  }
  if (!s.regularOpen && p!=='모집 중') return [null,p];
  if (!amount) return [null,'참여 금액 입력'];
  if (!s.regularOpen && (amount<s.MIN_PER_CALL || amount+s.contributed+(s.previousPaid??0n)>s.MAX_PER_ADDRESS || amount+s.totalRaised+(s.previousRaised??0n)>s.HARD_CAP))
    return [null,'참여 한도를 확인하세요'];
  if (s.balance<amount) return [null,s.symbol+' '+ '잔액 부족'];
  if (s.allowance<amount) return s.allowance>0n ? ['reset','기존 승인 초기화'] : ['approve','입력 금액 승인'];
  return s.regularOpen ? ['buyRegular','AGR 구매'] : ['subscribe','ILO 참여하기'];
}
