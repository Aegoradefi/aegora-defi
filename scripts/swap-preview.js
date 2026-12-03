'use strict';
(() => {
  const networks=Object.freeze({
    polygon:{label:'Polygon 메인넷',asset:'USDC'},
    bnb:{label:'BNB 메인넷',asset:'USDT'},
    bot:{label:'BOT 메인넷',asset:'USDT'}
  });
  const ids=Object.keys(networks);
  let selected=ids[0],reverse=false;
  const route=()=>{const {label,asset}=networks[selected];return {label,asset,from:reverse?'AGR':asset,to:reverse?asset:'AGR'};};
  function panel(){
    const {label,from,to}=route();
    return '<div class="swap-route" id="swap-network-panel" role="tabpanel" aria-labelledby="swap-network-'+selected+'">'
      +'<h3 data-swap-pair>'+from+' ↔ '+to+'</h3>'
      +'<label for="swap-amount">보내는 수량</label><div class="field"><input id="swap-amount" inputmode="decimal" autocomplete="off" placeholder="0.00"><span>'+from+'</span></div>'
      +'<button class="secondary" type="button" data-swap-reverse aria-label="교환 방향 바꾸기">방향 바꾸기</button>'
      +'<div class="field"><span>받는 수량</span><output aria-label="예상 수령액">—</output><span>'+to+'</span></div>'
      +'<p class="note">'+label+'에서 교환하는 경로예요. 토큰 계약과 유동성 연결 전에는 견적과 거래를 제공하지 않아요.</p>'
      +'<button class="primary" type="button" disabled>스왑 준비 중</button></div>';
  }
  function render(){
    return '<section class="card" id="swap-preview"><h2>토큰 교환</h2><div class="formtabs swap-networks" role="tablist" aria-label="스왑 네트워크">'
      +ids.map(id=>'<button type="button" data-swap-network="'+id+'" id="swap-network-'+id+'" role="tab" aria-controls="swap-network-panel" aria-selected="'+(id===selected)+'" tabindex="'+(id===selected?0:-1)+'" class="'+(id===selected?'on':'')+'">'+networks[id].label+'</button>').join('')
      +'</div>'+panel()+'</section>';
  }
  function update(root,focus){
    root.innerHTML=render().match(/<section[^>]*>([\s\S]*)<\/section>$/)[1];
    root.querySelector(focus)?.focus();
  }
  document.addEventListener('click',event=>{
    const tab=event.target.closest('[data-swap-network]');
    const flip=event.target.closest('[data-swap-reverse]');
    const root=(tab||flip)?.closest('#swap-preview');
    if(!root)return;
    if(tab&&Object.hasOwn(networks,tab.dataset.swapNetwork)){
      if(tab.dataset.swapNetwork===selected)return;
      selected=tab.dataset.swapNetwork;reverse=false;
      update(root,'#swap-network-'+selected);
    } else if(flip) {
      reverse=!reverse;update(root,'[data-swap-reverse]');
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
  window.AegoraSwapPreview=Object.freeze({render});
})();
