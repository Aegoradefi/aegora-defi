const symbol=id=>({56:'BNB',137:'POL',677:'BOT'})[Number(id)];
const units=v=>ethers.formatEther(BigInt(v));
const stageText=target=>({fee_failed:'원결제는 완료됐고 수수료 이체는 실패했습니다. 가스비 지급은 운영자 확인이 필요합니다.',
  fee_due:'환산 가스비 결제가 확인됐습니다. 수수료를 납부하면 가스비가 지급됩니다.',requested:'운영 지갑에서 환율 견적을 준비하고 있습니다.',quoted:'견적 확인 후 결제할 수 있습니다.',
  checkout:'결제 거래 해시를 확인해 주세요.',paid:'원본 체인의 결제가 확정됐습니다. 운영 지갑의 '+symbol(target)+' 지급을 기다리고 있습니다.',
  late:'결제가 견적 만료 후 블록에 포함돼 운영자가 환율과 지급을 확인하고 있습니다.',
  paying:'운영 지갑이 '+symbol(target)+' 지급을 처리하고 있습니다.',funded:symbol(target)+' 가스비 지급이 확정됐습니다.',cancelled:'종료된 견적입니다.'});
function paymentWalletMessage(error,chainId){
  const nested=error?.info?.error || error?.error || error?.data?.originalError;
  const code=Number(nested?.code ?? error?.code);
  const message=nested?.message || error?.shortMessage || error?.message || '';
  if(code===4001 || error?.code==='ACTION_REJECTED')
    return '지갑에서 결제를 취소해 거래는 전송되지 않았습니다. 같은 결제를 다시 열 수 있습니다.';
  if([4900,4901,4902].includes(code) || error?.code==='WALLET_NOT_READY' ||
     /wallet changed|chain (?:changed|disconnected)|chain mismatch|network (?:changed|disconnected|mismatch)/i.test(message))
    return symbol(chainId)+' 네트워크 연결이 바뀌어 거래는 전송되지 않았습니다. 지갑을 다시 연결한 뒤 같은 결제를 다시 열어 주세요.';
  if(code===-32002)return '지갑에 대기 중인 결제 요청이 있습니다. 기존 승인창을 확인해 주세요.';
  if(error?.name==='TimeoutError' || code==='WALLET_TIMEOUT')
    return '지갑 응답이 지연되고 있습니다. 새 결제를 열기 전에 지갑의 승인창과 거래내역을 확인해 주세요.';
  return message || '지갑에서 결제 결과를 확인하지 못했습니다. 승인창과 거래내역을 확인해 주세요.';
}
async function api(action,data={}){
  const res=await fetch('/api/membership-gas/'+action,{method:'POST',credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(20000),headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const x=await res.json();
  if(!res.ok){
    const unit=symbol(data.targetChainId??677);
    const messages={
      'Fee verification unavailable':'수수료 확인이 지연되고 있습니다. 거래 상태를 다시 확인하세요.',
      'Check network or revenue wallet':'네트워크와 이체 정보를 확인할 수 없습니다. 결제 전에 다시 확인해 주세요.',
      'Transfer does not match the fee':'이체 거래가 수수료 정보와 일치하지 않습니다.',
      'Quote expired or changed':'견적이 만료되거나 변경됐습니다. 상태를 확인하고 새 견적을 받아 주세요.',
      'Quote changed or gas reserve unavailable':'견적이 변경됐거나 운영 지갑의 '+unit+' 지급 가능 잔액이 부족합니다.',
      'Insufficient gas reserve':'운영 지갑의 '+unit+' 지급 가능 잔액이 부족합니다.',
      'Awaiting a successful finalized transaction':'성공한 거래가 확정되기를 기다리고 있습니다. 거래 해시와 상태를 확인해 주세요.',
      'Check the original payment hash before retrying':'지갑의 최근 거래에서 기존 결제 해시를 확인해 주세요.',
      already_registered:'가입할 네트워크에 이미 등록된 지갑입니다.',
      lineage_conflict:'등록된 추천인이 다릅니다. 기존 추천인을 확인해 주세요.',
      parent_missing:'기존 추천인이 가입할 네트워크에 먼저 등록해야 합니다.',
      parent_pending:'다른 추천인으로 가입을 검토 중입니다. 기존 거래를 먼저 확인해 주세요.',
      'Source payment located':'기존 결제가 발견됐습니다. 아래 해시로 결제를 확인해 주세요.',
      'Gas estimate increased; request an updated quote':'가입 예상 가스비가 올랐습니다. 운영자에게 새 견적을 요청해 주세요.',
      'Transfer does not match the membership gas order':'거래의 주소, 금액 또는 주문 정보가 견적과 다릅니다.',
      'Invalid exchange rate':'1 '+unit+'에 해당하는 결제 금액을 입력해 주세요.'
    };
    const e=Error((messages[x?.error]||x?.error||'가입비 상태를 확인하지 못했습니다.')+(x?.hash?' · '+x.hash:''));
    e.awaiting=x?.error==='Awaiting a successful finalized transaction';
    throw e;
  }
  return x;
}
export {api,symbol,units,stageText,paymentWalletMessage};
