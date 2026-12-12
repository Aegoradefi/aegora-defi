// Deployment identities for read-only checks. This record cannot enable payment.
// The server stores the independent, finalized and operator-confirmed opening.
import {abi,cents,runtimeHash} from '../membership/checkout.mjs';
import {polygonSale} from './polygon.mjs';
import {outputs} from './flow.mjs?v=2';

export const candidate=polygonSale({
  sale:'0x997FA9744DCdA60B45D6286fc0b220802e170ac3',
  usdrToken:'0x23477D3a8b22ED020DD4c89e87ad1C3F718334E3',
  agrToken:'0xEEDff867A0005947201e364A0dDf9016ca1aef46',
  gsAGR:'0x42c71Bd598a2F52321E651c1EC5Ce714fE0bD9fD',cap:'200000000000'
});
export const collector='0x5BFc5C5c60ABeBBf48eCb078A15DB3b7e512D2b7';
export const revenue='0x524b999661CA6b83d39c03c79Cb279aB634f9598';
export const hashes=Object.freeze({
  collector:runtimeHash,
  sale:'0x616ff815d90eceb359149d8a4f4e140c74e9d5d663508b1401579e8a9885473b',
  registry:'0xe50bcdfc687268a61230b0adc7db730a1165b175b093b2c49dd8141bd02778e7',
  usdrToken:'0xf7be2bf31cdaf5bad89e764c2658770cfc0a07d9dc3fd61abb0f55121875ae74',
  agrToken:'0x33346773d7b4f22b38ae48408d4052a830fd669daad544d084bc2c4d8d0e1686',
  gsAGR:'0xef8e6c32021c3a924e197c08ab84feb92e5c7a6b93f266ad169137375d011a58'
});
export const feeAbi=[...abi,'function used(address,bytes32) view returns(bool)'];
export const matchesRelease=route=>Object.keys(candidate).every(k=>route?.[k]===candidate[k]);

export function stepsFor(amount,allowance,joined){
  const steps=joined?[]:['join'];
  if(allowance<amount){
    if(allowance>0n)steps.push('reset');
    steps.push('approve');
  }
  return [...steps,'subscribe'];
}
export function checkQuote(quote,now){
  const [round,price,validUntil,fee]=quote;
  if(!round || price<=0n || fee!==cents(price) ||
    validUntil<=now+30n || validUntil>now+930n)throw Error('rate');
  return {round,price,validUntil,fee};
}

export async function capabilities(send,owner){
  try{
    const caps=await send('wallet_getCapabilities',[owner,['0x89']]);
    const value=caps?.['0x89']?.atomic?.status;
    if(['supported','ready','unsupported'].includes(value))return value;
  }catch{}
  return 'unknown';
}

// All monetary reads must refer to the same finalized Polygon block. A node
// without finalized reads must not give the buyer a false green light.
export async function preflight(e,send,owner,amount,clock=()=>Math.floor(Date.now()/1000)){
  if(!e.isAddress(owner) || e.getAddress(owner)===e.ZeroAddress || typeof amount!=='bigint' ||
     amount<100000000n || amount>50000000000n)throw Error('amount');
  const [chain,block]=await Promise.all([send('eth_chainId',[]),send('eth_getBlockByNumber',['finalized',false])]);
  if(BigInt(chain)!==137n || !/^0x[0-9a-f]+$/i.test(block?.number) || !e.isHexString(block.hash,32))throw Error('network');
  const at=block.number,stamp=BigInt(block.timestamp);
  const {registry,stable,sale}=candidate;
  const abi=new e.Interface([...feeAbi,
    'function revenue() view returns(address)','function members(address) view returns(uint256,address)',
    'function balanceOf(address) view returns(uint256)','function allowance(address,address) view returns(uint256)',
    'function contributed(address) view returns(uint256)','function subscriptionReady() view returns(bool)',
    ...['startsAt','endsAt','HARD_CAP','totalRaised','MAX_PER_ADDRESS','MIN_PER_CALL','decimals'].map(
      name=>'function '+name+'() view returns(uint256)')
  ]);
  const read=async(to,name,...args)=>{
    const data=abi.encodeFunctionData(name,args);
    const result=abi.decodeFunctionResult(name,await send('eth_call',[{to,data},at]));
    return result.length===1?result[0]:result;
  };
  const [quote,vault,[level,parent],balance,allowance,pol,prior,raised,cap,limit,min,start,end,open,decimals]=await Promise.all([
    read(collector,'quote',0n),read(collector,'revenue'),read(registry,'members',owner),
    read(stable,'balanceOf',owner),read(stable,'allowance',owner,sale),send('eth_getBalance',[owner,at]),
    read(sale,'contributed',owner),read(sale,'totalRaised'),read(sale,'HARD_CAP'),read(sale,'MAX_PER_ADDRESS'),
    read(sale,'MIN_PER_CALL'),read(sale,'startsAt'),read(sale,'endsAt'),read(sale,'subscriptionReady'),read(stable,'decimals'),
    ...Object.entries(hashes).map(async ([key,hash])=>{
      const code=await send('eth_getCode',[key==='collector'?collector:candidate[key],at]);
      if(e.keccak256(code)!==hash)throw Error('contract');
    })
  ]);
  const now=BigInt(clock());
  if(stamp<now-180n || stamp>now+30n)throw Error('network');
  if(vault!==revenue || decimals!==6n || cap!==BigInt(candidate.cap) || min!==100000000n ||
    limit!==50000000000n || end!==1801785600n || prior>limit || raised>cap || prior>raised ||
    (open && (!start || stamp<start || stamp>=end)) || !/^0x[0-9a-f]+$/i.test(pol))throw Error('contract');
  const joined=level>0n;
  if(joined && (e.getAddress(owner)===candidate.root ? level!==1n || parent!==e.ZeroAddress :
     level<2n || parent===e.ZeroAddress || parent===e.getAddress(owner)))throw Error('contract');
  const rate=checkQuote(quote,now);
  const steps=stepsFor(amount,allowance,joined);
  const fees=rate.fee*BigInt(steps.length),native=BigInt(pol);
  const max=limit-prior<cap-raised?limit-prior:cap-raised;
  return {block:at,stamp,open:open && now<end,start,end,level,parent,joined,balance,allowance,native,prior,raised,max,
    amount,steps,...rate,fees,shortage:fees>native?fees-native:0n,expected:outputs(amount,candidate)};
}

// A response can select only the pinned candidate. The Worker separately
// verifies the saved opening and rechecks the live chain for every order.
// null is an explicit closed status. undefined indicates a failed lookup.
export async function activeSale(lookup=fetch){
  try{
    const result=await lookup('/api/polygon/ilo',{cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(12000)});
    if(!result.ok)return;
    const data=await result.json();
    if(data.opening===null && data.sale===null)return null;
    if(data.sale===candidate.sale && /^0x[0-9a-f]{64}$/i.test(data.opening) && !/^0x0{64}$/i.test(data.opening))return candidate;
  }catch{}
}
