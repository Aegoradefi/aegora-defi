const operator = ethers.getAddress('0x4697f6d7f01e04d2ae066c3f8183415cafe10d0c');
const chain = 677n;
const recordKey = 'aegora.rwa.launch.v1.677.' + operator;
const el = id => document.getElementById(id);
let session, provider, artifact, gas, busy = false, ready = false, complete = false;
let sentHash = '';
function status(text) { el('status').textContent = text; }
function remembered() {
  try { return localStorage.getItem(recordKey) || sentHash; } catch { return sentHash; }
}
function remember(value) {
  sentHash = value;
  try { localStorage.setItem(recordKey,value); } catch {}
  el('hash').value = value;
}
function buttons() {
  el('connect').disabled = busy;
  el('send').disabled = busy || !ready || complete || !gas || !!remembered();
  el('recover').disabled = busy || !ready;
}
function reset() {
  ready = false; complete = false; gas = null; el('review').hidden = true;
  el('addresses').replaceChildren(); buttons();
}
async function run(fn) {
  if (busy) return;
  busy = true; buttons();
  try { await fn(); } catch (e) { status(e.shortMessage || e.message || '거래를 확인할 수 없습니다.'); }
  finally { busy = false; buttons(); }
}
async function verify(hash) {
  if (!ethers.isHexString(hash,32)) throw Error('BOT 배포 거래 해시를 입력하세요.');
  const [tx, receipt] = await Promise.all([provider.getTransaction(hash),provider.getTransactionReceipt(hash)]);
  if (!receipt) throw Error('아직 배포를 확인할 수 없습니다. 거래 해시로 다시 확인하세요.');
  if (!tx || tx.chainId !== chain || tx.to !== null || tx.from !== operator || tx.data.toLowerCase() !== artifact.bytecode.toLowerCase()) throw Error('이 운영 지갑에서 보낸 Aegora RWA 배포 거래가 아닙니다.');
  if (receipt.status !== 1) {
    if (remembered() === hash) remember('');
    throw Error('배포 거래가 실패했습니다. 운영 지갑을 다시 연결해 새 가스비를 확인하세요.');
  }
  const launch = new ethers.Contract(receipt.contractAddress,artifact.abi,provider);
  const [token, vault, admin] = await Promise.all([launch.usdr(),launch.lockup(),launch.OPERATOR()]);
  const usdr = new ethers.Contract(token,['function hasRole(bytes32,address) view returns(bool)'],provider);
  const lockup = new ethers.Contract(vault,['function usdr() view returns(address)'],provider);
  if (admin !== operator || await lockup.usdr() !== token || !await usdr.hasRole(ethers.ZeroHash,admin) ||
      !await usdr.hasRole(ethers.id('MINTER_ROLE'),vault)) throw Error('토큰·락업·권한 연결을 확인할 수 없습니다.');
  remember(hash); complete = true;
  const target = el('addresses'); target.replaceChildren();
  for (const [label,value] of [['USDR 계약',token],['RWA 락업 계약',vault],['BOT 배포 거래',hash]]) {
    const dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = label; dd.textContent = value; target.append(dt,dd);
  }
  status('BOT 배포가 확인되었습니다. 운영 연결을 위해 배포 거래 해시를 공유해 주세요.');
}
async function connect() {
  session?.dispose(); reset();
  const wallet = window.tokenpocket?.ethereum || window.ethereum;
  if (!wallet?.request) throw Error('TokenPocket의 DApp 브라우저에서 이 주소를 열어 주세요.');
  if (BigInt(await wallet.request({method:'eth_chainId'})) !== chain) throw Error('지갑에서 BOT 메인넷(677)을 선택한 뒤 다시 연결하세요.');
  const accounts = await wallet.request({method:'eth_requestAccounts'});
  if (!accounts[0] || ethers.getAddress(accounts[0]) !== operator) throw Error('지정한 운영 지갑으로 전환해 주세요.');
  session = new AegoraWalletSession(wallet,reset);
  const proof = await session.sign(identity => AegoraAccess.challenge(identity));
  if (proof.address !== operator || proof.chainId !== String(chain)) throw session.invalid();
  await AegoraAccess.verify(proof);
  const response = await fetch('/operator/rwa-launch.json',{cache:'no-store'});
  if (!response.ok) throw Error('운영 계정 인증을 확인할 수 없습니다.');
  artifact = await response.json();
  provider = new ethers.BrowserProvider(session.transport,undefined,{cacheTimeout:-1});
  await session.check();
  ready = true; el('review').hidden = false; el('admin').textContent = operator;
  if (remembered()) { el('hash').value = remembered(); await verify(remembered()); return; }
  const [estimate,fee] = await Promise.all([
    provider.estimateGas({from:operator,data:artifact.bytecode}), provider.getFeeData()
  ]);
  await session.check();
  if (fee.gasPrice === null) throw Error('BOT 가스 가격을 조회할 수 없습니다. 다시 연결하세요.');
  gas = {estimate,price:fee.gasPrice};
  el('fee').textContent = ethers.formatEther(estimate * fee.gasPrice)+' BOT';
  status('지갑에서 배포 거래를 검토할 수 있습니다.');
}
async function send() {
  if (!ready || !gas || remembered() || complete) return;
  await session.check();
  const signer = await provider.getSigner(operator);
  const tx = await signer.sendTransaction({chainId:chain,data:artifact.bytecode,value:0n});
  remember(tx.hash); status('배포 거래를 전송했습니다. 블록 확인을 기다리고 있습니다.');
  await tx.wait(1,90000); await verify(tx.hash);
}
el('connect').onclick = () => run(connect);
el('send').onclick = () => run(send);
el('recover').onclick = () => run(() => verify(el('hash').value.trim()));
window.addEventListener('storage',buttons);
