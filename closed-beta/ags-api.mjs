import {tokenABI,treasury,parseInput} from './program-api.mjs';
export {parseInput};
const hubABI=[
  ...['agr','USDT','treasury','implementation'].map(n=>'function '+n+'() view returns(address)'),
  ...['projectOf','founderOf','referrerOf'].map(n=>'function '+n+'(address) view returns(address)'),
  'function join(address)','function setLink(address,bool)','function links(address,address) view returns(bool)',
  'function linkedShare(address,address,address) view returns(uint256)'
];
const projectABI=[
  ...['hub','ags','agr','founder','voting'].map(n=>'function '+n+'() view returns(address)'),
  ...['totalILO','freeRewards','collateral','MIN_ILO','OPEN_USDT','TERM','EXIT_FEE_BPS'].map(n=>'function '+n+'() view returns(uint256)'),
  ...['orders','stakeCount','referrals'].map(n=>'function '+n+'(address) view returns(uint256)'),
  'function series(uint256) view returns(uint256 units,uint256 backing,uint256 unlockAt)',
  'function stage() view returns(uint8)','function stakingOpen() view returns(bool)','function minimumPrice(uint256,uint256) view returns(uint256)',
  'function stakeQuote(address,uint256,bool) view returns(uint256 baseBps,uint256 share,uint256 base,uint256 bonus)',
  'function stakeAt(address,uint256) view returns(tuple(uint256 principal,uint256 reward,uint256 unlockAt))',
  'function subscribe(uint256,uint8,uint256)','function stake(uint256,bool,bool,uint256,uint256)','function claimILO(uint256,uint256)',
  'function collectReferral()','function fundRewards(uint256)','function withdraw(uint256)'
];
const agsABI=[
  'function program() view returns(address)','function symbol() view returns(string)','function unitsOf(address) view returns(uint256)',
  'function ownedCount(address) view returns(uint256)','function ownedAt(address,uint256) view returns(uint256)',
  'function shareWad(address) view returns(uint256)','function balanceOf(address,uint256) view returns(uint256)',
  'function locks(address) view returns(uint256 units,uint256 until)',
  'function offers(address,uint256) view returns(uint256 units,uint256 price,uint256 expiry,uint256 nonce)',
  'function list(uint256,uint256,uint256,uint256)','function buy(address,uint256,uint256,uint256)','function cancel(uint256)',
  'function safeTransferFrom(address,address,uint256,uint256,bytes)'
];
export async function registry(provider,address,chain){
  if((await provider.getNetwork()).chainId!==chain.id)throw Error('BOT 메인넷을 선택해 주세요.');
  const hub=new ethers.Contract(ethers.getAddress(address),hubABI,provider);
  const [stable,vault,asset,impl]=await Promise.all([hub.USDT(),hub.treasury(),hub.agr(),hub.implementation()]);
  const usdt=new ethers.Contract(stable,tokenABI,provider),agr=new ethers.Contract(asset,tokenABI,provider);
  if(stable!==ethers.getAddress(chain.assets[0].address)||vault!==treasury||await provider.getCode(impl)==='0x'||
     await usdt.decimals()!==6n||await agr.decimals()!==9n)throw Error('공개한 모집 조건과 계약이 일치하지 않습니다.');
  return {hub,usdt,agr,provider};
}
export async function openProject(reg,address){
  const p=new ethers.Contract(ethers.getAddress(address),projectABI,reg.provider);
  const founder=await reg.hub.founderOf(p.target);
  if(founder===ethers.ZeroAddress)throw Error('프로젝트 주소를 확인하세요.');
  const [owner,hub,asset,receipt,floor,gate,term,fee,nft]=await Promise.all([p.founder(),p.hub(),p.agr(),p.ags(),p.MIN_ILO(),p.OPEN_USDT(),p.TERM(),p.EXIT_FEE_BPS(),p.voting()]);
  const ags=new ethers.Contract(receipt,agsABI,reg.provider);
  if(owner!==founder||hub!==reg.hub.target||asset!==reg.agr.target||await ags.program()!==p.target||await ags.symbol()!=='AGS'||
     floor!==100000000n||gate!==60000000000n||term!==2592000n||fee!==500n)throw Error('공개한 모집 조건과 계약이 일치하지 않습니다.');
  const voting=new ethers.Contract(nft,['function getVotes(address) view returns(uint256)','function balanceOf(address) view returns(uint256)'],reg.provider);
  return {...reg,p,ags,founder,voting};
}
export async function spendPlan(token,who,spender,amount,opt={}){
  if(await token.balanceOf(who,opt)<amount)return {reason:'잔액 부족'};
  const allowance=await token.allowance(who,spender,opt);
  if(allowance>=amount)return null;
  return {contract:token,method:'approve',args:[spender,allowance?0n:amount],label:allowance?'기존 승인 초기화':'입력 금액 승인'};
}
