import {chainId,operator} from '../bot.mjs';
export const handoffKey='aegora.ilo.operator.handoff';
const el=id=>document.getElementById(id);
const connection=text=>{el('connection-status').textContent=text;};
const translated=text=>window.AegoraSiteLanguage?.translate(text) || text;
let announced;
window.addEventListener('eip6963:announceProvider',({detail})=>{
  if(detail?.provider?.isTokenPocket || ['pro.tokenpocket','com.tokenpocket'].includes(detail?.info?.rdns))
    announced=detail.provider;
});
export function walletProvider(){
  window.dispatchEvent(new Event('eip6963:requestProvider'));
  const injected=window.ethereum;
  const candidates=[window.tokenpocket?.ethereum,announced,
    injected?.providers?.find(wallet=>wallet?.isTokenPocket && typeof wallet.request==='function'),injected];
  return candidates.find(wallet=>typeof wallet?.request==='function');
}
// Only stateless BOT reads can move to a different transport. Wallet permissions,
// identity, signatures and broadcasts always use the selected wallet.
const botReads=new Set(['eth_getCode','eth_call','eth_estimateGas','eth_blockNumber','eth_gasPrice',
  'eth_maxPriorityFeePerGas','eth_feeHistory','eth_getBlockByNumber','eth_getBlockByHash',
  'eth_getTransactionByHash','eth_getTransactionReceipt','eth_getTransactionCount','eth_getBalance']);
function transportFailure(error){
  const code=Number(error?.code);
  if(code===4001 || code===-32002 || code===3 || error?.revert || error?.data?.startsWith?.('0x'))return false;
  return [error?.message,error?.error?.message,error?.info?.error?.message,error?.shortMessage]
    .some(text=>typeof text==='string' && /failed to fetch|networkerror|network request failed|load failed|network error|timed? ?out/i.test(text));
}
async function readBot(method,params=[]){
  const response=await fetch(AegoraChains.bot.rpc,{method:'POST',credentials:'omit',redirect:'error',
    headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(12000),
    body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});
  if(!response.ok){
    const message=translated('BOT 조회 서버가 오류를 반환했습니다 (HTTP {status}). 연결을 중단했습니다. 잠시 후 다시 시도해 주세요.');
    throw Error(message.replace('{status}',response.status));
  }
  let reply;
  try{reply=await response.json();}
  catch{
    throw Error(translated('BOT 조회 서버가 올바른 JSON 응답을 반환하지 않았습니다. 연결을 중단했습니다. 잠시 후 다시 시도해 주세요.'));
  }
  if(reply.jsonrpc!=='2.0' || reply.id!==1)
    throw Error(translated('BOT 조회 서버의 응답 형식을 확인할 수 없습니다. 연결을 중단했습니다. 잠시 후 다시 시도해 주세요.'));
  if(reply.error){
    const message=translated('BOT 조회 서버가 JSON-RPC 오류를 반환했습니다 (코드 {code}). 연결을 중단했습니다. 잠시 후 다시 시도해 주세요.');
    throw Object.assign(Error(message.replace('{code}',reply.error.code ?? 'unknown')),{code:reply.error.code,data:reply.error.data});
  }
  if(!Object.hasOwn(reply,'result'))
    throw Error(translated('BOT 조회 서버의 결과가 없습니다. 연결을 중단했습니다. 잠시 후 다시 시도해 주세요.'));
  return reply.result;
}
function operatorWallet(wallet,onSigned){
  return {
    on:wallet.on?.bind(wallet),
    removeListener:wallet.removeListener?.bind(wallet),
    async request(request){
      try{
        const result=await wallet.request(request);
        if(request.method==='personal_sign')onSigned();
        return result;
      }
      catch(error){
        if(!botReads.has(request.method) || !transportFailure(error))throw error;
        if(BigInt(await readBot('eth_chainId'))!==chainId)
          throw Error(translated('BOT 조회 서버의 체인 ID가 677과 다릅니다. 연결을 중단했습니다. 잠시 후 다시 시도해 주세요.'));
        return readBot(request.method,request.params);
      }
    }
  };
}
let connectionStage;
export function stage(label){connectionStage=label;}

export function connectionError(error){
  const code=Number(error.code);
  if(code===4001) connection('지갑 요청을 취소했습니다. 운영 계정 연결을 다시 눌러 주세요.');
  else if(code===-32002) connection('TokenPocket에 처리 중인 요청이 있습니다. 지갑에서 기존 요청을 확인해 주세요.');
  else if(connectionStage==='TokenPocket 서명 결과 수신' && (transportFailure(error) || error?.code==='WALLET_TIMEOUT'))
    connection('TokenPocket에서 서명 결과를 받지 못했습니다. 지갑에서 처리 중인 요청을 확인한 뒤 다시 연결하세요.');
  else if(error.code==='INVALID_WALLET_PROOF')
    connection(translated('서명이 만료되었거나 계정이 변경됐습니다. 다시 연결해 주세요.'));
  else if(transportFailure(error) || error?.name==='TimeoutError' || error?.code==='WALLET_TIMEOUT'){
    const message=translated('{stage} 단계에서 네트워크 응답을 받지 못했습니다. 연결 상태를 확인하고 다시 시도해 주세요.');
    connection(message.replace('{stage}',connectionStage));
  }
  else if(error.message==='Authentication unavailable'){
    const message=translated('{stage} 단계에서 아고라 인증 서버가 요청을 승인하지 않았습니다. 운영 계정을 다시 연결해 주세요.');
    connection(message.replace('{stage}',connectionStage));
  }
  else connection(error.shortMessage || error.message || '연결하지 못했습니다. 다시 시도해 주세요.');
}
// POL administration accepts only the designated owner's message signature, as
// required by adminRoute and launchRoute. The base class still checks nonce,
// origin, expiry and current wallet identity before and after verifying.
class PolygonOperatorSession extends AegoraWalletSession {
  async verifySigner(proof,text){
    if(proof.address!==operator || proof.chainId!=='137')throw this.invalid();
    let recovered;
    try{recovered=ethers.verifyMessage(text,proof.signature);}catch{}
    if(recovered!==operator)throw Error(translated('지정된 POL 운영 지갑의 계정 서명이 일치하지 않습니다.'));
  }
  async identity(){
    // TokenPocket may briefly return no selected account while its signing
    // sheet closes. Never repeat a signature, authorization or transaction.
    const tag=this.generation;
    for(const delay of [0,180,480]){
      if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
      if(tag!==this.generation)throw this.invalid();
      try{return await super.identity();}
      catch(error){
        if(!this.expected || delay===480 || !(transportFailure(error) || error.code==='WALLET_NOT_READY'))throw error;
      }
    }
  }
}

export function walletSession(onInvalidate,network=chainId){
  const wallet=walletProvider();
  el('wallet-help').hidden=!!wallet;
  if(!wallet) throw Error('지갑을 찾지 못했습니다. 아래 링크로 TokenPocket에서 이 페이지를 연 뒤 운영 계정 연결을 눌러 주세요.');
  connectionStage='지갑 계정 연결';
  if(network===137n){
    const selected={
      on:wallet.on?.bind(wallet),removeListener:wallet.removeListener?.bind(wallet),
      async request(input){
        if(input.method==='personal_sign')stage('TokenPocket 서명 결과 수신');
        const result=await wallet.request(input);
        if(input.method==='personal_sign'){
          stage('서명 후 POL 계정 확인');
          connection('서명을 받았습니다. Polygon 계정과 네트워크를 확인하고 있습니다.');
        }
        return result;
      }
    };
    return new PolygonOperatorSession(selected,onInvalidate);
  }
  const transport=operatorWallet(wallet,()=>{
    connectionStage='운영 지갑 서명 검증';
    connection('BOT 메인넷에서 운영 지갑의 서명을 검증하는 중입니다.');
  });
  return new AegoraWalletSession(transport,onInvalidate);
}
export async function authorize(attempt,network=chainId){
  // Request wallet permission on the tap, before any network or contract reads.
  const signing=attempt.sign(async identity=>{
    if(network!==chainId && network!==137n)throw Error('지원하지 않는 운영 네트워크입니다.');
    if(network===137n && BigInt(identity.chainId)!==137n)
      throw Error('POL 운영에는 Polygon PoS(137)가 필요합니다. TokenPocket에서 전환한 다음 다시 연결하세요.');
    if(network===chainId && BigInt(identity.chainId)===137n)
      throw Error('현재 Polygon PoS(137)에 연결돼 있습니다. POL 운영을 선택하고 다시 연결하세요.');
    if(BigInt(identity.chainId)!==network)
      throw Error('현재 지갑이 BOT 메인넷(677)에 연결돼 있지 않습니다. TokenPocket에서 BOT 메인넷(677)을 선택한 뒤 다시 연결해 주세요.');
    if(identity.address!==operator)
      throw Error(translated('다른 지갑이 선택됐습니다. TokenPocket에서 운영 지갑({address})을 선택한 뒤 다시 연결해 주세요.').replace('{address}',operator));
    connectionStage='서명 메시지 발급';
    connection('계정 확인 메시지를 불러오는 중입니다.');
    const challenge=await AegoraAccess.challenge(identity);
    connectionStage=network===137n?'서명 전 POL 계정 확인':'TokenPocket 메시지 서명';
    connection('TokenPocket에서 계정 확인 메시지에 서명해 주세요.');
    return challenge;
  });
  connection('TokenPocket에서 계정 연결을 승인해 주세요. 요청이 보이지 않으면 지갑의 대기 중인 요청을 확인해 주세요.');
  const proof=await signing;
  connectionStage='아고라 서버의 서명 확인';
  connection('아고라 서버에서 계정 서명을 확인하는 중입니다.');
  await AegoraAccess.verify(proof);
  try{
    if(network===137n)stage('운영 세션 확인');
    const status=await AegoraAccess.status();
    if(network===137n)stage('서명 후 POL 계정 확인');
    if(status?.address!==operator || status.chainId!==String(network) || await attempt.check()!==proof)
      throw attempt.invalid();
  }catch(error){
    await AegoraAccess.logout().catch(()=>{});
    throw error;
  }
  return proof;
}
