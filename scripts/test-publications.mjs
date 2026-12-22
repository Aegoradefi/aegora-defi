import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { principal, earnings } from '../dist/one-touch/principal.mjs';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const home = await read('dist/index.html');
const paper = await read('dist/whitepapers/terms/index.html');
const deck = await read('docs/introduction-deck.ko.html');

test('published documents distinguish paused BOT deposits from the V2 preview', () => {
  for (const doc of [home, paper, deck]) {
    assert.match(doc, /신규[^<.]{0,60}(중지|중단)/);
    assert.match(doc, /Polygon V2 (검토안|미리보기)/);
    assert.match(doc, /원금[^<.]{0,50}(잃을 수|보장되지)/);
    assert.ok(doc.includes('/one-touch/?chain=137#principal-plan'));
  }
  assert.doesNotMatch(home, /현재 모집 화면에서 연결된 납입 경로는 BOT USDT/);
  assert.doesNotMatch(deck, /BOT ILO · 현재 조건|신규 BOT ILO 정산/);
});

test('the V2 participation examples reconcile with the read-only calculator', () => {
  const unit = 1000000n;
  const total = 120n;
  const section = paper.split('<section id="participation-model">')[1].split('</section>')[0];
  const rows = Array.from(section.matchAll(/<tr>(.*?)<\/tr>/g), m =>
    Array.from(m[1].matchAll(/<t[hd][^>]*>(\d+)<\/t[hd]>/g), v => BigInt(v[1]))).filter(r => r.length);
  assert.deepEqual(rows.map(row => row[0]), [0n,60n,120n]);
  for (const [stake,vault,external] of rows) {
    const sent = stake ? principal(stake * unit).operating : 0n;
    assert.equal(external * unit, sent);
    assert.equal(vault + external, total);
    assert.ok(deck.includes('<td>'+vault+' USDC</td><td>'+external+' USDC</td>'));
  }
  const p = principal(total * unit);
  for (const value of [p.reserve, p.operating]) assert.ok(home.includes(value / unit + ' USDC'));
  const example = earnings(principal(1000n*unit),90n,100n,20n*unit);
  assert.equal(example.balance, -17800000n);
  assert.ok(deck.includes('17.80 USDC'));
});

test('all whitepaper sections are navigable and home deep links stay valid', () => {
  const sections = Array.from(paper.matchAll(/<section id="([^"]+)"/g), m => m[1]);
  const nav = paper.split('aria-label="기술 백서 목차">')[1].split('</nav>')[0];
  const entries = Array.from(nav.matchAll(/href="#([^"]+)"/g), m => m[1]);
  assert.deepEqual(entries, sections);
  assert.equal(new Set(sections).size,sections.length);
  for (const [,id] of home.matchAll(/href="\/whitepapers\/terms\/#([^"]+)"/g)) {
    assert.ok(sections.includes(id), id);
  }
});

test('home, whitepaper and dashboard offer the same versioned Korean deck', async () => {
  const dashboard = await read('dist/dashboard/index.html');
  const links = [home,paper,dashboard].map(doc => Array.from(
    doc.matchAll(/href="(\/whitepapers\/Aegora_Introduction_Deck_KO\.pdf\?v=\d+)"/g), m => m[1]));
  assert.deepEqual(links.map(list => list.length),[2,1,1]);
  assert.equal(new Set(links.flat()).size,1);
  const url = new URL('..' + '/dist' + links[0][0],import.meta.url);
  const pdf = await readFile(url);
  assert.equal(pdf.subarray(0,5).toString(),'%PDF-');
  assert.ok(pdf.subarray(-50).includes('%%EOF'));
});
