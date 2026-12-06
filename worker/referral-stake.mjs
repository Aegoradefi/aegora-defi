import ethers from '../public/evm/ethers.umd.min.js';
import policy from '../closed-beta/referral-policy.json' with {type:'json'};

const abi=new ethers.Interface(['function asset() view returns(address)','function stakedBalance(address) view returns(uint256)']);
export async function hasStake(address,block,query){
  if(!policy.staking)return false;
  async function call(method,args){
    const data=abi.encodeFunctionData(method,args);
    const value=await query('eth_call',[{to:policy.staking,data},block.number]);
    return abi.decodeFunctionResult(method,value)[0];
  }
  const [asset,balance]=await Promise.all([call('asset',[]),call('stakedBalance',[address])]);
  if(asset!==policy.agr)throw Error('Unexpected staking asset');
  return balance>0n;
}
