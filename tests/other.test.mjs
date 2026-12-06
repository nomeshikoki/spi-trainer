// 玉手箱・TG-WEB 形式の答えの検算： node tests/other.test.mjs
import assert from 'node:assert/strict';
import { OTHER_CATEGORIES, makeQuestion } from '../js/gen/index.js';
import { R, mulberry32 } from '../js/core.js';

const r = R(mulberry32(777));
const strip = (h) => h.replace(/<[^>]+>/g, '');
const inv = OTHER_CATEGORIES.find((c) => c.id === 'inv');
let checked = 0;
for (let i = 0; i < 5000; i++) {
  const q = makeQuestion(inv, r);
  const eq = q.stem.match(/<p class="eq">(.*?)<\/p>/)[1];
  if (eq.includes('frac') || q.choices.some((c) => c.includes('frac'))) continue; // 分数の式は別途目視で確認
  const ans = strip(q.choices[q.answer]);
  let js = strip(eq).replace('□', `(${ans})`).replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/ の (\d+)%/, '*$1/100');
  const [lhs, rhs] = js.split('=').map((t) => Function(`return (${t})`)());
  assert.ok(Math.abs(lhs - rhs) < 1e-6, `四則逆算の検算に失敗: ${strip(eq)} 答え ${ans}`);
  // 他の選択肢では式が成り立たないこと
  for (const [k, c] of q.choices.entries()) {
    if (k === q.answer) continue;
    const js2 = strip(eq).replace('□', `(${strip(c)})`).replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/ の (\d+)%/, '*$1/100');
    const [l2, r2] = js2.split('=').map((t) => Function(`return (${t})`)());
    assert.ok(Math.abs(l2 - r2) > 1e-9, `正解が2つある: ${strip(eq)}`);
  }
  checked++;
}
console.log(`✓ 四則逆算 ${checked}問：正解を□に入れると式が成り立ち、他の選択肢では成り立たない`);

const seq = OTHER_CATEGORIES.find((c) => c.id === 'seq');
for (let i = 0; i < 3000; i++) {
  const q = makeQuestion(seq, r);
  const full = strip(q.explain[1]).replace('数列：', '').split('、').map(Number);
  const shown = strip(q.stem.match(/<p class="eq">(.*?)<\/p>/)[1]).split('、');
  const hide = shown.indexOf('□');
  assert.equal(Number(strip(q.choices[q.answer])), full[hide], '数列の答えが解説と一致しない');
  shown.forEach((v, k) => k !== hide && assert.equal(Number(v), full[k]));
}
console.log('✓ 数列 3000問：答えが解説の数列と一致');

const cipher = OTHER_CATEGORIES.find((c) => c.id === 'cipher');
for (let i = 0; i < 3000; i++) {
  const q = makeQuestion(cipher, r);
  assert.ok(!strip(q.choices.join('')).includes('？'), '暗号の選択肢に変換できない文字');
  assert.ok(strip(q.explain[2]).includes(strip(q.choices[q.answer]).replace(/[「」]/g, '')), '暗号の答えが解説と一致しない');
}
console.log('✓ 暗号 3000問：答えが解説と一致し、選択肢に不正な文字がない');
