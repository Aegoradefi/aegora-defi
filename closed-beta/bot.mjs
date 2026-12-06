export const USDT='0xaBabc7Ddc03e501d190C676BF3d92ef0e6e87a3C';
export const chainId=677n;
export const treasury='0x5dC9cd28dBe17DC11e3DcEB0623C22b551b102b4';
export const operator='0x4697F6d7f01E04D2Ae066C3f8183415cAFe10D0C';
export const tokenABI=['function balanceOf(address) view returns(uint256)','function decimals() view returns(uint8)',
  'function allowance(address,address) view returns(uint256)','function approve(address,uint256) returns(bool)'];
export async function network(provider) {
  if ((await provider.getNetwork()).chainId !== chainId) throw Error('TokenPocket에서 BOT 메인넷(677)을 선택해 주세요.');
  const token = new ethers.Contract(USDT, tokenABI, provider);
  if (await token.decimals() !== 6n) throw Error('BOT USDT의 소수 자릿수를 확인할 수 없습니다.');
}
