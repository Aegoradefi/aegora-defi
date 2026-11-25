'use strict';
globalThis.AegoraPayoutTests = function ({provider, contracts, signers, report, send, record, check}) {
  const gas = {gasLimit: 2000000n};
  const units = (value, decimals = 9) => ethers.parseUnits(String(value), decimals);
  const fmt = (value, decimals = 9) => ethers.formatUnits(value, decimals).replace(/\.0$/, '');
  const {manifest, contracts: artifacts} = AegoraPayoutBuild;
  report.testFixture = manifest;
  report.scenarios = {};

  async function deploy(name, args, libraries = {}) {
    const {abi, links} = artifacts[name];
    let code = artifacts[name].bytecode.slice(2);
    for (const file of Object.values(links)) for (const [key,offsets] of Object.entries(file)) {
      const address = ethers.getAddress(libraries[key]).slice(2);
      for (const {start,length} of offsets) code = code.slice(0,start*2)+address+code.slice((start+length)*2);
    }
    const contract = await new ethers.ContractFactory(abi,'0x'+code,signers.admin).deploy(...args,{gasLimit:8000000n});
    await send(name + ' · 테스트 계약 배포', contract.deploymentTransaction());
    report.contracts[name] = {fixture: contract.target};
    if(await provider.getCode(contract.target)==='0x') throw Error(name+' 배포를 확인할 수 없습니다.');
    return new ethers.Contract(contract.target,abi,signers.admin);
  }

  async function freshStake(holder, amount) {
    const address = await holder.getAddress();
    const {AGR, AegisTreasury: treasury, AegisStaking: staking} = contracts;
    await send('전용 지갑에 테스트 AGR 발행', treasury.connect(signers.manager).mint(address, amount, gas));
    await send('전용 지갑 AGR 예치 승인', AGR.connect(holder).approve(staking.target, amount, gas));
    await send('전용 지갑 원금 예치', staking.connect(holder).stake(address, amount, true, gas));
  }

  // Check the revert reason by eth_call, then mine the same call to verify rejection and post-state.
  async function expectRejection(label, method, args, expected, iface) {
    let reason = '호출 허용';
    try { await method.staticCall(...args); }
    catch (err) {
      if (err.code !== 'CALL_EXCEPTION' || !err.data) throw err;
      const decoded = iface.parseError(err.data);
      reason = decoded?.name === 'Error' ? decoded.args[0] : decoded?.name || '알 수 없는 오류';
    }
    const tx = await method(...args, gas);
    let receipt;
    try { receipt = await tx.wait(); }
    catch (err) { if (!err.receipt) throw err; receipt = err.receipt; }
    const matched = reason === expected && receipt.status === 0;
    await record(label, receipt, matched ? {expectedRevert: expected} : {});
    check(label, expected + ' / 0', reason + ' / ' + receipt.status);
  }

  const swap = AegoraSwap({provider,contracts,signers,report,deploy,send,check,expectRejection});

  async function gsagr(holder, wallet) {
    const {AGR, sAGR, AegisStaking: staking} = contracts;
    const gross = units(100);
    await freshStake(holder, gross);
    const second = await provider.getSigner(6), secondWallet=await second.getAddress();
    await freshStake(second,units(10));
    const gs = await deploy('GsAGR', [sAGR.target, staking.target, AGR.target, [wallet,secondWallet]]);
    const bindings = [await gs.sagr(), await gs.staking(), await gs.agr()];
    check('배포 주소 연결 · sAGR / 스테이킹 / AGR', '일치',
      bindings.every((value,i)=>value===[sAGR.target,staking.target,AGR.target][i])?'일치':'불일치');
    check('지갑별 전환 한도 · 첫 지갑 / 둘째 지갑','100 / 10',
      fmt(await gs.remainingPrincipal(wallet))+' / '+fmt(await gs.remainingPrincipal(secondWallet)));
    const findEvent = (receipt,name) => receipt.logs.filter(log=>log.address.toLowerCase()===gs.target.toLowerCase())
      .map(log=>gs.interface.parseLog(log)).find(event=>event?.name===name)?.args;
    const other = report.accounts.B;
    await send('gsAGR 전환 승인', sAGR.connect(holder).approve(gs.target, gross, gas));
    const startingReceipt = await sAGR.balanceOf(wallet), circulation = await sAGR.circulatingSupply();
    const conversion = await send('찬성 전환 · 100 sAGR → gsAGR', gs.connect(holder).voteAndConvert(gross, gas));
    const converted = fmt(await gs.balanceOf(wallet));
    const mintedEvent=findEvent(conversion,'Converted');
    check('Converted 이벤트 · 투표 지갑 및 발행량','100',mintedEvent?.voter===wallet?fmt(mintedEvent.amount):'불일치');
    check('1:1 전환 · 지갑 sAGR 차감 / gsAGR 발행', '100 / 100',
      fmt(startingReceipt - await sAGR.balanceOf(wallet))+' / '+converted);
    check('전환 · sAGR 유통량 감소 / gsAGR 담보 AGR', '100 / 100',
      fmt(circulation - await sAGR.circulatingSupply())+' / '+fmt(await AGR.balanceOf(gs.target)));
    await expectRejection('소진된 원금 재전환 거절', gs.connect(holder).voteAndConvert, [units(1)], 'IneligiblePrincipal', gs.interface);
    await expectRejection('gsAGR 직접 전송 거절', gs.connect(holder).transfer, [other,units(1)], 'NonTransferable', gs.interface);
    await send('위임 전송 검사 · 1 gsAGR 승인', gs.connect(holder).approve(other, units(1), gas));
    await expectRejection('승인된 gsAGR 위임 전송 거절', gs.connect(signers.B).transferFrom, [wallet,other,units(1)], 'NonTransferable', gs.interface);
    check('거절 후 gsAGR 보유자 / 상대 잔액', '100 / 0', fmt(await gs.balanceOf(wallet))+' / '+fmt(await gs.balanceOf(other)));
    const supplyBefore = await AGR.totalSupply(), balanceBefore = await AGR.balanceOf(wallet);
    await send('40 gsAGR 부분 상환', gs.connect(holder).redeem(units(40), gas));
    check('부분 상환 · 잔여 gsAGR / 수령 AGR / 소각 AGR', '60 / 38 / 2',
      fmt(await gs.balanceOf(wallet))+' / '+fmt(await AGR.balanceOf(wallet)-balanceBefore)+' / '+fmt(supplyBefore-await AGR.totalSupply()));
    const redemption = await send('잔여 60 gsAGR 상환', gs.connect(holder).redeem(units(60), gas));
    const received = fmt(await AGR.balanceOf(wallet)-balanceBefore);
    const burned = fmt(supplyBefore-await AGR.totalSupply());
    check('100 gsAGR 상환 합계 · 수령 AGR / 총공급량 감소', '95 / 5', received+' / '+burned);
    check('상환 완료 · gsAGR 총공급량 / 계약 AGR 잔액', '0 / 0', fmt(await gs.totalSupply())+' / '+fmt(await AGR.balanceOf(gs.target)));
    const paidEvent=findEvent(redemption,'Redeemed');
    check('Redeemed 이벤트 · 마지막 상환 / 지급 / 소각','60 / 57 / 3',
      paidEvent?.holder===wallet?[paidEvent.gross,paidEvent.paid,paidEvent.burned].map(n=>fmt(n)).join(' / '):'불일치');
    await send('둘째 지갑 · sAGR 사용 승인',sAGR.connect(second).approve(gs.target,units(10),gas));
    await send('둘째 지갑 · 독립된 전환 한도 사용',gs.connect(second).voteAndConvert(units(10),gas));
    check('다른 지갑 전환 · 첫 지갑 / 둘째 지갑 gsAGR','0 / 10',
      fmt(await gs.balanceOf(wallet))+' / '+fmt(await gs.balanceOf(secondWallet)));
    const secondBefore=await AGR.balanceOf(secondWallet);
    await send('둘째 지갑 · 10 gsAGR 상환',gs.connect(second).redeem(units(10),gas));
    check('둘째 지갑 상환 · 수령 AGR / 잔여 담보','9.5 / 0',fmt(await AGR.balanceOf(secondWallet)-secondBefore)+' / '+fmt(await AGR.balanceOf(gs.target)));
    await expectRejection('상환 후 중복 청구 거절', gs.connect(holder).redeem, [units(1)], 'ERC20: burn amount exceeds balance', gs.interface);
    return {wallet,contract:gs.target,secondWallet,conversionHash:conversion.hash, finalRedemptionHash:redemption.hash, convertedGsAGR:converted,
      receivedAGR:received, burnedAGR:burned};
  }

  const cases = {swap: {title:'USDC ↔ AGR', index:4, run:swap.run}, gsagr: {title:'gsAGR', index:5, run:gsagr}};
  async function runCase(key) {
    const test = cases[key];
    if (!test || report.scenarios[key]) throw Error('이 검사를 다시 실행하려면 초기화하세요.');
    const result = report.scenarios[key] = {title:test.title, status:'running'};
    const start = report.checks.length;
    try {
      const holder = await provider.getSigner(test.index), wallet = await holder.getAddress();
      report.accounts[key] = wallet;
      result.summary = await test.run(holder, wallet);
      const checks = report.checks.slice(start);
      result.passed = checks.filter(c => c.passed).length;
      result.total = checks.length;
      result.status = result.passed === result.total ? 'passed' : 'failed';
    } catch (err) {
      result.status = 'error';
      result.error = err.shortMessage || err.message;
      throw err;
    } finally {
      for (const item of report.checks.slice(start)) item.scenario = key;
    }
  }
  async function bench() {
    const pool = await swap.prepare(true);
    const {AGR, sAGR, AegisStaking: staking, AegisTreasury: treasury} = contracts;
    const wallets = await Promise.all([8,9,10,11].map(index => provider.getSigner(index)));
    const addresses = await Promise.all(wallets.map(wallet => wallet.getAddress()));
    for (const [i,wallet] of wallets.entries()) {
      const address = addresses[i];
      await freshStake(wallet,units(2000));
      await send('AGR 초기 잔액',treasury.connect(signers.manager).mint(address,units(1000),gas));
      await send('USDC 초기 잔액',pool.stable.transfer(address,units(1000,6),gas));
    }
    const gs = await deploy('GsAGR',[sAGR.target,staking.target,AGR.target,addresses]);
    for (const wallet of wallets) {
      await send('초기 전환 승인',sAGR.connect(wallet).approve(gs.target,units(1000),gas));
      await send('gsAGR 초기 잔액',gs.connect(wallet).voteAndConvert(units(1000),gas));
    }
    return {provider,wallets,addresses,funder:signers.admin,config:{usdc:pool.stable.target,
      agr:AGR.target,sagr:sAGR.target,gs:gs.target,staking:staking.target,router:pool.router.target,pair:pool.pair.target}};
  }
  return {runCase,manualSwap:swap.manual,bench};
};
