// Lessons: list by category and level, and the step-by-step lesson viewer.
import { $, $$, esc, html, icon, empty, plural } from '../ui.js';
import { createBoard, colorOf, arrow } from '../lib/board.js';
import { parseLine, START_FEN } from '../lib/line.js';
import { lineBox } from '../lib/linebox.js';
import { LESSONS, CATS, lessonById } from '../lib/lessons.js';
import { miniBoard } from '../lib/optree.js';
import { THEME_NAMES } from './puzzles.js';
import { store } from '../lib/store.js';
import { logActivity } from '../lib/activity.js';

const LV = ['Core', 'Club', 'Advanced'];
const LV_TIP = { Core: 'Up to 1600', Club: '1600 to 1800', Advanced: '1800 to 2000' };

const coverFen = l => { const f = l.cover || l.steps.find(s => s.fen)?.fen; return f === 'start' ? START_FEN : f; };
const coverSide = l => (l.steps.find(s => s.fen)?.orientation || ((coverFen(l) || '').split(' ')[1] === 'b' ? 'black' : 'white'));
const CALLOUT = { rule: ['Rule', 'book'], tip: ['Tip', 'bulb'], mistake: ['Common mistake', 'info'] };
const callout = c => c ? `<div class="callout ${c.kind}">${icon(CALLOUT[c.kind]?.[1] || 'info', 'sm')}<div><b>${CALLOUT[c.kind]?.[0] || 'Note'}</b><span>${esc(c.text)}</span></div></div>` : '';
const shapesOf = st => [...(st.arrows || []).map(a => ({ orig: a[0], dest: a[1], brush: a[2] || 'green' })), ...(st.marks || []).map(m => ({ orig: m, brush: 'yellow' }))];

export function learnList(app) {
  const done = store.get('lessonsDone', {});
  const total = LESSONS.length, n = LESSONS.filter(l => done[l.id]).length;
  html(app, `<div class="ph"><div><h1>Lessons</h1><p class="sub">Short lessons you play on the board. Core is what you need up to 1600, Club up to 1800, Advanced up to 2000. Every lesson ends with puzzles on the same pattern.</p></div>
    <div class="actions"><div class="stack sm" style="min-width:200px"><div class="row between xs muted"><span>Lessons done</span><span>${n}/${total}</span></div><div class="progress good"><div style="width:${(n / total) * 100}%"></div></div></div></div></div>
    ${CATS.map(c => {
      const ls = LESSONS.filter(l => l.cat === c.id).sort((a, b) => LV.indexOf(a.level) - LV.indexOf(b.level));
      if (!ls.length) return '';
      const k = ls.filter(l => done[l.id]).length;
      return `<div class="sec-title"><h2>${esc(c.title)}</h2><span class="muted">${esc(c.blurb)} · ${k}/${ls.length} done</span></div>
        <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(250px,1fr))">${ls.map(l => `
        <a class="card lcard ${done[l.id] ? 'done' : ''}" href="#/lesson/${l.id}">${coverFen(l) ? `<div class="lcover">${miniBoard(coverFen(l), coverSide(l))}</div>` : ''}<span class="t">${esc(l.title)}</span><span class="d">${esc(l.summary)}</span>
          <span class="meta"><span class="tag" title="${LV_TIP[l.level] || ''}">${esc(l.level)}</span><span class="xs muted">${plural(l.steps.length, 'step')}</span>${done[l.id] ? `<span class="tag good" style="margin-left:auto">${icon('check', 'sm')}Done</span>` : ''}</span></a>`).join('')}</div>`;
    }).join('')}`);
}

export function lesson(app, [id]) {
  const l = lessonById(id);
  if (!l) { html(app, `<div class="card">${empty('lessons', 'Lesson not found', '', '<a class="btn" href="#/learn">All lessons</a>')}</div>`); return; }
  const siblings = LESSONS.filter(x => x.cat === l.cat);
  const nextL = siblings[siblings.indexOf(l) + 1];
  let s = 0, box = null, quiz = null;
  const stepsDone = new Set();
  html(app, `<a class="crumb" href="#/learn">${icon('chevLeft', 'sm')}Lessons · ${esc(CATS.find(c => c.id === l.cat)?.title || '')}</a>
    <div class="ph"><div><h1>${esc(l.title)}</h1><p class="sub">${esc(l.summary)}</p></div><div class="actions"><span class="tag">${esc(l.level)} · ${LV_TIP[l.level] || ''}</span></div></div>
    <div class="play"><div class="bcol" id="bcol"><div id="lboard"></div></div>
      <div class="side"><div class="card" style="padding:var(--s3)"><div class="row between nw"><span class="label" id="scount"></span><div class="steps" id="snav"></div></div></div>
        <div class="card panel-fill"><h3 id="stitle"></h3><div class="prose scroll" id="stext" style="margin-top:var(--s2)"></div><div id="sline" style="margin-top:auto;padding-top:var(--s3)"></div></div>
        <div class="row"><button class="btn" id="sprev">${icon('chevLeft', 'sm')}Back</button><span class="grow"></span><button class="btn pri" id="snext"></button></div></div></div>`);
  const board = createBoard($('#lboard', app), { onMove: (mv, f) => quiz?.onMove(mv, f) });
  const N = l.steps.length;
  function nav() {
    $('#snav', app).innerHTML = l.steps.map((st, i) => `<button data-s="${i}" title="${esc(st.title || (st.quiz ? 'Your turn' : 'Step ' + (i + 1)))}" class="${i === s ? 'on' : ''} ${stepsDone.has(i) ? 'done' : ''}"></button>`).join('') + `<button data-s="practice" title="Practice" class="${s === 'practice' ? 'on' : ''}"></button>`;
    $('#scount', app).textContent = s === 'practice' ? 'Practice' : `Step ${s + 1} of ${N}`;
    $$('#snav button', app).forEach(b => b.addEventListener('click', () => { s = b.dataset.s === 'practice' ? 'practice' : +b.dataset.s; step(); }));
  }
  function step() {
    box?.destroy?.(); box = null; quiz = null;
    nav();
    $('#sprev', app).disabled = s === 0;
    if (s === 'practice') return practice();
    const st = l.steps[s];
    stepsDone.add(s);
    $('#stitle', app).textContent = st.title || (st.quiz ? 'Your turn' : '');
    $('#stext', app).innerHTML = (st.text || '') + callout(st.callout) + (s === N - 1 && l.keyPoints?.length ? remember(l) : '');
    $('#sline', app).innerHTML = '';
    $('#snext', app).innerHTML = `${s === N - 1 ? 'Practice' : 'Next step'}${icon('chevRight', 'sm')}`;
    if (!st.fen) { board.set({ fen: coverFen(l) || START_FEN, orientation: coverSide(l) }); $('#bcol', app).style.opacity = '.35'; return; }
    $('#bcol', app).style.opacity = '';
    const fen = st.fen === 'start' ? START_FEN : st.fen;
    const orientation = st.orientation || colorOf(fen);
    if (st.quiz) quiz = makeQuiz(board, $('#sline', app), fen, parseLine(fen, st.quiz).moves, orientation);
    else if (st.moves) { const { moves, intro } = parseLine(fen, st.moves); box = lineBox($('#sline', app), board, { fen, moves, intro, arrows: st.arrows || [], marks: st.marks || [], orientation }); }
    else board.set({ fen, orientation, shapes: shapesOf(st) });
  }
  function remember(l) { return `<div class="remember"><div class="k">${icon('check', 'sm')}Remember</div><ul>${l.keyPoints.map(k => `<li>${esc(k)}</li>`).join('')}</ul></div>`; }
  function practice() {
    if (!store.get('lessonsDone', {})[l.id]) logActivity('ls');
    store.update('lessonsDone', {}, d => { d[l.id] = Date.now(); return d; });
    $('#bcol', app).style.opacity = '.35';
    $('#stitle', app).textContent = 'Lesson done. Now practise it';
    const th = (l.puzzleThemes || []).filter(t => THEME_NAMES[t]);
    $('#stext', app).innerHTML = `${l.keyPoints?.length ? remember(l) : ''}<p>Lock the pattern in with real puzzles from games. Ten in a row is a good start.</p>
      <div class="row" style="margin-top:var(--s3)">${th.map(t => `<a class="btn" href="#/puzzles?theme=${t}">${icon('puzzles', 'sm')}${esc(THEME_NAMES[t])} puzzles</a>`).join('') || `<a class="btn" href="#/puzzles">${icon('puzzles', 'sm')}Mixed puzzles</a>`}</div>
      ${nextL ? `<p style="margin-top:var(--s4)">Next lesson: <a href="#/lesson/${nextL.id}">${esc(nextL.title)}</a></p>` : ''}`;
    $('#sline', app).innerHTML = '';
    $('#snext', app).innerHTML = `${nextL ? 'Next lesson' : 'All lessons'}${icon('chevRight', 'sm')}`;
  }
  $('#sprev', app).addEventListener('click', () => { s = s === 'practice' ? N - 1 : Math.max(0, s - 1); step(); });
  $('#snext', app).addEventListener('click', () => {
    if (s === 'practice') { location.hash = nextL ? `#/lesson/${nextL.id}` : '#/learn'; return; }
    s = s + 1 >= N ? 'practice' : s + 1; step();
  });
  step();
  return () => box?.destroy?.();
}

// "Your turn": you play the side-to-move moves, replies are played for you.
export function makeQuiz(board, el, fen, moves, orientation) {
  let i = 0, wrong = 0;
  const me = colorOf(fen);
  const fbHtml = (t, c = '') => `<div class="fb ${c} fade-in">${c === 'ok' ? icon('check', 'sm') : c === 'bad' ? icon('x', 'sm') : icon('target', 'sm')}<span>${t}</span></div>`;
  el.innerHTML = `<div id="qfb" style="min-height:44px">${fbHtml(`Your move: find the best move for ${me === 'white' ? 'White' : 'Black'}.`)}</div><div class="row" style="margin-top:var(--s3)"><button class="btn" id="qhint">${icon('bulb', 'sm')}Hint</button><button class="btn" id="qshow">Show answer</button><button class="btn ghost" id="qreset">${icon('retry', 'sm')}Reset</button></div>`;
  const fbk = (t, c) => { el.querySelector('#qfb').innerHTML = fbHtml(t, c); };
  const pos = () => (i ? moves[i - 1].fen : fen);
  const set = (extra = {}) => board.set({ fen: pos(), orientation, interactive: i < moves.length ? me : false, lastMove: i ? [moves[i - 1].from, moves[i - 1].to] : undefined, ...extra });
  set();
  el.querySelector('#qreset').onclick = () => { i = 0; wrong = 0; set(); fbk('Your move.'); };
  el.querySelector('#qhint').onclick = () => { if (i < moves.length) board.shapes([{ orig: moves[i].from, brush: 'green' }]); };
  el.querySelector('#qshow').onclick = () => { if (i < moves.length) { board.shapes([arrow(moves[i].from + moves[i].to)]); fbk(`The move is <b>${esc(moves[i].san)}</b>. ${esc(moves[i].comment || '')}`); } };
  return {
    onMove(mv, f) {
      const want = moves[i];
      if (!want) return;
      if (mv.san === want.san || (mv.from === want.from && mv.to === want.to)) {
        i++;
        board.set({ fen: f, lastMove: [mv.from, mv.to], interactive: false });
        if (i >= moves.length) return fbk(`<b>Solved.</b> ${esc(want.comment || '')}`, 'ok');
        fbk(want.comment ? esc(want.comment) : 'Correct.', 'ok');
        setTimeout(() => { if (!el.isConnected) return; i++; set(); if (i >= moves.length) fbk(`<b>Solved.</b> ${esc(moves[i - 1].comment || want.comment || '')}`, 'ok'); }, 550);
      } else {
        wrong++;
        board.set({ fen: f, lastMove: [mv.from, mv.to], interactive: false });
        fbk(`${esc(mv.san)} is not it. ${wrong >= 2 ? 'Try the hint.' : 'Look for checks, captures and threats.'}`, 'bad');
        setTimeout(() => { if (el.isConnected) set(); }, 800);
      }
    },
  };
}
