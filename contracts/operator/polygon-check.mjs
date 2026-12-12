// Read-only checks for the existing local-collateral USDRVault implementation.
// Never prepares a payment, sets an allowance, or authorizes a new vault.
import ethers from '../../public/evm/ethers.umd.min.js';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {checkPolygonTargets,usdc} from '../../scripts/polygon-config.mjs';
import {finalized} from '../../worker/operating-settlement.mjs';
import {polygonRPC} from '../../worker/polygon-launch.mjs';
import {revenueVault} from '../../worker/ai-deployment.mjs';

const abi=new ethers.Interface(['function decimals() view returns(uint8)','function balanceOf(address) view returns(uint256)',
  'function collateral() view returns(address)','function feeRecipient() view returns(address)',
  'function totalSupply() view returns(uint256)','function agr() view returns(address)','function terms() view returns(address)',
  'function EPOCH() view returns(uint256)','function FIXED_BPS() view returns(uint256)','function EXIT_FEE_BPS() view returns(uint256)']);
export async function checkVault(entry,query=polygonRPC){
  checkPolygonTargets(entry);
  if(!entry.vault || !entry.agr)return {status:'unconfigured',chainId:137,token:usdc};
  const vault=ethers.getAddress(entry.vault),agr=ethers.getAddress(entry.agr);
  const block=await finalized(query,137n);
  const call=async(to,method,args=[])=>{
    const data=abi.encodeFunctionData(method,args);
    const result=await query('eth_call',[{to,data},block.number]);
    return abi.decodeFunctionResult(method,result)[0];
  };
  const code=async address=>{
    const runtime=await query('eth_getCode',[address,block.number]);
    if(!ethers.isHexString(runtime,true) || runtime==='0x')throw Error('Missing deployed code');
    return ethers.keccak256(runtime);
  };
  const [hash,token,digits,units,asset,precision,terms,feeTo,supply,reserve,epoch,fixed,fee]=await Promise.all([
    code(vault),call(vault,'collateral'),call(vault,'decimals'),call(usdc,'decimals'),
    call(vault,'agr'),call(agr,'decimals'),call(vault,'terms'),call(vault,'feeRecipient'),
    call(vault,'totalSupply'),call(usdc,'balanceOf',[vault]),call(vault,'EPOCH'),call(vault,'FIXED_BPS'),call(vault,'EXIT_FEE_BPS')
  ]);
  if(token!==usdc || digits!==6n || units!==6n || asset!==agr || precision!==9n || feeTo!==revenueVault ||
      epoch!==28800n || fixed!==10n || fee!==500n || [vault,agr,usdc,ethers.ZeroAddress].includes(terms))
    throw Error('Unexpected Polygon USDRVault assets, terms or fee settings');
  await Promise.all([code(usdc),code(agr),code(terms)]);
  if(reserve<supply)throw Error('USDC backing below local USDR supply');
  return {status:'read_checks_passed',chainId:137,vault,token,agr,terms,feeTo,hash,block:block.number,
    blockHash:block.hash,backingUSDC:ethers.formatUnits(reserve,6),supplyUSDR:ethers.formatUnits(supply,6)};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const config=JSON.parse(await readFile(new URL('../../closed-beta/ilo-config.json',import.meta.url),'utf8'));
  const result=await checkVault(config['pol-usdc']);
  console.log(JSON.stringify(result,null,2));
  if(result.status==='unconfigured')process.exitCode=2;
}
