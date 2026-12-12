// The vault and AGR must be distinct from the native USDC token.
export const usdc='0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359';
export function checkPolygonTargets(entry){
  const distinct=new Set([usdc.toLowerCase()]);
  for(const candidate of [entry.vault,entry.agr]){
    if(candidate==null)continue;
    if(typeof candidate!=='string' || !/^0x[0-9a-f]{40}$/i.test(candidate) ||
       /^0x0{40}$/i.test(candidate) || distinct.has(candidate.toLowerCase()))
      throw Error('Use distinct Polygon contracts for native USDC, the vault and AGR');
    distinct.add(candidate.toLowerCase());
  }
}
