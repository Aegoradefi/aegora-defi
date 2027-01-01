// Read-only prerequisite for the Polygon ILO. A higher nonce by itself
// cannot distinguish creation from a failed or unrelated transaction.
import {readFileSync} from 'node:fs';
import {ethers as e} from 'ethers';
import {deployment,verifyDeployment} from './v2-plan.mjs';

const policy=JSON.parse(readFileSync(new URL('./v2-policy.json',import.meta.url),'utf8'));
export const reservedNonce=3n;
const creationHash='0x03d0a6c81806a84bae3f2dab8288436462e39f677a3d40f6b19b20c905e86161';
let plan;
export async function verifyPriorV2(read,hash,nextNonce,atBlock) {
  if(BigInt(nextNonce)<=reservedNonce || !e.isHexString(hash,32) || hash===e.ZeroHash)
    throw Error('Expected the finalized Polygon V2 deployment before the new ILO');
  if(!e.isHexString(policy.deploymentTx,32) || policy.deploymentTx.toLowerCase()!==hash.toLowerCase())
    throw Error('V2 receipt differs from recorded policy');
  const dep=plan??=deployment(policy);
  if(dep.nonce!==e.toQuantity(reservedNonce) || e.keccak256(dep.init)!==creationHash)
    throw Error('Polygon V2 creation plan changed');
  let receipt;
  await verifyDeployment(async(method,...params)=>{
    const answer=await read(method,params);
    if(method==='eth_getTransactionReceipt')receipt=answer;
    return answer;
  },dep,hash);
  if(BigInt(receipt.blockNumber)>BigInt(atBlock))throw Error('V2 receipt is later than the ILO check');
  return {txHash:hash,sale:dep.release.sale,block:BigInt(receipt.blockNumber).toString()};
}
