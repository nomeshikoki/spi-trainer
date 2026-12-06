// 分野の一覧（出題順・グループ）
import { inferenceOrder, inferenceCount, inferenceTruth } from './inference.js?v=202612061443';
import { inverse, chart, guess, cipher, sequence, rank, league } from './other.js?v=202612061443';
import { combinatorics, probability, sets, profit, discount, settle, installment, work, speed, ratio, table } from './calc.js?v=202612061443';

export const CATEGORIES = [
  { ...inferenceOrder, group: '推論' },
  { ...inferenceCount, group: '推論' },
  { ...inferenceTruth, group: '推論' },
  { ...combinatorics, group: '場合の数・確率' },
  { ...probability, group: '場合の数・確率' },
  { ...sets, group: '場合の数・確率' },
  { ...profit, group: 'お金の計算' },
  { ...discount, group: 'お金の計算' },
  { ...settle, group: 'お金の計算' },
  { ...installment, group: 'お金の計算' },
  { ...work, group: '速さ・仕事・割合' },
  { ...speed, group: '速さ・仕事・割合' },
  { ...ratio, group: '速さ・仕事・割合' },
  { ...table, group: '速さ・仕事・割合' },
];

/** 別枠：玉手箱・TG-WEB 形式（形式だけを参考にしたオリジナル問題） */
export const OTHER_CATEGORIES = [
  { ...inverse, group: '玉手箱', exam: 'other' },
  { ...chart, group: '玉手箱', exam: 'other' },
  { ...guess, group: '玉手箱', exam: 'other' },
  { ...cipher, group: 'TG-WEB', exam: 'other' },
  { ...sequence, group: 'TG-WEB', exam: 'other' },
  { ...rank, group: 'TG-WEB', exam: 'other' },
  { ...league, group: 'TG-WEB', exam: 'other' },
];

export const byId = (id) => CATEGORIES.find((c) => c.id === id) || OTHER_CATEGORIES.find((c) => c.id === id);

/** 暗算モードで解説の最後に付ける「暗算のコツ」 */
export const MENTAL_TIPS = {
  order: '確定する人を頭の中の「1着〜4着の4つの箱」に先に入れ、残り2人の入れ替えだけを考える。',
  count: '合計から逆算する。「赤＋青＝○」がわかれば白は合計から引くだけ。',
  truth: '「反例を1つ探す」と決めて考える。成り立たない例が1つ浮かべばその推論は誤り。',
  comb: '「順番あり＝掛け算だけ」「順番なし＝掛け算してから並べ方で割る」。5C2=10、5C3=10、6C2=15、6C3=20 は覚えておく。',
  prob: '分母と分子をそれぞれ数えて、最後に約分する。サイコロ2個は全36通り。',
  set: '「どちらかに当てはまる人＝全体−どちらでもない人」を先に出し、両方＝A＋B−それ。',
  profit: '× 1.3 は「元の数＋その3割」、× 0.8 は「元の数−その2割」と分けて計算する。',
  disc: '割引後の1人分を先に出してから人数を掛ける（定価×人数−割引分でもよい）。',
  settle: '「1人あたりの負担」を出したら、払うべき額＝負担−すでに払った額。',
  inst: '総額を1として、分数の足し引きだけで考える。分母をそろえるのが先。',
  work: '仕事全体を2つの日数の最小公倍数に置くと、1日の仕事量が整数になって分数が消える。',
  speed: '平均の速さは「距離を最小公倍数に置く」。分は60で割って時間に直す（15分＝1/4時間）。',
  ratio: '「AのB%」は A×B÷100。○%引きで△円なら、△÷(1−0.○)。',
  table: '合計が200なら1%＝2、500なら1%＝5。増加率は（差÷昨年）で、昨年が100や200なら一瞬で出る。',
};

/** 1問つくる。生成関数の this が分野オブジェクトになるように呼ぶ */
export function makeQuestion(cat, r, o = {}) {
  const q = cat.generate.call(cat, r, o);
  const explain = o.mental && MENTAL_TIPS[cat.id] ? [...q.explain, `<b>暗算のコツ</b>：${MENTAL_TIPS[cat.id]}`] : q.explain;
  const catName = cat.exam === 'other' ? `${cat.group}・${cat.name}` : cat.name;
  return { ...q, explain, cat: cat.id, catName, time: cat.time, mental: !!o.mental };
}
