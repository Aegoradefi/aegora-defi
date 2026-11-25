'use strict';
globalThis.AegoraBotLab = (() => {
  const usdtAddress = '0xaBabc7Ddc03e501d190C676BF3d92ef0e6e87a3C';
  const usd = value => ethers.parseUnits(String(value), 6);
  const agrUnits = value => ethers.parseUnits(String(value), 9);
  const display = (raw, places) => ethers.formatUnits(raw, places).replace(/\.0$/, '');
  const waitTx = async tx => (await tx).wait();

  function readAmount(mode, input) {
    if (!['mint', 'pool', 'refund'].includes(mode)) throw new Error('테스트 유형을 선택해 주세요.');
    const text = String(input).trim();
    if (!/^\d{1,18}(\.\d{1,6})?$/.test(text)) throw new Error('금액은 소수점 6자리까지 입력할 수 있어요.');
    const amount = usd(text);
    if (amount === 0n) throw new Error('0보다 큰 금액을 입력해 주세요.');
    if (mode !== 'mint' && (amount < usd(100) || amount > usd(50000))) {
      throw new Error('ILO 참여 금액은 100~50,000 USDT예요.');
    }
    return amount;
  }
  function equal(actual, expected, label) {
    if (actual !== expected) throw new Error(label + ' 검증 실패');
  }
  async function run(mode, input, artifacts, report) {
    const amount = readAmount(mode, input);
    const rpc = Ganache.provider({chain: {chainId: 677, networkId: 677, hardfork: 'shanghai'},
      logging: {quiet: true}, wallet: {deterministic: true, totalAccounts: 4}});
    let provider;
    try {
      provider = new ethers.BrowserProvider(rpc, undefined, {cacheTimeout: -1, pollingInterval: 30});
      const [admin, user, other, vault] = await Promise.all([0,1,2,3].map(i => provider.getSigner(i)));
      const tokenAt = (name, address, signer = admin) => new ethers.Contract(address, artifacts[name].abi, signer);
      const deploy = async (name, ...args) => {
        const compiled = artifacts[name];
        const instance = await new ethers.ContractFactory(compiled.abi, compiled.bytecode, admin).deploy(...args);
        return instance.waitForDeployment();
      };
      const jump = async timestamp => {
        await rpc.request({method: 'evm_setTime', params: [timestamp * 1000]});
        await rpc.request({method: 'evm_mine', params: []});
      };
      await rpc.request({method: 'evm_setAccountCode', params: [usdtAddress, artifacts.SettlementTestToken.runtime]});
      const usdt = tokenAt('SettlementTestToken', usdtAddress);
      await waitTx(usdt.setDecimals(6));
      const gate = await deploy('BotSettlement', vault.address, agrUnits(2));
      const gateAddress = await gate.getAddress();
      const agr = tokenAt('AGR', await gate.agr());
      const faucet = await waitTx(usdt.mint(user.address, amount));
      report('테스트 지갑에 ' + display(amount, 6) + ' USDT 준비', faucet.hash);
      if (mode === 'mint') {
        await waitTx(usdt.connect(user).approve(gateAddress, amount));
        const receipt = await waitTx(gate.connect(user).depositDirect(ethers.id('web direct'), amount));
        const balance = await agr.balanceOf(user.address);
        const treasuryUsdt = await usdt.balanceOf(vault.address);
        equal(treasuryUsdt, amount, '금고 실수령');
        equal(balance, await gate.quote(amount), '발행량');
        equal(await agr.totalSupply(), balance, '총 공급량');
        report('금고 실수령액과 지갑 AGR 잔액 대조 완료', receipt.hash);
        return [['입금한 USDT', display(amount,6)], ['금고 USDT',display(treasuryUsdt,6)], ['받은 AGR',display(balance,9)]];
      }
      const dex = await deploy('Factory', admin.address);
      const nftImpl = await deploy('SenatorNFT');
      const proxy = await deploy('ERC1967Proxy', await nftImpl.getAddress(),
        nftImpl.interface.encodeFunctionData('initialize', [admin.address, '']));
      const nft = tokenAt('SenatorNFT', await proxy.getAddress());
      const start = (await provider.getBlock('latest')).timestamp + 86400;
      const end = start + 86400, grace = end + 86400;
      const ilo = await deploy('BotILO', gateAddress, await dex.getAddress(), await agr.getAddress(),
        await nft.getAddress(), ethers.ZeroAddress, 5000, start, end, grace);
      const iloAddress = await ilo.getAddress();
      await waitTx(nft.grantRole(await nft.MINTER_ROLE(), iloAddress));
      await waitTx(usdt.mint(admin.address, usd(5500)));
      await waitTx(usdt.approve(gateAddress, usd(5500)));
      await waitTx(gate.depositDirect(ethers.id('sponsor inventory'), usd(5500)));
      await waitTx(agr.approve(iloAddress, await ilo.rewardBudget()));
      const funding = await waitTx(ilo.fundRewards());
      report('스폰서가 보상 11,000 AGR 선예치', funding.hash);
      await jump(start);
      await waitTx(usdt.connect(user).approve(iloAddress, amount));
      const order = await waitTx(ilo.connect(user).subscribe(ethers.id('web participant'), amount));
      equal(await ilo.contributed(user.address), amount, '참여금');
      report('참여금 ' + display(amount, 6) + ' USDT가 ILO에 예치됨', order.hash);
      if (mode === 'refund') {
        await jump(amount >= usd(50000) ? grace : end);
        const receipt = await waitTx(ilo.connect(user).refund());
        const restored = await usdt.balanceOf(user.address);
        equal(restored, amount, '전액 환불');
        equal(await ilo.refunded(user.address), true, '환불 기록');
        equal(await usdt.balanceOf(iloAddress), 0n, '환불 후 예치금');
        equal(await agr.balanceOf(user.address), 0n, '실패 모집 보상');
        report(amount >= usd(50000) ? '정산 기한 만료 후 원금 전액 환불' : '마감 시 최소 모금액 미달로 원금 전액 환불', receipt.hash);
        return [['참여 USDT', display(amount,6)], ['환불 USDT', display(restored,6)], ['받은 AGR','0']];
      }
      const gap = usd(50000) - amount;
      if (gap > 0n) {
        const supplement = gap < usd(100) ? usd(100) : gap;
        await waitTx(usdt.mint(other.address, supplement));
        await waitTx(usdt.connect(other).approve(iloAddress, supplement));
        const companion = await waitTx(ilo.connect(other).subscribe(ethers.id('web companion'), supplement));
        report('두 번째 테스트 지갑이 ' + display(supplement,6) + ' USDT 참여', companion.hash);
      }
      const total = await ilo.totalRaised();
      const beforeVault = await usdt.balanceOf(vault.address);
      await jump(end);
      const final = await waitTx(ilo.finalize({gasLimit: 7500000}));
      const pairAddress = await dex.getPair(usdtAddress, await agr.getAddress());
      const pair = tokenAt('Pair', pairAddress);
      const poolUsdt = await usdt.balanceOf(pairAddress);
      const poolAgr = await agr.balanceOf(pairAddress);
      const treasuryIn = (await usdt.balanceOf(vault.address)) - beforeVault;
      equal(poolUsdt, total / 2n, '풀 USDT');
      equal(poolUsdt + treasuryIn, total, '모집액 배분');
      equal(poolAgr, await gate.quote(treasuryIn), '풀 AGR');
      if (await pair.balanceOf(vault.address) <= 0n) throw new Error('금고 LP 수령 검증 실패');
      report('AGR/USDT 풀 생성 및 금고 LP 수령 확인', final.hash);
      const claim = await waitTx(ilo.connect(user).claimRewards());
      const reward = await agr.balanceOf(user.address);
      equal(reward, await ilo.quoteReward(amount), '참여 보상');
      report('참여자 보상 ' + display(reward,9) + ' AGR 청구', claim.hash);
      const count = amount / usd(1000);
      if (count > 0n) {
        const receipt = await waitTx(ilo.connect(user).claimNFT({gasLimit: 5000000}));
        report('Senator NFT ' + count + '개 청구', receipt.hash);
      }
      equal(await nft.balanceOf(user.address), count, 'NFT 수량');
      return [['총 모집 USDT', display(total,6)], ['금고 유입 USDT',display(treasuryIn,6)],
        ['풀 USDT',display(poolUsdt,6)], ['풀 AGR',display(poolAgr,9)], ['받은 AGR',display(reward,9)], ['받은 NFT',String(count)]];
    } finally {
      if (provider) provider.destroy();
      await rpc.disconnect();
    }
  }
  return {readAmount, run};
})();
