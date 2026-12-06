// 成績の保存（ブラウザの localStorage）と、苦手優先の出題
import { CATEGORIES, OTHER_CATEGORIES } from './gen/index.js?v=202612061443';

const KEY = 'spi-trainer-v1';

function empty() {
  return { v: 1, cats: {}, mcats: {}, log: [], mocks: [] };
}
export function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (!d || d.v !== 1) return empty();
    d.mcats ||= {}; // 暗算モードの成績（通常モードとは分けて記録）
    return d;
  } catch {
    return empty();
  }
}
function save(d) {
  try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* 保存できない環境では記録しない */ }
}
export function record(catId, ok, sec, mental = false) {
  const d = load();
  const c = ((mental ? d.mcats : d.cats)[catId] ||= { n: 0, c: 0, t: 0 });
  c.n++;
  if (ok) c.c++;
  c.t += sec;
  d.log.push({ cat: catId, ok: ok ? 1 : 0, t: Math.round(sec), ts: Date.now(), ...(mental ? { m: 1 } : {}) });
  if (d.log.length > 600) d.log.splice(0, d.log.length - 600);
  save(d);
}
export function recordMock(score, total, sec) {
  const d = load();
  d.mocks.push({ ts: Date.now(), score, total, sec: Math.round(sec) });
  if (d.mocks.length > 30) d.mocks.shift();
  save(d);
}
/**
 * 成績のリセット。scope：
 *   'spi'    SPI（練習・模試で解いた分野別の成績）
 *   'mental' 暗算モードの成績
 *   'other'  玉手箱・TG-WEB の成績
 *   'mocks'  模試の記録（点数の履歴）
 *   'all'    すべて
 */
export function reset(scope = 'all') {
  if (scope === 'all') return save(empty());
  const d = load();
  const ids = new Set((scope === 'other' ? OTHER_CATEGORIES : CATEGORIES).map((c) => c.id));
  if (scope === 'mocks') d.mocks = [];
  else if (scope === 'mental') {
    d.mcats = {};
    d.log = d.log.filter((l) => !l.m);
  } else {
    for (const id of ids) delete d.cats[id];
    d.log = d.log.filter((l) => l.m || !ids.has(l.cat));
  }
  save(d);
}

/** 分野ごとの成績（直近の傾向を重視するため、最近30問の正答率も出す） */
export function summary(mental = false, list = CATEGORIES) {
  const d = load();
  return list.map((cat) => {
    const c = (mental ? d.mcats : d.cats)[cat.id] || { n: 0, c: 0, t: 0 };
    const recent = d.log.filter((l) => l.cat === cat.id && !!l.m === mental).slice(-30);
    const rAcc = recent.length ? recent.reduce((s, l) => s + l.ok, 0) / recent.length : null;
    return {
      cat,
      n: c.n,
      acc: c.n ? c.c / c.n : null,
      recentAcc: rAcc,
      avgTime: c.n ? c.t / c.n : null,
    };
  });
}

/** 苦手度の重み：正答率が低い・解くのが遅い・まだあまり解いていない分野ほど重い */
export function weights(mental = false, list = CATEGORIES) {
  return summary(mental, list).map((s) => {
    const acc = s.n ? ((s.recentAcc ?? s.acc) * s.n + 1) / (s.n + 2) : 0.5;
    let w = 1 + 4 * (1 - acc);
    if (s.n < 3) w += 1.5;
    if (s.avgTime && s.avgTime > s.cat.time * 0.8) w += 0.8;
    return { cat: s.cat, w };
  });
}

/** 重み付きで1分野を選ぶ（直前と同じ分野は避ける） */
export function pickWeighted(rng, avoidId, mental = false, list = CATEGORIES) {
  const ws = weights(mental, list).filter((x) => x.cat.id !== avoidId);
  const total = ws.reduce((s, x) => s + x.w, 0);
  let t = rng() * total;
  for (const x of ws) {
    t -= x.w;
    if (t <= 0) return x.cat;
  }
  return ws[ws.length - 1].cat;
}

/** 模試の出題リスト：苦手寄りに、同じ分野は最大3問まで・連続しないように */
export function mockPlan(rng, n = 20) {
  const plan = [];
  const count = {};
  let guard = 0;
  while (plan.length < n && guard++ < 1000) {
    const c = pickWeighted(rng, plan[plan.length - 1]?.id);
    if ((count[c.id] || 0) >= 3) continue;
    count[c.id] = (count[c.id] || 0) + 1;
    plan.push(c);
  }
  return plan;
}
