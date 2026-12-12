import ethers from '../public/evm/ethers.umd.min.js';
import saleConfig from '../closed-beta/ilo-config.json' with {type:'json'};
import {legacyRoute} from '../site/one-touch/flow.mjs';
import policy from '../closed-beta/referral-policy.json' with {type:'json'};

const abi = new ethers.Interface([
  'function sagr() view returns (address)',
  'function asset() view returns (address)',
  'function stakedBalance(address) view returns (uint256)'
]);

export async function hasStake(address, block, query, staking = policy.sagrStaking) {
  if (!staking) return false;
  // A new ILO receipt alone must not migrate existing sAGR invitation rights.
  const bot = saleConfig['bot-usdt'];
  const registry = bot.receiptVersion===1 ? legacyRoute.gsAGR : bot.gsAGR;
  if (!registry) return false;

  async function read(contract, method, args = []) {
    const data = abi.encodeFunctionData(method, args);
    const result = await query('eth_call', [{to: contract, data}, block.number]);
    return abi.decodeFunctionResult(method, result)[0];
  }

  const sagr = await read(registry, 'sagr');
  if (sagr === ethers.ZeroAddress) return false;
  if (sagr === registry || sagr === policy.agr) throw Error('Unexpected sAGR address');
  const asset = await read(staking, 'asset');
  if (asset !== sagr) throw Error('Expected sAGR as the staking asset');
  return (await read(staking, 'stakedBalance', [address])) > 0n;
}
