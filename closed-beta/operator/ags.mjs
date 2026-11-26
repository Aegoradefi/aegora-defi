import {registry} from '../ags-api.mjs';
import {deployed} from './transactions.mjs';

const el=id=>document.getElementById(id),account=window.AegoraAccount,chain=AegoraChains.bot;
let active=false,busy=false;
const allowed=()=>active && !busy && document.documentElement.dataset.access==='developer' &&
  account.address===document.documentElement.dataset.account && account.chainId===chain.id && account.provider;
function paint(){el('deploy').disabled=!allowed();}
window.addEventListener('aegora:account',paint);
el('deploy').onclick=async()=>{
  if(!allowed())return;
  busy=true;paint();
  try{
    const provider=new ethers.BrowserProvider(account.provider,undefined,{cacheTimeout:-1});
    const who=account.address,signer=await provider.getSigner(who);
    const release=await (await fetch('/operator/ags-artifacts.json',{cache:'no-store'})).json();
    const key='aegora.ags.3.'+who;
    let impl;
    for(const name of ['AgsProject','AgsHub']){
      const artifact=release[name],slot=key+'.'+name;let hash=localStorage.getItem(slot);
      if(!hash){
        if(who!==account.address)throw Error('연결 상태가 변경됐습니다. 다시 확인해 주세요.');
        const factory=new ethers.ContractFactory(artifact.abi,artifact.bytecode,signer);
        const c=await factory.deploy(...(impl?[impl]:[]),{chainId:chain.id});hash=c.deploymentTransaction().hash;localStorage.setItem(slot,hash);
        el('lastTx').href=chain.explorer+'/tx/'+hash;el('lastTx').hidden=false;
        el('status').textContent='거래 확인을 기다리고 있습니다.';
        await provider.waitForTransaction(hash,1,90000);
        if(name==='AgsProject'){el('status').textContent='다음 거래 검토';break;}
      }
      let c;try{c=await deployed(provider,hash,artifact);}catch(err){if(err.failedReceipt)localStorage.removeItem(slot);throw err;}
      if(name==='AgsProject'){impl=c.target;el('addresses').textContent='AgsProject '+impl;}
      else{
        const r=await registry(provider,c.target,chain);
        if(await r.hub.implementation()!==impl)throw Error('공개한 모집 조건과 계약이 일치하지 않습니다.');
        el('addresses').textContent='hub '+c.target+'\nAGR '+r.agr.target;el('status').textContent='거래가 확인되었습니다.';
      }
    }
  }catch(err){el('status').textContent=err.shortMessage||err.message;}finally{busy=false;paint();}
};
fetch('/ilo-config.json',{cache:'no-store'}).then(r=>r.json()).then(cfg=>{
  active=cfg.edition===3 && cfg.hub===null;if(cfg.hub)el('addresses').textContent=cfg.hub;paint();
}).catch(e=>{el('status').textContent=e.message;});
