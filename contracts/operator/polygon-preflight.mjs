// Read only. No signing keys, registration or broadcasts. Supply a public
// address and the proposed amount in human-readable native USDC.
import {ethers} from 'ethers';
import {preflight,activeSale} from '../../site/one-touch/preflight.mjs';
import {readAmount} from '../../site/one-touch/flow.mjs';


const [owner,input]=process.argv.slice(2);
if(!ethers.isAddress(owner) || !input)throw Error('Usage: node contracts/operator/polygon-preflight.mjs 0x… USDC');
const provider=new ethers.JsonRpcProvider(process.env.POLYGON_READ_RPC || 'https://polygon-bor-rpc.publicnode.com',
  137,{batchMaxCount:8,staticNetwork:true});
try{
  const result=await preflight(ethers,(method,params)=>provider.send(method,params),owner,readAmount(input));
  const {native,fees,shortage,balance,allowance,max,open,joined,expected}=result;
  const polygonRoute=open?await activeSale((path,init)=>fetch(new URL(path,'https://aegora-defi.com'),init)):null;
  console.log(JSON.stringify({block:Number(result.block),asOf:new Date(Number(result.stamp)*1000),
    contractOpen:open,webEnabled:polygonRoute===undefined?null:!!polygonRoute,joined,steps:result.steps,
    balanceUSDC:ethers.formatUnits(balance,6),allowanceUSDC:ethers.formatUnits(allowance,6),
    remainingUSDC:ethers.formatUnits(max,6),amountWithinLimit:result.amount<=max && result.amount<=balance,
    expectedUSDR:ethers.formatUnits(expected.usdr,6),expectedGsAGR:ethers.formatUnits(expected.gsAgr,9),
    balancePOL:ethers.formatEther(native),perStepPOL:ethers.formatEther(result.fee),
    estimatedFeesPOL:ethers.formatEther(fees),shortfallBeforeGasPOL:ethers.formatEther(shortage),
    quoteExpires:new Date(Number(result.validUntil)*1000),walletBatchSupport:'requires connected wallet',
    networkGasIncluded:false},null,2));
  if(!open || !polygonRoute || !joined || native<=fees || result.amount>max || result.amount>balance)process.exitCode=2;
}finally{provider.destroy();}
