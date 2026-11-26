import {bindProgram,parseInput} from '../program-api.mjs';
import {deployed} from './transactions.mjs';

const el=id=>document.getElementById(id), account=window.AegoraAccount, chain=AegoraChains.bot;
const button=el('deploy');
let busy=false,configured=false,programAddress;
const allowed=()=>document.documentElement.dataset.access==='developer' && account.address===document.documentElement.dataset.account && account.chainId===chain.id && !!account.provider;
const key=()=> 'aegora.revenue-deployment.'+account.address;
function paint(){
  button.disabled=busy || !allowed() || !configured;
  el('funding').hidden=!programAddress;
  el('fund').disabled=busy || !allowed() || !programAddress || !parseInput(el('rewardAmount').value,9);
}
el('rewardAmount').oninput=paint;
window.addEventListener('aegora:account',paint);
button.onclick=async()=>{
  if(!allowed()||busy||!configured)return;
  busy=true;paint();el('addresses').textContent='';
  const walletKey=key();
  try {
    const provider=new ethers.BrowserProvider(account.provider,undefined,{cacheTimeout:-1});
    const req=await fetch('/operator/program-artifact.json',{cache:'no-store'});
    if(!req.ok)throw Error('배포 코드를 읽을 수 없습니다.');
    const {RevenueProgram:artifact}=await req.json();
    let hash=localStorage.getItem(walletKey);
    if (!hash) {
      const signer=await provider.getSigner(account.address);
      const factory=new ethers.ContractFactory(artifact.abi,artifact.bytecode,signer);
      const c=await factory.deploy({chainId:chain.id});hash=c.deploymentTransaction().hash;
      localStorage.setItem(walletKey,hash);
    }
    const link=el('lastTx');link.href=chain.explorer+'/tx/'+hash;link.hidden=false;
    el('status').textContent='거래 확인을 기다리고 있습니다.';
    const receipt=await provider.waitForTransaction(hash,1,90000);
    if(receipt?.status===0){localStorage.removeItem(walletKey);throw Error('거래가 완료되지 않았습니다.');}
    const program=await deployed(provider,hash,artifact);
    await bindProgram(provider,program.target,chain);
    el('addresses').textContent='program  '+program.target+'\nAGR  '+await program.agr()+'\ngsAGR  '+await program.gsAGR()+'\nNFT  '+await program.voting();
    el('status').textContent='거래가 확인되었습니다.';
  } catch(err){el('status').textContent=err.shortMessage||err.message;}
  finally{busy=false;paint();}
};
el('fund').onclick=async()=>{
  if(busy||!allowed()||!programAddress)return;
  busy=true;paint();
  try {
    const provider=new ethers.BrowserProvider(account.provider,undefined,{cacheTimeout:-1});
    const {program,agr}=await bindProgram(provider,programAddress,chain);
    const signer=await provider.getSigner(account.address), amount=parseInput(el('rewardAmount').value,9);
    const spender=program.target, allowance=await agr.allowance(signer.address,spender);
    if(!amount || await agr.balanceOf(signer.address)<amount)throw Error('잔액 부족');
    let call,args;
    if(allowance<amount){call=agr.connect(signer).approve;args=[spender,allowance?0n:amount];}
    else{call=program.connect(signer).fundRewards;args=[amount];}
    await call.staticCall(...args);
    const tx=await call(...args,{chainId:chain.id});const link=el('lastTx');
    link.href=chain.explorer+'/tx/'+tx.hash;link.hidden=false;el('status').textContent='거래 확인을 기다리고 있습니다.';
    await tx.wait();el('available').textContent=ethers.formatUnits(await program.freeRewards(),9)+' AGR';
    el('status').textContent=allowance<amount?'승인 후 보상 재원 예치를 다시 눌러 주세요.':'거래가 확인되었습니다.';
  } catch(err){el('status').textContent=err.shortMessage||err.message;}finally{busy=false;paint();}
};
fetch('/ilo-config.json',{cache:'no-store'}).then(r=>r.json()).then(cfg=>{
  configured=cfg.edition===2 && cfg.program===null;
  programAddress=cfg.program;
  if(programAddress)el('addresses').textContent=programAddress;
  paint();
}).catch(err=>{el('status').textContent=err.message;});
