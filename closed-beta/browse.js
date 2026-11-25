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
    ...window.AegoraDeveloperPanels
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
        button.title = '사전 참여 단계에서는 이 기능을 실행할 수 없습니다.';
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
