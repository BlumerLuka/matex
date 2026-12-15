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
import './learn.css';
import { lessonTabs } from './coach.js';

const LV = ['Core', 'Club', 'Advanced'];
const LV_TIP = { Core: 'Up to 1600', Club: '1600 to 1800', Advanced: '1800 to 2000' };

const coverFen = l => { const f = l.cover || l.steps.find(s => s.fen)?.fen; return f === 'start' ? START_FEN : f; };
const coverSide = l => (l.steps.find(s => s.fen)?.orientation || ((coverFen(l) || '').split(' ')[1] === 'b' ? 'black' : 'white'));
const CALLOUT = { rule: ['Rule', 'book'], tip: ['Tip', 'bulb'], mistake: ['Common mistake', 'info'] };
const callout = c => c ? `<div class="callout ${c.kind}">${icon(CALLOUT[c.kind]?.[1] || 'info', 'sm')}<div><b>${CALLOUT[c.kind]?.[0] || 'Note'}</b><span>${esc(c.text)}</span></div></div>` : '';
const shapesOf = st => [...(st.arrows || []).map(a => ({ orig: a[0], dest: a[1], brush: a[2] || 'green' })), ...(st.marks || []).map(m => ({ orig: m, brush: 'yellow' }))];
const isEx = st => !!(st.quiz || st.choice);
const lastOf = st => (st.last ? [st.last.slice(0, 2), st.last.slice(2, 4)] : undefined);

export function learnList(app) {
  const done = store.get('lessonsDone', {});
  const scores = store.get('lessonScores', {});
  const total = LESSONS.length, n = LESSONS.filter(l => done[l.id]).length;
  html(app, `${lessonTabs('learn')}<div class="ph"><div><h1>Lessons</h1><p class="sub">Short lessons you play on the board. Each one explains an idea, shows it, then gives you positions to solve yourself. Core is what you need up to 1600, Club up to 1800, Advanced up to 2000.</p></div>
    <div class="actions"><div class="stack sm" style="min-width:200px"><div class="row between xs muted"><span>Lessons done</span><span>${n}/${total}</span></div><div class="progress good"><div style="width:${(n / total) * 100}%"></div></div></div></div></div>
    ${CATS.map(c => {
      const ls = LESSONS.filter(l => l.cat === c.id).sort((a, b) => LV.indexOf(a.level) - LV.indexOf(b.level));
      if (!ls.length) return '';
      const k = ls.filter(l => done[l.id]).length;
      return `<div class="sec-title"><h2>${esc(c.title)}</h2><span class="muted">${esc(c.blurb)} · ${k}/${ls.length} done</span></div>
        <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(250px,1fr))">${ls.map(l => {
          const ex = l.steps.filter(isEx).length, sc = scores[l.id];
          return `
        <a class="card lcard ${done[l.id] ? 'done' : ''}" href="#/lesson/${l.id}">${coverFen(l) ? `<div class="lcover">${miniBoard(coverFen(l), coverSide(l))}</div>` : ''}<span class="t">${esc(l.title)}</span><span class="d">${esc(l.summary)}</span>
          <span class="meta"><span class="tag" title="${LV_TIP[l.level] || ''}">${esc(l.level)}</span><span class="xs muted">${plural(l.steps.length, 'step')}${ex ? ` · ${plural(ex, 'exercise')}` : ''}</span>${done[l.id] ? `<span class="tag good" style="margin-left:auto" title="${sc ? `Best: ${sc.s} of ${sc.n} exercises right first time` : ''}">${icon('check', 'sm')}${sc ? `${sc.s}/${sc.n}` : 'Done'}</span>` : ''}</span></a>`;
        }).join('')}</div>`;
    }).join('')}`);
}

export function lesson(app, [id]) {
  const l = lessonById(id);
  if (!l) { html(app, `<div class="card">${empty('lessons', 'Lesson not found', '', '<a class="btn" href="#/learn">All lessons</a>')}</div>`); return; }
  const siblings = LESSONS.filter(x => x.cat === l.cat);
  const nextL = siblings[siblings.indexOf(l) + 1];
  let s = 0, box = null, quiz = null;
  const stepsDone = new Set();
  // Exercise results per step index: 'first' (right first time), 'solved' (after a miss or hint), 'shown' (answer shown).
  const results = {};
  const exIdx = l.steps.map((st, i) => (isEx(st) ? i : -1)).filter(i => i >= 0);
  html(app, `<a class="crumb" href="#/learn">${icon('chevLeft', 'sm')}Lessons · ${esc(CATS.find(c => c.id === l.cat)?.title || '')}</a>
    <div class="ph"><div><h1>${esc(l.title)}</h1><p class="sub">${esc(l.summary)}</p></div><div class="actions"><span class="tag">${esc(l.level)} · ${LV_TIP[l.level] || ''}</span></div></div>
    <div class="play"><div class="bcol" id="bcol"><div id="lboard"></div></div>
      <div class="side"><div class="card" style="padding:var(--s3)"><div class="row between nw"><span class="label" id="scount"></span><div class="steps" id="snav"></div></div></div>
        <div class="card panel-fill"><h3 id="stitle"></h3><div class="prose scroll" id="stext" style="margin-top:var(--s2)"></div><div id="sline" style="margin-top:auto;padding-top:var(--s3)"></div></div>
        <div class="row"><button class="btn" id="sprev">${icon('chevLeft', 'sm')}Back</button><span class="grow"></span><button class="btn pri" id="snext"></button></div></div></div>`);
  const board = createBoard($('#lboard', app), { onMove: (mv, f) => quiz?.onMove(mv, f) });
  const N = l.steps.length;
  const dotClass = i => (results[i] === 'first' ? 'lq-ok' : results[i] ? 'lq-meh' : '');
  function nav() {
    $('#snav', app).innerHTML = l.steps.map((st, i) => `<button data-s="${i}" title="${esc(st.title || (isEx(st) ? 'Your turn' : 'Step ' + (i + 1)))}" class="${i === s ? 'on' : ''} ${stepsDone.has(i) ? 'done' : ''} ${dotClass(i)} ${isEx(st) ? 'lq-ex' : ''}"></button>`).join('') + `<button data-s="practice" title="Summary and practice" class="${s === 'practice' ? 'on' : ''}"></button>`;
    const ex = s !== 'practice' && isEx(l.steps[s]) ? ` · Exercise ${exIdx.indexOf(s) + 1} of ${exIdx.length}` : '';
    $('#scount', app).textContent = s === 'practice' ? 'Summary' : `Step ${s + 1} of ${N}${ex}`;
    $$('#snav button', app).forEach(b => b.addEventListener('click', () => { s = b.dataset.s === 'practice' ? 'practice' : +b.dataset.s; step(); }));
  }
  function nextBtn() {
    const st = s === 'practice' ? null : l.steps[s];
    const pending = st && isEx(st) && !results[s];
    const label = s === 'practice' ? (nextL ? 'Next lesson' : 'All lessons') : pending ? 'Skip' : s === N - 1 ? 'Finish' : 'Next step';
    const b = $('#snext', app);
    b.innerHTML = `${label}${icon('chevRight', 'sm')}`;
    b.classList.toggle('pri', !pending);
    b.classList.toggle('lq-go', !!st && isEx(st) && !!results[s]);
  }
  function record(i, r) {
    if (!results[i]) results[i] = r;
    nav(); nextBtn();
  }
  function step() {
    box?.destroy?.(); box = null; quiz = null;
    nav();
    $('#sprev', app).disabled = s === 0;
    if (s === 'practice') return practice();
    const st = l.steps[s];
    stepsDone.add(s);
    nextBtn();
    $('#stitle', app).textContent = st.title || (isEx(st) ? 'Your turn' : '');
    $('#stext', app).innerHTML = (st.text || '') + callout(st.callout) + (s === N - 1 && !isEx(st) && l.keyPoints?.length ? remember(l) : '');
    $('#sline', app).innerHTML = '';
    if (!st.fen) { board.set({ fen: coverFen(l) || START_FEN, orientation: coverSide(l) }); $('#bcol', app).style.opacity = st.choice ? '.6' : '.35'; }
    else $('#bcol', app).style.opacity = '';
    const fen = st.fen === 'start' ? START_FEN : st.fen;
    const orientation = st.orientation || (fen ? colorOf(fen) : undefined);
    const i = s;
    if (st.choice) {
      if (st.fen) board.set({ fen, orientation, lastMove: lastOf(st), shapes: shapesOf(st) });
      makeChoice($('#sline', app), st.choice, r => record(i, r));
      return;
    }
    if (!st.fen) return;
    if (st.quiz) quiz = makeQuiz(board, $('#sline', app), fen, parseLine(fen, st.quiz).moves, orientation, { hint: st.hint, last: lastOf(st), onResult: r => record(i, r) });
    else if (st.moves) { const { moves, intro } = parseLine(fen, st.moves); box = lineBox($('#sline', app), board, { fen, moves, intro, arrows: st.arrows || [], marks: st.marks || [], orientation }); }
    else board.set({ fen, orientation, lastMove: lastOf(st), shapes: shapesOf(st) });
  }
  function remember(l) { return `<div class="remember"><div class="k">${icon('check', 'sm')}Remember</div><ul>${l.keyPoints.map(k => `<li>${esc(k)}</li>`).join('')}</ul></div>`; }
  function practice() {
    if (!store.get('lessonsDone', {})[l.id]) logActivity('ls');
    store.update('lessonsDone', {}, d => { d[l.id] = Date.now(); return d; });
    const first = exIdx.filter(i => results[i] === 'first').length;
    const tried = exIdx.filter(i => results[i]).length;
    if (exIdx.length && tried === exIdx.length) store.update('lessonScores', {}, d => { if (!d[l.id] || d[l.id].s <= first) d[l.id] = { s: first, n: exIdx.length }; return d; });
    $('#bcol', app).style.opacity = '.35';
    $('#stitle', app).textContent = 'Lesson done. Now make it stick';
    const missed = exIdx.filter(i => results[i] !== 'first');
    const score = exIdx.length ? `<div class="lq-score"><div class="lq-big">${first}<span>/${exIdx.length}</span></div><div><b>${first === exIdx.length ? 'All exercises right first time.' : tried < exIdx.length ? 'You skipped some exercises. They are where the learning happens.' : first >= exIdx.length / 2 ? 'Good. Have another go at the ones you missed.' : 'Worth another look before you move on.'}</b>
      <span class="muted">Right first time, without the hint or the answer.</span>
      ${missed.length ? `<div class="row wrap" style="margin-top:var(--s2)">${missed.map(i => `<button class="btn sm" data-retry="${i}">${icon('retry', 'sm')}${results[i] ? 'Retry' : 'Try'} exercise ${exIdx.indexOf(i) + 1}</button>`).join('')}</div>` : ''}</div></div>` : '';
    const th = (l.puzzleThemes || []).filter(t => THEME_NAMES[t]);
    const links = l.practice?.length
      ? l.practice.map(p => `<a class="btn pri" href="${esc(p.href)}">${icon(p.icon || 'play', 'sm')}${esc(p.label)}</a>`).join('')
      : th.map((t, k) => `<a class="btn ${k ? '' : 'pri'}" href="#/puzzles?theme=${t}">${icon('puzzles', 'sm')}${esc(THEME_NAMES[t])} puzzles</a>`).join('') || `<a class="btn pri" href="#/puzzles">${icon('puzzles', 'sm')}Mixed puzzles</a>`;
    $('#stext', app).innerHTML = `${score}${l.keyPoints?.length ? remember(l) : ''}
      <p style="margin-top:var(--s3)">${esc(l.practiceText || 'A lesson shows you the idea once. Real puzzles from games make you spot it on your own. Do ten in a row now, and a few more tomorrow.')}</p>
      <div class="row wrap" style="margin-top:var(--s3)">${links}</div>
      ${nextL ? `<p style="margin-top:var(--s4)">Next lesson: <a href="#/lesson/${nextL.id}">${esc(nextL.title)}</a></p>` : ''}`;
    $$('[data-retry]', app).forEach(b => b.addEventListener('click', () => { const i = +b.dataset.retry; delete results[i]; s = i; step(); }));
    $('#sline', app).innerHTML = '';
    nextBtn();
  }
  $('#sprev', app).addEventListener('click', () => { s = s === 'practice' ? N - 1 : Math.max(0, s - 1); step(); });
  $('#snext', app).addEventListener('click', () => {
    if (s === 'practice') { location.hash = nextL ? `#/lesson/${nextL.id}` : '#/learn'; return; }
    s = s + 1 >= N ? 'practice' : s + 1; step();
  });
  step();
  return () => box?.destroy?.();
}

// Multiple choice: { q, options: [...], answer: index, explain, why?: [feedback per option] }
function makeChoice(el, c, onResult) {
  let wrong = 0, over = false;
  el.innerHTML = `${c.q ? `<p class="lq-q">${c.q}</p>` : ''}<div class="lq-opts">${c.options.map((o, k) => `<button class="lq-opt" data-k="${k}"><span class="lq-letter">${'ABCDEF'[k]}</span><span>${o}</span></button>`).join('')}</div><div class="lq-fb" style="margin-top:var(--s3)"></div>`;
  const fb = (t, cls) => { el.querySelector('.lq-fb').innerHTML = `<div class="fb ${cls} fade-in">${icon(cls === 'ok' ? 'check' : 'x', 'sm')}<span>${t}</span></div>`; };
  el.querySelectorAll('.lq-opt').forEach(b => b.addEventListener('click', () => {
    if (over) return;
    const k = +b.dataset.k;
    if (k === c.answer) {
      over = true; b.classList.add('ok');
      el.querySelectorAll('.lq-opt').forEach(x => { x.disabled = true; });
      fb(`<b>${wrong ? 'Yes, that one.' : 'Right.'}</b> ${c.explain || ''}`, 'ok');
      onResult(wrong ? 'solved' : 'first');
    } else {
      wrong++; b.classList.add('bad'); b.disabled = true;
      fb(`${c.why?.[k] || 'Not quite.'} Try again.`, 'bad');
    }
  }));
}

// "Your turn": you play the side-to-move moves, replies are played for you.
// opts.hint: a text hint shown on the first Hint click (the second click marks the piece to move).
export function makeQuiz(board, el, fen, moves, orientation, opts = {}) {
  let i = 0, wrong = 0, hints = 0, shown = false, reported = false;
  const me = colorOf(fen);
  const report = r => { if (!reported) { reported = true; opts.onResult?.(r); } };
  const fbHtml = (t, c = '') => `<div class="fb ${c} fade-in">${c === 'ok' ? icon('check', 'sm') : c === 'bad' ? icon('x', 'sm') : icon('target', 'sm')}<span>${t}</span></div>`;
  const prompt = `Your move: find the best move for ${me === 'white' ? 'White' : 'Black'}.`;
  el.innerHTML = `<div id="qfb" style="min-height:44px">${fbHtml(prompt)}</div><div class="row wrap" style="margin-top:var(--s3)"><button class="btn" id="qhint">${icon('bulb', 'sm')}Hint</button><button class="btn" id="qshow">${icon('eye', 'sm')}Show answer</button><button class="btn ghost" id="qreset">${icon('retry', 'sm')}Start again</button></div>`;
  const fbk = (t, c) => { el.querySelector('#qfb').innerHTML = fbHtml(t, c); };
  const pos = () => (i ? moves[i - 1].fen : fen);
  const set = (extra = {}) => board.set({ fen: pos(), orientation, interactive: i < moves.length ? me : false, lastMove: i ? [moves[i - 1].from, moves[i - 1].to] : opts.last, ...extra });
  set();
  el.querySelector('#qreset').onclick = () => { i = 0; set(); fbk(reported ? 'Play it again from the start.' : prompt); };
  el.querySelector('#qhint').onclick = () => {
    if (i >= moves.length) return;
    hints++;
    if (opts.hint && hints === 1 && i === 0) { fbk(`Hint: ${opts.hint}`); return; }
    board.shapes([{ orig: moves[i].from, brush: 'green' }]);
    fbk('Hint: the marked piece makes the move.');
  };
  el.querySelector('#qshow').onclick = () => { if (i < moves.length) { shown = true; board.shapes([arrow(moves[i].from + moves[i].to)]); fbk(`The move is <b>${esc(moves[i].san)}</b>. ${esc(moves[i].comment || '')} Now play it on the board.`); } };
  const finish = c => { report(shown ? 'shown' : wrong || hints ? 'solved' : 'first'); fbk(`<b>${wrong || hints || shown ? 'Solved.' : 'Solved first time.'}</b> ${esc(c || '')}`, 'ok'); };
  return {
    onMove(mv, f) {
      const want = moves[i];
      if (!want) return;
      if (mv.san === want.san || (mv.from === want.from && mv.to === want.to)) {
        i++;
        board.set({ fen: f, lastMove: [mv.from, mv.to], interactive: false });
        if (i >= moves.length) return finish(want.comment);
        fbk(want.comment ? esc(want.comment) : 'Correct. Keep going.', 'ok');
        setTimeout(() => {
          if (!el.isConnected) return; i++; set();
          if (i >= moves.length) finish(moves[i - 1].comment || want.comment);
          else if (moves[i - 1].comment) fbk(`${esc(want.comment || '')} ${esc(moves[i - 1].san)}: ${esc(moves[i - 1].comment)} Your move.`, 'ok');
        }, 550);
      } else {
        wrong++;
        board.set({ fen: f, lastMove: [mv.from, mv.to], interactive: false });
        fbk(`${esc(mv.san)} is not it. ${wrong >= 2 ? 'Try the hint.' : 'Look at checks, captures and threats first.'}`, 'bad');
        setTimeout(() => { if (el.isConnected) set(); }, 800);
      }
    },
  };
}
