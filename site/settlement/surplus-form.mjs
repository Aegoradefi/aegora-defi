import {quoteSurplus} from './surplus.mjs';

const form = document.querySelector('#surplus-quote');
const output = form.querySelector('output');
const units = 1_000_000n;

function dollars(input) {
  const raw = input.value.trim();
  if (!/^\d{1,12}(?:\.\d{1,6})?$/.test(raw)) throw new Error('금액은 소수점 여섯 자리까지 입력할 수 있어요.');
  const [whole, fraction = ''] = raw.split('.');
  return BigInt(whole) * units + BigInt(fraction.padEnd(6, '0'));
}

function display(amount) {
  const fraction = String(amount % units).padStart(6, '0').replace(/0+$/, '');
  return '$' + (amount / units).toLocaleString('en-US') + (fraction ? '.' + fraction : '');
}

function percent(numerator, denominator) {
  const scaled = (numerator * 1_000_000n + denominator / 2n) / denominator;
  return (Number(scaled) / 10_000).toFixed(4) + '%';
}

const tiers = document.querySelector('#surplus-tiers');
for (const amount of [1, 2, 3, 4, 5, 6, 6.5, 7, 8, 9, 10]) {
  const gross = BigInt(amount * 1_000_000) * units;
  const result = quoteSurplus(gross, 0n, 0n);
  const row = tiers.insertRow();
  for (const value of [display(gross), percent(result.numerator, result.denominator), display(result.target)]) {
    row.insertCell().textContent = value;
  }
}

function refresh() {
  try {
    const gross = dollars(form.elements.gross);
    if (gross < 1_000_000n * units || gross > 10_000_000n * units) throw new Error('모금액은 100만~1,000만 달러 범위에서 입력해 주세요.');
    const available = dollars(form.elements.available);
    const count = form.elements.people.value.trim();
    if (!/^\d{1,12}$/.test(count)) throw new Error('적격 참여자 수는 0 이상의 정수로 입력해 주세요.');
    const result = quoteSurplus(gross, available, BigInt(count));
    output.value = [
      '목표 환원율 ' + percent(result.numerator, result.denominator) + ' · 목표액 ' + display(result.target),
      '분배 총액 ' + display(result.distributed) + ' · 모금액 대비 ' + percent(result.distributed, gross),
      '목표에 부족한 재원 ' + display(result.target > available ? result.target - available : 0n),
      '적격자 1인당 ' + display(result.perPerson),
      '금고에 남는 정산잔액 ' + display(result.retained)
    ].join('\n');
  } catch (error) {
    output.value = error.message;
  }
}

form.addEventListener('input', refresh);
form.addEventListener('submit', event => { event.preventDefault(); refresh(); });
refresh();
