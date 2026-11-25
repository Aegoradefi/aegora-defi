'use strict';
(() => {
  const refreshers = [];
  for (const [key, chain] of Object.entries(AegoraChains)) {
    const panel = document.createElement('section');
    panel.className = 'chain panel';
    const assets = [...chain.assets, {name: chain.gas + ' · 가스 잔액'}];
    panel.innerHTML = '<div class="heading"><h2>' + chain.name + '</h2><span class="tag">' +
      (chain.id ? '체인 ' + chain.id : 'Sui 메인넷') + '</span></div><ul>' +
      assets.map(a => '<li><span>' + a.name + '</span><output>—</output></li>').join('') +
      '</ul><form novalidate><label>공개 수취 주소<input autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="' +
      (chain.gasType ? '0x + 64자리' : '0x + 40자리') + '"></label><div class="tools">' +
      '<button type="submit">주소 적용</button><button type="button" class="copy" disabled>수취 주소 복사</button>' +
      '</div></form><p role="status" class="balance-note"></p><details><summary>지원 토큰 식별자</summary><dl>' +
      chain.assets.map(a => '<dt>' + a.name + ' · 소수점 ' + a.decimals + '자리</dt><dd><code>' +
        (a.address || a.type) + '</code></dd>').join('') + '</dl></details><details class="receipt"><summary>입금 거래 확인</summary>' +
      '<form><label>' + (chain.gasType ? 'Sui 거래 다이제스트' : '거래 해시') +
      '<input autocomplete="off" autocapitalize="none" spellcheck="false" required></label><button>거래 확인</button></form>' +
      '<p role="status"></p></details>';
    document.getElementById('chains').append(panel);
    const form = panel.querySelector('form'), input = form.querySelector('input');
    const copy = form.querySelector('.copy'), note = panel.querySelector('[role=status]');
    const output = [...panel.querySelectorAll('output')];
    const storageKey = 'aegora.intake.recipient.v1.' + key;
    let saved = '', revision = 0;
    try {
      const prior = localStorage.getItem(storageKey);
      if (prior) saved = AegoraIntake.recipient(chain, prior);
    } catch {}
    input.value = saved;
    function status(message, error = false) {
      note.textContent = message;
      note.dataset.kind = error ? 'error' : '';
    }
    function clear() { output.forEach(el => { el.textContent = '—'; }); }
    async function refresh() {
      const version = ++revision;
      clear();
      if (input.value.trim() !== saved) { status('변경한 수취 주소를 적용해 주세요.'); return; }
      if (!saved) { status('수취 주소 등록 전'); return; }
      copy.disabled = false;
      status('메인넷 잔액 조회 중…');
      try {
        const balances = await AegoraIntake.balances(chain, saved);
        if (version !== revision) return;
        balances.forEach((balance, i) => { output[i].textContent = balance ?? '조회 실패'; });
        const someFailed = balances.some(value => value === null);
        status(someFailed ? '조회에 실패한 항목이 있습니다. 다시 조회해 주세요.' :
          '조회 완료 · ' + new Date().toLocaleTimeString('ko-KR'), someFailed);
      } catch {
        if (version === revision) status('네트워크 조회 실패 · 다시 조회해 주세요.', true);
      }
    }
    const receipt = panel.querySelector('.receipt'), hash = receipt.querySelector('input');
    const receiptNote = receipt.querySelector('p');
    let check = 0;
    function cancelReceipt() { check++; receiptNote.textContent = ''; }
    hash.addEventListener('input', cancelReceipt);
    receipt.querySelector('form').addEventListener('submit', async event => {
      event.preventDefault();
      const version = ++check;
      if (!saved || input.value.trim() !== saved) { receiptNote.textContent = '수취 주소를 먼저 적용해 주세요.'; return; }
      receiptNote.textContent = '거래 확인 중…';
      try {
        const entries = await AegoraIntake.inflow(chain, saved, hash.value);
        if (version === check) receiptNote.textContent = entries.length
          ? '이 거래의 순유입 · ' + entries.map(e => e.amount + ' ' + e.name).join(' / ')
          : '이 거래에서 해당 주소로 순유입된 지원 토큰이 없습니다.';
      } catch (err) {
        if (version === check) receiptNote.textContent = err.message;
      }
    });
    input.addEventListener('input', () => {
      cancelReceipt();
      revision++;
      clear();
      copy.disabled = !saved || input.value.trim() !== saved;
      status('수취 주소를 확인한 뒤 주소 적용을 눌러 주세요.');
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      try {
        const address = input.value.trim() ? AegoraIntake.recipient(chain, input.value) : '';
        saved = input.value = address;
        copy.disabled = !saved;
        input.removeAttribute('aria-invalid');
        try {
          if (address) localStorage.setItem(storageKey, address);
          else localStorage.removeItem(storageKey);
        } catch {}
        void refresh();
      } catch (err) {
        revision++;
        clear();
        copy.disabled = true;
        input.setAttribute('aria-invalid', 'true');
        status(err.message, true);
      }
    });
    copy.addEventListener('click', async () => {
      if (!saved || input.value.trim() !== saved) return;
      try {
        await navigator.clipboard.writeText(saved);
        status(chain.name + ' 수취 주소를 복사했습니다.');
      } catch {
        input.focus(); input.select(); status('선택한 수취 주소를 직접 복사해 주세요.');
      }
    });
    refreshers.push(refresh);
  }
  const refreshAll = () => Promise.allSettled(refreshers.map(refresh => refresh()));
  document.getElementById('refresh-all').addEventListener('click', refreshAll);
  void refreshAll();
})();
