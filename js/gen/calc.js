// 計算系の分野（場合の数・確率・集合・損益算・割引・精算・分割払い・仕事算・速さ・割合と比・表の読み取り）
// 数値はすべて「電卓なし・筆算」で解ける範囲になるように選ぶ。
import { Frac, nPr, nCr, fact, gcd, yen, numberChoices, fracChoices, fracHtml } from '../core.js?v=202612061356';

const P = (t) => `<p>${t}</p>`;

// ---------------- 場合の数 ----------------
export const combinatorics = {
  id: 'comb', name: '場合の数', time: 60,
  generate(r, o = {}) {
    const M = !!o.mental; // 暗算モード：数値を小さく・キリよく・手順を少なく
    const t = M ? r.int(0, 4) : r.int(0, 5);
    if (t === 0) {
      const n = M ? r.int(4, 6) : r.int(5, 8), k = M ? 2 : r.pick([2, 3]);
      const roles = k === 2 ? '委員長と副委員長を1人ずつ' : '委員長、副委員長、書記を1人ずつ';
      const ans = nPr(n, k);
      return mk(r, P(`${n}人の中から${roles}選ぶ。選び方は何通りあるか。`), ans, '通り', [nCr(n, k), n * k, fact(k) * n, nPr(n, k - 1)], [
        `役職に区別があるので「順列」です。`,
        `${n}P${k} = ${Array.from({ length: k }, (_, i) => n - i).join(' × ')} = <b>${ans}通り</b>`,
      ]);
    }
    if (t === 1) {
      const n = M ? r.int(5, 7) : r.int(6, 9), k = M ? r.pick([2, 3]) : r.pick([2, 3, 4]);
      const ans = nCr(n, k);
      return mk(r, P(`${n}人の中から、掃除当番を${k}人選ぶ。選び方は何通りあるか。`), ans, '通り', [nPr(n, k), nCr(n, k - 1), n * k], [
        `選ぶだけで順番は関係ないので「組み合わせ」です。`,
        `${n}C${k} = ${nPr(n, k)} ÷ ${fact(k)} = <b>${ans}通り</b>（${k}人の並べ方 ${fact(k)} 通りで割る）`,
      ]);
    }
    if (t === 2) {
      const m = M ? r.int(3, 4) : r.int(3, 5), f = M ? r.int(2, 3) : r.int(2, 4), k = 3;
      const all = nCr(m + f, k), none = nCr(m, k), ans = all - none;
      return mk(r, P(`男性${m}人、女性${f}人の中から3人を選ぶ。女性が少なくとも1人含まれる選び方は何通りあるか。`), ans, '通り', [all, f * nCr(m + f - 1, 2), nCr(f, 1) * nCr(m, 2), all + none], [
        `「少なくとも1人」は、全体から「女性が0人（全員男性）」を引くのが速い。`,
        `全体：${m + f}C3 = ${all}通り`,
        `全員男性：${m}C3 = ${none}通り`,
        `${all} − ${none} = <b>${ans}通り</b>`,
      ]);
    }
    if (t === 3) {
      const n = M ? r.int(4, 5) : r.int(5, 7), ans = fact(n - 1);
      return mk(r, P(`${n}人が円形のテーブルに座る。座り方は何通りあるか。ただし、回転して同じになる座り方は1通りと数える。`), ans, '通り', [fact(n), fact(n) / 2, fact(n - 2), fact(n - 1) / 2], [
        `円順列は、1人の位置を固定して残りを並べる。`,
        `(${n} − 1)! = ${n - 1}! = <b>${ans}通り</b>`,
      ]);
    }
    if (t === 4) {
      const word = M ? r.pick([['A', 'A', 'B', 'C'], ['A', 'A', 'B', 'B'], ['A', 'A', 'A', 'B', 'B'], ['A', 'A', 'B', 'B', 'C']]) : r.pick([['A', 'A', 'B', 'B', 'C'], ['A', 'A', 'A', 'B', 'C'], ['A', 'A', 'B', 'B', 'C', 'D'], ['A', 'A', 'A', 'B', 'B']]);
      const cnt = {};
      word.forEach((c) => (cnt[c] = (cnt[c] || 0) + 1));
      const den = Object.values(cnt).reduce((s, v) => s * fact(v), 1);
      const ans = fact(word.length) / den;
      const shown = word.map((c) => `<b>${c}</b>`).join('、');
      return mk(r, P(`${shown} の${word.length}枚のカードを横1列に並べる。並べ方は何通りあるか。`), ans, '通り', [fact(word.length), fact(word.length) / 2, ans * 2, ans / 2], [
        `同じ文字を含む並べ方は、全部の並べ方を「同じ文字どうしの並べ方」で割る。`,
        `${word.length}! ÷ (${Object.values(cnt).filter((v) => v > 1).map((v) => v + '!').join(' × ')}) = ${fact(word.length)} ÷ ${den} = <b>${ans}通り</b>`,
      ]);
    }
    const kinds = r.int(3, 4), k = r.int(4, 6);
    const ans = nCr(kinds + k - 1, k);
    const names = ['りんご', 'みかん', 'もも', 'なし'].slice(0, kinds);
    return mk(r, P(`${names.join('、')}の${kinds}種類の果物から、合わせて${k}個を選んで買う。選ばない種類があってもよい。買い方は何通りあるか。`), ans, '通り', [kinds ** k > 2000 ? nCr(kinds + k, k) : kinds ** k, nCr(k - 1, kinds - 1), nCr(kinds + k, k)], [
      `「○（果物）${k}個」と「｜（仕切り）${kinds - 1}本」の並べ方と考える（重複組み合わせ）。`,
      `${kinds + k - 1}個の場所から仕切りの${kinds - 1}か所を選ぶ：${kinds + k - 1}C${kinds - 1} = <b>${ans}通り</b>`,
    ]);
  },
};

function mk(r, stem, ans, unit, traps, explain, opt = {}) {
  const { choices, answer } = numberChoices(r, ans, { traps, fmt: opt.fmt || ((v) => v.toLocaleString('ja-JP') + unit), ...opt });
  return { stem, choices, answer, explain };
}

// ---------------- 確率 ----------------
export const probability = {
  id: 'prob', name: '確率', time: 60,
  generate(r, o = {}) {
    const M = !!o.mental; // 暗算モード：数値を小さく・キリよく・手順を少なく
    const t = r.int(0, 3);
    if (t === 0) {
      const s = r.int(4, 10);
      const pairs = [];
      for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b === s) pairs.push(`(${a},${b})`);
      const ans = new Frac(pairs.length, 36);
      return fq(r, P(`大小2個のサイコロを同時に投げるとき、出た目の和が${s}になる確率はどれか。`), ans,
        [new Frac(pairs.length, 18), new Frac(pairs.length + 1, 36), new Frac(Math.max(1, pairs.length - 1), 36), new Frac(1, 6), new Frac(pairs.length, 21)], [
          `目の出方は全部で 6 × 6 = 36 通り。`,
          `和が${s}になるのは ${pairs.join(' ')} の ${pairs.length} 通り。`,
          `${pairs.length}/36 = <b>${ans.html()}</b>`,
        ]);
    }
    if (t === 1) {
      const red = M ? r.int(2, 4) : r.int(3, 5), white = M ? r.int(2, 3) : r.int(2, 5), n = red + white;
      const same = r.chance(0.5);
      const all = nCr(n, 2);
      const ans = same ? new Frac(nCr(red, 2), all) : new Frac(red * white, all);
      const withRep = same ? new Frac(red * red, n * n) : new Frac(2 * red * white, n * n);
      return fq(r, P(`袋の中に赤玉が${red}個、白玉が${white}個入っている。この袋から同時に2個を取り出すとき、${same ? '2個とも赤玉である' : '赤玉と白玉が1個ずつである'}確率はどれか。`), ans,
        [withRep, same ? new Frac(red, n) : new Frac(red * white, n * n), same ? new Frac(nCr(red, 2), n * (n - 1)) : new Frac(red * white, n * (n - 1)), new Frac(1, 2)], [
          `取り出し方は全部で ${n}C2 = ${all} 通り。`,
          same ? `赤玉2個の取り出し方は ${red}C2 = ${nCr(red, 2)} 通り。` : `赤1個・白1個の取り出し方は ${red} × ${white} = ${red * white} 通り。`,
          `${same ? nCr(red, 2) : red * white}/${all} = <b>${ans.html()}</b>`,
        ]);
    }
    if (t === 2) {
      const n = M ? r.int(5, 6) : r.int(6, 10), a = M ? 2 : r.int(2, 3);
      const none = new Frac(nCr(n - a, 2), nCr(n, 2));
      const ans = new Frac(1).sub(none);
      return fq(r, P(`${n}本のくじの中に当たりが${a}本ある。XとYの2人がこの順に1本ずつくじを引く（引いたくじは戻さない）。少なくとも1人が当たる確率はどれか。`), ans,
        [none, new Frac(a, n), new Frac(1).sub(new Frac((n - a) ** 2, n * n)), new Frac(2 * a, n), new Frac(a * (n - a), nCr(n, 2))], [
          `「少なくとも1人」は、1から「2人ともはずれ」の確率を引く。`,
          `2人ともはずれ：${fracHtml(n - a, n)} × ${fracHtml(n - a - 1, n - 1)} = ${none.html()}`,
          `1 − ${none.html()} = <b>${ans.html()}</b>`,
        ]);
    }
    const k = M ? r.int(3, 4) : r.int(3, 5), j = r.int(1, k - 1);
    const ans = new Frac(nCr(k, j), 2 ** k);
    return fq(r, P(`1枚のコインを${k}回投げるとき、表がちょうど${j}回出る確率はどれか。`), ans,
      [new Frac(1, 2 ** k), new Frac(j, k), new Frac(nCr(k, j), 2 ** (k + 1)), new Frac(nCr(k, j) + 1, 2 ** k)], [
        `表と裏の出方は全部で 2^${k} = ${2 ** k} 通り。`,
        `${k}回のうち表が出る${j}回を選ぶ：${k}C${j} = ${nCr(k, j)} 通り。`,
        `${nCr(k, j)}/${2 ** k} = <b>${ans.html()}</b>`,
      ]);
  },
};
function fq(r, stem, ans, traps, explain) {
  const { choices, answer } = fracChoices(r, ans, traps, r.pick([5, 6, 6]));
  return { stem, choices, answer, explain };
}

// ---------------- 集合 ----------------
const SET_THEMES = [
  { who: '学生', a: '電車', b: 'バス', q: (A, B) => [`${A}を利用している`, `${B}を利用している`, 'どちらも利用していない'] },
  { who: '社員', a: '犬', b: '猫', q: (A, B) => [`${A}を飼っている`, `${B}を飼っている`, 'どちらも飼っていない'] },
  { who: '客', a: '新聞', b: '雑誌', q: (A, B) => [`${A}を購読している`, `${B}を購読している`, 'どちらも購読していない'] },
];
export const sets = {
  id: 'set', name: '集合', time: 60,
  generate(r, o = {}) {
    const M = !!o.mental; // 暗算モード：数値を小さく・キリよく・手順を少なく
    const th = r.pick(SET_THEMES);
    const N = M ? r.pick([100, 200]) : r.pick([100, 120, 150, 200, 240]);
    const step = M ? N / 20 : N % 40 === 0 ? 4 : 2;
    let a, b, both, none;
    do {
      a = r.step(Math.round(N * 0.3), Math.round(N * 0.7), step);
      b = r.step(Math.round(N * 0.2), Math.round(N * 0.6), step);
      both = r.step(step, Math.min(a, b) - step, step);
      none = N - (a + b - both);
    } while (none < step);
    const [qa, qb, qn] = th.q(th.a, th.b);
    const askOnlyA = r.chance(0.4);
    const stem = P(`${th.who}${N}人にアンケートを行ったところ、${qa}人は${a}人、${qb}人は${b}人、${qn}人は${none}人だった。${askOnlyA ? `${th.a}だけ（${th.b}は除く）に当てはまる人` : `${th.a}と${th.b}の両方に当てはまる人`}は何人か。`);
    const ans = askOnlyA ? a - both : both;
    return mk(r, stem, ans, '人', [a + b - N, N - none - a, a + b, askOnlyA ? both : a - both, N - a - b + none], [
      `ベン図で考える。どちらかに当てはまる人 = ${N} − ${none} = ${N - none}人。`,
      `両方 = ${a} + ${b} − ${N - none} = ${both}人。`,
      askOnlyA ? `${th.a}だけ = ${a} − ${both} = <b>${ans}人</b>` : `よって答えは <b>${ans}人</b>`,
    ], { step: step });
  },
};

// ---------------- 損益算 ----------------
export const profit = {
  id: 'profit', name: '損益算', time: 60,
  generate(r, o = {}) {
    const M = !!o.mental; // 暗算モード：数値を小さく・キリよく・手順を少なく
    let m, d;
    do {
      m = M ? r.pick([10, 20, 30, 50]) : r.pick([10, 20, 25, 30, 40, 50]);
      d = M ? r.pick([10, 20]) : r.pick([10, 15, 20, 25, 30]);
    } while ((100 + m) * (100 - d) <= 10000);
    const C = M ? r.pick([1000, 2000, 3000, 4000, 5000]) : r.step(400, 3000, 100) * (m === 25 || d === 15 || d === 25 ? 4 : 1);
    const price = (C * (100 + m)) / 100;
    const sale = (price * (100 - d)) / 100;
    const gain = sale - C;
    if (!Number.isInteger(sale)) return this.generate(r, o);
    const mt = m % 10 === 0 ? `${m / 10}割` : `${m}%`, dt = d % 10 === 0 ? `${d / 10}割引` : `${d}%引き`;
    if (r.chance(0.5)) {
      return mk(r, P(`原価${yen(C)}の商品に、原価の${mt}の利益を見込んで定価をつけた。この商品を定価の${dt}で売ったときの利益はいくらか。`), gain, '円', [price - C, C * m / 100 - C * d / 100, price * d / 100, sale, C - sale + 2 * gain], [
        `定価 = ${C} × ${(100 + m) / 100} = ${price}円`,
        `売値 = ${price} × ${(100 - d) / 100} = ${sale}円`,
        `利益 = ${sale} − ${C} = <b>${gain}円</b>`,
        `注意：「原価の${mt}」と「定価の${dt}」では基準が違うので、割合どうしを単純に引き算しない。`,
      ]);
    }
    const rate = ((100 + m) * (100 - d)) / 10000;
    return mk(r, P(`ある商品に原価の${mt}の利益を見込んで定価をつけたが、売れなかったので定価の${dt}で売ったところ、利益は${yen(gain)}だった。この商品の原価はいくらか。`), C, '円', [Math.round(gain / ((m - d) / 100)), price, sale, gain * 10], [
      `原価を x 円とすると、売値は x × ${(100 + m) / 100} × ${(100 - d) / 100} = ${rate}x 円。`,
      `利益：${rate}x − x = ${(rate - 1).toFixed(4).replace(/0+$/, '')}x = ${gain}`,
      `x = <b>${C}円</b>`,
    ], { step: 100 });
  },
};

// ---------------- 料金の割引 ----------------
export const discount = {
  id: 'disc', name: '料金の割引', time: 60,
  generate(r, o = {}) {
    const M = !!o.mental; // 暗算モード：数値を小さく・キリよく・手順を少なく
    const price = M ? r.pick([500, 1000, 1500, 2000]) : r.step(800, 2400, 200);
    const base = M ? 10 : r.pick([10, 15, 20]);
    const d = M ? r.pick([10, 20]) : r.pick([10, 20, 30]);
    const n = base + (M ? r.int(2, 10) : r.int(5, 25));
    const extra = n - base;
    const dp = (price * (100 - d)) / 100;
    const ans = price * base + dp * extra;
    return mk(r, P(`ある施設の入場料は1人${yen(price)}で、団体の場合は${base}人を超えた分について1人あたり定価の${d / 10}割引になる。${n}人の団体で入場するとき、入場料の合計はいくらか。`), ans, '円', [dp * n, price * n, price * base + price * extra * d / 100, dp * base + price * extra, price * (base - 1) + dp * (extra + 1)], [
      `${base}人までは定価：${price} × ${base} = ${(price * base).toLocaleString()}円`,
      `残り ${extra}人は${d / 10}割引で1人 ${dp}円：${dp} × ${extra} = ${(dp * extra).toLocaleString()}円`,
      `合計 <b>${ans.toLocaleString()}円</b>`,
    ], { step: dp });
  },
};

// ---------------- 代金の精算 ----------------
export const settle = {
  id: 'settle', name: '代金の精算', time: 60,
  generate(r, o = {}) {
    const M = !!o.mental; // 暗算モード：数値を小さく・キリよく・手順を少なく
    // Pが一番多く払い、Q・Rは少なく払った → Q・RがPに払って精算
    let a, b, c, T;
    do {
      const st = M ? 600 : 300;
      a = M ? r.step(3000, 9000, st) : r.step(6000, 15000, st);
      b = M ? r.step(600, 3600, st) : r.step(600, 6000, st);
      c = M ? r.step(0, 2400, st) : r.step(0, 4500, st);
      T = a + b + c;
    } while (T % 3 !== 0 || a <= T / 3 || b >= T / 3 || c >= T / 3);
    const each = T / 3, ans = each - c;
    const items = r.shuffle([['食事代', '宿泊代'], ['交通費', 'ガソリン代'], ['お土産代', '入場料']]);
    return mk(r, P(`P、Q、Rの3人で旅行に行き、${items[0][0]}${yen(a)}をPが、${items[1][0]}${yen(b)}をQが、${items[2][0]}${yen(c)}をRが支払った。3人の負担が等しくなるように、QとRがそれぞれPにお金を渡して精算する。RがPに渡す金額はいくらか。`), ans, '円', [each, each - b, (a - each) / 2, a - each, T / 2 - c], [
      `総額 = ${a} + ${b} + ${c} = ${T.toLocaleString()}円、1人あたり ${T.toLocaleString()} ÷ 3 = ${each.toLocaleString()}円。`,
      `Rはすでに ${c}円払っているので、${each} − ${c} = <b>${ans.toLocaleString()}円</b> をPに渡す。`,
      `（確認：QはPに ${each - b}円渡し、Pは ${a} − ${each - b} − ${ans} = ${each}円の負担になる）`,
    ], { step: 100 });
  },
};

// ---------------- 分割払い ----------------
export const installment = {
  id: 'inst', name: '分割払い', time: 60,
  generate(r, o = {}) {
    const M = !!o.mental; // 暗算モード：数値を小さく・キリよく・手順を少なく
    if (r.chance(0.5)) {
      const a = M ? r.pick([4, 5]) : r.pick([3, 4, 5, 6]), k = M ? 2 : r.pick([2, 3]);
      const head = new Frac(1, a);
      const second = head.mul(k);
      if (head.add(second).value >= 1) return this.generate(r, o);
      const ans = new Frac(1).sub(head).sub(second);
      return fq(r, P(`ある品物を購入するとき、契約時に頭金として総額の${head.html()}を支払い、受け取り時に頭金の${k}倍の額を支払った。残りの支払額は総額のどれだけか。`), ans,
        [new Frac(1).sub(head), new Frac(1).sub(head.mul(k)), new Frac(1).sub(head).sub(new Frac(1, a * k)), head.mul(k + 1)], [
          `総額を1とおく。受け取り時の支払い：${head.html()} × ${k} = ${second.html()}`,
          `残り：1 − ${head.html()} − ${second.html()} = <b>${ans.html()}</b>`,
        ]);
    }
    const a = M ? r.pick([4, 5]) : r.pick([4, 5, 6]), n = M ? r.pick([2, 3, 4]) : r.pick([3, 4, 5, 6]), fee = !M && r.chance(0.5);
    const rest = new Frac(1).sub(new Frac(1, a));
    const ans = fee ? rest.mul(new Frac(11, 10)).div(n) : rest.div(n);
    return fq(r, P(`ある品物を、購入時に頭金として総額の${fracHtml(1, a)}を支払い、残りを${n}回の均等払いにした。${fee ? '分割払いには、残額の' + fracHtml(1, 10) + 'にあたる手数料が加わり、手数料も含めて均等に支払う。' : ''}1回の支払額は総額のどれだけか。`), ans,
      [rest.div(n + 1), new Frac(1, n), fee ? rest.div(n) : rest.mul(new Frac(11, 10)).div(n), new Frac(1, a * n), rest.div(n - 1)], [
        `総額を1とおくと、頭金を払った残りは 1 − ${fracHtml(1, a)} = ${rest.html()}`,
        fee ? `手数料を加えると ${rest.html()} × ${fracHtml(11, 10)} = ${rest.mul(new Frac(11, 10)).html()}` : null,
        `${n}回で割る：<b>${ans.html()}</b>`,
      ].filter(Boolean));
  },
};

// ---------------- 仕事算 ----------------
const WORK_PAIRS = [[3, 6], [4, 12], [6, 12], [10, 15], [12, 24], [20, 30], [9, 18], [10, 40], [15, 30], [20, 5], [21, 28], [12, 36], [6, 30], [8, 24], [18, 9], [14, 35]];
const WORK_PAIRS_MENTAL = [[3, 6], [4, 12], [6, 12], [10, 15], [12, 24], [20, 30], [9, 18], [15, 30], [20, 5], [6, 3], [12, 4]];
export const work = {
  id: 'work', name: '仕事算', time: 60,
  generate(r, o = {}) {
    const M = !!o.mental; // 暗算モード：数値を小さく・キリよく・手順を少なく
    const [a, b] = r.pick(M ? WORK_PAIRS_MENTAL : WORK_PAIRS);
    if (r.chance(0.5)) {
      const ans = (a * b) / (a + b);
      return mk(r, P(`ある仕事を仕上げるのに、Pが1人ですると${a}日、Qが1人ですると${b}日かかる。この仕事をPとQの2人ですると、何日で仕上がるか。`), ans, '日', [(a + b) / 2, Math.abs(a - b), Math.min(a, b) - 1, ans + 1], [
        `仕事全体を1とすると、1日あたりPは ${fracHtml(1, a)}、Qは ${fracHtml(1, b)} をこなす。`,
        `2人で1日 ${fracHtml(1, a)} + ${fracHtml(1, b)} = ${new Frac(1, a).add(new Frac(1, b)).html()}`,
        `1 ÷ ${new Frac(1, a).add(new Frac(1, b)).html()} = <b>${ans}日</b>`,
        `（全体を ${a} と ${b} の最小公倍数で置くと、分数を使わずに計算できる）`,
      ]);
    }
    // Pが x 日だけ働き、残りをQが仕上げる
    const L = (a * b) / gcd(a, b);
    const pa = L / a, pb = L / b;
    let x = 0;
    for (let t = 0; t < 30; t++) {
      const cand = r.int(1, a - 1);
      if ((L - pa * cand) % pb === 0) { x = cand; break; }
    }
    if (!x) return this.generate(r, o);
    const ans = (L - pa * x) / pb;
    return mk(r, P(`ある仕事を仕上げるのに、Pが1人ですると${a}日、Qが1人ですると${b}日かかる。はじめにPが1人で${x}日働き、残りをQが1人で仕上げた。Qが働いたのは何日か。`), ans, '日', [b - x, Math.round(b * x / a), b - ans + 1 > 0 ? b - ans + 1 : ans + 2, ans + 1], [
      `仕事全体を ${a} と ${b} の最小公倍数の ${L} とおく。1日あたり P は ${pa}、Q は ${pb}。`,
      `Pが${x}日で ${pa * x}、残りは ${L} − ${pa * x} = ${L - pa * x}`,
      `${L - pa * x} ÷ ${pb} = <b>${ans}日</b>`,
    ]);
  },
};

// ---------------- 速さ ----------------
export const speed = {
  id: 'speed', name: '速さ', time: 60,
  generate(r, o = {}) {
    const M = !!o.mental; // 暗算モード：数値を小さく・キリよく・手順を少なく
    const t = r.int(0, 3);
    if (t === 0) {
      const [v1, v2] = r.pick(M ? [[30, 60], [40, 60], [60, 90], [4, 6], [3, 6], [20, 30], [60, 30]] : [[30, 60], [40, 60], [60, 90], [4, 6], [3, 6], [12, 6], [60, 40], [20, 30], [48, 80], [36, 45]]);
      const ans = (2 * v1 * v2) / (v1 + v2);
      if (!Number.isInteger(ans * 10)) return this.generate(r, o);
      const fmt = (v) => `時速${Number.isInteger(v) ? v : v.toFixed(1)}km`;
      return mk(r, P(`ある道を、行きは時速${v1}km、帰りは時速${v2}kmで往復した。往復の平均の速さはどれか。`), ans, '', [(v1 + v2) / 2, Math.abs(v1 - v2), (v1 + v2) / 2 - 1], [
        `距離を ${v1}と${v2}の最小公倍数の ${(v1 * v2) / gcd(v1, v2)}km とおく。`,
        `行き ${(v1 * v2) / gcd(v1, v2) / v1}時間、帰り ${(v1 * v2) / gcd(v1, v2) / v2}時間、往復 ${(2 * v1 * v2) / gcd(v1, v2)}km。`,
        `平均の速さ = ${(2 * v1 * v2) / gcd(v1, v2)} ÷ ${(v1 + v2) / gcd(v1, v2)} = <b>${fmt(ans)}</b>`,
        `注意：(${v1} + ${v2}) ÷ 2 = ${(v1 + v2) / 2} は間違い（遅い区間ほど時間が長くかかるため）。`,
      ], { fmt, integer: false, step: v1 < 20 ? 0.4 : 2 });
    }
    if (t === 1) {
      const a = r.step(50, 90, 10), b = r.step(60, 120, 10), m = M ? r.int(4, 10) : r.int(8, 20);
      const D = (a + b) * m;
      return mk(r, P(`${D.toLocaleString()}m離れた2地点から、Pは分速${a}m、Qは分速${b}mで、同時に向かい合って歩き始めた。2人が出会うのは歩き始めてから何分後か。`), m, '分後', [Math.round(D / Math.abs(b - a)), Math.round(D / b), Math.round(D / a)], [
        `向かい合って進むので、2人の距離は1分間に ${a} + ${b} = ${a + b}m ずつ縮まる。`,
        `${D} ÷ ${a + b} = <b>${m}分後</b>`,
      ]);
    }
    if (t === 2) {
      const a = r.step(60, 80, 10), b = a + r.step(20, 60, 10), t0 = r.int(5, 15);
      const catchT = (a * t0) / (b - a);
      if (!Number.isInteger(catchT)) return this.generate(r, o);
      return mk(r, P(`Pが分速${a}mで家を出発した。その${t0}分後に、Qが同じ道を分速${b}mで追いかけた。QがPに追いつくのは、Qが出発してから何分後か。`), catchT, '分後', [catchT + t0, Math.round((a * t0) / b), catchT * 2], [
        `Qが出発するとき、Pは ${a} × ${t0} = ${a * t0}m 先にいる。`,
        `1分ごとに ${b} − ${a} = ${b - a}m ずつ差が縮まる。`,
        `${a * t0} ÷ ${b - a} = <b>${catchT}分後</b>`,
      ]);
    }
    const v = M ? r.pick([36, 48, 60, 72]) : r.pick([36, 42, 48, 54, 60, 72, 45]), min = M ? r.pick([10, 15, 20, 30]) : r.pick([10, 15, 20, 25, 40, 50]);
    const km = (v * min) / 60;
    if (!Number.isInteger(km * 10)) return this.generate(r, o);
    return mk(r, P(`時速${v}kmで${min}分間進んだ。進んだ距離はどれか。`), km, '', [v * min / 100, (v * min) / 60 + 1, v / min], [
      `${min}分 = ${new Frac(min, 60).html()}時間。`,
      `${v} × ${new Frac(min, 60).html()} = <b>${km}km</b>`,
    ], { fmt: (x) => `${Number.isInteger(x) ? x : x.toFixed(1)}km`, integer: false, step: 1 });
  },
};

// ---------------- 割合と比 ----------------
export const ratio = {
  id: 'ratio', name: '割合と比', time: 45,
  generate(r, o = {}) {
    const M = !!o.mental; // 暗算モード：数値を小さく・キリよく・手順を少なく
    const t = r.int(0, 3);
    if (t === 0) {
      const a = M ? r.step(20, 80, 10) : r.step(30, 70, 5), b = M ? r.pick([10, 20, 50]) : r.step(10, 60, 10);
      const ans = (a * b) / 100;
      if (!Number.isInteger(ans * 10)) return this.generate(r, o);
      return mk(r, P(`ある会社の社員のうち${a}%が男性で、男性社員のうち${b}%が営業部に所属している。営業部の男性社員は、全社員の何%にあたるか。`), ans, '', [a - b, (a + b) / 2, b, ans * 2], [
        `全社員を100とすると、男性は${a}。`,
        `${a} × ${b / 100} = <b>${ans}%</b>`,
      ], { fmt: (v) => `${Number.isInteger(v) ? v : v.toFixed(1)}%`, integer: false, step: r.pick([2, 3, 4]) });
    }
    if (t === 1) {
      const d = M ? r.pick([10, 20, 25, 50]) : r.pick([10, 20, 25, 30, 40]), base = M ? r.step(1000, 8000, 1000) : r.step(1000, 6000, 200) * (d === 25 ? 2 : 1);
      const sale = (base * (100 - d)) / 100;
      if (!Number.isInteger(sale)) return this.generate(r, o);
      return mk(r, P(`ある商品を定価の${d}%引きで買ったところ、代金は${yen(sale)}だった。この商品の定価はいくらか。`), base, '円', [Math.round(sale * (100 + d) / 100), sale + d * 10, Math.round(sale / (d / 100))], [
        `定価を x 円とすると、x × ${(100 - d) / 100} = ${sale}`,
        `x = ${sale} ÷ ${(100 - d) / 100} = <b>${base.toLocaleString()}円</b>`,
        `注意：${sale} × ${(100 + d) / 100} のように「${d}%増し」で戻すのは間違い。`,
      ], { step: 100 });
    }
    if (t === 2) {
      const a = r.int(1, M ? 4 : 5), b = r.int(2, M ? 4 : 6), c = r.int(1, M ? 4 : 5), d2 = r.int(2, M ? 4 : 6);
      if (gcd(a, b) !== 1 || gcd(c, d2) !== 1) return this.generate(r, o);
      // A:B = a:b, B:C = c:d2 → A:C = a*c : b*d2
      let x = a * c, y = b * d2;
      const g = gcd(x, y); x /= g; y /= g;
      if (x === y) return this.generate(r, o);
      const ansStr = `${x}:${y}`;
      const traps = [`${a}:${d2}`, `${a * d2}:${b * c}`, `${y}:${x}`, `${a + c}:${b + d2}`, `${x + 1}:${y}`, `${x}:${y + 1}`];
      const val = (s) => { const [u, v] = s.split(':').map(Number); return u / v; };
      const seen = new Set([val(ansStr).toFixed(6)]);
      const opts = r.shuffle(traps).filter((s) => {
        const [u, v] = s.split(':').map(Number);
        const k = val(s).toFixed(6);
        if (!u || !v || gcd(u, v) !== 1 || seen.has(k)) return false;
        seen.add(k);
        return true;
      }).slice(0, 5);
      for (let g2 = 0; opts.length < 4 && g2 < 200; g2++) {
        const u = Math.max(1, x + r.int(-2, 2)), v = Math.max(1, y + r.int(-2, 2));
        const k = (u / v).toFixed(6);
        if (gcd(u, v) !== 1 || seen.has(k)) continue;
        seen.add(k);
        opts.push(`${u}:${v}`);
      }
      const all = [ansStr, ...opts].sort((p, q) => val(p) - val(q));
      return {
        stem: P(`A、B、Cの3つの数があり、AとBの比は ${a}:${b}、BとCの比は ${c}:${d2} である。AとCの比はどれか。`),
        choices: all,
        answer: all.indexOf(ansStr),
        explain: [
          `Bをそろえる。${b} と ${c} の最小公倍数 ${(b * c) / gcd(b, c)} にする。`,
          `A:B = ${(a * c) / gcd(b, c)}:${(b * c) / gcd(b, c)}、B:C = ${(b * c) / gcd(b, c)}:${(d2 * b) / gcd(b, c)}`,
          `よって A:C = ${(a * c) / gcd(b, c)}:${(d2 * b) / gcd(b, c)} = <b>${ansStr}</b>`,
        ],
      };
    }
    const g = r.pick([10, 20, 25, 50]), prev = M ? r.step(200, 1000, 100) * (g === 25 ? 4 : 1) : r.step(400, 1600, 100) * (g === 25 ? 4 : 1);
    const now = (prev * (100 + g)) / 100;
    if (!Number.isInteger(now)) return this.generate(r, o);
    return mk(r, P(`ある大学の今年の入学者数は${now.toLocaleString()}人で、昨年より${g}%増えた。昨年の入学者数は何人か。`), prev, '人', [Math.round(now * (100 - g) / 100), now - g * 10, Math.round(now / (1 + g / 50))], [
      `昨年を x 人とすると、x × ${(100 + g) / 100} = ${now}`,
      `x = ${now} ÷ ${(100 + g) / 100} = <b>${prev.toLocaleString()}人</b>`,
      `注意：${now} × ${(100 - g) / 100} は間違い（基準が「昨年」なので）。`,
    ], { step: 10 });
  },
};

// ---------------- 表の読み取り ----------------
export const table = {
  id: 'table', name: '表の読み取り', time: 90,
  generate(r, o = {}) {
    const M = !!o.mental; // 暗算モード：数値を小さく・キリよく・手順を少なく
    const regions = r.pick([['北部', '中部', '南部', '西部'], ['A店', 'B店', 'C店', 'D店']]);
    let y1 = regions.map(() => r.step(120, 480, 20));
    let y2 = y1.map((v) => v + r.step(-60, 120, 10));
    let mentalAsk = null;
    if (M) {
      // 暗算用：割り切れるキリのよい数にする（合計 200/400/500、増加率は 5% 刻み）
      const i0 = r.int(0, 3);
      if (r.chance(0.5)) {
        const T = r.pick([200, 400, 500]), u = T / 20;
        let units;
        do { units = [r.int(2, 8), r.int(2, 8), r.int(2, 8)]; } while (20 - units.reduce((a, b) => a + b) < 2);
        units.push(20 - units.reduce((a, b) => a + b));
        y2 = r.shuffle(units).map((k) => k * u);
        y1 = y2.map((v) => Math.max(10, v + r.step(-40, 40, 10)));
        mentalAsk = { type: 'share', i: i0 };
      } else {
        const base = r.pick([100, 200, 400, 500]);
        const pct = r.pick([-20, -10, 10, 20, 25, 30, 50]);
        y1[i0] = base;
        y2[i0] = base + (base * pct) / 100;
        mentalAsk = { type: 'growth', i: i0 };
      }
    }
    const tbl = `<table class="data"><thead><tr><th></th>${regions.map((x) => `<th>${x}</th>`).join('')}<th>合計</th></tr></thead><tbody>
<tr><th>昨年</th>${y1.map((v) => `<td>${v}</td>`).join('')}<td>${y1.reduce((a, b) => a + b)}</td></tr>
<tr><th>今年</th>${y2.map((v) => `<td>${v}</td>`).join('')}<td>${y2.reduce((a, b) => a + b)}</td></tr></tbody></table>
<p class="small">（単位：百万円）</p>`;
    const i = mentalAsk ? mentalAsk.i : r.int(0, 3);
    if (mentalAsk ? mentalAsk.type === 'share' : r.chance(0.5)) {
      const tot = y2.reduce((a, b) => a + b);
      const exact = (y2[i] / tot) * 100;
      const ans = Math.round(exact);
      return near(r, `<p>次の表は、ある会社の地域・店舗別の売上高を示したものである。</p>${tbl}<p>今年の売上高の合計に占める${regions[i]}の割合に最も近いものはどれか。</p>`, ans, (v) => `${v}%`, M, [
        `${y2[i]} ÷ ${tot} = ${(y2[i] / tot).toFixed(3)}…`,
        `よって約 <b>${ans}%</b>`,
        `コツ：電卓がないので、${tot} の 10% = ${(tot / 10).toFixed(1)} を目安にして見当をつける。`,
      ]);
    }
    const exact = ((y2[i] - y1[i]) / y1[i]) * 100;
    const ans = Math.round(exact);
    return near(r, `<p>次の表は、ある会社の地域・店舗別の売上高を示したものである。</p>${tbl}<p>${regions[i]}の売上高の、昨年から今年への増加率に最も近いものはどれか。（減少している場合はマイナスで表す）</p>`, ans, (v) => `${v > 0 ? '+' : ''}${v}%`, M, [
      `増加率 = (今年 − 昨年) ÷ 昨年 = (${y2[i]} − ${y1[i]}) ÷ ${y1[i]} = ${(y2[i] - y1[i])} ÷ ${y1[i]}`,
      `= ${(exact / 100).toFixed(3)}… → 約 <b>${ans > 0 ? '+' : ''}${ans}%</b>`,
      `注意：割る数は「今年」ではなく「昨年」（基準の年）。`,
    ]);
  },
};
/** 「最も近いもの」用：選択肢どうしを十分に離す */
function near(r, stem, ans, fmt, mental, explain) {
  const gap = mental ? 5 : Math.abs(ans) >= 20 ? 4 : 3;
  const n = r.pick([5, 6]);
  const offset = r.int(0, n - 1);
  const vals = Array.from({ length: n }, (_, k) => ans + (k - offset) * gap);
  return { stem, choices: vals.map(fmt), answer: offset, explain };
}
