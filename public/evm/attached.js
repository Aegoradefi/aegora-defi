'use strict';
// Read-only quote followed by separately requested wallet transactions on test chains.
globalThis.AegoraAttached = (() => {
  const chains = new Set([31337n,80002n,11155111n]);
  const tokenABI = ['function decimals() view returns (uint8)','function symbol() view returns (string)',
    'function balanceOf(address) view returns (uint256)','function allowance(address,address) view returns (uint256)',
    'function approve(address,uint256) returns (bool)','event Transfer(address indexed from,address indexed to,uint256 value)'];
  async function bind(provider, signer, operation, addresses, text) {
    const {ethers} = globalThis;
    const network=await provider.getNetwork(), chain=network.chainId;
    if(!chains.has(chain)) throw Error('로컬 31337, Polygon Amoy 또는 Sepolia 테스트넷을 선택하세요.');
    const wallet=await signer.getAddress();
    const format=(n,d)=>ethers.formatUnits(n,d).replace(/\.0$/,'');
    async function contract(address,abi) {
      const id=ethers.getAddress(address.trim());
      if(await provider.getCode(id)==='0x') throw Error('계약 코드가 없는 주소입니다: '+id);
      return new ethers.Contract(id,abi,signer);
    }
    const artifacts=AegoraPayoutBuild.contracts;
    const swap=operation==='buy'||operation==='sell';
    let target, input, output, pair, gs, stableIs0;
    if(swap) {
      target=await contract(addresses.router,artifacts.ZuniswapV2Router.abi);
      pair=await contract(addresses.pair,artifacts.ZuniswapV2Pair.abi);
      const [t0,t1]=await Promise.all([pair.token0(),pair.token1()]);
      const tokens=await Promise.all([t0,t1].map(id=>contract(id,tokenABI)));
      const symbols=await Promise.all(tokens.map(t=>t.symbol()));
      const agrIndex=symbols.indexOf('AGR'), stableIndex=symbols.findIndex(s=>['testUSDC','USDC'].includes(s));
      if(agrIndex<0||stableIndex<0||agrIndex===stableIndex)throw Error('AGR·USDC 풀의 토큰 구성을 확인하세요.');
      stableIs0=stableIndex===0;
      [input,output]=operation==='buy'?[tokens[stableIndex],tokens[agrIndex]]:[tokens[agrIndex],tokens[stableIndex]];
    } else if(operation==='convert'||operation==='redeem') {
      gs=await contract(addresses.gs,artifacts.GsAGR.abi);target=gs;
      [input,output]=operation==='convert'?[await contract(await gs.sagr(),tokenABI),gs]:
        [gs,await contract(await gs.agr(),tokenABI)];
    } else throw Error('지원하지 않는 거래 유형입니다.');
    const [din,dout,from,to]=await Promise.all([input.decimals(),output.decimals(),input.symbol(),output.symbol()]);
    if(swap && (din!==(operation==='buy'?6n:9n)||dout!==(operation==='buy'?9n:6n))) throw Error('testUSDC 6자리·AGR 9자리 조합을 확인하세요.');
    if(!/^\d{1,18}(?:\.\d+)?$/.test(text)||(text.split('.')[1]||'').length>Number(din))throw Error('입력 토큰의 수량과 소수점 자릿수를 확인하세요.');
    const amount=ethers.parseUnits(text,din);
    if(amount<=0n||await input.balanceOf(wallet)<amount)throw Error(from+' 잔액과 입력 수량을 확인하세요.');
    let expected,method,args;
    if(swap) {
      const reserves=await pair.getReserves();
      const i=(operation==='buy')===stableIs0?0:1;
      const adjusted=amount*997n;
      expected=adjusted*reserves[1-i]/(1000n*reserves[i]+adjusted);
      if(expected===0n)throw Error('수령량이 최소 단위보다 작습니다.');
      const minimum=expected*995n/1000n||1n;
      method=target.swapExactTokensForTokens;args=[amount,minimum,[input.target,output.target],wallet];
    } else if(operation==='convert'){
      if(await gs.remainingPrincipal(wallet)<amount)throw Error('해당 투표의 지갑별 전환 한도를 초과합니다.');
      if(BigInt((await provider.getBlock('latest')).timestamp)>=await gs.voteEndsAt())throw Error('전환 기간이 종료됐습니다.');
      expected=amount;method=gs.voteAndConvert;args=[amount];
    } else {
      expected=amount-amount/20n;method=gs.redeem;args=[amount];
    }
    const requiresApproval=operation!=='redeem';
    const needsApproval=async()=>requiresApproval && await input.allowance(wallet,target.target)<amount;
    async function guard(){
      if(BigInt(await provider.send('eth_chainId',[]))!==chain || ethers.getAddress((await provider.send('eth_accounts',[]))[0])!==wallet) {
        throw Error('지갑 또는 체인이 변경됐습니다. 다시 연결해 주세요.');
      }
    }
    async function approve(){
      await guard();
      if(!await needsApproval())return null;
      return (await (await input.approve(target.target,amount)).wait()).hash;
    }
    async function verify() {
      await guard();
      if(await needsApproval())throw Error('입력 토큰 사용 승인이 필요합니다.');
      // Dry-run before asking for a signature. Output is verified against the mined receipt.
      await method.staticCall(...args);
      const receipt=await (await method(...args)).wait();
      const transfers=(token)=>receipt.logs.filter(l=>l.address.toLowerCase()===token.target.toLowerCase())
        .map(l=>token.interface.parseLog(l)).filter(e=>e?.name==='Transfer').map(e=>e.args);
      const sum=(logs,from,to)=>logs.filter(e=>e.from===from&&e.to===to).reduce((n,e)=>n+e.value,0n);
      const origin=swap?pair.target:operation==='convert'?ethers.ZeroAddress:gs.target;
      const destination=swap?pair.target:operation==='convert'?gs.target:ethers.ZeroAddress;
      const spent=sum(transfers(input),wallet,destination),received=sum(transfers(output),origin,wallet);
      const minOut=swap?args[1]:expected;
      let passed=receipt.status===1 && spent===amount && (swap?received>=minOut:received===expected);
      if(swap){
        const events=receipt.logs.filter(l=>l.address.toLowerCase()===pair.target.toLowerCase()).map(l=>pair.interface.parseLog(l));
        passed=passed&&events.some(e=>e?.name==='Swap'&&e.args.sender===target.target&&e.args.to===wallet);
      }
      if(operation==='redeem')passed=passed&&sum(transfers(output),gs.target,ethers.ZeroAddress)===amount-expected;
      return {operation,chainId:String(chain),wallet,contract:target.target,from,to,spent:format(spent,din),received:format(received,dout),
        hash:receipt.hash,block:receipt.blockNumber,passed};
    }
    return {wallet,chainId:String(chain),spender:target.target,from,to,input:text,estimate:format(expected,dout),
      minimum:format(swap?args[1]:expected,dout),needsApproval,approve,verify};
  }
  return {bind};
})();
