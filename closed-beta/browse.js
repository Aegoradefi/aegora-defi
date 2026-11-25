'use strict';

// The closed-beta build loads this file only in the browseable dashboard.
// Wallet-connected ILO participation has its own document and scripts.
window.AegoraBeta = (() => {
  const panels = {
    intake: {
      title: '멀티체인 입금', icon: 'wallet',
      intro: '네트워크별 지원 자산과 가스 토큰을 확인하세요.',
      sections: [
        ['BOT Chain', [['입금 자산', 'USDT'], ['가스', 'BOT'], ['체인 ID', '677']]],
        ['BNB Smart Chain', [['입금 자산', 'USDT · USDC'], ['가스', 'BNB'], ['체인 ID', '56']]],
        ['Polygon', [['입금 자산', 'USDT · USDC'], ['가스', 'POL'], ['체인 ID', '137']]],
        ['Sui', [['입금 자산', 'USDT · USDC'], ['가스', 'SUI'], ['네트워크', 'Sui Mainnet']]]
      ]
    },
    console: {
      title: '테스트 콘솔', icon: 'lab', intro: '단위 테스트와 기능 테스트의 점검 항목을 살펴보세요.',
      sections: [
        ['단위 테스트', [['스테이킹', '예치 · 원금 상환'], ['보상', '에포크 정산 · gsAGR 전환'], ['스왑', '토큰 교환 · 수령량']]],
        ['기능 테스트', [['테스트 지갑', 'A · B · C · D'], ['점검 순서', '예치 → 정산 → 상환'], ['확인 항목', '지갑 잔액 · 총 공급량 · 금고 잔액']]]
      ]
    },
    regression: {
      title: '상세 회귀 검사', icon: 'lab', intro: '스테이킹과 스왑의 검증 기준을 확인하세요.',
      sections: [
        ['스테이킹', [['에포크 경계', '8시간'], ['원금 이동', '보내는 지갑과 받는 지갑의 잔액 대조']]],
        ['스왑 · 상환', [['스왑', '양방향 교환 후 잔액 대조'], ['gsAGR', '상환 시 수령량과 소각량 대조']]]
      ]
    },
    bottest: {
      title: 'BOT 발행·ILO 테스트', icon: 'lab', intro: '직접 발행, 모집 성공, 환불 시 확인하는 항목입니다.',
      sections: [
        ['직접 발행', [['입금', 'BOT 체인의 USDT'], ['확인', '금고 수령액과 발행된 AGR 수량']]],
        ['ILO 정산', [['모집 성공', '유동성 풀과 참여자 보상 확인'], ['모집 실패', '참여 지갑의 USDT 환불 확인']]]
      ]
    }
  };
  const allowedActions = new Set(['menu','guide','close','activity','deposit','exit','transfer','swap','rewards','max','wallet']);
  function canUse(button) {
    const d = button.dataset;
    return ['tab','range','day'].some(key => key in d) || allowedActions.has(d.action);
  }
  function lockControls(root) {
    for (const button of root.querySelectorAll('button')) {
      if (!canUse(button)) {
        button.disabled = true;
        button.title = '1차 사전참여 기간에는 이 기능을 실행할 수 없습니다.';
      }
    }
  }
  function screen(key) {
    const panel = panels[key];
    return '<div class="beta-cards">' + panel.sections.map(([heading,rows]) =>
      info(heading, sums(rows))).join('') + '</div>' +
      (key === 'console' ? '<a class="beta-more" href="#regression">상세 회귀 검사 보기</a>' : '');
  }
  return {panels, screen, canUse, lockControls};
})();
