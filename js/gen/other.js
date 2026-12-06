// 玉手箱・TG-WEB 形式のオリジナル問題（形式だけを参考に、内容はすべてプログラムで自動生成）
import { Frac, numberChoices, fracChoices } from '../core.js?v=202612061435';

const P = (t) => `<p>${t}</p>`;
const B = '<span class="blank">□</span>';
const num = (v) => String(parseFloat(v.toFixed(6))); // 0.30000000004 → 0.3

// =====================================================================
// 玉手箱・四則逆算：□に入る数を求める
// =====================================================================
export const inverse = {
  id: 'inv', name: '四則逆算', time: 15,
  generate(r) {
    const t = r.int(0, 8);
    let expr, x, steps, traps;
    if (t === 0) {
      const a = r.int(3, 19); x = r.int(4, 60);
      const b = a * x;
      expr = `${a} × ${B} = ${b}`;
      steps = [`□ = ${b} ÷ ${a} = <b>${x}</b>`];
      traps = [b - a, b + a, x + 1, x - 1, x * 2];
    } else if (t === 1) {
      const a = r.int(3, 15), b = r.int(4, 40); x = a * b;
      expr = `${B} ÷ ${a} = ${b}`;
      steps = [`□ = ${b} × ${a} = <b>${x}</b>`];
      traps = [b + a, x + a, x - a, x + 10, x - 10];
    } else if (t === 2) {
      x = r.int(2, 25); const b = r.int(2, 30); const a = x * b;
      expr = `${a} ÷ ${B} = ${b}`;
      steps = [`□ = ${a} ÷ ${b} = <b>${x}</b>`];
      traps = [a * b, x + 1, x - 1, x * 2, a - b];
    } else if (t === 3) {
      x = r.int(2, 40); const a = r.int(2, 20), b = r.int(2, 9); const c = (x + a) * b;
      expr = `(${B} + ${a}) × ${b} = ${c}`;
      steps = [`□ + ${a} = ${c} ÷ ${b} = ${c / b}`, `□ = ${c / b} − ${a} = <b>${x}</b>`];
      traps = [c / b + a, c - a * b, x + 2, x - 2, c / b];
    } else if (t === 4) {
      const a = r.int(2, 30), b = r.int(2, 9), c = r.int(2, 20); x = c * b + a;
      expr = `(${B} − ${a}) ÷ ${b} = ${c}`;
      steps = [`□ − ${a} = ${c} × ${b} = ${c * b}`, `□ = ${c * b} + ${a} = <b>${x}</b>`];
      traps = [c * b - a, (c + a) * b, x + b, x - b, c * b];
    } else if (t === 5) {
      x = r.int(2, 30); const a = r.int(2, 9), c = r.int(2, 9); const b = a * x * c;
      expr = `${a} × ${B} = ${b} ÷ ${c}`;
      steps = [`右辺 = ${b} ÷ ${c} = ${b / c}`, `□ = ${b / c} ÷ ${a} = <b>${x}</b>`];
      traps = [b / a, x * c, x + 1, x - 1, (b * c) / a];
    } else if (t === 6) {
      const a = r.pick([0.2, 0.25, 0.4, 0.5, 1.2, 1.5, 2.5, 0.8]); x = r.int(2, 80);
      const b = +(a * x).toFixed(4);
      expr = `${num(a)} × ${B} = ${num(b)}`;
      steps = [`□ = ${num(b)} ÷ ${num(a)} = <b>${x}</b>`, `小数で割るときは、両方を10倍（100倍）して整数にすると計算しやすい。`];
      traps = [x * 10, +(b * a).toFixed(4), x + 2, x - 2, x / 10];
    } else if (t === 7) {
      const p = r.pick([5, 10, 15, 20, 25, 30, 40, 60, 75]);
      const unit = 100 / gcdInt(100, p);
      x = unit * r.int(1, Math.max(2, Math.floor(400 / unit)));
      const b = (x * p) / 100;
      expr = `${B} の ${p}% = ${num(b)}`;
      steps = [`${p}% = ${p / 100} なので、□ × ${p / 100} = ${num(b)}`, `□ = ${num(b)} ÷ ${p / 100} = <b>${x}</b>`];
      traps = [+(b * p / 100).toFixed(4), b * 10, x * 2, x / 2, b + p];
    } else {
      // 分数：□ × (n/d) = 右辺 （答えは1より小さい分数）
      const xd = r.pick([3, 4, 5, 6, 7, 8, 9]), xn = r.int(1, xd - 1);
      const X = new Frac(xn, xd);
      const m = new Frac(r.int(1, 5), r.pick([2, 3, 4, 5, 6]));
      if (m.value === 1) return this.generate(r);
      const rhs = X.mul(m);
      expr = `${B} × ${m.html()} = ${rhs.html()}`;
      steps = [`□ = ${rhs.html()} ÷ ${m.html()} = ${rhs.html()} × ${new Frac(m.d, m.n).html()} = <b>${X.html()}</b>`, `分数で割るときは、逆数を掛ける。`];
      const { choices, answer } = fracChoices(r, X, [rhs.mul(m), m.div(rhs), new Frac(xn, xd + 1), new Frac(Math.max(1, xn - 1), xd)], 5);
      return { stem: `${P('次の式の□に入る数として正しいものはどれか。')}<p class="eq">${expr}</p>`, choices, answer, explain: [...steps, 'コツ：□の反対側にある数を「逆の計算」で移す。'] };
    }
    const { choices, answer } = numberChoices(r, x, { traps, count: 5, step: Math.max(1, Math.round(x / 12)), fmt: num, min: t === 6 || t === 7 ? 0.01 : 1, integer: false });
    return {
      stem: `${P('次の式の□に入る数として正しいものはどれか。')}<p class="eq">${expr}</p>`,
      choices,
      answer,
      explain: [...steps, 'コツ：□の反対側にある数を「逆の計算」で移す（×なら÷、＋なら−）。玉手箱では1問を10秒前後で解くのが目安。'],
    };
  },
};
function gcdInt(a, b) { while (b) [a, b] = [b, a % b]; return a; }

// =====================================================================
// 玉手箱・図表の読み取り：表から割合・倍率・増加率・合計を読む
// =====================================================================
const CHART_THEMES = [
  { title: 'ある国の品目別輸出額', unit: '億円', items: ['機械', '化学製品', '食料品'] },
  { title: 'ある会社の事業別売上高', unit: '百万円', items: ['飲料', '食品', '医薬品'] },
  { title: 'ある県の観光客数（目的別）', unit: '千人', items: ['温泉', '自然', '歴史'] },
  { title: 'ある市の交通手段別利用者数', unit: '千人', items: ['鉄道', 'バス', 'タクシー'] },
];
export const chart = {
  id: 'chart', name: '図表の読み取り', time: 60,
  generate(r) {
    const th = r.pick(CHART_THEMES);
    const y0 = r.int(2015, 2020);
    const years = [0, 1, 2, 3].map((k) => y0 + k);
    const data = th.items.map(() => {
      let v = r.int(1200, 6800);
      return years.map(() => (v = Math.max(300, Math.round(v * (0.85 + r.rng() * 0.35)))));
    });
    const totals = years.map((_, j) => data.reduce((s, row) => s + row[j], 0));
    const tbl = `<p class="tbl-title">${th.title}（単位：${th.unit}）</p><table class="data"><thead><tr><th></th>${years.map((y) => `<th>${y}年</th>`).join('')}</tr></thead><tbody>
${th.items.map((it, i) => `<tr><th>${it}</th>${data[i].map((v) => `<td>${v.toLocaleString()}</td>`).join('')}</tr>`).join('')}
<tr class="total"><th>合計</th>${totals.map((v) => `<td>${v.toLocaleString()}</td>`).join('')}</tr></tbody></table>`;
    const t = r.int(0, 3);
    const i = r.int(0, 2), j = r.int(0, 3);
    if (t === 0) {
      const exact = (data[i][j] / totals[j]) * 100;
      return spread(r, `${tbl}${P(`${years[j]}年の合計に占める${th.items[i]}の割合として最も近いものはどれか。`)}`, exact, 1, (v) => `${v.toFixed(1)}%`, [
        `${data[i][j].toLocaleString()} ÷ ${totals[j].toLocaleString()} = ${(exact / 100).toFixed(4)}…`,
        `よって約 <b>${exact.toFixed(1)}%</b>`,
        `コツ：選択肢の間隔が広いので、上2桁どうしで割って見当をつければ十分なことが多い。`,
      ]);
    }
    if (t === 1) {
      let k = r.int(0, 2);
      if (k === i) k = (k + 1) % 3;
      const exact = data[i][j] / data[k][j];
      return spread(r, `${tbl}${P(`${years[j]}年の${th.items[i]}は、${th.items[k]}の何倍か。最も近いものを選べ。`)}`, exact, 2, (v) => `${v.toFixed(2)}倍`, [
        `${data[i][j].toLocaleString()} ÷ ${data[k][j].toLocaleString()} = <b>${exact.toFixed(2)}倍</b>`,
        `「AはBの何倍か」は A ÷ B。割る数（基準）は「の」の前のB。`,
      ]);
    }
    if (t === 2) {
      const a = r.int(0, 2), b = r.int(a + 1, 3);
      const exact = ((data[i][b] - data[i][a]) / data[i][a]) * 100;
      return spread(r, `${tbl}${P(`${th.items[i]}の${years[a]}年から${years[b]}年への増加率として最も近いものはどれか。（減少の場合はマイナス）`)}`, exact, 1, (v) => `${v > 0 ? '+' : ''}${v.toFixed(1)}%`, [
        `(${data[i][b].toLocaleString()} − ${data[i][a].toLocaleString()}) ÷ ${data[i][a].toLocaleString()} = ${((data[i][b] - data[i][a]) / data[i][a]).toFixed(4)}…`,
        `よって約 <b>${exact > 0 ? '+' : ''}${exact.toFixed(1)}%</b>`,
        `注意：割る数は古い年（${years[a]}年）の値。`,
      ], true);
    }
    const sum = data[i].reduce((s, v) => s + v, 0);
    return spread(r, `${tbl}${P(`${years[0]}年から${years[3]}年までの${th.items[i]}の平均として最も近いものはどれか。`)}`, sum / 4, 0, (v) => `${Math.round(v).toLocaleString()}${th.unit}`, [
      `4年間の合計：${data[i].map((v) => v.toLocaleString()).join(' + ')} = ${sum.toLocaleString()}`,
      `平均：${sum.toLocaleString()} ÷ 4 = <b>${Math.round(sum / 4).toLocaleString()}${th.unit}</b>`,
    ]);
  },
};
/** 「最も近いもの」：正解のまわりに約12%間隔で選択肢を並べる（電卓なしでも見当で選べる） */
function spread(r, stem, exact, digits, fmt, explain, signed = false) {
  const n = 5, pos = r.int(0, n - 1);
  const stepAbs = signed ? Math.max(3, Math.abs(exact) * 0.25) : Math.abs(exact) * 0.12;
  const round = (v) => +v.toFixed(digits);
  const vals = Array.from({ length: n }, (_, k) => round(exact + (k - pos) * stepAbs));
  if (!signed && vals[0] <= 0) return spread(r, stem, exact, digits, fmt, explain, signed); // 負の値が出たら位置を選び直す
  return { stem, choices: vals.map(fmt), answer: pos, explain };
}

// =====================================================================
// 玉手箱・表の空欄推測：表の規則性から空欄を推測する
// =====================================================================
const GUESS_THEMES = [
  {
    title: 'ある不動産会社の賃貸物件', rowName: '物件', target: { name: '家賃', unit: '円' },
    cols: [{ name: '広さ', unit: '㎡', lo: 18, hi: 60 }, { name: '駅から徒歩', unit: '分', lo: 2, hi: 18 }, { name: '築年数', unit: '年', lo: 1, hi: 30 }],
    rules: [{ kind: 'mul', col: 0, k: [2400, 2600, 2800, 3000, 3200] }],
  },
  {
    title: 'ある配送会社の荷物', rowName: '荷物', target: { name: '送料', unit: '円' },
    cols: [{ name: '重さ', unit: 'kg', lo: 1, hi: 20 }, { name: '個数', unit: '個', lo: 1, hi: 8 }, { name: '距離', unit: 'km', lo: 10, hi: 300 }],
    rules: [{ kind: 'lin', col: 0, k: [80, 100, 120, 150], m: [400, 500, 600] }, { kind: 'mul', col: 2, k: [5, 6, 8] }],
  },
  {
    title: 'ある文具店の商品', rowName: '商品', target: { name: '売上', unit: '円' },
    cols: [{ name: '単価', unit: '円', lo: 80, hi: 600, step: 10 }, { name: '販売数', unit: '個', lo: 5, hi: 60 }, { name: '在庫', unit: '個', lo: 10, hi: 90 }],
    rules: [{ kind: 'prod', cols: [0, 1] }],
  },
  {
    title: 'ある工場の生産ライン', rowName: 'ライン', target: { name: '生産量', unit: '個' },
    cols: [{ name: '機械', unit: '台', lo: 2, hi: 12 }, { name: '稼働時間', unit: '時間', lo: 4, hi: 12 }, { name: '作業員', unit: '人', lo: 3, hi: 20 }],
    rules: [{ kind: 'prod', cols: [0, 1], k: [10, 15, 20, 25] }, { kind: 'sum', cols: [0, 2], k: [30, 40, 50] }],
  },
];
export const guess = {
  id: 'guess', name: '表の空欄推測', time: 60,
  generate(r) {
    const th = r.pick(GUESS_THEMES);
    const rule = r.pick(th.rules);
    const k = rule.k ? r.pick(rule.k) : 1, m = rule.m ? r.pick(rule.m) : 0;
    const rows = ['A', 'B', 'C', 'D', 'E'].map((name) => ({ name, v: th.cols.map((c) => (c.step ? r.step(c.lo, c.hi, c.step) : r.int(c.lo, c.hi))) }));
    const f = (v) => {
      if (rule.kind === 'mul') return v[rule.col] * k;
      if (rule.kind === 'lin') return v[rule.col] * k + m;
      if (rule.kind === 'prod') return v[rule.cols[0]] * v[rule.cols[1]] * k;
      return (v[rule.cols[0]] + v[rule.cols[1]]) * k;
    };
    if (rule.kind === 'lin' && rows[0].v[rule.col] === rows[1].v[rule.col]) return this.generate(r); // 差から傾きを出せないので作り直す
    rows.forEach((row) => (row.t = f(row.v)));
    const hide = r.int(2, 4);
    const ans = rows[hide].t;
    const T = th.target;
    const tbl = `<p class="tbl-title">${th.title}</p><table class="data"><thead><tr><th>${th.rowName}</th>${th.cols.map((c) => `<th>${c.name}（${c.unit}）</th>`).join('')}<th>${T.name}（${T.unit}）</th></tr></thead><tbody>
${rows.map((row, i) => `<tr><th>${row.name}</th>${row.v.map((x) => `<td>${x.toLocaleString()}</td>`).join('')}<td>${i === hide ? '<b class="q">？</b>' : row.t.toLocaleString()}</td></tr>`).join('')}</tbody></table>`;
    // よくある間違い：別の列との関係で推測した値
    const others = rows.filter((_, i) => i !== hide);
    const avgRatio = (ci) => others.reduce((s, o) => s + o.t / o.v[ci], 0) / others.length;
    const traps = th.cols.map((_, ci) => Math.round((avgRatio(ci) * rows[hide].v[ci]) / 10) * 10).concat([Math.round(others.reduce((s, o) => s + o.t, 0) / others.length / 10) * 10]);
    const { choices, answer } = numberChoices(r, ans, { traps, count: 5, step: Math.max(10, Math.round(ans * 0.08 / 10) * 10), fmt: (v) => `${v.toLocaleString()}${T.unit}` });
    const c0 = rows[0], c1 = rows[1];
    let how;
    if (rule.kind === 'mul') how = [`${T.name} ÷ ${th.cols[rule.col].name} を計算すると、A：${c0.t} ÷ ${c0.v[rule.col]} = ${k}、B：${c1.t} ÷ ${c1.v[rule.col]} = ${k} …と、どの行でも <b>${k}</b> で一定。`, `つまり ${T.name} = ${th.cols[rule.col].name} × ${k}。`, `${rows[hide].name}：${rows[hide].v[rule.col]} × ${k} = <b>${ans.toLocaleString()}${T.unit}</b>`];
    else if (rule.kind === 'lin') how = [`${th.cols[rule.col].name}が1増えるごとに${T.name}がいくら増えるかを、2行の差から求める：(${c0.t} − ${c1.t}) ÷ (${c0.v[rule.col]} − ${c1.v[rule.col]}) = ${k}`, `基本料金：${c0.t} − ${c0.v[rule.col]} × ${k} = ${m}。つまり ${T.name} = ${m} + ${th.cols[rule.col].name} × ${k}。`, `${rows[hide].name}：${m} + ${rows[hide].v[rule.col]} × ${k} = <b>${ans.toLocaleString()}${T.unit}</b>`];
    else if (rule.kind === 'prod') how = [`${T.name}を${th.cols[rule.cols[0]].name} × ${th.cols[rule.cols[1]].name}で割ると、A：${c0.t} ÷ (${c0.v[rule.cols[0]]} × ${c0.v[rule.cols[1]]}) = ${k} …と一定。`, `つまり ${T.name} = ${th.cols[rule.cols[0]].name} × ${th.cols[rule.cols[1]].name}${k !== 1 ? ` × ${k}` : ''}。`, `${rows[hide].name}：${rows[hide].v[rule.cols[0]]} × ${rows[hide].v[rule.cols[1]]}${k !== 1 ? ` × ${k}` : ''} = <b>${ans.toLocaleString()}${T.unit}</b>`];
    else how = [`${T.name}を（${th.cols[rule.cols[0]].name} ＋ ${th.cols[rule.cols[1]].name}）で割ると、A：${c0.t} ÷ ${c0.v[rule.cols[0]] + c0.v[rule.cols[1]]} = ${k} …と一定。`, `${rows[hide].name}：(${rows[hide].v[rule.cols[0]]} + ${rows[hide].v[rule.cols[1]]}) × ${k} = <b>${ans.toLocaleString()}${T.unit}</b>`];
    return {
      stem: `${tbl}${P(`表の規則性から推測すると、${th.rowName}${rows[hide].name}の${T.name}はいくらか。`)}`,
      choices, answer,
      explain: [...how, 'コツ：まず「どの列と比例しているか」を2〜3行で確かめる。比例しなければ「差」や「2つの列の積・和」を疑う。'],
    };
  },
};

// =====================================================================
// TG-WEB・暗号
// =====================================================================
const KANA_ROWS = ['あいうえお', 'かきくけこ', 'さしすせそ', 'たちつてと', 'なにぬねの', 'はひふへほ', 'まみむめも', 'や ゆ よ', 'らりるれろ'];
const KANA_WORDS = ['いぬ', 'ねこ', 'さる', 'うし', 'とり', 'くま', 'しか', 'たぬき', 'きつね', 'さかな', 'くるま', 'ふね', 'ひこうき', 'つくえ', 'いす', 'まくら', 'たたみ', 'かさ', 'ほし', 'つき', 'そら', 'うみ', 'やま', 'もり', 'はな', 'さくら', 'すいか', 'なす', 'かき', 'もも', 'くり', 'こめ', 'にく', 'さけ', 'しお', 'みそ', 'ほたる', 'せみ', 'あり', 'はち', 'かに', 'たこ', 'いか', 'からす', 'いえ', 'みち', 'はし', 'まち', 'むら', 'くに', 'ゆき', 'よる', 'あさ', 'ひる', 'こおり', 'けむり', 'ふえ', 'たいこ', 'ひのき'];
const ALPHA_WORDS = ['CAT', 'DOG', 'BIRD', 'FISH', 'TREE', 'BOOK', 'DESK', 'MOON', 'STAR', 'RAIN', 'SNOW', 'WIND', 'FIRE', 'LAKE', 'ROAD', 'SHIP', 'BLUE', 'GOLD', 'MILK', 'RICE', 'LION', 'BEAR', 'FROG', 'DUCK', 'ROSE', 'LAMP', 'CAKE', 'SALT', 'PARK', 'TOWN'];
const kanaPos = (ch) => {
  for (let i = 0; i < KANA_ROWS.length; i++) {
    const j = KANA_ROWS[i].indexOf(ch);
    if (j >= 0) return [i + 1, j + 1];
  }
  return null;
};
// 五十音表にない文字（濁音・小さい文字など）を含む単語は使わない
const KANA_OK = KANA_WORDS.filter((w) => [...w].every((ch) => kanaPos(ch)));
const kanaAt = (row, col) => {
  const s = KANA_ROWS[row - 1];
  const ch = s && s[col - 1];
  return ch && ch !== ' ' ? ch : '？';
};
export const cipher = {
  id: 'cipher', name: '暗号', time: 90,
  generate(r) {
    return r.chance(0.5) ? this.kana(r) : this.alpha(r);
  },
  kana(r) {
    // 五十音表の「行」と「段」を数字にする暗号（順番や足す数が変わる）
    const swap = r.chance(0.5), add = r.pick([0, 0, 1, 2]);
    const enc = (w) => [...w].map((ch) => {
      const [row, col] = kanaPos(ch);
      return swap ? `${col + add}${row + add}` : `${row + add}${col + add}`;
    }).join('・');
    // 段は1桁（最大5+2=7）、行は1〜2桁（最大9+2=11）になりうるので、段の側を1桁として読む
    const decWith = (code, sw, ad) => code.split('・').map((c) => {
      const row = sw ? +c.slice(1) - ad : +c.slice(0, -1) - ad;
      const col = sw ? +c[0] - ad : +c.slice(-1) - ad;
      return kanaAt(row, col);
    }).join('');
    const [w1, w2, target] = r.sample(KANA_OK, 3);
    // 例のすべての文字が「行＝段」だと、順番の規則が読み取れないので作り直す
    if ([...(w1 + w2)].every((ch) => kanaPos(ch)[0] === kanaPos(ch)[1])) return this.kana(r);
    const code = enc(target);
    const traps = [decWith(code, !swap, add), decWith(code, swap, add + 1), decWith(code, swap, Math.max(0, add - 1)), ...r.sample(KANA_OK.filter((w) => w.length === target.length && w !== target), 4)];
    const opts = [target];
    for (const t of traps) if (opts.length < 5 && !opts.includes(t) && !t.includes('？')) opts.push(t);
    while (opts.length < 5) { const w = r.pick(KANA_OK); if (!opts.includes(w)) opts.push(w); }
    const choices = r.shuffle(opts);
    return {
      stem: `${P('ある規則にしたがって、ことばを数字の暗号に変えると次のようになった。')}<ul class="facts"><li>「${w1}」→ ${enc(w1)}</li><li>「${w2}」→ ${enc(w2)}</li></ul>${P(`この規則で「<b>${code}</b>」と表されることばはどれか。`)}`,
      choices: choices.map((c) => `「${c}」`),
      answer: choices.indexOf(target),
      explain: [
        `五十音表の位置に注目する。「${w1[0]}」は${kanaPos(w1[0])[0]}行目（${KANA_ROWS[kanaPos(w1[0])[0] - 1][0]}行）の${kanaPos(w1[0])[1]}段目。`,
        `規則：${swap ? '「段 → 行」の順' : '「行 → 段」の順'}に数字を並べ${add ? `、それぞれに ${add} を足す` : ''}。（あ行=1、か行=2 … ら行=9／あ段=1 … お段=5）`,
        `「${code}」を戻すと <b>「${target}」</b>`,
        'コツ：例の1文字目どうしを比べ、数字が「行」と「段」のどちらに対応するかを先に決める。',
      ],
    };
  },
  alpha(r) {
    const type = r.int(0, 2), n = r.pick([1, 2, 3, -1, -2]);
    const shift = (w, s) => [...w].map((c) => String.fromCharCode(((c.charCodeAt(0) - 65 + s + 260) % 26) + 65)).join('');
    const rules = [
      { enc: (w) => shift(w, n), text: `アルファベットを${n > 0 ? n + '文字後ろ' : -n + '文字前'}にずらす` },
      { enc: (w) => shift([...w].reverse().join(''), n), text: `文字の順番を逆にしてから、${n > 0 ? n + '文字後ろ' : -n + '文字前'}にずらす` },
      { enc: (w) => [...w].map((c) => c.charCodeAt(0) - 64 + n).join('-'), text: `A=1、B=2 … の番号に${n > 0 ? n + 'を足す' : -n + 'を引く'}` },
    ];
    const rule = rules[type];
    const [w1, w2, target] = r.sample(ALPHA_WORDS, 3);
    const ans = rule.enc(target);
    const alt = [
      type === 2 ? [...target].map((c) => c.charCodeAt(0) - 64 + n + 1).join('-') : shift(type === 1 ? [...target].reverse().join('') : target, n + 1),
      type === 2 ? [...target].map((c) => c.charCodeAt(0) - 64 - n).join('-') : shift(type === 1 ? [...target].reverse().join('') : target, -n),
      type === 1 ? shift(target, n) : type === 0 ? shift([...target].reverse().join(''), n) : [...target].reverse().map((c) => c.charCodeAt(0) - 64 + n).join('-'),
      type === 2 ? [...target].map((c) => c.charCodeAt(0) - 64 + n - 1).join('-') : shift(type === 1 ? [...target].reverse().join('') : target, n - 1),
    ];
    const opts = [ans];
    for (const a of alt) if (opts.length < 5 && !opts.includes(a)) opts.push(a);
    while (opts.length < 5) { const w = rule.enc(r.pick(ALPHA_WORDS)); if (!opts.includes(w)) opts.push(w); }
    const choices = r.shuffle(opts);
    return {
      stem: `${P('ある規則にしたがって、英単語を暗号に変えると次のようになった。')}<ul class="facts"><li>${w1} → ${rule.enc(w1)}</li><li>${w2} → ${rule.enc(w2)}</li></ul>${P(`この規則で「<b>${target}</b>」を暗号にしたものはどれか。`)}`,
      choices: choices.map((c) => `<span class="mono">${c}</span>`),
      answer: choices.indexOf(ans),
      explain: [
        `例の1文字目どうしを比べる：${w1[0]} → ${rule.enc(w1).split(type === 2 ? '-' : '')[0]}`,
        `規則：${rule.text}。`,
        `${target} → <b>${ans}</b>`,
        'コツ：文字数が同じなら「ずらし」、逆順になっていないかも確認。数字なら A=1 からの番号を疑う。',
      ],
    };
  },
};

// =====================================================================
// TG-WEB・数列
// =====================================================================
export const sequence = {
  id: 'seq', name: '数列', time: 45,
  generate(r) {
    const t = r.int(0, 6);
    let s = [], rule;
    if (t === 0) { const a = r.int(1, 30), d = r.pick([3, 4, 5, 6, 7, 9, 11, 13]) * r.pick([1, 1, -1]); for (let i = 0; i < 7; i++) s.push(a + d * i + (d < 0 ? 100 : 0)); rule = `同じ数ずつ${d > 0 ? '増える' : '減る'}（差が ${Math.abs(d)} で一定）`; }
    else if (t === 1) { const a = r.int(1, 5), q = r.pick([2, 3]); for (let i = 0; i < 7; i++) s.push(a * q ** i); s = s.slice(0, q === 3 ? 6 : 7); rule = `前の数を ${q} 倍している`; }
    else if (t === 2) { let v = r.int(1, 10), d = r.int(1, 4); const dd = r.int(1, 3); for (let i = 0; i < 7; i++) { s.push(v); v += d; d += dd; } rule = `差（階差）が ${dd} ずつ増えていく`; }
    else if (t === 3) { const a = r.int(1, 20), d1 = r.int(2, 6), b = r.int(20, 60), d2 = -r.int(2, 6); for (let i = 0; i < 8; i++) s.push(i % 2 === 0 ? a + d1 * (i / 2) : b + d2 * ((i - 1) / 2)); rule = `1つおきに見ると、奇数番目は ${d1} ずつ増え、偶数番目は ${-d2} ずつ減る（2つの数列が交互に並ぶ）`; }
    else if (t === 4) { let a = r.int(1, 5), b = r.int(1, 6); for (let i = 0; i < 7; i++) { s.push(a); [a, b] = [b, a + b]; } rule = '前の2つの数を足すと次の数になる'; }
    else if (t === 5) { const q = r.pick([2, 3]), c = r.pick([1, -1, 2]); let v = r.int(1, 4); for (let i = 0; i < 6; i++) { s.push(v); v = v * q + c; } rule = `前の数を ${q} 倍して ${c > 0 ? c + ' を足す' : -c + ' を引く'}`; }
    else { const c = r.int(-2, 3), st = r.int(1, 3); for (let i = 0; i < 7; i++) s.push((st + i) ** 2 + c); rule = `${st}, ${st + 1}, ${st + 2} … の2乗に ${c >= 0 ? c + ' を足した' : -c + ' を引いた'}数（平方数${c ? 'のずれ' : ''}）`; }
    const hide = r.int(2, s.length - 2);
    const ans = s[hide];
    const shown = s.map((v, i) => (i === hide ? B : v)).join('、');
    const traps = [ans + 1, ans - 1, ans + 2, s[hide - 1] + (s[hide - 1] - s[hide - 2]), s[hide + 1] - (s[hide + 1] - s[hide]) * 2];
    const { choices, answer } = numberChoices(r, ans, { traps, count: 5, step: Math.max(1, Math.round(Math.abs(ans) / 15)), min: -999 });
    const diffs = s.slice(1).map((v, i) => v - s[i]);
    return {
      stem: `${P('次の数列の□に入る数として正しいものはどれか。')}<p class="eq">${shown}</p>`,
      choices, answer,
      explain: [
        `規則：${rule}。`,
        `数列：${s.map((v, i) => (i === hide ? `<b>${v}</b>` : v)).join('、')}`,
        `（となりどうしの差：${diffs.join('、')}）`,
        'コツ：まず「差」を取る。差に規則がなければ「比（何倍）」「1つおき」「前の2つの和」を順に疑う。',
      ],
    };
  },
};

// =====================================================================
// TG-WEB・推論（順位）
// =====================================================================
function perms(n) {
  const out = [], a = [...Array(n).keys()];
  const rec = (k) => {
    if (k === n) { const pos = Array(n); a.forEach((who, place) => (pos[who] = place + 1)); out.push(pos); return; }
    for (let i = k; i < n; i++) { [a[k], a[i]] = [a[i], a[k]]; rec(k + 1); [a[k], a[i]] = [a[i], a[k]]; }
  };
  rec(0);
  return out;
}
export const rank = {
  id: 'rank', name: '推論（順位）', time: 120,
  generate(r) {
    const n = r.pick([5, 6]);
    const N = 'ABCDEF'.slice(0, n).split('');
    const worlds = perms(n);
    const hidden = r.pick(worlds);
    const preds = [];
    for (let x = 0; x < n; x++) {
      for (let p = 1; p <= n; p++) preds.push({ text: `${N[x]}は${p}位ではなかった`, test: (w) => w[x] !== p });
      for (let y = 0; y < n; y++) {
        if (x === y) continue;
        preds.push({ text: `${N[x]}は${N[y]}より上位だった`, test: (w) => w[x] < w[y] });
        preds.push({ text: `${N[x]}は${N[y]}のすぐ下の順位だった`, test: (w) => w[x] === w[y] + 1 });
        if (x < y) for (let k = 1; k <= 3; k++) preds.push({ text: `${N[x]}と${N[y]}の間には${k}人いた`, test: (w) => Math.abs(w[x] - w[y]) === k + 1 });
      }
    }
    const cands = preds.filter((p) => p.test(hidden));
    for (let attempt = 0; attempt < 300; attempt++) {
      const facts = [];
      let sols = worlds;
      for (const f of r.shuffle(cands)) {
        const next = sols.filter(f.test);
        if (next.length === sols.length) continue;
        facts.push(f); sols = next;
        if (sols.length <= 4 || facts.length >= 5) break;
      }
      if (sols.length > 4) continue;
      // 全パターンで同じ人が入る順位を探す（ただし条件に直接書かれていないもの）
      const fixed = [];
      for (let p = 1; p <= n; p++) {
        const who = sols[0].indexOf(p);
        if (sols.every((w) => w.indexOf(p) === who)) fixed.push(p);
      }
      if (!fixed.length || (sols.length === 1 && r.chance(0.5))) continue;
      const p = r.pick(fixed);
      const who = sols[0].indexOf(p);
      const show = (w) => { const o = []; w.forEach((pl, wh) => (o[pl - 1] = N[wh])); return o.join(' → '); };
      return {
        stem: `${P(`${N.join('、')}の${n}人が試験を受け、点数の高い順に順位をつけた。同じ順位の人はいなかった。次のことがわかっている。`)}<ul class="facts">${facts.map((f) => `<li>${f.text}。</li>`).join('')}</ul>${P(`<b>${p}位</b>は誰か。`)}`,
        choices: N,
        answer: who,
        explain: [
          `条件をすべて満たす順位の並びは次の ${sols.length} 通り（左から1位）。`,
          `<ol class="sols">${sols.map((w) => `<li>${show(w)}</li>`).join('')}</ol>`,
          `どの並びでも${p}位は <b>${N[who]}</b>。`,
          'コツ：「すぐ下」「間に○人」のような位置が強く決まる条件を先に組み合わせ、ブロックとして動かす。',
        ],
      };
    }
    return this.generate(r);
  },
};

// =====================================================================
// TG-WEB・推論（勝敗）：4チームの総当たり戦
// =====================================================================
const TEAMS = ['A', 'B', 'C', 'D'];
const MATCHES = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
export const league = {
  id: 'league', name: '推論（勝敗）', time: 120,
  generate(r) {
    const worlds = [];
    for (let m = 0; m < 64; m++) worlds.push(MATCHES.map((_, i) => (m >> i) & 1)); // 1 なら前のチームの勝ち
    const winner = (w, i) => (w[i] ? MATCHES[i][0] : MATCHES[i][1]);
    const wins = (w) => { const c = [0, 0, 0, 0]; w.forEach((_, i) => c[winner(w, i)]++); return c; };
    const beat = (w, x, y) => { const i = MATCHES.findIndex(([a, b]) => (a === x && b === y) || (a === y && b === x)); return winner(w, i) === x; };
    const preds = [];
    for (let x = 0; x < 4; x++) {
      for (let k = 0; k <= 3; k++) preds.push({ text: `${TEAMS[x]}は${k}勝${3 - k}敗だった`, test: (w) => wins(w)[x] === k, kind: 'rec' });
      for (let y = 0; y < 4; y++) {
        if (x === y) continue;
        preds.push({ text: `${TEAMS[x]}は${TEAMS[y]}に勝った`, test: (w) => beat(w, x, y), kind: 'beat' });
        if (x < y) preds.push({ text: `${TEAMS[x]}と${TEAMS[y]}の勝ち数は同じだった`, test: (w) => wins(w)[x] === wins(w)[y], kind: 'eq' });
        preds.push({ text: `${TEAMS[x]}は${TEAMS[y]}より勝ち数が多かった`, test: (w) => wins(w)[x] > wins(w)[y], kind: 'cmp' });
      }
    }
    preds.push({ text: '全勝したチームはなかった', test: (w) => !wins(w).includes(3), kind: 'all' });
    preds.push({ text: '全敗したチームはなかった', test: (w) => !wins(w).includes(0), kind: 'all' });
    const hidden = r.pick(worlds);
    const cands = preds.filter((p) => p.test(hidden));
    for (let attempt = 0; attempt < 300; attempt++) {
      const facts = [];
      let sols = worlds;
      for (const f of r.shuffle(cands)) {
        const next = sols.filter(f.test);
        if (next.length === sols.length) continue;
        facts.push(f); sols = next;
        if (sols.length <= 4 || facts.length >= 4) break;
      }
      if (sols.length > 4 || sols.length < 2) continue;
      const factText = new Set(facts.map((f) => f.text));
      const pool = preds.filter((p) => !factText.has(p.text) && p.kind !== 'all');
      const sure = pool.filter((p) => sols.every(p.test));
      const notSure = pool.filter((p) => !sols.every(p.test) && sols.some(p.test));
      if (!sure.length || notSure.length < 4) continue;
      const pick = [r.pick(sure), ...r.sample(notSure, 4)];
      const choices = r.shuffle(pick);
      const show = (w) => MATCHES.map(([a, b], i) => `${TEAMS[winner(w, i)]}○−${TEAMS[winner(w, i) === a ? b : a]}●`).join('　') + `（勝ち数 ${wins(w).map((c, i) => TEAMS[i] + c).join(' ')}）`;
      const ans = choices.findIndex((c) => sure.includes(c));
      return {
        stem: `${P('A、B、C、Dの4チームが、それぞれ1回ずつ対戦する総当たり戦を行った。引き分けはなかった。次のことがわかっている。')}<ul class="facts">${facts.map((f) => `<li>${f.text}。</li>`).join('')}</ul>${P('次のうち、<b>必ず正しいといえるもの</b>はどれか。')}`,
        choices: choices.map((c) => c.text),
        answer: ans,
        explain: [
          `試合は全部で6試合。条件を満たす勝敗の組み合わせは次の ${sols.length} 通り（○が勝ち）。`,
          `<ol class="sols">${sols.map((w) => `<li>${show(w)}</li>`).join('')}</ol>`,
          `すべての組み合わせで成り立つのは「<b>${choices[ans].text}</b>」だけ。`,
          'コツ：4チームの総当たりは6試合で、勝ち数の合計は必ず6。「○勝○敗」の条件から残りのチームの勝ち数を逆算する。',
        ],
      };
    }
    return this.generate(r);
  },
};
