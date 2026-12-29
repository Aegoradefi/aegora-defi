'use strict';
(() => {
  const commaLocale=()=>['fr','ru'].includes(document.documentElement.lang);
  const amountError='0보다 큰 수량을 입력하세요. 자리 구분 기호 없이 정수부 15자리, 소수부 9자리까지 입력할 수 있습니다.';
  function conversionQuote(value){
    const text=String(value).trim();
    const normalized=commaLocale()?text.replace(',','.'):text;
    const parts=/^([0-9]{1,15})(?:\.([0-9]{1,9}))?$/.exec(normalized);
    if(!parts)return '—';
    const integer=parts[1].replace(/^0+(?=\d)/,'');
    const fraction=(parts[2]||'').replace(/0+$/,'');
    return integer==='0'&&!fraction?'—':integer+(fraction?'.'+fraction:'');
  }
  function render(){
    return '<div class="pagegrid rate-governance"><section class="card"><div class="titleline"><h2>금리 투표</h2><span class="pill">준비 중</span></div>'
      +'<p class="detailp">투표 기간에 sAGR를 gsAGR로 전환한 수량이 금리 인상에 대한 찬성으로 집계되는 방식입니다.</p>'
      +'<h3>sAGR → gsAGR 전환</h3><div class="flowform">'
      +'<div class="summary"><div class="sumrow"><span>전환 가능한 sAGR</span><b>— sAGR</b></div>'
      +'<div class="sumrow"><span>전환 비율</span><b>1 sAGR = 1 gsAGR</b></div></div>'
      +'<label for="rate-conversion-amount">전환할 수량</label><div class="field"><input id="rate-conversion-amount" type="text" inputmode="decimal" autocomplete="off" maxlength="25" placeholder="'+(commaLocale()?'0,00':'0.00')+'" aria-describedby="rate-conversion-error" aria-invalid="false"><span>sAGR</span></div>'
      +'<div class="message" id="rate-conversion-error" role="alert"></div>'
      +'<div class="summary"><div class="sumrow"><span>예상 수령량</span><b><output id="rate-conversion-quote" for="rate-conversion-amount">—</output> gsAGR</b></div></div>'
      +'<button class="primary" type="button" disabled>gsAGR로 전환</button>'
      +'<p class="detailp">견적만 확인할 수 있습니다. 전환 계약과 투표 안건은 아직 연결되지 않았습니다.</p></div></section>'
      +'<section class="card"><h2>투표 현황</h2><div class="summary"><div class="sumrow"><span>현재 에포크 금리</span><b>—</b></div>'
      +'<div class="sumrow"><span>제안 금리</span><b>—</b></div><div class="sumrow"><span>투표 기간</span><b>—</b></div>'
      +'<div class="sumrow"><span>전환으로 집계된 수량</span><b>—</b></div></div>'
      +'<p class="detailp">현재 설계안에서 전환을 되돌릴 수 없으며, gsAGR를 AGR로 상환할 때 5%를 소각합니다. 전환 자체에 적용되는 소각률은 아닙니다.</p></section><section class="card"><h2>사업별 자금 배분 투표</h2><p class="detailp">운용처와 회수 조건을 공개하고 DAO 투표를 거친 뒤, 개인이 참여할 사업을 선택하는 절차를 준비하고 있습니다.</p><a href="/whitepapers/terms/#vault-governance">자금 배분과 참여 원칙</a></section></div>';
  }
  document.addEventListener('input',event=>{
    if(event.target.id!=='rate-conversion-amount')return;
    const output=document.getElementById('rate-conversion-quote');
    const quote=conversionQuote(event.target.value);
    if(output)output.textContent=quote;
    const invalid=String(event.target.value).trim()!==''&&quote==='—';
    document.getElementById('rate-conversion-amount')?.setAttribute('aria-invalid',String(invalid));
    const error=document.getElementById('rate-conversion-error');
    if(error)error.textContent=invalid?(window.AegoraPreviewLocale?.translate(amountError)??amountError):'';
  });
  window.AegoraRateGovernance=Object.freeze({render,conversionQuote});
})();
