import assert from 'node:assert/strict';
import test from 'node:test';
import ethers from '../public/evm/ethers.umd.min.js';

test('a verified member can return to the ILO while the signup gas order is pending', async () => {
  const address = '0x' + '1'.repeat(40);
  const target = '/ko/ilo/?lang=ko#terms';
  const location = new URL('https://example.test/membership/');
  let replaced;
  location.replace = value => { replaced = value; };
  location.searchParams.set('next', target);
  const elements = new Map();
  function getElementById(id) {
    if (!elements.has(id)) elements.set(id, {querySelectorAll: () => [], replaceChildren() {}});
    return elements.get(id);
  }
  const window = new EventTarget();
  window.AegoraAccount = {address, chainId: 677n};
  let confirmMember, finishOrder;
  const status = new Promise(resolve => { confirmMember = resolve; });
  const order = new Promise(resolve => { finishOrder = resolve; });
  Object.assign(globalThis, {window, document: {getElementById}, location, ethers});
  globalThis.fetch = async path => {
    if (path === '/api/referrals/status') return status;
    if (path === '/api/membership-gas/order') return order;
    throw Error('Unexpected request ' + path);
  };
  await import('../dist/membership/member.mjs');
  const enter = getElementById('enter');
  assert.equal(enter.hidden, true);
  confirmMember(Response.json({address, joined: true}));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(enter.hidden, false);
  assert.equal(enter.href, location.origin + target);
  let prevented = false;
  enter.onclick({button: 0, preventDefault() { prevented = true; }});
  assert.equal(prevented, true);
  assert.equal(replaced, location.origin + target);
  finishOrder(Response.json(null));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(enter.hidden, false);
  assert.equal(getElementById('gas-panel').hidden, true);
});
