'use strict';
// Both directions share one factory-created pair. All accounting is in each token's native units.
globalThis.AegoraSwap = function ({provider, contracts, signers, report, deploy, send, check, expectRejection}) {
  const {ethers} = globalThis;
  const artifacts = AegoraPayoutBuild.contracts;
  const gas = {gasLimit: 6000000n};
  const units = (n,d) => ethers.parseUnits(String(n),d);
  const fmt = (n,d) => ethers.formatUnits(n,d).replace(/\.0$/,'');
  let pool;
  async function prepare(bench = false) {
    if (pool) return pool;
    const admin = report.accounts.admin;
    const automated = await (await provider.getSigner(4)).getAddress();
    const manual = await (await provider.getSigner(7)).getAddress();
    const {AGR, AegisTreasury:treasury} = contracts;
    const stable = await deploy('TestUSDC',[units(bench ? 1000000 : 21200,6)]);
    const library = await deploy('ZuniswapV2Library',[]);
    const factory = await deploy('ZuniswapV2Factory',[]);
    const router = await deploy('ZuniswapV2Router',[factory.target],{ZuniswapV2Library:library.target});
    const minter = treasury.connect(signers.manager);
    await send('유동성 공급자에게 AGR 발행',minter.mint(admin,units(10000,9),gas));
    await send('풀 공급용 testUSDC 승인',stable.approve(router.target,units(20000,6),gas));
    await send('풀 공급용 AGR 승인',AGR.approve(router.target,units(10000,9),gas));
    await send('testUSDC·AGR 풀 생성 및 유동성 공급',router.addLiquidity(stable.target,AGR.target,
      units(20000,6),units(10000,9),units(20000,6),units(10000,9),admin,gas));
    const pairAddress = await factory.pairs(stable.target,AGR.target);
    if (pairAddress===ethers.ZeroAddress || await provider.getCode(pairAddress)==='0x') throw Error('생성된 풀의 바이트코드를 확인할 수 없습니다.');
    const pair = new ethers.Contract(pairAddress,artifacts.ZuniswapV2Pair.abi,provider);
    report.contracts.ZuniswapV2Pair = {fixture:pairAddress};
    await send('왕복 검사 지갑 · 200 testUSDC 지급',stable.transfer(automated,units(200,6),gas));
    await send('수동 지갑 · 1,000 testUSDC 지급',stable.transfer(manual,units(1000,6),gas));
    await send('수동 지갑 · 500 AGR 지급',minter.mint(manual,units(500,9),gas));
    report.accounts.swapManual = manual;
    pool = {stable,AGR,router,pair,library,factory,stableIs0:(await pair.token0())===stable.target};
    return pool;
  }

  async function readState(p, wallet) {
    const [usdc,agr,poolUSDC,poolAGR,reserves] = await Promise.all([p.stable.balanceOf(wallet),p.AGR.balanceOf(wallet),
      p.stable.balanceOf(p.pair.target),p.AGR.balanceOf(p.pair.target),p.pair.getReserves()]);
    const [reserveUSDC,reserveAGR]=p.stableIs0?[reserves[0],reserves[1]]:[reserves[1],reserves[0]];
    return {usdc,agr,poolUSDC,poolAGR,reserveUSDC,reserveAGR};
  }

  function side(p,direction) {
    if (direction==='buy') return {input:p.stable, output:p.AGR, din:6, dout:9, from:'testUSDC', to:'AGR'};
    if (direction==='sell') return {input:p.AGR, output:p.stable, din:9, dout:6, from:'AGR', to:'testUSDC'};
    throw Error('스왑 방향을 선택하세요.');
  }

  async function quote(p,s,amount) {
    const [r0,r1]=await p.pair.getReserves();
    const inputIs0=(s.input.target===p.stable.target)===p.stableIs0;
    const output=await p.library.getAmountOut(amount,inputIs0?r0:r1,inputIs0?r1:r0);
    if(output===0n) throw Error('예상 수령량이 토큰 최소 단위보다 작습니다.');
    return output;
  }

  async function execute(p,holder,s,amount,minOut) {
    const wallet=await holder.getAddress();
    if(await s.input.balanceOf(wallet)<amount) throw Error(s.from+' 잔액이 부족합니다.');
    await send(s.from+' 스왑 수량 승인',s.input.connect(holder).approve(p.router.target,amount,gas));
    return send(s.from+' → '+s.to+' 스왑',p.router.connect(holder).swapExactTokensForTokens(
      amount,minOut,[s.input.target,s.output.target],wallet,gas));
  }

  async function run(holder,wallet) {
    const p=await prepare();
    const [d0,d1]=await Promise.all([p.stable.decimals(),p.AGR.decimals()]);
    check('토큰 소수점 · testUSDC / AGR','6 / 9',d0+' / '+d1);
    const start=await readState(p,wallet);
    async function leg(direction,amount) {
      const s=side(p,direction),buy=direction==='buy',label=s.from+' → '+s.to;
      const before=await readState(p,wallet);
      const [rin,rout]=buy?[before.reserveUSDC,before.reserveAGR]:[before.reserveAGR,before.reserveUSDC];
      const expected=amount*997n*rout/(rin*1000n+amount*997n);
      const quoted=await quote(p,s,amount);
      check(label+' · 풀 수식과 계약 견적',fmt(expected,s.dout),fmt(quoted,s.dout));
      const path=[s.input.target,s.output.target];
      await expectRejection(label+' · 최소 수령량 미달',p.router.connect(holder).swapExactTokensForTokens,
        [amount,quoted+1n,path,wallet],'InsufficientOutputAmount',p.router.interface);
      const rejected=await readState(p,wallet);
      check(label+' · 거절 후 잔액 보존','동일',Object.keys(before).every(k=>before[k]===rejected[k])?'동일':'변경');
      const receipt=await execute(p,holder,s,amount,quoted);
      const after=await readState(p,wallet);
      const spent=buy?before.usdc-after.usdc:before.agr-after.agr;
      const received=buy?after.agr-before.agr:after.usdc-before.usdc;
      check(label+' · 지갑 입력 / 수령',fmt(amount,s.din)+' / '+fmt(expected,s.dout),fmt(spent,s.din)+' / '+fmt(received,s.dout));
      const poolIn=buy?after.poolUSDC-before.poolUSDC:after.poolAGR-before.poolAGR;
      const poolOut=buy?before.poolAGR-after.poolAGR:before.poolUSDC-after.poolUSDC;
      check(label+' · 풀 입금 / 지급',fmt(amount,s.din)+' / '+fmt(expected,s.dout),fmt(poolIn,s.din)+' / '+fmt(poolOut,s.dout));
      const reservesOK=after.reserveUSDC===after.poolUSDC && after.reserveAGR===after.poolAGR &&
        after.reserveUSDC*after.reserveAGR>=before.reserveUSDC*before.reserveAGR;
      check(label+' · 토큰 잔액과 준비금 일치 및 곱 보존','일치',reservesOK?'일치':'불일치');
      const events=receipt.logs.filter(log=>log.address.toLowerCase()===p.pair.target.toLowerCase())
        .map(log=>p.pair.interface.parseLog(log)).filter(e=>e?.name==='Swap');
      const event=events[0]?.args, outputIs0=buy?!p.stableIs0:p.stableIs0;
      const matches=events.length===1 && event.sender===p.router.target && event.to===wallet &&
        event.amount0Out===(outputIs0?expected:0n) && event.amount1Out===(outputIs0?0n:expected);
      check(label+' · 풀 Swap 이벤트와 수령 지갑','일치',matches?'일치':'불일치');
      return {amount:received, hash:receipt.hash};
    }
    const buy=await leg('buy',units(200,6));
    const sell=await leg('sell',buy.amount);
    const end=await readState(p,wallet);
    check('왕복 후 AGR 잔액 · 시작값 복귀',fmt(start.agr,9),fmt(end.agr,9));
    check('양방향 체결 · 서로 다른 성공 영수증','2',String(new Set([buy.hash,sell.hash]).size));
    return {wallet,router:p.router.target,pair:p.pair.target,inputUSDC:'200',boughtAGR:fmt(buy.amount,9),
      returnedUSDC:fmt(sell.amount,6),buyHash:buy.hash,sellHash:sell.hash};
  }

  async function manual(direction,text,previousQuote) {
    const p=await prepare(), s=side(p,direction), holder=await provider.getSigner(7);
    if(!/^\d{1,18}(?:\.\d+)?$/.test(text) || (text.split('.')[1]||'').length>s.din) throw Error(s.from+'는 소수점 '+s.din+'자리까지 입력할 수 있습니다.');
    const amount=units(text,s.din),wallet=await holder.getAddress();
    if(amount<=0n || amount>await s.input.balanceOf(wallet)) throw Error('0보다 크고 '+s.from+' 잔액 이내인 수량을 입력하세요.');
    const out=await quote(p,s,amount);
    let result;
    if(previousQuote) {
      if(previousQuote.direction!==direction || previousQuote.input!==text) throw Error('현재 수량으로 견적을 다시 확인하세요.');
      const minimum=BigInt(previousQuote.minimum);
      if(out<minimum) throw Error('최소 수령량보다 견적이 낮아졌습니다. 견적을 다시 확인하세요.');
      const before=await s.output.balanceOf(wallet);
      const receipt=await execute(p,holder,s,amount,minimum);
      const received=await s.output.balanceOf(wallet)-before;
      result={direction,input:text,spent:fmt(amount,s.din),from:s.from,received:fmt(received,s.dout),to:s.to,hash:receipt.hash};
      (report.manualSwaps??=[]).push(result);
    } else {
      const min=out*995n/1000n || 1n;
      result={direction,input:text,estimate:fmt(out,s.dout),minimum:String(min),minimumText:fmt(min,s.dout),from:s.from,to:s.to};
    }
    const state=await readState(p,wallet);
    return {...result,walletUSDC:fmt(state.usdc,6),walletAGR:fmt(state.agr,9)};
  }
  return {run,manual,prepare};
};
