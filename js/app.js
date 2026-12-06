// 画面の制御：ホーム・出題・模試の結果・成績
import { CATEGORIES, OTHER_CATEGORIES, byId, makeQuestion } from './gen/index.js?v=202612061443';
import { R, mulberry32, LABELS } from './core.js?v=202612061443';
import * as S from './stats.js?v=202612061443';
import { MemoPad } from './memo.js?v=202612061443';

const $ = (id) => document.getElementById(id);
const rng = mulberry32((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0);
const r = R(rng);
const MODE_LABEL = { weak: '練習・おまかせ', cat: '練習・分野別', mock: '模試' };
const modeLabel = (s) => (s.other ? { weak: '別枠・おまかせ', cat: '別枠・形式別' }[s.mode] : s.mental ? { weak: '暗算・おまかせ', cat: '暗算・分野別' }[s.mode] : MODE_LABEL[s.mode]);
const TIMER_KEY = 'spi-trainer-timer';
const TAB_KEY = 'spi-trainer-tab';
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* 保存できなくても動作は続ける */ } };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

let session = null;
let cur = null;
let memo = null;

// ---------------- 画面切替 ----------------
function show(id) {
  closeResetAsks?.();
  document.querySelectorAll('.screen').forEach((s) => (s.hidden = s.id !== id));
  document.body.dataset.screen = id;
  window.scrollTo(0, 0);
}
function goHome() {
  stopTimer();
  session = null;
  renderHome();
  show('home');
}

// ---------------- ホーム ----------------
function accClass(acc) {
  if (acc == null) return 'none';
  if (acc >= 0.8) return 'good';
  if (acc >= 0.6) return 'mid';
  return 'bad';
}
function renderHome() {
  renderGrid($('catGrid'), false);
  renderGrid($('catGridMental'), true);
  renderGrid($('catGridOther'), false, OTHER_CATEGORIES);
  $('homeMocks').innerHTML = mockListHtml();
  const total = S.summary(false).concat(S.summary(true), S.summary(false, OTHER_CATEGORIES)).reduce((a, s) => a + s.n, 0);
  $('totalSolved').textContent = total ? `これまでに ${total.toLocaleString()} 問解きました` : '';
}
function renderGrid(grid, mental, list = CATEGORIES) {
  const other = list === OTHER_CATEGORIES;
  const sum = S.summary(mental, list);
  grid.innerHTML = '';
  let group = '';
  for (const s of sum) {
    if (s.cat.group !== group) {
      group = s.cat.group;
      grid.insertAdjacentHTML('beforeend', `<h3 class="group">${group}</h3>`);
    }
    const acc = s.recentAcc ?? s.acc;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `cat-card ${accClass(acc)}`;
    b.innerHTML = `<b>${s.cat.name}</b>
      <span class="cat-acc">${acc == null ? '未挑戦' : Math.round(acc * 100) + '%'}</span>
      <span class="cat-bar"><i style="width:${acc == null ? 0 : Math.round(acc * 100)}%"></i></span>
      <small>${s.n ? `${s.n}問 解答済み` : '目安 ' + s.cat.time + '秒/問'}</small>`;
    b.onclick = () => start('cat', s.cat.id, mental, other);
    grid.append(b);
  }
}

// ---------------- 出題 ----------------
function start(mode, catId, mental = false, other = false) {
  const timed = mode === 'mock' || $('timerToggle').checked;
  session = { mode, catId, timed, mental, other, index: 0, items: [], plan: mode === 'mock' ? S.mockPlan(rng, 20) : null, started: performance.now() };
  // 暗算モードではメモ用紙を使わない
  $('memoBtn').hidden = mental;
  if (mental) $('memo').hidden = true;
  show('quiz');
  nextQuestion();
}

function nextQuestion() {
  stopTimer();
  const s = session;
  if (s.mode === 'mock' && s.index >= s.plan.length) return finishMock();
  const last = s.items[s.items.length - 1]?.q.cat;
  const cat = s.mode === 'mock' ? s.plan[s.index] : s.mode === 'cat' ? byId(s.catId) : S.pickWeighted(rng, last, s.mental, s.other ? OTHER_CATEGORIES : CATEGORIES);
  const q = makeQuestion(cat, r, { mental: s.mental });
  cur = { q, chosen: -1, t0: performance.now(), answered: false, elapsed: 0 };

  $('qMode').textContent = modeLabel(s);
  $('qMode').dataset.mode = s.other ? 'other' : s.mental ? 'mental' : s.mode;
  $('qCat').textContent = s.mode === 'mock' ? '' : q.catName;
  const correct = s.items.filter((i) => i.ok).length;
  $('qProg').textContent = s.mode === 'mock' ? `${s.index + 1} / ${s.plan.length}` : `${s.items.length + 1}問目・正解 ${correct}`;
  $('qStem').innerHTML = q.stem;
  const ol = $('qChoices');
  ol.innerHTML = '';
  q.choices.forEach((c, i) => {
    const li = document.createElement('li');
    li.innerHTML = `<button type="button" class="choice" data-i="${i}"><span class="lbl">${LABELS[i]}</span><span class="txt">${c}</span></button>`;
    li.firstChild.onclick = () => choose(i);
    ol.append(li);
  });
  $('submitBtn').disabled = true;
  $('submitBtn').hidden = false;
  $('skipBtn').hidden = false;
  $('explain').hidden = true;
  memo?.clear();
  startTimer();
}

function choose(i) {
  if (cur.answered) return;
  cur.chosen = i;
  document.querySelectorAll('#qChoices .choice').forEach((b) => b.classList.toggle('selected', +b.dataset.i === i));
  $('submitBtn').disabled = false;
}

function submit(reason = 'answer') {
  if (!cur || cur.answered) return;
  cur.answered = true;
  stopTimer();
  $('timeLabel').textContent = '回答済み';
  $('timeFill').dataset.stage = 'done';
  const q = cur.q;
  const raw = (performance.now() - cur.t0) / 1000;
  const elapsed = session.timed ? Math.min(q.time, raw) : Math.min(q.time * 3, raw); // 時間無制限のときも極端な値で平均がゆがまないように
  const chosen = reason === 'skip' ? -1 : cur.chosen;
  const ok = chosen === q.answer;
  S.record(q.cat, ok, elapsed, session.mental);
  session.items.push({ q, chosen, ok, time: elapsed, timeout: reason === 'timeout' });

  if (session.mode === 'mock') {
    session.index++;
    nextQuestion();
    return;
  }
  // 練習：その場で答え合わせと解説
  document.querySelectorAll('#qChoices .choice').forEach((b) => {
    const i = +b.dataset.i;
    b.disabled = true;
    if (i === q.answer) b.classList.add('correct');
    else if (i === chosen) b.classList.add('wrong');
  });
  const v = $('verdict');
  const head = ok ? '正解！' : reason === 'timeout' ? (chosen < 0 ? '時間切れ' : '時間切れ（選んでいた答えで採点）・不正解') : chosen < 0 ? '未回答' : '不正解';
  v.className = 'verdict ' + (ok ? 'ok' : 'ng');
  v.innerHTML = `<b>${head}</b><span>正解は <b>${LABELS[q.answer]}</b>　／　${elapsed.toFixed(0)}秒（目安 ${q.time}秒）</span>`;
  $('steps').innerHTML = q.explain.map((e) => `<li>${e}</li>`).join('');
  $('submitBtn').hidden = true;
  $('skipBtn').hidden = true;
  $('explain').hidden = false;
  $('nextBtn').focus({ preventScroll: true });
  $('nextBtn').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ---------------- 時間バー ----------------
let raf = 0;
function startTimer() {
  const fill = $('timeFill'), label = $('timeLabel');
  const tick = () => {
    if (!cur || cur.answered) return;
    const t = (performance.now() - cur.t0) / 1000;
    const limit = cur.q.time;
    if (!session.timed) {
      // 時間無制限：目安時間に対する経過を表示するだけ（時間切れなし）
      fill.style.width = Math.min(100, (t / limit) * 100).toFixed(2) + '%';
      fill.dataset.stage = t > limit ? 'over' : 'free';
      label.textContent = `経過 ${Math.floor(t)} 秒（目安 ${limit}秒）`;
      raf = requestAnimationFrame(tick);
      return;
    }
    const left = Math.max(0, limit - t);
    const ratio = left / limit;
    fill.style.width = (ratio * 100).toFixed(2) + '%';
    fill.dataset.stage = ratio > 0.5 ? 'g' : ratio > 0.25 ? 'y' : ratio > 0.1 ? 'o' : 'r';
    label.textContent = `残り ${Math.ceil(left)} 秒`;
    if (left <= 0) {
      submit('timeout');
      return;
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
}
function stopTimer() {
  cancelAnimationFrame(raf);
}

// ---------------- 模試の結果 ----------------
function fmtTime(sec) {
  const m = Math.floor(sec / 60), s = Math.round(sec % 60);
  return m ? `${m}分${s}秒` : `${s}秒`;
}
function finishMock() {
  const items = session.items;
  const score = items.filter((i) => i.ok).length;
  const totalSec = items.reduce((a, i) => a + i.time, 0);
  S.recordMock(score, items.length, totalSec);
  $('rScore').textContent = score;
  $('rTotal').textContent = ` / ${items.length}`;
  const to = items.filter((i) => i.timeout).length;
  $('rSub').textContent = `正答率 ${Math.round((score / items.length) * 100)}%　・　解答時間 ${fmtTime(totalSec)}${to ? `　・　時間切れ ${to}問` : ''}`;
  // 分野別
  const byCat = {};
  for (const it of items) {
    const b = (byCat[it.q.cat] ||= { name: it.q.catName, n: 0, c: 0 });
    b.n++;
    if (it.ok) b.c++;
  }
  $('rCats').innerHTML = Object.values(byCat)
    .sort((a, b) => a.c / a.n - b.c / b.n)
    .map((b) => barRow(b.name, b.c / b.n, `${b.c} / ${b.n}`))
    .join('');
  // 振り返り
  $('rList').innerHTML = items.map((it, k) => `<li class="${it.ok ? 'ok' : 'ng'}">
    <details>
      <summary><span class="mark">${it.ok ? '○' : '×'}</span><span class="rq">Q${k + 1}　${esc(it.q.catName)}</span>
        <span class="ra">あなた：${it.chosen < 0 ? '—' : LABELS[it.chosen]}　正解：${LABELS[it.q.answer]}　${it.time.toFixed(0)}秒${it.timeout ? '（時間切れ）' : ''}</span></summary>
      <div class="rbody">
        <div class="stem">${it.q.stem}</div>
        <ol class="choices static">${it.q.choices.map((c, i) => `<li><span class="choice ${i === it.q.answer ? 'correct' : i === it.chosen ? 'wrong' : ''}"><span class="lbl">${LABELS[i]}</span><span class="txt">${c}</span></span></li>`).join('')}</ol>
        <ul class="steps">${it.q.explain.map((e) => `<li>${e}</li>`).join('')}</ul>
      </div>
    </details></li>`).join('');
  show('result');
}

function barRow(name, acc, sub) {
  const pct = acc == null ? 0 : Math.round(acc * 100);
  return `<div class="bar-row ${accClass(acc)}">
    <span class="bar-name">${esc(name)}</span>
    <span class="bar-track"><i style="width:${pct}%"></i></span>
    <span class="bar-val">${acc == null ? '—' : pct + '%'}</span>
    <span class="bar-sub">${sub}</span>
  </div>`;
}

function mockListHtml() {
  const mocks = S.load().mocks.slice().reverse();
  return mocks.length
    ? mocks.slice(0, 10).map((m) => `<li><span>${new Date(m.ts).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span><b>${m.score} / ${m.total}</b><span class="muted">正答率 ${Math.round((m.score / m.total) * 100)}%・${fmtTime(m.sec)}</span></li>`).join('')
    : '<li class="muted">まだ模試を受けていません</li>';
}

// ---------------- 成績 ----------------
function renderStats() {
  $('sBars').innerHTML = statBars(false);
  $('sBarsMental').innerHTML = statBars(true);
  $('sBarsOther').innerHTML = statBars(false, OTHER_CATEGORIES);
  $('sMocks').innerHTML = mockListHtml();
  show('stats');
}
function statBars(mental, list = CATEGORIES) {
  const sum = S.summary(mental, list);
  const ws = Object.fromEntries(S.weights(mental, list).map((w) => [w.cat.id, w.w]));
  const maxW = Math.max(...Object.values(ws));
  return sum.map((s) => {
    const acc = s.recentAcc ?? s.acc;
    const weak = s.n && ws[s.cat.id] >= maxW - 1e-9 ? '　<em class="weak">最優先で出題中</em>' : '';
    const sub = s.n ? `${s.n}問・平均 ${Math.round(s.avgTime)}秒（目安 ${s.cat.time}秒）${weak}` : '未挑戦';
    return barRow(s.cat.name, acc, sub);
  }).join('');
}

// ---------------- イベント ----------------
$('homeBtn').onclick = goHome;
$('resultHomeBtn').onclick = goHome;
$('helpHomeBtn').onclick = goHome;
$('weakBtn').onclick = () => start('weak');
$('mentalWeakBtn').onclick = () => start('weak', null, true);
$('otherWeakBtn').onclick = () => start('weak', null, false, true);
$('mockBtn').onclick = () => start('mock');
$('againBtn').onclick = () => start('mock');
$('statsBtn').onclick = () => { stopTimer(); session = null; renderStats(); };
$('helpBtn').onclick = () => { stopTimer(); session = null; show('help'); };
$('submitBtn').onclick = () => submit('answer');
$('skipBtn').onclick = () => submit('skip');
$('nextBtn').onclick = nextQuestion;
$('quitBtn').onclick = goHome;
// ---------- 成績のリセット（枠ごと・すべて） ----------
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove('show'), 1800);
}
document.querySelectorAll('.reset-ctl').forEach((el) => {
  el.innerHTML = `<button type="button" class="btn ghost small reset-btn">🗑 ${el.dataset.label}</button>
    <span class="reset-ask" hidden>本当に消しますか？
      <button type="button" class="btn small danger-btn reset-yes">消す</button>
      <button type="button" class="btn small reset-no">やめる</button></span>`;
});
document.addEventListener('click', (e) => {
  const ctl = e.target.closest('.reset-ctl');
  if (!ctl) return;
  const ask = ctl.querySelector('.reset-ask'), btn = ctl.querySelector('.reset-btn');
  if (e.target.closest('.reset-btn')) { ask.hidden = false; btn.hidden = true; }
  else if (e.target.closest('.reset-no')) { ask.hidden = true; btn.hidden = false; }
  else if (e.target.closest('.reset-yes')) {
    S.reset(ctl.dataset.scope);
    ask.hidden = true; btn.hidden = false;
    if (document.body.dataset.screen === 'stats') renderStats(); else renderHome();
    toast(`${ctl.dataset.label.replace('をリセット', '')}をリセットしました`);
  }
});
function closeResetAsks() {
  document.querySelectorAll('.reset-ctl').forEach((c) => { c.querySelector('.reset-ask').hidden = true; c.querySelector('.reset-btn').hidden = false; });
}

function toggleMemo() {
  const m = $('memo');
  m.hidden = !m.hidden;
  $('memoBtn').classList.toggle('on', !m.hidden);
  if (!m.hidden && !memo) memo = new MemoPad($('memoCanvas'));
}
$('memoBtn').onclick = toggleMemo;
$('memoUndo').onclick = () => memo?.undo();
$('memoClear').onclick = () => memo?.clear();
document.querySelectorAll('[data-pen]').forEach((b) => {
  b.onclick = () => {
    if (memo) memo.mode = b.dataset.pen;
    document.querySelectorAll('[data-pen]').forEach((x) => x.classList.toggle('on', x === b));
  };
});

window.addEventListener('keydown', (e) => {
  if (document.body.dataset.screen !== 'quiz' || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === 'm') return session?.mental ? undefined : toggleMemo();
  if (!cur) return;
  if (!cur.answered) {
    let i = -1;
    if (/^[1-8]$/.test(k)) i = +k - 1;
    else if (/^[a-h]$/.test(k)) i = k.charCodeAt(0) - 97;
    if (i >= 0 && i < cur.q.choices.length) choose(i);
    else if (k === 'enter' && cur.chosen >= 0) { e.preventDefault(); submit('answer'); }
  } else if (k === 'enter' && session?.mode !== 'mock') {
    e.preventDefault();
    nextQuestion();
  }
});

// 背景タブでは時間を止めない（本番同様）。戻ってきたときにバーを更新するだけ
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && cur && !cur.answered) { stopTimer(); startTimer(); }
});

function setTab(tab) {
  document.querySelectorAll('.mode-tab').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
  $('practicePanel').hidden = tab !== 'practice';
  $('mentalPanel').hidden = tab !== 'mental';
  $('otherPanel').hidden = tab !== 'other';
  $('mockPanel').hidden = tab !== 'mock';
  lsSet(TAB_KEY, tab);
}
document.querySelectorAll('.mode-tab').forEach((b) => (b.onclick = () => setTab(b.dataset.tab)));
setTab(['mock', 'mental', 'other'].includes(lsGet(TAB_KEY)) ? lsGet(TAB_KEY) : 'practice');
// 制限時間の設定（練習・暗算で共通。2つのスイッチを同期する）
const toggles = [...document.querySelectorAll('.timer-toggle')];
toggles.forEach((t) => {
  t.checked = lsGet(TIMER_KEY) !== 'off';
  t.onchange = () => {
    toggles.forEach((x) => (x.checked = t.checked));
    lsSet(TIMER_KEY, t.checked ? 'on' : 'off');
  };
});

goHome();
window.__spi = { CATEGORIES, S, get cur() { return cur; }, get session() { return session; } }; // テスト・デバッグ用
