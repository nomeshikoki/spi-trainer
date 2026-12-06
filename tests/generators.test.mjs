// 全分野を大量に生成して、問題として成立しているかを確認する： node tests/generators.test.mjs
import assert from 'node:assert/strict';
import { CATEGORIES, OTHER_CATEGORIES, makeQuestion } from '../js/gen/index.js';
import { R, mulberry32 } from '../js/core.js';

const N = Number(process.argv[2] || 3000);
const strip = (h) => h.replace(/<span class="frac"><span>(\d+)<\/span><span>(\d+)<\/span><\/span>/g, '$1/$2').replace(/<[^>]+>/g, '');
let total = 0;

for (const [label, mental, list] of [['SPI 通常', false, CATEGORIES], ['SPI 暗算', true, CATEGORIES], ['玉手箱・TG-WEB', false, OTHER_CATEGORIES]]) {
console.log(`\n--- ${label} ---`);
for (const cat of list) {
  const r = R(mulberry32(12345 + cat.id.length + (mental ? 99 : 0)));
  const answerHist = {};
  const t0 = Date.now();
  for (let i = 0; i < N; i++) {
    const q = makeQuestion(cat, r, { mental });
    const ctx = `${cat.name} #${i}: ${strip(q.stem).slice(0, 120)}`;
    assert.ok(Array.isArray(q.choices) && q.choices.length >= 4 && q.choices.length <= 8, `選択肢の数 ${q.choices.length} ${ctx}`);
    assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.choices.length, `正解の位置 ${q.answer} ${ctx}`);
    const texts = q.choices.map(strip);
    assert.equal(new Set(texts).size, texts.length, `選択肢の重複 ${texts.join(' | ')} ${ctx}`);
    for (const t of texts) {
      assert.ok(!/NaN|undefined|Infinity|null/.test(t), `不正な選択肢 ${t} ${ctx}`);
      const num = t.match(/-?[\d,]+(\.\d+)?/g);
      if (num && /円|人|通り|日/.test(t)) assert.ok(!t.includes('.'), `小数の答え ${t} ${ctx}`);
    }
    assert.ok(!/NaN|undefined|Infinity/.test(strip(q.stem)), `問題文が不正 ${ctx}`);
    assert.ok(q.explain.length >= 2 && q.explain.every((e) => !/NaN|undefined|Infinity/.test(strip(e))), `解説が不正 ${ctx}`);
    answerHist[q.answer] = (answerHist[q.answer] || 0) + 1;
    total++;
  }
  const ms = ((Date.now() - t0) / N).toFixed(2);
  console.log(`✓ ${cat.name.padEnd(8, '　')} ${N}問  平均${ms}ms/問  正解位置の分布 ${JSON.stringify(answerHist)}`);
}
}
console.log(`\n合計 ${total} 問を生成し、すべて問題として成立していました`);
