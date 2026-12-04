'use strict';
window.AegoraBeta = {
    panels: {invite:{title:'친구 초대',icon:'transfer',intro:'지갑 주소가 담긴 링크로 친구를 아고라에 초대하세요.'},whitepaper: {title:'백서', icon:'book', intro:'아고라 프로토콜의 한국어 기술 백서입니다. 최신판과 이전 판을 PDF로 내려받을 수 있습니다.'}},
    screen(key) {
      if (key === 'invite') return document.getElementById('invite-content').innerHTML;
      if (key === 'whitepaper') return document.getElementById('wp-content').innerHTML;
      return '';
    },
    canUse(button){
    if (location.hash==='#lab') return true;
    return !button.matches('[data-vote],[data-collect],[data-switch],button[type="submit"]');
  }, lockControls(main){
    if (location.hash==='#lab') return;
    for (const control of main.querySelectorAll('button[type="submit"],button[data-action="vote"],button[data-vote],button[data-collect]')) {
      control.disabled=true;
      control.title='현재 실행할 수 없습니다.';
    }
    main.querySelectorAll('.chart').forEach(chart=>{
      const chartCard=chart.closest('.card');
      chart.remove();
      chartCard?.querySelector('.legend')?.remove();
      if(chartCard&&!chartCard.querySelector('.empty')){
        const empty=document.createElement('p');empty.className='empty';empty.textContent='표시할 이력이 없습니다.';chartCard.append(empty);
      }
    });
  }};
