'use strict';
globalThis.AegoraBench = (() => {
  const networks = {local: {id:31337n, name:'로컬 EVM', stable:{symbol:'testUSDC', decimals:6}}};
  for (const key of ['polygon','bnb','bot']) {
    const network = AegoraChains[key];
    const displayToken = key === 'bot' ? 'USDT' : 'USDC';
    networks[key] = {...network, readOnly:key !== 'polygon',
      stable:network.assets.find(asset => asset.symbol === displayToken)};
  }
  const polygonUSDC = networks.polygon.stable.address;
  function networkFor(id) {
    const profile=Object.values(networks).find(network=>network.id===id);
    if(!profile) throw Error('지원하지 않는 네트워크입니다.');
    return profile;
  }
  async function switchNetwork(wallet,profile) {
    const chainId='0x'+profile.id.toString(16);
    const active=async()=>BigInt(await wallet.request({method:'eth_chainId'}));
    if(await active()===profile.id) return;
    const select=()=>wallet.request({method:'wallet_switchEthereumChain',params:[{chainId}]});
    try {await select();}
    catch(error) {
      if(Number(error.code)!==4902 || !profile.rpc) throw error;
      await wallet.request({method:'wallet_addEthereumChain',params:[{chainId,chainName:profile.name,
        nativeCurrency:{name:profile.gas,symbol:profile.gas,decimals:18},rpcUrls:[profile.rpc],blockExplorerUrls:[profile.explorer]}]});
      if(await active()!==profile.id) await select();
    }
    if(await active()!==profile.id) throw Error('지갑 네트워크 변경을 확인하세요.');
  }
  const tokens = {usdc:'USDC',agr:'AGR',sagr:'sAGR',gs:'gsAGR'};
  const operations = {
    deposit:[null,'usdc'], buy:['usdc','agr'], sell:['agr','usdc'],
    stake:['agr','sagr'], unstake:['sagr','agr'], convert:['sagr','gs'], reverse:['gs','sagr']
  };
  const tokenABI = ['function symbol() view returns(string)','function decimals() view returns(uint8)',
    'function balanceOf(address) view returns(uint256)','function allowance(address,address) view returns(uint256)',
    'function approve(address,uint256)','function transfer(address,uint256)',
    'event Transfer(address indexed from,address indexed to,uint256 value)'];
  const fmt = (n,d) => ethers.formatUnits(n,d).replace(/\.0$/,'');
  function parse(text,d) {
    if (!/^\d{1,32}(\.\d+)?$/.test(text) || (text.split('.')[1] || '').length > d) throw Error('수량을 확인하세요. 소수점 '+d+'자리까지 입력할 수 있어요.');
    const n=ethers.parseUnits(text,d);
    if(n<=0n) throw Error('0보다 큰 수량을 입력하세요.');
    return n;
  }
  async function tokenAt(provider,config,key) {
    if (!ethers.isAddress(config[key] || '')) throw Error(tokens[key]+' 계약 주소를 입력하세요.');
    const token = new ethers.Contract(ethers.getAddress(config[key]),tokenABI,provider);
    const isStable=key==='usdc' || key==='usdt';
    const profile=isStable ? networkFor((await provider.getNetwork()).chainId) : null;
    if(isStable && profile.stable.address && profile.stable.symbol.toLowerCase()!==key) throw Error(profile.name+'의 지원 자산은 '+profile.stable.symbol+'입니다.');
    if(isStable && profile.stable.address && token.target!==profile.stable.address) throw Error(profile.name+' '+profile.stable.name+' 계약 주소를 확인하세요.');
    const [symbol,decimals]=await Promise.all([token.symbol(),token.decimals()]);
    const expectedSymbol=isStable ? profile.stable.symbol : tokens[key];
    if(symbol!==expectedSymbol) throw Error(expectedSymbol+' 계약의 심볼이 일치하지 않습니다.');
    if(isStable && Number(decimals)!==profile.stable.decimals) throw Error(profile.name+' '+profile.stable.symbol+'의 소수점 자릿수를 확인하세요.');
    return {token,d:Number(decimals)};
  }
  async function balances(provider,config,address) {
    return Object.fromEntries(await Promise.all((config.usdt ? [...Object.keys(tokens),'usdt'] : Object.keys(tokens)).map(async key => {
      if (!config[key]) return [key,null];
      const {token,d}=await tokenAt(provider,config,key);
      return [key,fmt(await token.balanceOf(address),d)];
    })));
  }
  async function plan({provider,config,holder,sender,operation,text,chainId}) {
    holder=ethers.getAddress(holder); sender=ethers.getAddress(sender);
    if (BigInt(await provider.send('eth_chainId',[]))!==chainId) throw Error('선택한 네트워크와 지갑 네트워크가 다릅니다.');
    if(networkFor(chainId).readOnly) throw Error('이 네트워크는 지갑과 잔액 조회만 지원합니다.');
    const deposit=operation==='deposit',swap=['buy','sell'].includes(operation),reverse=operation==='reverse';
    if (deposit && sender===holder) throw Error('입금하려면 선택한 지갑과 다른 송금 계정을 연결하세요.');
    if (!deposit && sender!==holder) throw Error('선택한 지갑 주소와 같은 계정을 지갑 앱에서 연결하세요.');
    const [inputKey,outputKey]=operations[operation];
    const sources={};
    const get=async key=>sources[key] ??= await tokenAt(provider,config,key);
    const input=await get(inputKey || 'usdc'),output=await get(outputKey);
    const amount=parse(text,input.d);
    if(await input.token.balanceOf(sender)<amount) throw Error(tokens[inputKey || 'usdc']+' 잔액이 부족합니다.');
    async function at(key,abi) {
      const names={staking:'스테이킹',router:'라우터',pair:'유동성 풀',gs:'gsAGR'};
      if(!ethers.isAddress(config[key] || '')) throw Error(names[key]+' 계약 주소를 입력하세요.');
      const a=ethers.getAddress(config[key]);
      if(await provider.getCode(a)==='0x') throw Error(names[key]+' 주소에 계약이 없습니다.');
      return new ethers.Contract(a,abi,provider);
    }
    const calls=[];
    function add(label,contract,method,args,effects=[],allowance=null) {
      calls.push({label,to:contract.target,data:contract.interface.encodeFunctionData(method,args),effects,allowance});
    }
    async function approve(asset,spender,n) {
      const existing=await asset.allowance(sender,spender);
      if(existing>=n) return;
      if(existing>0n) add('기존 승인 해제',asset,'approve',[spender,0n],[],{asset,spender,n:0n});
      add('수량 승인 · '+fmt(n,Number(await asset.decimals()))+' '+await asset.symbol(),asset,'approve',[spender,n],[],{asset,spender,n});
    }
    const effect=(token,from,to,value,minimum=false)=>({token,from,to,value,minimum});
    const P=AegoraPayoutBuild.contracts, S=AegoraBuild.contracts;
    let expected=amount, minimum=amount;
    if(deposit) {
      add('USDC 입금',output.token,'transfer',[holder,amount],[effect(output.token,sender,holder,amount)]);
    } else if(swap) {
      const router=await at('router',P.ZuniswapV2Router.abi),pair=await at('pair',P.ZuniswapV2Pair.abi);
      const [t0,t1]=await Promise.all([pair.token0(),pair.token1()]);
      if(![t0,t1].includes(input.token.target)||![t0,t1].includes(output.token.target)||t0===t1) throw Error('설정한 USDC·AGR 주소가 풀 구성과 다릅니다.');
      // The project router stores its factory in Solidity storage slot zero.
      const slot=await provider.getStorage(router.target,0);
      const factory=new ethers.Contract(ethers.getAddress('0x'+slot.slice(-40)),P.ZuniswapV2Factory.abi,provider);
      if(await factory.pairs(t0,t1)!==pair.target) throw Error('라우터의 팩토리에 등록된 풀이 아닙니다.');
      const res=await pair.getReserves(),i=t0===input.token.target?0:1;
      expected=amount*997n*res[1-i]/(res[i]*1000n+amount*997n);
      if(expected===0n) throw Error('예상 수령량이 최소 단위보다 작습니다.');
      minimum=expected*995n/1000n || 1n;
      await approve(input.token,router.target,amount);
      add(tokens[inputKey]+' → '+tokens[outputKey],router,'swapExactTokensForTokens',[amount,minimum,[input.token.target,output.token.target],holder],
        [effect(input.token,sender,pair.target,amount),effect(output.token,pair.target,holder,minimum,true)]);
    } else {
      const staking=await at('staking',S.AegisStaking.abi),agr=await get('agr'),sagr=await get('sagr');
      if(await staking.ATH()!==agr.token.target || await staking.sATH()!==sagr.token.target || agr.d!==sagr.d) throw Error('스테이킹 계약에 연결된 AGR·sAGR를 확인하세요.');
      if ((operation==='stake'||reverse) && await staking.warmupPeriod()!==0n) throw Error('이 계약은 대기 기간 후 sAGR 수령이 가능해 즉시 전환을 실행할 수 없습니다.');
      if(operation==='stake'||operation==='unstake') {
        await approve(input.token,staking.target,amount);
        add(tokens[inputKey]+' → '+tokens[outputKey],staking,operation,[holder,amount,operation==='stake'],
          [effect(input.token,sender,staking.target,amount),effect(output.token,staking.target,holder,amount,operation==='stake')]);
      } else {
        const gs=await at('gs',P.GsAGR.abi),g=await get('gs');
        if(await gs.staking()!==staking.target||await gs.agr()!==agr.token.target||await gs.sagr()!==sagr.token.target||g.d!==sagr.d) throw Error('gsAGR의 기초자산 및 스테이킹 연결이 일치하지 않습니다.');
        if(reverse) {
          expected=minimum=amount-amount/20n;
          add('gsAGR 상환 → AGR',gs,'redeem',[amount],[effect(gs,sender,ethers.ZeroAddress,amount),effect(agr.token,gs.target,holder,expected),
            ...(amount/20n?[effect(agr.token,gs.target,ethers.ZeroAddress,amount/20n)]:[])]);
          await approve(agr.token,staking.target,expected);
          add('수령 AGR 재예치 → sAGR',staking,'stake',[holder,expected,true],[effect(agr.token,sender,staking.target,expected),effect(sagr.token,staking.target,holder,expected,true)]);
        } else {
          if(BigInt((await provider.getBlock('latest')).timestamp)>=await gs.voteEndsAt()) throw Error('gsAGR 전환 기간이 종료됐습니다.');
          if(await gs.remainingPrincipal(holder)<amount) throw Error('이 지갑의 gsAGR 전환 가능 원금이 부족합니다.');
          await approve(input.token,gs.target,amount);
          add('sAGR → gsAGR',gs,'voteAndConvert',[amount],[effect(sagr.token,sender,gs.target,amount),effect(gs,ethers.ZeroAddress,holder,amount)]);
        }
      }
    }
    return {provider,holder,sender,chainId,operation,calls,amount,expected,minimum,inputKey,outputKey,input,output,swap};
  }
  const transfers=new ethers.Interface(tokenABI);
  function verify(step,logs) {
    return step.effects.map(({token,from,to,value,minimum})=>{
      let total=0n;
      for (const log of logs) {
        if(log.address.toLowerCase()!==token.target.toLowerCase() || log.topics[0]!==transfers.getEvent('Transfer').topicHash) continue;
        const e=transfers.parseLog(log).args;
        if(e.from===from && e.to===to) total+=e.value;
      }
      if(minimum ? total<value : total!==value) throw Error(step.label+' 영수증의 토큰 이동량이 기대값과 다릅니다.');
      return total;
    });
  }
  function requests(p) { return p.calls.map(({to,data})=>({from:p.sender,to,data})); }
  async function simulateFork(p) {
    const reads=new Set(['eth_chainId','net_version','eth_blockNumber','eth_getBlockByNumber','eth_getBlockByHash',
      'eth_getCode','eth_getBalance','eth_getTransactionCount','eth_getStorageAt','eth_getProof','eth_getTransactionByHash',
      'eth_getTransactionReceipt','eth_getLogs','eth_call','eth_gasPrice','eth_getUncleCountByBlockHash']);
    const readOnly={request:({method,params=[]})=>{
      if(!reads.has(method)) throw Error('포크에서 지원하지 않는 조회 · '+method);
      return p.provider.send(method,params);
    }};
    const number=Number(BigInt(await p.provider.send('eth_blockNumber',[])));
    const fork=Ganache.provider({fork:{provider:readOnly,blockNumber:number,disableCache:true},
      chain:{chainId:Number(p.chainId),networkId:Number(p.chainId),hardfork:'shanghai'},
      wallet:{totalAccounts:0,unlockedAccounts:[p.sender]},logging:{quiet:true}});
    const local=new ethers.BrowserProvider(fork,undefined,{cacheTimeout:-1,pollingInterval:20});
    try {
      const signer=await local.getSigner(p.sender);
      const calls=p.calls.map(c=>({...c,allowance:c.allowance?{...c.allowance,asset:c.allowance.asset.connect(local)}:null}));
      const received=await execute({...p,provider:local,calls},signer,async()=>{});
      return '블록 '+number+' 로컬 포크 검증 · '+received+' '+tokens[p.outputKey]+' 수령';
    } finally {local.destroy();await fork.disconnect();}
  }
  async function simulate(p) {
    let result;
    try { result=await p.provider.send('eth_simulateV1',[{blockStateCalls:[{calls:requests(p)}],validation:false},'latest']); }
    catch(e) {
      const code=e.info?.error?.code ?? e.error?.code ?? e.code;
      const unsupported=[-32601,-32004,4200,'UNSUPPORTED_OPERATION'].includes(code) ||
        /method.*(not supported|not available|does not exist|not found|not whitelisted)/i.test(e.message);
      if(!unsupported) throw e;
      if(p.calls.length!==1) {
        try {return await simulateFork(p);} catch(forkError) {
          throw Error('연속 호출 검증 실패 · '+(forkError.shortMessage || forkError.message)+' · eth_simulateV1 또는 포크 조회를 지원하는 RPC가 필요합니다.');
        }
      }
      const [call]=requests(p);
      const data=await p.provider.call(call);
      if(p.operation==='deposit' && data!=='0x' && BigInt(data)===0n) throw Error('USDC 전송 호출이 false를 반환했습니다.');
      return '단일 eth_call 성공 · 영수증 미생성';
    }
    const calls=result?.[0]?.calls;
    if(!calls||calls.length!==p.calls.length) throw Error('RPC가 전체 호출 결과를 반환하지 않았습니다.');
    calls.forEach((call,i)=>{
      if(BigInt(call.status)!==1n) throw Error(p.calls[i].label+' 시뮬레이션 실패 · '+(call.error?.message || 'revert'));
      if((p.calls[i].allowance || p.operation==='deposit') && call.returnData && call.returnData!=='0x' && BigInt(call.returnData)===0n) throw Error(p.calls[i].label+' 호출이 false를 반환했습니다.');
      verify(p.calls[i],call.logs || []);
    });
    return calls.length+'개 호출 시뮬레이션 성공';
  }
  async function execute(p,signer,guard,progress=()=>{}) {
    if(await signer.getAddress()!==p.sender) throw Error('서명 계정이 변경됐습니다.');
    let received;
    for(const step of p.calls) {
      await guard();
      const req={from:p.sender,to:step.to,data:step.data,chainId:p.chainId};
      const ret=await p.provider.call(req);
      if((step.allowance || p.operation==='deposit') && ret!=='0x' && BigInt(ret)===0n) throw Error(step.label+' 호출이 false를 반환했습니다.');
      await guard();
      const tx=await signer.sendTransaction(req);
      progress(step.label,tx.hash,false);
      const receipt=await tx.wait();
      if(receipt.status!==1) throw Error(step.label+' 거래가 실패했습니다.');
      progress(step.label,receipt.hash,true);
      const effects=verify(step,receipt.logs);
      if(step.allowance && await step.allowance.asset.allowance(p.sender,step.allowance.spender)!==step.allowance.n) throw Error('토큰 사용 승인 수량이 일치하지 않습니다.');
      if(effects.length) received=effects.at(-1);
    }
    return fmt(received,p.output.d);
  }
  async function isolated(provider,run) {
    const id=await provider.send('evm_snapshot',[]);
    try {return await run();} finally {
      if (!await provider.send('evm_revert',[id])) throw Error('단위 테스트 초기 상태 복구에 실패했습니다. 페이지를 새로고침하세요.');
    }
  }
  return {networks,switchNetwork,polygonUSDC,tokens,operations,fmt,parse,balances,plan,simulate,execute,isolated};
})();
