// The starting vault, the BOT reservation escrow and Circle's ERC-20 are distinct on Polygon.
export const usdc='0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359';
export function checkPolygonTargets(entry){
  const distinct=new Set([usdc.toLowerCase()]);
  for(const candidate of [entry.vault,entry.agr,entry.intake?.source]){
    if(candidate==null)continue;
    if(typeof candidate!=='string' || !/^0x[0-9a-f]{40}$/i.test(candidate) ||
       /^0x0{40}$/i.test(candidate) || distinct.has(candidate.toLowerCase()))
      throw Error('Use distinct Polygon contracts for native USDC, the vault, AGR and the order escrow');
    distinct.add(candidate.toLowerCase());
  }
}
