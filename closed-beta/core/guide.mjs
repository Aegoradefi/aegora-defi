import {readInvite,routeUrl,estimateAgs} from './invite.mjs';

const here = new URL(location.href);
const byId = id => document.getElementById(id);
const steps = [...document.querySelectorAll('[data-step]')];
const radios = [...document.querySelectorAll('input[name="method"]')];
let invite;
try {
  invite = readInvite(here);
  if (invite.ref || invite.project) {
    byId('invite-state').textContent = invite.ref ? '추천인 초대' : '프로젝트 링크';
    byId('invite-copy').textContent = invite.ref ? '가입 전 추천인 주소를 확인하세요.' : '이 링크에는 프로젝트 주소만 포함되어 있습니다.';
    byId('invite-address').textContent = invite.ref || invite.project;
    byId('invite-address').hidden = false;
  }
} catch {
  byId('invalid').hidden = false;
  byId('invite-state').parentElement.parentElement.hidden = true;
}
function show(step) {
  for (const button of steps) {
    const active = button.dataset.step === step;
    byId(button.dataset.step).hidden = !active;
    if (active) button.setAttribute('aria-current','step');
    else button.removeAttribute('aria-current');
  }
}
function method() {
  const stake = radios[1].checked;
  byId('stake-terms').hidden = !stake;
  byId('ilo-terms').hidden = stake;
  byId('estimate').hidden = stake;
  if (invite) byId('participate').href = routeUrl(here, 'ilo', invite, stake ? 'stake' : '').href;
}
for (const button of steps) button.onclick = () => show(button.dataset.step);
byId('choose-next').onclick = () => {show('choose');steps[1].focus();};
for (const radio of radios) radio.onchange = method;
if (invite) byId('member').href = routeUrl(here,'ilo',invite,'community').href;
const preview = document.documentElement.hasAttribute('data-preview');
for (const link of [byId('member'),byId('participate')]) link.hidden = !invite || preview;
if (document.documentElement.hasAttribute('data-pending') || preview)
  for (const node of document.querySelectorAll('p[data-pending]')) node.hidden = false;
if (here.hash === '#stake') radios[1].checked = true;
if (here.hash === '#stake' || here.hash === '#choose') show('choose');
if (here.hash === '#community') show('share');
method();

function estimate() {
  const units = estimateAgs(byId('estimate-paid').value, Number(byId('estimate-stage').value));
  const locale = document.documentElement.lang;
  const format = new Intl.NumberFormat(locale,{style:'decimal',maximumFractionDigits:9});
  const amount = units === null ? '—' : format.format(`${units / 1000000000n}.${String(units % 1000000000n).padStart(9,'0')}`);
  byId('estimate-units').textContent = amount+' AGS';
}
byId('estimate-stage').onchange = estimate;
byId('estimate-paid').oninput = estimate;
estimate();
