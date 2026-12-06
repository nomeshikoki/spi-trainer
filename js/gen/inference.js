// 推論（順序・内訳・正誤）
// ありうるパターンを全部列挙して、条件に合うものだけを残す「総当たりソルバー」で
// 答えが必ず一つに決まる問題だけを出題する。
import { COMBO_CHOICES, comboIndex } from '../core.js?v=202612061443';

const KANA = ['ア', 'イ', 'ウ'];

function permutations(n) {
  const out = [];
  const a = [...Array(n).keys()];
  const rec = (k) => {
    if (k === n) { out.push(a.slice()); return; }
    for (let i = k; i < n; i++) {
      [a[k], a[i]] = [a[i], a[k]];
      rec(k + 1);
      [a[k], a[i]] = [a[i], a[k]];
    }
  };
  rec(0);
  return out;
}

const holdsAll = (worlds, p) => worlds.length > 0 && worlds.every(p.test);
const holdsSome = (worlds, p) => worlds.some(p.test);

/** 条件を少しずつ足して、残るパターン数が [lo, hi] になる組み合わせを探す */
function pickFacts(r, worlds, candidates, lo, hi, maxFacts) {
  for (let attempt = 0; attempt < 200; attempt++) {
    const chosen = [];
    let sols = worlds;
    for (const f of r.shuffle(candidates)) {
      const next = sols.filter(f.test);
      if (next.length === sols.length) continue; // 情報にならない条件は使わない
      chosen.push(f);
      sols = next;
      if (sols.length <= hi || chosen.length >= maxFacts) break;
    }
    if (sols.length >= lo && sols.length <= hi) {
      // ほかの条件だけで同じ結果になる「余分な条件」は取り除く（例：「3個以下」と「1個以下」）
      for (let i = chosen.length - 1; i >= 0; i--) {
        const rest = chosen.filter((_, j) => j !== i);
        if (worlds.filter((w) => rest.every((f) => f.test(w))).length === sols.length) chosen.splice(i, 1);
      }
      return { facts: chosen, sols };
    }
  }
  return null;
}

/** ア・イ・ウの3つの推論を、正解の組み合わせが偏らないように選ぶ */
function pickStatements(r, sols, candidates, factTexts) {
  const pool = candidates.filter((c) => !factTexts.has(c.text));
  const sure = pool.filter((c) => holdsAll(sols, c));
  const maybe = pool.filter((c) => !holdsAll(sols, c) && holdsSome(sols, c));
  const never = pool.filter((c) => !holdsSome(sols, c));
  const k = Math.min(sure.length, r.pick([0, 1, 1, 1, 2, 2, 3]));
  const picks = r.sample(sure, k);
  const rest = r.shuffle([...r.sample(maybe, 3), ...r.sample(never, 1)]);
  while (picks.length < 3 && rest.length) picks.push(rest.shift());
  if (picks.length < 3) return null;
  return r.shuffle(picks).map((p) => ({ ...p, sure: holdsAll(sols, p) }));
}

// ---------------- 推論（順序） ----------------
const ORDER_THEMES = [
  { intro: (ns, n) => `${ns}の${n}人が徒競走をした。同時にゴールした人はいなかった。`, place: (p) => `${p}着`, before: 'より先にゴールした', after: 'のすぐ後にゴールした', between: (k) => `の間に${k}人がゴールした`, lastWord: '最下位', isWord: 'だった', notWord: 'ではなかった' },
  { intro: (ns, n) => `${ns}の${n}人が、1人ずつ順番に発表を行った。`, place: (p) => `${p}番目`, before: 'より先に発表した', after: 'のすぐ後に発表した', between: (k) => `の間に${k}人が発表した`, lastWord: '最後', isWord: 'だった', notWord: 'ではなかった' },
];

export const inferenceOrder = {
  id: 'order', name: '推論（順序）', time: 120,
  generate(r, o = {}) {
    const M = !!o.mental; // 暗算モード：数値を小さく・キリよく・手順を少なく
    const n = M ? 4 : r.pick([4, 5, 5]);
    const P = ['P', 'Q', 'R', 'S', 'T'].slice(0, n);
    const th = r.pick(ORDER_THEMES);
    const worlds = permutations(n).map((perm) => { // perm[place] = person → pos[person] = place
      const pos = Array(n);
      perm.forEach((who, place) => (pos[who] = place + 1));
      return pos;
    });
    const hidden = r.pick(worlds);
    const preds = [];
    for (let x = 0; x < n; x++) {
      for (let p = 1; p <= n; p++) {
        preds.push({ text: `${P[x]}は${th.place(p)}${th.isWord}`, test: (w) => w[x] === p, kind: 'at' });
        preds.push({ text: `${P[x]}は${th.place(p)}${th.notWord}`, test: (w) => w[x] !== p, kind: 'not' });
      }
      preds.push({ text: `${P[x]}は${th.lastWord}${th.isWord}`, test: (w) => w[x] === n, kind: 'at' });
      for (let y = 0; y < n; y++) {
        if (x === y) continue;
        preds.push({ text: `${P[x]}は${P[y]}${th.before}`, test: (w) => w[x] < w[y], kind: 'rel' });
        preds.push({ text: `${P[x]}は${P[y]}${th.after}`, test: (w) => w[x] === w[y] + 1, kind: 'rel' });
        if (x < y) for (let k = 1; k <= n - 2; k++) preds.push({ text: `${P[x]}と${P[y]}${th.between(k)}`, test: (w) => Math.abs(w[x] - w[y]) === k + 1, kind: 'rel' });
      }
    }
    const factCands = preds.filter((p) => p.test(hidden) && p.kind !== 'at');
    const got = pickFacts(r, worlds, factCands, 2, M ? 3 : n === 4 ? 4 : 6, M ? 3 : 4);
    if (!got) return this.generate(r, o);
    const factTexts = new Set(got.facts.map((f) => f.text));
    const stmCands = preds.filter((p) => p.kind !== 'not');
    const st = pickStatements(r, got.sols, stmCands, factTexts);
    if (!st || (!st.some((s) => s.sure) && r.chance(0.5))) return this.generate(r, o);
    const ans = comboIndex(st[0].sure, st[1].sure, st[2].sure);
    const show = (w) => {
      const order = [];
      w.forEach((place, who) => (order[place - 1] = P[who]));
      return order.join(' → ');
    };
    return {
      stem: `<p>${th.intro(P.join('、'), n)}次のことがわかっている。</p>
<ul class="facts">${got.facts.map((f) => `<li>${f.text}。</li>`).join('')}</ul>
<p>次の推論ア、イ、ウのうち、<b>必ず正しいといえるもの</b>はどれか。</p>
<ul class="stmts">${st.map((s, i) => `<li><b>${KANA[i]}</b>　${s.text}</li>`).join('')}</ul>`,
      choices: COMBO_CHOICES,
      answer: ans,
      explain: [
        `条件をすべて満たす並び方を書き出すと、次の ${got.sols.length} 通りです（左から${th.place(1)}）。`,
        `<ol class="sols">${got.sols.map((w) => `<li>${show(w)}</li>`).join('')}</ol>`,
        ...st.map((s, i) => {
          const bad = got.sols.findIndex((w) => !s.test(w));
          return s.sure
            ? `<b>${KANA[i]}</b>：すべての並び方で成り立つので、必ず正しい。`
            : `<b>${KANA[i]}</b>：${bad + 1}番目の並び方では成り立たないので、必ず正しいとはいえない。`;
        }),
        `コツ：わかっている条件から「確定する人」を先に置き、残りを場合分けして全パターンを書き出す。`,
      ],
    };
  },
};

// ---------------- 推論（内訳）と推論（正誤）共通の世界 ----------------
const ITEM_THEMES = [
  { intro: (N) => `赤、青、白の3色の玉が、合わせて${N}個ある。どの色の玉も1個以上ある。`, names: ['赤', '青', '白'], unit: '個' },
  { intro: (N) => `りんご、みかん、なしの3種類の果物が、合わせて${N}個ある。どの果物も1個以上ある。`, names: ['りんご', 'みかん', 'なし'], unit: '個' },
  { intro: (N) => `X、Y、Zの3つの部署に、合わせて${N}人の新入社員が配属された。どの部署にも1人以上が配属された。`, names: ['X部', 'Y部', 'Z部'], unit: '人' },
];

function countWorlds(N) {
  const w = [];
  for (let a = 1; a <= N - 2; a++) for (let b = 1; a + b <= N - 1; b++) w.push([a, b, N - a - b]);
  return w;
}

function countPreds(th, N) {
  const [A, B, C] = th.names, u = th.unit, nm = th.names;
  const out = [];
  for (let i = 0; i < 3; i++) {
    for (let k = 1; k <= N - 2; k++) {
      out.push({ text: `${nm[i]}は${k}${u}だ`, test: (w) => w[i] === k, kind: 'eq' });
      if (k >= 2) out.push({ text: `${nm[i]}は${k}${u}以上だ`, test: (w) => w[i] >= k, kind: 'ge' });
      if (k <= N - 3) out.push({ text: `${nm[i]}は${k}${u}以下だ`, test: (w) => w[i] <= k, kind: 'le' });
    }
    out.push({ text: `${nm[i]}は偶数${u === '人' ? '人' : '個'}だ`, test: (w) => w[i] % 2 === 0, kind: 'par' });
    for (let j = 0; j < 3; j++) {
      if (i === j) continue;
      out.push({ text: `${nm[i]}は${nm[j]}より多い`, test: (w) => w[i] > w[j], kind: 'cmp' });
      out.push({ text: `${nm[i]}は${nm[j]}の2倍だ`, test: (w) => w[i] === 2 * w[j], kind: 'mul' });
      if (i < j) {
        for (let d = 1; d <= 3; d++) out.push({ text: `${nm[i]}と${nm[j]}の差は${d}${u}だ`, test: (w) => Math.abs(w[i] - w[j]) === d, kind: 'diff' });
        for (let s = 3; s <= N - 1; s++) out.push({ text: `${nm[i]}と${nm[j]}の合計は${s}${u}だ`, test: (w) => w[i] + w[j] === s, kind: 'sum' });
      }
    }
  }
  void A; void B; void C;
  return out;
}
const showCounts = (th, w) => th.names.map((n, i) => `${n}${w[i]}`).join('、');

export const inferenceCount = {
  id: 'count', name: '推論（内訳）', time: 120,
  generate(r, o = {}) {
    const M = !!o.mental; // 暗算モード：数値を小さく・キリよく・手順を少なく
    const th = r.pick(ITEM_THEMES);
    const N = M ? r.int(6, 8) : r.int(8, 12);
    const worlds = countWorlds(N);
    const hidden = r.pick(worlds);
    const preds = countPreds(th, N);
    const factCands = preds.filter((p) => p.test(hidden) && p.kind !== 'eq');
    const got = pickFacts(r, worlds, factCands, 2, M ? 3 : 5, 3);
    if (!got) return this.generate(r, o);
    const st = pickStatements(r, got.sols, preds.filter((p) => p.kind !== 'par'), new Set(got.facts.map((f) => f.text)));
    if (!st) return this.generate(r, o);
    return {
      stem: `<p>${th.intro(N)}さらに、次のことがわかっている。</p>
<ul class="facts">${got.facts.map((f) => `<li>${f.text}。</li>`).join('')}</ul>
<p>次の推論ア、イ、ウのうち、<b>必ず正しいといえるもの</b>はどれか。</p>
<ul class="stmts">${st.map((s, i) => `<li><b>${KANA[i]}</b>　${s.text}</li>`).join('')}</ul>`,
      choices: COMBO_CHOICES,
      answer: comboIndex(st[0].sure, st[1].sure, st[2].sure),
      explain: [
        `合計が${N}${th.unit}で、条件をすべて満たす内訳は次の ${got.sols.length} 通りです。`,
        `<ol class="sols">${got.sols.map((w) => `<li>${showCounts(th, w)}</li>`).join('')}</ol>`,
        ...st.map((s, i) => {
          const bad = got.sols.findIndex((w) => !s.test(w));
          return s.sure ? `<b>${KANA[i]}</b>：すべての内訳で成り立つので、必ず正しい。` : `<b>${KANA[i]}</b>：${bad + 1}番目の内訳では成り立たないので、必ず正しいとはいえない。`;
        }),
        `コツ：条件の強いもの（「〜の2倍」「合計は〜」など）から当てはめて、候補を表にして絞り込む。`,
      ],
    };
  },
};

export const inferenceTruth = {
  id: 'truth', name: '推論（正誤）', time: 120,
  generate(r, o = {}) {
    const M = !!o.mental; // 暗算モード：数値を小さく・キリよく・手順を少なく
    const th = r.pick(ITEM_THEMES);
    const N = M ? r.int(6, 7) : r.int(7, 10);
    const worlds = countWorlds(N);
    const preds = countPreds(th, N).filter((p) => p.kind !== 'par');
    const target = r.pick([0, 1, 2, 3, 4, 5, 6, 7]);
    const found = new Map();
    let best = null;
    for (let t = 0; t < 600; t++) {
      const [X, Y, Z] = r.sample(preds, 3);
      const wx = worlds.filter(X.test), wy = worlds.filter(Y.test), wz = worlds.filter(Z.test);
      // どの発言も「ありうる」もので、かつ必ず成り立つわけではないもの
      if ([wx, wy, wz].some((s) => s.length === 0 || s.length === worlds.length)) continue;
      const a = wx.every(Y.test), b = wy.every(Z.test), c = wz.every(X.test);
      const idx = comboIndex(a, b, c);
      if (!found.has(idx)) found.set(idx, { X, Y, Z, wx, wy, wz, a, b, c, idx });
      if (idx === target) break;
    }
    best = found.get(target) || r.pick([...found.values()].filter((f) => f.idx !== 7)) || [...found.values()][0];
    const { X, Y, Z, wx, wy, wz, a, b, c, idx } = best;
    const why = (name1, w1, P2, ok, label) => {
      if (ok) return `<b>${label}</b>：${name1}が正しい内訳（${w1.map((w) => showCounts(th, w)).join(' ／ ')}）では、すべて「${P2.text}」が成り立つ。よって正しい。`;
      const cx = w1.find((w) => !P2.test(w));
      return `<b>${label}</b>：${name1}が正しくても「${showCounts(th, cx)}」の場合は「${P2.text}」が成り立たない。よって必ず正しいとはいえない。`;
    };
    return {
      stem: `<p>${th.intro(N)}これについて、3人が次のように発言した。</p>
<ul class="facts"><li>甲「${X.text}」</li><li>乙「${Y.text}」</li><li>丙「${Z.text}」</li></ul>
<p>次の推論ア、イ、ウのうち、<b>正しいもの</b>はどれか。</p>
<ul class="stmts"><li><b>ア</b>　甲が正しければ、乙も必ず正しい</li><li><b>イ</b>　乙が正しければ、丙も必ず正しい</li><li><b>ウ</b>　丙が正しければ、甲も必ず正しい</li></ul>`,
      choices: COMBO_CHOICES,
      answer: idx,
      explain: [
        `「AならばBも必ず正しい」は、Aが成り立つすべての場合でBが成り立つかを調べます。1つでも反例があれば誤りです。`,
        why('甲', wx, Y, a, 'ア'),
        why('乙', wy, Z, b, 'イ'),
        why('丙', wz, X, c, 'ウ'),
        `コツ：反例を1つ見つければ「誤り」と判断できる。成り立つ場合が少ない発言から調べると速い。`,
      ],
    };
  },
};
