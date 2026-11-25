'use strict';
(() => {
  const form = document.querySelector('#bot-form'), amount = form.elements.amount;
  const state = document.querySelector('#run-state'), list = document.querySelector('#tx-list');
  const metrics = document.querySelector('#outcomes'), run = document.querySelector('#run-bot');
  const empty = document.querySelector('#empty'), note = document.querySelector('#scenario-note');
  const choices = Array.from(form.querySelectorAll('input[name="mode"]'));
  const descriptions = {
    mint:'테스트 발행 단가는 1 USDT당 2 AGR입니다. 금고 수령액과 지갑 발행량을 대조합니다.',
    pool:'100~50,000 USDT로 참여합니다. 부족한 모집액은 두 번째 연습 지갑이 채웁니다. 풀 배분 50%, 참여 보상은 100 USDT당 5 AGR입니다.',
    refund:'100~50,000 USDT로 참여한 후 마감까지 시간을 이동해 원금을 환불합니다. 50,000 USDT를 입력하면 정산 기한 만료를 검사합니다.'
  };
  function reset() {
    list.replaceChildren(); metrics.replaceChildren(); empty.hidden = false;
    delete state.dataset.error;
  }
  choices.forEach(choice => choice.addEventListener('change', () => {
    reset(); amount.value = choice.value === 'mint' ? '30' : '1000';
    state.textContent = artifacts ? '실행 준비 완료' : '계약 코드 불러오는 중…';
    note.textContent = descriptions[choice.value];
  }));
  let artifacts;
  note.textContent = descriptions.mint;
  function showError(error) {
    state.dataset.error = 'true'; state.textContent = error.shortMessage || error.message || String(error);
  }
  async function load() {
    try {
      if (!globalThis.ethers || !globalThis.Ganache || !globalThis.AegoraBotLab) throw Error('테스트 엔진을 불러오지 못했습니다. 페이지를 새로고침해 주세요.');
      const response = await fetch('evm/bot-artifacts.json');
      if (!response.ok) throw Error('계약 코드를 불러오지 못했습니다. 페이지를 새로고침해 주세요.');
      artifacts = await response.json();
      run.disabled = false; state.textContent = '실행 준비 완료';
    } catch (error) { showError(error); }
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (run.disabled || !artifacts) return;
    const mode = form.elements.mode.value;
    reset();
    try { AegoraBotLab.readAmount(mode, amount.value); }
    catch (error) { showError(error); amount.focus(); return; }
    run.disabled = true; amount.disabled = true; choices.forEach(x => { x.disabled = true; });
    empty.hidden = true; state.textContent = '로컬 체인에 계약을 배포하는 중…';
    try {
      const results = await AegoraBotLab.run(mode, amount.value, artifacts, (text, hash) => {
        const li = document.createElement('li'); li.textContent = text;
        const code = document.createElement('code'); code.textContent = hash;
        li.append(code); list.append(li); state.textContent = text;
      });
      for (const [label,value] of results) {
        const row = document.createElement('div'), key = document.createElement('dt'), val = document.createElement('dd');
        key.textContent = label; val.textContent = value; row.append(key,val); metrics.append(row);
      }
      state.textContent = '검증 통과 · 표시된 수량은 로컬 계약의 실측값입니다.';
    } catch (error) { showError(error); }
    finally { run.disabled = false; amount.disabled = false; choices.forEach(x => { x.disabled = false; }); }
  });
  load();
})();
