import { $, $$, esc, html, toast } from '../ui.js';
import { createBoard, colorOf, arrow } from '../lib/board.js';
import { parseLine, START_FEN } from '../lib/line.js';
import { lineBox } from '../lib/linebox.js';
import { LESSONS, CATS, lessonById } from '../lib/lessons.js';
import { THEME_NAMES } from './puzzles.js';
import { store } from '../lib/store.js';

export function learnList(app) {
  const done = store.get('lessonsDone', {});
  const lv = ['Core', 'Club', 'Advanced'];
  html(app, `<h1>Lessons</h1>
    <p class="muted">Short, interactive lessons. <b>Core</b> = must know before 1600, <b>Club</b> = 1600-1800, <b>Advanced</b> = 1800-2000. Each lesson ends with puzzles on the same pattern. Openings have <a href="#/openings">their own trainer</a>.</p>
    ${CATS.map(c => {
      const ls = LESSONS.filter(l => l.cat === c.id).sort((a, b) => lv.indexOf(a.level) - lv.indexOf(b.level));
      if (!ls.length) return '';
      const n = ls.filter(l => done[l.id]).length;
      return `<h2>${esc(c.title)} <span class="muted small">· ${esc(c.blurb)} · ${n}/${ls.length} done</span></h2><div class="grid">${ls.map(l => `
        <a class="card lcard ${done[l.id] ? 'done' : ''}" href="#/lesson/${l.id}"><span class="row"><span class="t">${esc(l.title)}</span><span class="spacer"></span>${done[l.id] ? '✅' : ''}<span class="pill">${esc(l.level)}</span></span><span class="muted small">${esc(l.summary)}</span></a>`).join('')}</div>`;
    }).join('')}`);
}

export function lesson(app, [id]) {
  const l = lessonById(id);
  if (!l) { html(app, `<p>Lesson not found. <a href="#/learn">Back to lessons</a></p>`); return; }
  const siblings = LESSONS.filter(x => x.cat === l.cat);
  const nextL = siblings[siblings.indexOf(l) + 1];
  let s = 0, box = null;
  const stepsDone = new Set();
  html(app, `<div class="row"><a href="#/learn">← Lessons</a><span class="muted">/ ${esc(CATS.find(c => c.id === l.cat)?.title || '')}</span></div>
    <h1 style="margin-top:.6rem">${esc(l.title)} <span class="pill">${esc(l.level)}</span></h1><p class="muted">${esc(l.summary)}</p>
    <div class="steps-nav" id="snav"></div>
    <div class="play" style="margin-top:1rem"><div id="bcol"><div id="lboard"></div></div><div class="side"><div class="card"><h3 id="stitle" style="margin-top:0"></h3><div class="lesson-text" id="stext"></div><div id="sline"></div></div>
    <div class="row"><button id="sprev">◀ Previous step</button><span class="spacer"></span><button class="primary" id="snext">Next step ▶</button></div></div></div>`);
  let quiz = null;
  const board = createBoard($('#lboard', app), { onMove: (mv, f) => quiz?.onMove(mv, f) });
  function nav() {
    $('#snav', app).innerHTML = l.steps.map((st, i) => `<button data-s="${i}" class="${i === s ? 'on' : ''} ${stepsDone.has(i) ? 'done' : ''}">${i + 1}. ${esc(st.title || (st.quiz ? 'Your turn' : 'Step'))}</button>`).join('') +
      `<button data-s="practice" class="${s === 'practice' ? 'on' : ''}">🧩 Practice</button>`;
    $$('#snav button', app).forEach(b => b.addEventListener('click', () => { s = b.dataset.s === 'practice' ? 'practice' : +b.dataset.s; step(); }));
  }
  function step() {
    box?.destroy?.(); box = null; quiz = null;
    nav();
    $('#sprev', app).disabled = s === 0;
    if (s === 'practice') return practice();
    const st = l.steps[s];
    stepsDone.add(s);
    $('#stitle', app).textContent = st.title || '';
    $('#stext', app).innerHTML = st.text || '';
    $('#sline', app).innerHTML = '';
    $('#bcol', app).style.display = st.fen ? '' : 'none';
    $('#snext', app).textContent = s === l.steps.length - 1 ? 'Practice ▶' : 'Next step ▶';
    if (!st.fen) return;
    const fen = st.fen === 'start' ? START_FEN : st.fen;
    const orientation = st.orientation || colorOf(fen);
    if (st.quiz) {
      const { moves } = parseLine(fen, st.quiz);
      quiz = makeQuiz(board, $('#sline', app), fen, moves, orientation, st.arrows);
    } else if (st.moves) {
      const { moves, intro } = parseLine(fen, st.moves);
      box = lineBox($('#sline', app), board, { fen, moves, intro, arrows: st.arrows || [], orientation });
    } else {
      board.set({ fen, orientation, shapes: (st.arrows || []).map(a => ({ orig: a[0], dest: a[1], brush: a[2] || 'green' })) });
    }
  }
  function practice() {
    store.update('lessonsDone', {}, d => { d[l.id] = Date.now(); return d; });
    $('#bcol', app).style.display = 'none';
    $('#stitle', app).textContent = 'Practice';
    const th = (l.puzzleThemes || []).filter(t => THEME_NAMES[t]);
    $('#stext', app).innerHTML = `<p>✅ Lesson complete. Now lock the pattern in with real puzzles from games:</p>
      <div class="row">${th.map(t => `<a class="btn primary" href="#/puzzles?theme=${t}">🧩 ${esc(THEME_NAMES[t])} puzzles</a>`).join('') || '<a class="btn primary" href="#/puzzles">🧩 Mixed puzzles</a>'}</div>
      ${nextL ? `<p style="margin-top:1.2rem">Next lesson: <a href="#/lesson/${nextL.id}">${esc(nextL.title)} →</a></p>` : ''}`;
    $('#sline', app).innerHTML = '';
    $('#snext', app).textContent = nextL ? 'Next lesson ▶' : 'All lessons';
  }
  $('#sprev', app).addEventListener('click', () => { s = s === 'practice' ? l.steps.length - 1 : Math.max(0, s - 1); step(); });
  $('#snext', app).addEventListener('click', () => {
    if (s === 'practice') { location.hash = nextL ? `#/lesson/${nextL.id}` : '#/learn'; return; }
    s = s + 1 >= l.steps.length ? 'practice' : s + 1; step();
  });
  step();
  return () => box?.destroy?.();
}

// Interactive "your turn": user plays the side-to-move moves, replies auto-played.
export function makeQuiz(board, el, fen, moves, orientation, arrows) {
  let i = 0, wrong = 0;
  const me = colorOf(fen);
  el.innerHTML = `<div class="feedback info" id="qfb">Your move: find the best move for ${me === 'white' ? 'White' : 'Black'}.</div><div class="row" style="margin-top:.6rem"><button id="qhint">💡 Hint</button><button id="qshow">Show answer</button><button id="qreset">↺ Reset</button></div>`;
  const fbk = (t, c) => { const f = el.querySelector('#qfb'); f.className = 'feedback ' + c; f.innerHTML = t; };
  const pos = () => (i ? moves[i - 1].fen : fen);
  const set = (extra = {}) => board.set({ fen: pos(), orientation, interactive: i < moves.length ? me : false, lastMove: i ? [moves[i - 1].from, moves[i - 1].to] : undefined, ...extra });
  set();
  el.querySelector('#qreset').onclick = () => { i = 0; set(); fbk('Your move.', 'info'); };
  el.querySelector('#qhint').onclick = () => { if (i < moves.length) board.shapes([{ orig: moves[i].from, brush: 'green' }]); };
  el.querySelector('#qshow').onclick = () => { if (i < moves.length) { board.shapes([arrow(moves[i].from + moves[i].to)]); fbk(`The move is <b>${esc(moves[i].san)}</b>. ${esc(moves[i].comment || '')}`, 'info'); } };
  return {
    onMove(mv, f) {
      const want = moves[i];
      if (!want) return;
      if (mv.san === want.san || (mv.from === want.from && mv.to === want.to)) {
        i++;
        board.set({ fen: f, lastMove: [mv.from, mv.to], interactive: false });
        if (want.comment) fbk('✓ ' + esc(want.comment), 'ok'); else fbk('✓ Correct!', 'ok');
        if (i < moves.length) setTimeout(() => { i++; set(); }, 550);
        if (i >= moves.length || i + 1 >= moves.length) setTimeout(() => { if (i >= moves.length) fbk(`✓ Solved! ${esc(moves[moves.length - 1].comment || '')}`, 'ok'); }, 600);
      } else {
        wrong++;
        board.set({ fen: f, lastMove: [mv.from, mv.to], interactive: false });
        fbk(`✗ ${esc(mv.san)} is not it. ${wrong >= 2 ? 'Try the hint.' : 'Look for checks, captures and threats.'}`, 'bad');
        setTimeout(set, 800);
      }
    },
  };
}
