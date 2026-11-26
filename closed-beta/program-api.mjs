export const tokenABI = ['function balanceOf(address) view returns(uint256)','function decimals() view returns(uint8)',
  'function allowance(address,address) view returns(uint256)','function approve(address,uint256) returns(bool)'];
const abi = [
  ...['agr','USDT','treasury','gsAGR','voting'].map(n=>'function '+n+'() view returns(address)'),
  ...['totalILO','freeRewards','OPEN_USDT','EXIT_FEE_BPS','TERM','usdtPerAgr','MIN_ILO'].map(n=>'function '+n+'() view returns(uint256)'),
  'function stage() view returns(uint8)','function stageBoundary(uint256) view returns(uint256)',
  'function stakingOpen() view returns(bool)','function quote(uint256) view returns(uint256)',
  'function stakeQuote(uint256) view returns(uint256 rateBps,uint256 reward)',
  'function lotCount(address) view returns(uint256)','function stakeCount(address) view returns(uint256)',
  'function lotAt(address,uint256) view returns(tuple(uint256 amount,uint256 unlockAt))',
  'function stakeAt(address,uint256) view returns(tuple(uint256 principal,uint256 reward,uint256 unlockAt))',
  'function subscribe(uint256,uint8,uint256)','function stakeAGR(uint256,uint256,uint256)','function buyAndStake(uint256,uint256,uint256)',
  'function claimILO(uint256)','function withdraw(uint256)','function fundRewards(uint256)'
];
export const treasury='0x5dC9cd28dBe17DC11e3DcEB0623C22b551b102b4';
export async function bindProgram(provider, address, chain) {
  if ((await provider.getNetwork()).chainId!==chain.id) throw Error('BOT 메인넷을 선택해 주세요.');
  const program=new ethers.Contract(ethers.getAddress(address),abi,provider);
  const [asset,stable,vault,price,gate,term,fee,minimum,start,end,receipt,nft]=await Promise.all([
    program.agr(),program.USDT(),program.treasury(),program.usdtPerAgr(),program.OPEN_USDT(),program.TERM(),
    program.EXIT_FEE_BPS(),program.MIN_ILO(),program.stageBoundary(0),program.stageBoundary(10),program.gsAGR(),program.voting()]);
  const usdt=new ethers.Contract(stable,tokenABI,provider), agr=new ethers.Contract(asset,tokenABI,provider);
  const authority=['function program() view returns(address)','function balanceOf(address) view returns(uint256)'];
  const gsAGR=new ethers.Contract(receipt,authority,provider);
  const voting=new ethers.Contract(nft,[...authority,'function getVotes(address) view returns(uint256)'],provider);
  const [receiptProgram,voteProgram,usdDecimals,agrDecimals]=await Promise.all([
    gsAGR.program(),voting.program(),usdt.decimals(),agr.decimals()]);
  if(stable!==ethers.getAddress(chain.assets[0].address)||vault!==treasury||price!==12000000n||gate!==60000000000n||
     minimum!==100000000n||term!==2592000n||fee!==500n||start!==1796428800n||end!==BigInt(Date.UTC(2031,11,5)/1000)||
     receiptProgram!==program.target||voteProgram!==program.target||usdDecimals!==6n||agrDecimals!==9n)
    throw Error('공개한 모집 조건과 계약이 일치하지 않습니다.');
  return {program,usdt,agr,gsAGR,voting};
}
export function parseInput(raw,decimals) {
  const s=raw.trim().replace(',','.');
  return new RegExp('^\\d{1,18}(\\.\\d{1,'+decimals+'})?$').test(s) ? ethers.parseUnits(s,decimals) : 0n;
}
export async function readPosition(contracts, provider, who, mode, n, page=0) {
  const {program,agr,usdt}=contracts, ilo=mode==='ilo', token=mode==='stake'?agr:usdt;
  const block=await provider.getBlock('latest');
  if(!block) throw Error('최근 블록을 조회할 수 없습니다.');
  const opt={blockTag:block.number};
  const [stage,open,total,free,count,balance,allowance,principal,receipts,badges,votes]=await Promise.all([
    program.stage(opt),program.stakingOpen(opt),program.totalILO(opt),program.freeRewards(opt),
    ilo?program.lotCount(who,opt):program.stakeCount(who,opt),token.balanceOf(who,opt),
    token.allowance(who,program.target,opt),mode==='buy'?program.quote(n,opt):n,
    contracts.gsAGR.balanceOf(who,opt),contracts.voting.balanceOf(who,opt),contracts.voting.getVotes(who,opt)]);
  const [rate,reward]=ilo?[0n,0n]:await program.stakeQuote(principal,opt);
  const take=5, newest=count-1n-BigInt(page*take);
  const ids=Array.from({length:take},(_,i)=>newest-BigInt(i)).filter(id=>id>=0n);
  const rows=await Promise.all(ids.map(async id=>{
    const pos=ilo?await program.lotAt(who,id,opt):await program.stakeAt(who,id,opt);
    return {id,amount:ilo?pos.amount:pos.principal,reward:ilo?0n:pos.reward,unlockAt:pos.unlockAt};
  }));
  return {stage,open,total,free,count,balance,allowance,principal,rate,reward,rows,receipts,badges,votes,now:BigInt(block.timestamp),
    units:ilo&&stage ? n*(11n-stage)*1000000000n/12000000n : 0n};
}
export function decide(s,mode,n) {
  if(mode==='ilo' ? !s.stage : !s.open) return [null,'모집 준비 중'];
  if(!n || (mode==='ilo' && n<100000000n)) return [null,mode==='ilo'?'최소 100 USDT':'참여 금액 입력'];
  if(mode!=='ilo' && (!s.reward || s.reward>s.free)) return [null,'보상 재원 부족'];
  if(s.balance<n) return [null,'잔액 부족'];
  if(s.allowance<n) return s.allowance ? ['reset','기존 승인 초기화'] : ['approve','입력 금액 승인'];
  return mode==='ilo'?['subscribe','ILO 참여하기']:[mode==='buy'?'buyAndStake':'stakeAGR','스테이킹 참여'];
}
