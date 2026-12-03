'use strict';
(() => {
  const networks=Object.freeze({
    polygon:{label:'Polygon',asset:'USDC',chainId:'0x89',guide:'https://help.tokenpocket.pro/en/wallet-operation/how-to-create-a-wallet/polygon-matic-use-guide'},
    bnb:{label:'BNB',asset:'USDT',chainId:'0x38',guide:'https://help.tpwallet.io/en/wallet-operation/how-to-create-a-wallet/bsc-use-guide'},
    bot:{label:'BOT',asset:'USDT',chainId:'0x2a5',networkGuide:'https://www.botchain.ai/en/help-center/docs/getting-started/add-bot-chain-tokenpocket/',guide:'https://help.tokenpocket.pro/en/wallet-operation/how-to-create-a-wallet'}
  });
  const ids=Object.keys(networks);
  let selected=ids[0],reverse=false,revision=0,busy=false,observed;
  const validAddress=x=>typeof x==='string'&&/^0x[0-9a-f]{40}$/i.test(x);
  async function walletState(id,wallet,interactive=false){
    const target=networks[id];
    if(!wallet?.request)return {kind:'missing',target};
    const chain=String(await wallet.request({method:'eth_chainId'})).toLowerCase();
    if(chain!==target.chainId)return {kind:'wrong',target};
    const accounts=await wallet.request({method:interactive?'eth_requestAccounts':'eth_accounts'});
    const address=Array.isArray(accounts)?accounts.find(validAddress):null;
    if(String(await wallet.request({method:'eth_chainId'})).toLowerCase()!==target.chainId)return {kind:'wrong',target};
    return address?{kind:'ready',target,address}:{kind:'disconnected',target};
  }
  const requestNetwork=(id,wallet)=>wallet.request({method:'wallet_switchEthereumChain',params:[{chainId:networks[id].chainId}]});
  function offer(root,state,message){
    const {target,kind}=state;
    const dialog=root.querySelector('#swap-wallet-dialog');
    if(!dialog?.isConnected)return;
    dialog.querySelector('h2').textContent=kind==='wrong'?target.label+' 네트워크로 바꿔 주세요':'지갑 연결';
    dialog.querySelector('[data-swap-dialog-help]').textContent=message||(kind==='wrong'
      ?'지갑에서 '+target.label+' 메인넷으로 전환한 뒤 이 화면에서 다시 확인해 주세요.'
      :target.label+'에서 쓸 지갑이 없다면 TokenPocket에서 만든 뒤, 그 지갑의 브라우저에서 이 페이지를 열어 연결해 주세요. 복구 문구나 개인키는 여기 입력하지 마세요.');
    dialog.querySelector('[data-swap-switch]').hidden=kind!=='wrong';
    dialog.querySelector('[data-swap-link]').hidden=kind==='wrong';
    dialog.querySelector('[data-swap-guide]').href=target.guide;
    const networkGuide=dialog.querySelector('[data-swap-network-guide]');
    networkGuide.hidden=kind!=='wrong'||!target.networkGuide;
    if(target.networkGuide)networkGuide.href=target.networkGuide;else networkGuide.removeAttribute('href');
    if(!dialog.open)dialog.showModal();
  }
  async function check(root,{prompt='none',interactive=false}={}){
    const status=root?.querySelector('[data-swap-wallet-status]');
    if(!status)return;
    const id=selected,current=++revision,wallet=window.ethereum;
    if(wallet!==observed&&wallet?.on){
      observed=wallet;
      for(const event of ['accountsChanged','chainChanged']) wallet.on(event,()=>{
        if(window.ethereum===wallet)check(document.getElementById('swap-preview'));
      });
    }
    try{
      const state=await walletState(id,wallet,interactive);
      if(current!==revision||selected!==id||!root.isConnected||window.ethereum!==wallet)return;
      const {target,kind,address}=state;
      status.textContent=kind==='ready'?'읽기 전용 연결 · '+target.label+' · '+address.slice(0,8)+'…'+address.slice(-4)
        :kind==='wrong'?'지갑 네트워크를 '+target.label+'로 바꿔 주세요.':'연결된 지갑이 없어요.';
      if((kind==='wrong'&&prompt!=='none')||(prompt==='all'&&kind!=='ready')) offer(root,state);
      if(kind==='ready')root.querySelector('#swap-wallet-dialog')?.close();
    } catch {
      if(current!==revision||selected!==id||!root.isConnected)return;
      status.textContent='지갑 확인이 완료되지 않았어요.';
      if(prompt==='all')offer(root,{kind:'disconnected',target:networks[id]},'지갑 앱에서 연결을 승인하거나 직접 지갑을 선택해 주세요.');
    }
  }
  const parseMicros=value=>{
    const match=/^([0-9]{1,15})(?:\.([0-9]{1,6}))?$/.exec(String(value).trim());
    if(!match)return 0n;
    return BigInt(match[1])*1000000n+BigInt((match[2]||'').padEnd(6,'0'));
  };
  const format=(units,decimals)=>{
    const scale=10n**BigInt(decimals);
    const fraction=(units%scale).toString().padStart(decimals,'0').replace(/0+$/,'');
    return (units/scale).toString()+(fraction?'.'+fraction:'');
  };
  const previewAmount=(value,isReverse=false,agrPrice='')=>{
    const micros=parseMicros(value);
    if(micros===0n)return null;
    const sent=format(micros,6);
    const price=parseMicros(agrPrice);
    if(!isReverse){
      const received=format(micros*9n,7);
      return {sent,fee:format(micros,7),received,agrValue:sent,agrReceived:price>0n?format(micros*1000000000n/price,9):'—'};
    }
    // Quote AGR at 9 decimal places, rounding up to cover the fee's reference value.
    const fee=price>0n?format((micros*1000000000n+price-1n)/price,9):'—';
    return {sent,fee,received:sent,feeValue:sent};
  };
  function panel(){
    const {label,asset}=networks[selected];
    const from=reverse?'USDR':asset,to=reverse?asset:'USDR',feeAsset=reverse?'AGR':asset;
    const feeLabel=reverse?'AGR 소각 예상량':'스왑 수수료 (10%)';
    return '<div class="swap-route" id="swap-network-panel" role="tabpanel" aria-labelledby="swap-network-'+selected+'">'
      +'<h3 data-swap-pair>'+from+' → '+to+'</h3>'
      +(reverse?'<p class="note">상환 출처: 연결한 지갑의 USDR 잔액</p>':'<p class="note">USDR과 AGR은 모두 연결한 사용자 지갑으로 지급됩니다.</p>')
      +'<button class="secondary" type="button" data-swap-reverse>방향 바꾸기</button>'
      +'<label for="swap-amount">'+(reverse?'지갑에서 상환할 수량':'보내는 수량')+'</label><div class="field"><input id="swap-amount" inputmode="decimal" autocomplete="off" placeholder="100" maxlength="22" aria-describedby="swap-fee-info"><span>'+from+'</span></div>'
      +'<label for="swap-agr-price">견적용 AGR 기준가</label><div class="field"><input id="swap-agr-price" inputmode="decimal" autocomplete="off" placeholder="예: 2" maxlength="22" aria-describedby="swap-fee-info"><span>USD / AGR</span></div>'
      +'<div class="summary" aria-live="polite">'
      +'<div class="sumrow"><span>입력 금액</span><b><output data-swap-sent>—</output> '+from+'</b></div>'
      +'<div class="sumrow"><span>'+feeLabel+'</span><b><output data-swap-fee>—</output> '+feeAsset+'</b></div>'
      +(reverse?'<div class="sumrow"><span>소각 기준 가치</span><b><output data-swap-fee-value>—</output> USD 상당</b></div>':'')
      +'<div class="sumrow"><span>'+(reverse?'사용자 지갑 예상 수령량':'사용자 지갑 USDR 지급 예상량')+'</span><b><output data-swap-received>—</output> '+to+'</b></div>'
      +(reverse?'':'<div class="sumrow"><span>사용자 지갑 AGR 지급 예상량</span><b><output data-swap-agr-received>—</output> AGR</b></div><div class="sumrow"><span>AGR 지급 기준 가치</span><b><output data-swap-agr-value>—</output> USD 상당</b></div>')+'</div>'
      +'<p id="swap-fee-info" class="note">'+(reverse
        ?'지갑의 USDR을 상환하는 견적입니다. 1 USDR = 1 USD로 가정해 상환액 전액과 같은 가치의 AGR을 별도로 소각합니다. 사용자 지갑 수령량은 1:1 기준입니다. 입력한 AGR 기준가는 실시간 가격이 아니며, 실제 소각은 실행되지 않습니다.'
        :'1:1 기준으로 보내는 수량의 10%를 차감합니다. 예: 100 '+asset+' → 수수료 10 '+asset+' → 수령 90 USDR. 네트워크 가스비는 포함하지 않습니다.')+'</p>'
      +'<div class="swap-wallet-tools"><button class="secondary" type="button" data-swap-wallet>지갑 확인·연결</button><p class="note" role="status" data-swap-wallet-status>지갑 확인 중</p></div>'
      +'<p class="note">'+label+' 네트워크의 계산 미리보기입니다. 실제 스왑은 아직 연결되지 않았습니다.</p>'
      +'<button class="primary" type="button" disabled>스왑 준비 중</button>'
      +'<dialog id="swap-wallet-dialog" class="tp-dialog" aria-labelledby="swap-wallet-title"><h2 id="swap-wallet-title">지갑 연결</h2>'
      +'<p data-swap-dialog-help></p><div class="swap-wallet-tools"><button class="primary" type="button" data-swap-switch hidden>네트워크 전환 요청</button>'
      +'<div data-swap-link><a href="https://www.tokenpocket.pro/en/download/app" target="_blank" rel="noopener noreferrer">TokenPocket 공식 앱</a> · <a data-swap-guide target="_blank" rel="noopener noreferrer">TokenPocket에서 새 지갑 만들기</a></div>'
      +'<a data-swap-network-guide hidden target="_blank" rel="noopener noreferrer">BOT 공식 네트워크 추가 안내</a>'
      +'<button class="secondary" type="button" data-swap-close>닫기</button></div></dialog></div>';
  }
  function render(){
    return '<section class="card" id="swap-preview"><h2>토큰 교환</h2><div class="formtabs swap-networks" role="tablist" aria-label="스왑 네트워크">'
      +ids.map(id=>'<button type="button" data-swap-network="'+id+'" id="swap-network-'+id+'" role="tab" aria-controls="swap-network-panel" aria-selected="'+(id===selected)+'" tabindex="'+(id===selected?0:-1)+'" class="'+(id===selected?'on':'')+'">'+networks[id].label+'</button>').join('')
      +'</div>'+panel()+'</section>';
  }
  function update(root,focus){
    root.innerHTML=render().match(/<section[^>]*>([\s\S]*)<\/section>$/)[1];
    root.querySelector(focus)?.focus();
    check(root,{prompt:focus.startsWith('#swap-network-')?'wrong':'none'});
  }
  document.addEventListener('click',async event=>{
    const control=event.target.closest('[data-swap-wallet],[data-swap-close],[data-swap-switch]');
    if(control){
      const root=control.closest('#swap-preview');
      if(!root)return;
      if(control.hasAttribute('data-swap-close')){control.closest('dialog')?.close();return;}
      if(busy)return;
      busy=true;
      const id=selected,wallet=window.ethereum;
      try{
        if(control.hasAttribute('data-swap-switch')){
          await requestNetwork(id,wallet);
          if(selected===id&&window.ethereum===wallet&&root.isConnected) {
            root.querySelector('#swap-wallet-dialog')?.close();
            await check(root,{prompt:'wrong'});
          }
        } else {
          await check(root,{prompt:'all',interactive:true});
        }
      } catch(error){
        if(selected===id&&root.isConnected)offer(root,{kind:'wrong',target:networks[id]},
          Number(error?.code)===4902?'지갑에 '+networks[id].label+' 네트워크가 없어요. 공식 설정으로 직접 추가한 뒤 다시 확인해 주세요.':'네트워크가 바뀌지 않았어요. 지갑에서 직접 '+networks[id].label+'를 선택할 수도 있어요.');
      } finally{busy=false;}
      return;
    }
    const flip=event.target.closest('[data-swap-reverse]');
    const tab=event.target.closest('[data-swap-network]');
    const root=(flip||tab)?.closest('#swap-preview');
    if(!root)return;
    if(flip){reverse=!reverse;update(root,'[data-swap-reverse]');return;}
    if(!Object.hasOwn(networks,tab.dataset.swapNetwork)||tab.dataset.swapNetwork===selected)return;
    selected=tab.dataset.swapNetwork;
    update(root,'#swap-network-'+selected);
  });
  document.addEventListener('input',event=>{
    const input=event.target;
    if(input.id!=='swap-amount'&&input.id!=='swap-agr-price')return;
    const root=input.closest('#swap-preview');
    if(!root)return;
    const amount=input.id==='swap-amount'?input.value:root.querySelector('#swap-amount')?.value;
    const price=input.id==='swap-agr-price'?input.value:root.querySelector('#swap-agr-price')?.value;
    const values=previewAmount(amount,reverse,price);
    for(const [field,key] of [['sent','sent'],['fee','fee'],['received','received'],['fee-value','feeValue'],['agr-value','agrValue'],['agr-received','agrReceived']]){
      const output=root.querySelector('[data-swap-'+field+']');
      if(output)output.textContent=values?.[key]??'—';
    }
  });
  document.addEventListener('keydown',event=>{
    const tab=event.target.closest('[data-swap-network]');
    if(!tab)return;
    const index=ids.indexOf(tab.dataset.swapNetwork);
    const next={ArrowLeft:(index+ids.length-1)%ids.length,ArrowRight:(index+1)%ids.length,Home:0,End:ids.length-1}[event.key];
    if(!Number.isInteger(next))return;
    event.preventDefault();tab.closest('#swap-preview')?.querySelector('#swap-network-'+ids[next])?.click();
  });
  window.AegoraSwapPreview=Object.freeze({render,check,walletState,requestNetwork,previewAmount});
})();
