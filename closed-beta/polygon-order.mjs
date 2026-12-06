import {athGrossValue} from './sale.mjs';

const el=id=>document.getElementById(id);
const orderType='(address payer,address beneficiary,address provider,address asset,uint256 amount,uint64 depositBy,uint64 settleBy,bool ilo,bytes32 nonce)';
const proofType='(bytes32 blockHash,bytes32 txHash,uint256 logIndex,bytes[] signatures)';
const common=['function sourceChainId() view returns(uint256)','function peer() view returns(address)','function ath() view returns(address)',
  'function grossValue(address,uint256) view returns(uint256)','function status(bytes32) view returns(uint8)',
  'function orderId('+orderType+') view returns(bytes32)'];
const sourceABI=[...common,'function verifyReservation('+orderType+','+proofType+') view','function deposit('+orderType+','+proofType+')'];
const gateABI=[...common,'function settlement() view returns(address)'];
const tokenABI=['function decimals() view returns(uint8)','function allowance(address,address) view returns(uint256)','function approve(address,uint256)'];
const wallet=window.AegoraAccount;
let context, generation=0, packageData, busy=false;
const button=el('polygon-submit'), detail=el('polygon-details'), status=el('polygon-status'), file=el('polygon-package');
const review='주문 확인', retry='예약 주문을 다시 확인하세요.';
function select(id,config) {
  ++generation;
  const bnb=id==='bnb-usdt';
  const chain=bnb?AegoraChains.bnb:AegoraChains.polygon;
  const setup=config?.[bnb?'bnb-usdt':'pol-usdc']?.intake;
  context=setup && config?.['bot-usdt']?.sale && ['pol-usdc','pol-ath','bnb-usdt'].includes(id) ? {id,setup,chain,bnb,symbol:bnb?'USDT':id==='pol-ath'?'ATH':'USDC',sale:config['bot-usdt'].sale} : null;
  packageData=null;file.value='';button.disabled=true;button.textContent=review;status.textContent='';detail.textContent='';
  el('polygon-tx').hidden=true;el('polygon-order').hidden=!context;
  for (const tab of ['pol-usdc','pol-ath','bnb-usdt']) el(tab).querySelector('small').hidden=Boolean(config?.['bot-usdt']?.sale && config?.[tab==='bnb-usdt'?tab:'pol-usdc']?.intake);
}
window.AegoraPolygonOrder={select};

async function inspect(ctx,data) {
  const {order:o, reservation}=data;
  if (!o || !reservation || typeof o.ilo!=='boolean' || !/^[0-9]+$/.test(o.amount) ||
      typeof o.amount !== 'string' || ethers.getAddress(o.asset)!==ethers.getAddress(ctx.id==='pol-ath'?ctx.setup.ath:
        ctx.chain.assets.find(a=>a.symbol===ctx.symbol).address)) throw Error(retry);
  const sourceRpc=new ethers.JsonRpcProvider(ctx.chain.rpc);
  const bot=new ethers.JsonRpcProvider(AegoraChains.bot.rpc);
  try {
    const source=new ethers.Contract(ctx.setup.source,sourceABI,sourceRpc), gate=new ethers.Contract(ctx.setup.gateway,gateABI,bot);
    const settle=new ethers.Contract(ctx.setup.settlement,['function polygonGateway() view returns(address)','function bnbGateway() view returns(address)','function sale() view returns(address)'],bot);
    const sale=new ethers.Contract(ctx.sale,['function regularOpen() view returns(bool)','function finalized() view returns(bool)',
      'function startsAt() view returns(uint64)','function endsAt() view returns(uint64)','function isMember(address) view returns(bool)',
      'function MIN_PER_CALL() view returns(uint256)','function MAX_PER_ADDRESS() view returns(uint256)','function HARD_CAP() view returns(uint256)',
      'function contributed(address) view returns(uint256)','function totalRaised() view returns(uint256)'],bot);
    const token=new ethers.Contract(o.asset,tokenABI,sourceRpc);
    const [pn,bn,pg,gp,target,bound,linked,ath,id,botId,gross,decimals,member,regular,botBlock,sourceId,gatewayId] = await Promise.all([
      sourceRpc.getNetwork(),bot.getNetwork(),source.peer(),gate.peer(),gate.settlement(),(ctx.bnb?settle.bnbGateway():settle.polygonGateway()),settle.sale(),
      source.ath(),source.orderId(o),gate.orderId(o),gate.grossValue(o.asset,o.amount),token.decimals(),sale.isMember(o.beneficiary),sale.regularOpen(),bot.getBlock('latest'),source.sourceChainId(),gate.sourceChainId()
    ]);
    if (pn.chainId!==ctx.chain.id || sourceId!==ctx.chain.id || gatewayId!==ctx.chain.id || bn.chainId!==677n || pg!==ethers.getAddress(gate.target) || gp!==ethers.getAddress(source.target) || target!==ethers.getAddress(settle.target) ||
        bound!==ethers.getAddress(gate.target) || linked!==ethers.getAddress(sale.target) || ath!==(ctx.bnb?ethers.ZeroAddress:ethers.getAddress(ctx.setup.ath)) || id!==botId || !member ||
        o.ilo===regular || !botBlock || BigInt(botBlock.timestamp)>=BigInt(o.settleBy) || await gate.status(id)!==1n) throw Error(retry);
    if (ctx.id!=='pol-ath' && (decimals!==(ctx.bnb?18n:6n) || gross<=0n || gross*(ctx.bnb?10n**12n:1n)!==BigInt(o.amount))) throw Error(retry);
    if (ctx.id==='pol-ath' && (gross===0n || gross!==athGrossValue(BigInt(o.amount),decimals))) throw Error(retry);
    if (o.ilo) {
      const [closed,start,end,min,max,cap,prior,raised]=await Promise.all([
        sale.finalized(),sale.startsAt(),sale.endsAt(),sale.MIN_PER_CALL(),sale.MAX_PER_ADDRESS(),
        sale.HARD_CAP(),sale.contributed(o.beneficiary),sale.totalRaised()
      ]);
      if (closed || BigInt(botBlock.timestamp)<start || BigInt(botBlock.timestamp)>=end || gross<min || gross+prior>max || gross+raised>cap) throw Error(retry);
    }
    await source.verifyReservation(o,reservation);
    const allowance=await token.allowance(o.payer,source.target);
    return {decimals,gross,allowance,id};
  } finally { sourceRpc.destroy();bot.destroy(); }
}

function paint(o,checked) {
  const f=ethers.formatUnits, gross=checked.gross;
  detail.textContent=[(o.ilo?'ILO':'일반 참여')+' · '+f(o.amount,checked.decimals)+' '+context.symbol,
    '참여 가액'+' · '+f(gross,6)+' USD',
    f(gross-gross/10n,6)+' USDR + '+f(gross*1000000000n/(o.ilo?6000000n:12000000n),9)+' AGR',
    'BOT 수령 지갑'+' · '+ethers.getAddress(o.beneficiary),context.chain.name+' · '+ethers.getAddress(o.payer),
    '입금 기한'+' · '+new Date(Number(o.depositBy)*1000).toISOString(),
    '정산 기한'+' · '+new Date(Number(o.settleBy)*1000).toISOString()].join('\n');
  button.textContent=checked.allowance>=BigInt(o.amount)?(context.bnb?'BNB 입금':'Polygon 입금'):checked.allowance?'기존 승인 초기화':'입력 금액 승인';
}
file.onchange=async()=>{
  const tag=++generation, ctx=context, input=file.files?.[0];
  button.disabled=true;packageData=null;detail.textContent='';status.textContent='';el('polygon-tx').hidden=true;
  if (!ctx || !input) return;
  try {
    if (input.size>32768) throw Error(retry);
    const data=JSON.parse(await input.text()), checked=await inspect(ctx,data);
    if (tag!==generation) return;
    packageData=data;paint(data.order,checked);button.disabled=false;
  } catch(e) {if (tag===generation) status.textContent=e.shortMessage||e.message;}
};
button.onclick=async()=>{
  const tag=generation,ctx=context,data=packageData,expected=button.textContent;
  if (busy || !ctx || !data) return;
  busy=true;button.disabled=true;
  try {
    if (!wallet.address) {await wallet.connect();return;}
    if (BigInt(wallet.chainId)!==ctx.chain.id) {await wallet.switchNetwork(ctx.chain.id);return;}
    const o=data.order, checked=await inspect(ctx,data);
    if (tag!==generation) return;
    paint(o,checked);
    if (button.textContent!==expected || ethers.getAddress(wallet.address)!==ethers.getAddress(o.payer)) throw Error(retry);
    const provider=new ethers.BrowserProvider(wallet.provider,undefined,{cacheTimeout:-1});
    const signer=await provider.getSigner(o.payer);
    const ready=checked.allowance>=BigInt(o.amount);
    const fn=ready?new ethers.Contract(ctx.setup.source,sourceABI,signer).deposit:new ethers.Contract(o.asset,tokenABI,signer).approve;
    const args=ready?[o,data.reservation]:[ctx.setup.source,checked.allowance?0n:BigInt(o.amount)];
    await fn.staticCall(...args);
    if (tag!==generation || BigInt(await provider.send('eth_chainId',[]))!==ctx.chain.id ||
        ethers.getAddress((await provider.send('eth_accounts',[]))[0])!==ethers.getAddress(o.payer)) throw Error(retry);
    const tx=await fn(...args,{chainId:ctx.chain.id});
    if (tag===generation) {el('polygon-tx').href=ctx.chain.explorer+'/tx/'+tx.hash;el('polygon-tx').hidden=false;}
    await tx.wait();
    if (tag!==generation) return;
    if (ready) {packageData=null;status.textContent='입금이 확인됐습니다.';}
    else {
      const fresh=await inspect(ctx,data);
      if (tag===generation) paint(o,fresh);
    }
  } catch(e) {if (tag===generation) status.textContent=e.shortMessage||e.message;}
  finally {busy=false;button.disabled=!packageData;}
};
