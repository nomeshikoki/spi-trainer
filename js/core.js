// 問題生成の共通部品：乱数・分数・選択肢・表示

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** rng をラップした便利関数セット */
export function R(rng) {
  const r = {
    rng,
    int: (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(rng() * arr.length)],
    chance: (p) => rng() < p,
    shuffle: (arr) => {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    sample: (arr, k) => r.shuffle(arr).slice(0, k),
    step: (lo, hi, s) => lo + s * Math.floor(rng() * (Math.floor((hi - lo) / s) + 1)),
  };
  return r;
}

export const gcd = (a, b) => {
  a = Math.abs(a); b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a || 1;
};
export const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
export const nPr = (n, r) => (r < 0 || r > n ? 0 : fact(n) / fact(n - r));
export const nCr = (n, r) => (r < 0 || r > n ? 0 : Math.round(fact(n) / (fact(r) * fact(n - r))));

/** 既約分数 */
export class Frac {
  constructor(n, d = 1) {
    if (d < 0) { n = -n; d = -d; }
    const g = gcd(n, d);
    this.n = n / g;
    this.d = d / g;
  }
  static of(x) { return x instanceof Frac ? x : new Frac(x, 1); }
  add(o) { o = Frac.of(o); return new Frac(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o) { o = Frac.of(o); return new Frac(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o) { o = Frac.of(o); return new Frac(this.n * o.n, this.d * o.d); }
  div(o) { o = Frac.of(o); return new Frac(this.n * o.d, this.d * o.n); }
  get value() { return this.n / this.d; }
  eq(o) { o = Frac.of(o); return this.n === o.n && this.d === o.d; }
  key() { return this.n + '/' + this.d; }
  html() { return this.d === 1 ? String(this.n) : fracHtml(this.n, this.d); }
  text() { return this.d === 1 ? String(this.n) : `${this.n}/${this.d}`; }
}

export const fracHtml = (n, d) => `<span class="frac"><span>${n}</span><span>${d}</span></span>`;
export const yen = (v) => `${v.toLocaleString('ja-JP')}円`;
export const LABELS = 'ABCDEFGH';

/**
 * 数値の選択肢を作る。正解＋「よくある間違い」＋近い値で埋め、昇順に並べる（SPIの形式）。
 * 正解が真ん中に偏らないよう、先に正解の位置を決めてから上下の数を合わせる。
 * @returns {{choices: string[], answer: number}}
 */
export function numberChoices(r, answer, opt = {}) {
  const { traps = [], count = r.pick([5, 6, 6, 8]), step = niceStep(answer), fmt = (v) => String(v), min = 1, integer = true } = opt;
  const ok = (v) => Number.isFinite(v) && v >= min && (!integer || Number.isInteger(v)) && Math.abs(v - answer) > 1e-9;
  return placeChoices(r, answer, count, {
    key: round6,
    value: (v) => v,
    ok,
    traps,
    near: (dir, k) => answer + dir * k * step,
    fmt,
  });
}

/** 分数の選択肢（値で昇順） */
export function fracChoices(r, answer, traps = [], count = 6) {
  const res = placeChoices(r, answer, count, {
    key: (f) => f.key(),
    value: (f) => f.value,
    ok: (f) => f && f.n > 0 && f.value < 1 && !f.eq(answer),
    traps,
    near: (dir) => {
      const d = r.pick([answer.d, answer.d, answer.d * 2, r.int(2, 36)]);
      const n = Math.round(answer.value * d) + dir * r.int(1, 3);
      return n > 0 && n < d ? new Frac(n, d) : null;
    },
    fmt: (f) => f.html(),
  });
  return res;
}

function placeChoices(r, answer, count, h) {
  const target = r.int(0, count - 1); // 正解を置きたい位置
  const below = new Map(), above = new Map();
  const seen = new Set([h.key(answer)]);
  const add = (v) => {
    if (v == null || !h.ok(v) || seen.has(h.key(v))) return;
    const side = h.value(v) < h.value(answer) ? below : above;
    seen.add(h.key(v));
    side.set(h.key(v), v);
  };
  for (const t of r.shuffle(h.traps)) add(t);
  // 不足している側を近い値で埋める
  for (let g = 0; g < 400 && (below.size < target || above.size < count - 1 - target); g++) {
    const dir = below.size < target && (above.size >= count - 1 - target || r.chance(0.5)) ? -1 : 1;
    add(h.near(dir, r.int(1, count)));
  }
  // 片側が足りない（答えが小さすぎる等）ときは反対側で補う
  for (let g = 0; g < 400 && below.size + above.size < count - 1; g++) add(h.near(r.chance(0.5) ? 1 : -1, r.int(1, count)));
  let lo = [...below.values()].sort((a, b) => h.value(b) - h.value(a)); // 正解に近い順
  let hi = [...above.values()].sort((a, b) => h.value(a) - h.value(b));
  let nLo = Math.min(target, lo.length);
  let nHi = Math.min(count - 1 - nLo, hi.length);
  nLo = Math.min(count - 1 - nHi, lo.length);
  // 罠（よくある間違い）を優先して残すため、近い順ではなくランダムに選ぶ
  lo = r.sample(lo, nLo);
  hi = r.sample(hi, nHi);
  const vals = [...lo, answer, ...hi].sort((a, b) => h.value(a) - h.value(b));
  return { choices: vals.map(h.fmt), answer: vals.findIndex((v) => h.key(v) === h.key(answer)) };
}

export function niceStep(v) {
  const a = Math.abs(v);
  if (a >= 100000) return 10000;
  if (a >= 20000) return 1000;
  if (a >= 2000) return 100;
  if (a >= 200) return 10;
  if (a >= 20) return 2;
  return 1;
}
const round6 = (v) => Math.round(v * 1e6) / 1e6;

/** 推論の組み合わせ選択肢（ア・イ・ウ） */
export const COMBO_CHOICES = [
  'アだけ', 'イだけ', 'ウだけ', 'アとイの両方', 'アとウの両方', 'イとウの両方', 'アとイとウのすべて', 'ア、イ、ウのいずれも確実にはいえない',
];
export function comboIndex(a, b, c) {
  const key = (a ? 1 : 0) + (b ? 2 : 0) + (c ? 4 : 0);
  return { 1: 0, 2: 1, 4: 2, 3: 3, 5: 4, 6: 5, 7: 6, 0: 7 }[key];
}
