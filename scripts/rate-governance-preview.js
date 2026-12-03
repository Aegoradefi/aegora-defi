'use strict';
(() => {
  function render(){
    return '<div class="pagegrid rate-governance"><section class="card"><div class="titleline"><h2>금리 투표</h2><span class="pill">준비 중</span></div>'
      +'<p class="detailp">리베이스 금리 변경 안건을 확인하고 투표하는 곳입니다.</p>'
      +'<div class="summary"><div class="sumrow"><span>현재 에포크 금리</span><b>—</b></div>'
      +'<div class="sumrow"><span>제안 금리</span><b>—</b></div><div class="sumrow"><span>투표 기간</span><b>—</b></div></div>'
      +'<h3>내 투표</h3><div class="chips" aria-label="투표 선택지"><button type="button" disabled>찬성</button><button type="button" disabled>반대</button><button type="button" disabled>기권</button></div>'
      +'<p class="detailp">아직 연결된 투표 안건이 없습니다.</p></section>'
      +'<section class="card"><h2>투표 현황</h2><div class="summary"><div class="sumrow"><span>찬성</span><b>—</b></div><div class="sumrow"><span>반대</span><b>—</b></div>'
      +'<div class="sumrow"><span>기권</span><b>—</b></div></div><p class="detailp">집계 데이터가 연결되면 여기에 표시됩니다.</p></section></div>';
  }
  window.AegoraRateGovernance=Object.freeze({render});
})();
