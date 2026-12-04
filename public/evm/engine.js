'use strict';
globalThis.AegoraEVM = (() => {
  const firstBlockTime = '2026-01-01T00:00:00Z';
  const epochSeconds = 28800n;
  const decimals = 9;
  async function createSession(onReceipt = () => {}, localTransport) {
    const { ethers, Ganache, AegoraBuild } = globalThis;
    const rpc = localTransport || Ganache.provider({
      chain: { chainId: 31337, networkId: 31337, hardfork: 'shanghai', time: new Date(firstBlockTime) },
      miner: { timestampIncrement: 0 }, logging: { quiet: true },
      wallet: { deterministic: true, totalAccounts: 12 }
    });
    const provider = new ethers.BrowserProvider(rpc, undefined, { cacheTimeout: -1, pollingInterval: 20 });
    const report = { startedAt: new Date().toISOString(), chainId: 31337, manifest: AegoraBuild.manifest,
      initialChainTime: firstBlockTime, accounts: {}, contracts: {}, receipts: [], checks: [], withdrawals: [] };
    const qty = s => ethers.parseUnits(s, decimals);
    const fmt = n => ethers.formatUnits(n, decimals).replace(/\.0$/, '');
    const block = () => rpc.request({ method:'eth_getBlockByNumber',params:['latest',false] });
    const signers = {};
    const contracts = {};
    async function record(label, receipt, meta = {}) {
      const entry = { label, ...receipt.toJSON(), ...meta, recordedAt: new Date().toISOString() };
      report.receipts.push(entry);
      onReceipt(entry);
    }
    async function send(label, pending) {
      const tx = await pending;
      let receipt;
      try { receipt = await tx.wait(); }
      catch (error) { if (error.receipt) await record(label, error.receipt); throw error; }
      await record(label, receipt);
      if (receipt.status !== 1) throw Error(label+' 거래 실패');
      return receipt;
    }
    const gas = {gasLimit: 2000000n};
    async function deploy(name, args) {
      const factory = a => new ethers.ContractFactory(AegoraBuild.contracts[a].abi,
        AegoraBuild.contracts[a].bytecode, signers.admin);
      const implementation = await factory(name).deploy({gasLimit:8000000n});
      await send(name+' 구현 배포', implementation.deploymentTransaction());
      const init = factory(name).interface.encodeFunctionData('initialize', args);
      const proxy = await factory('ERC1967Proxy').deploy(implementation.target, init, {gasLimit:8000000n});
      await send(name+' 프록시 초기화', proxy.deploymentTransaction());
      report.contracts[name] = { implementation:implementation.target, proxy:proxy.target };
      contracts[name] = factory(name).attach(proxy.target);
      return contracts[name];
    }
    async function setup() {
      for (const [key, index] of Object.entries({admin:0, A:1, manager:2, B:3})) {
        signers[key] = await provider.getSigner(index);
        report.accounts[key] = await signers[key].getAddress();
      }
      const {admin, manager, A} = report.accounts;
      const agr = await deploy('AGR',[admin]);
      const treasury = await deploy('AegisTreasury',[admin,agr.target]);
      const receipt = await deploy('sAGR',[admin,treasury.target,qty('1')]);
      const end = BigInt((await block()).timestamp) + 60n;
      const staking = await deploy('AegisStaking',[admin,agr.target,receipt.target,epochSeconds,1n,end]);
      const distributor = await deploy('AegisDistributor',[admin,treasury.target,agr.target,staking.target]);
      const role = await treasury.REWARD_MANAGER_ROLE();
      await send('Treasury 발행 권한', agr.grantRole(await agr.MINTER_ROLE(),treasury.target,gas));
      await send('테스트 발행 계정 권한', treasury.grantRole(role,manager,gas));
      await send('Distributor 보상 권한', treasury.grantRole(role,distributor.target,gas));
      await send('sAGR 스테이킹 연결', receipt.setStakingContract(staking.target,gas));
      await send('보상 분배기 연결', staking.setDistributor(distributor.target,gas));
      const initialRate = 3n * await distributor.RATE_DENOMINATOR() / 10000n;
      await send('에포크 이율 설정', distributor.addRecipient(staking.target,initialRate,gas));
      await send('지갑 A에 테스트 AGR 발행', treasury.connect(signers.manager).mint(A,qty('10000'),gas));
    }
    async function snapshot() {
      const { AGR, sAGR, AegisStaking:staking, AegisDistributor:distributor }=contracts;
      const balance = async (account) => {
        const address=report.accounts[account];
        const [agr,sagr]=await Promise.all([AGR.balanceOf(address),sAGR.balanceOf(address)]);
        return {address, agr:fmt(agr), sagr:fmt(sagr)};
      };
      const [A,B,epoch,last,info,denominator] = await Promise.all([balance('A'),balance('B'),
        staking.epoch(), block(), distributor.info(0), distributor.RATE_DENOMINATOR()]);
      const timestamp=h=>new Date(Number(h)*1000).toISOString();
      report.state={A,B,block:Number(last.number),time:timestamp(last.timestamp),epoch:Number(epoch.number),
        epochSeconds:Number(epoch[0]), next:timestamp(epoch.end), queued:fmt(epoch.distribute),
        rate:info.rate.toString(),denominator:denominator.toString()};
      return report.state;
    }
    async function trade(action, account, input) {
      if (!['A','B'].includes(account)) throw Error('지갑을 선택하세요.');
      if (!/^(?:0|[1-9]\d{0,31})(?:\.\d{1,9})?$/.test(input)) throw Error('수량은 양수이며 소수점 아래 9자리까지 입력할 수 있습니다.');
      const value=qty(input);
      if (value<=0n) throw Error('0보다 큰 수량을 입력하세요.');
      const { AGR, sAGR, AegisStaking:staking }=contracts;
      const signer=signers[account], addr=report.accounts[account];
      const token=action==='stake'?AGR:sAGR;
      if (await token.balanceOf(addr)<value) throw Error('선택한 지갑의 '+(action==='stake'?'AGR':'sAGR')+' 잔액이 부족합니다.');
      if (action==='transfer') {
        const other = account==='A'?'B':'A';
        await send(account+' → '+other+' · sAGR 전송',sAGR.connect(signer).transfer(report.accounts[other],value,gas));
      } else if (action==='stake' || action==='unstake') {
        const before = await AGR.balanceOf(addr);
        await send(account+' · '+(action==='stake'?'AGR':'sAGR')+' 사용 승인',token.connect(signer).approve(staking.target,value,gas));
        if (action==='stake') await send(account+' · 예치',staking.connect(signer).stake(addr,value,true,gas));
        else {
          const receipt=await send(account+' · 출금',staking.connect(signer).unstake(addr,value,false,gas));
          const received=await AGR.balanceOf(addr)-before;
          report.withdrawals.push({account, requested:fmt(value),actual:fmt(received),
            expectedAfterFee:fmt(value-value*5n/100n),expectedFee:fmt(value*5n/100n),
            observedDeduction:fmt(value-received),hash:receipt.hash});
        }
      } else throw Error('알 수 없는 거래입니다.');
      return snapshot();
    }
    async function settle(account, offset=0n) {
      const epoch=await contracts.AegisStaking.epoch();
      await rpc.request({method:'evm_setTime',params:[Number((epoch.end+offset)*1000n)]});
      await rpc.request({method:'evm_mine',params:[]});
      await send('에포크 #'+epoch.number+' · rebase',contracts.AegisStaking.connect(signers[account]).rebase(gas));
      return snapshot();
    }
    function check(name, expected, actual, detail) {
      const passed=String(expected)===String(actual);
      report.checks.push({name,expected:String(expected),actual:String(actual),passed,...(detail ? {detail} : {})});
    }
    const payoutTests = AegoraPayoutTests({provider,contracts,signers,report,send,record,check});
    async function checkAll() {
      let state=await snapshot();
      check('테스트 AGR 발행 · 지갑 A','10000',state.A.agr);
      check('에포크 간격 · 초','28800',state.epochSeconds);
      state=await trade('stake','A','10000');
      check('예치 직후 지갑 A · AGR / sAGR','0 / 10000',state.A.agr+' / '+state.A.sagr);
      state=await settle('A');
      check('첫 정산 · A 잔액 / 다음 보상','10000 / 3',state.A.sagr+' / '+state.queued);
      const epoch=state.epoch;
      state=await settle('A',-1n);
      check('8시간 경계 1초 전 · 에포크 / A 잔액',epoch+' / 10000',state.epoch+' / '+state.A.sagr);
      state=await settle('A');
      check('8시간 경계 · 에포크 / A 잔액',(epoch+1)+' / 10003',state.epoch+' / '+state.A.sagr);
      state=await trade('transfer','A','100');
      check('100 sAGR 전송 · 지갑 A / B','9903 / 100',state.A.sagr+' / '+state.B.sagr);
      await trade('unstake','A','4000');
      const w=report.withdrawals.at(-1);
      check('출금 트랜잭션 · 요청 수량만큼 sAGR 차감','5903',report.state.A.sagr);
      check('출금 수수료 5% 요구사항 · 실수령 AGR',w.expectedAfterFee,w.actual,
        '요청 '+w.requested+' sAGR · 기대 차감 '+w.expectedFee+' AGR · 지갑 실측 차감 '+w.observedDeduction+' AGR');
      await payoutTests.runCase('swap');
      await payoutTests.runCase('gsagr');
      await snapshot();
      report.completedAt=new Date().toISOString();
    }
    return {report, setup, bench:payoutTests.bench, snapshot, trade, settle, checkAll, runCase:payoutTests.runCase, manualSwap:payoutTests.manualSwap, close: async()=>{provider.destroy();await rpc.disconnect();}};
  }
  return { createSession };
})();
