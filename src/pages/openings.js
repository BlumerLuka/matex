import { Chess } from 'chess.js';
import { $, $$, esc, html, toast } from '../ui.js';
import { createBoard, arrow, sanLine, pvToSan } from '../lib/board.js';
import { parseLine, START_FEN } from '../lib/line.js';
import { lineBox } from '../lib/linebox.js';
import { OPENINGS, openingById } from '../lib/lessons.js';
import { openingsData } from '../lib/openings-db.js';
import { engine, fmtScore } from '../lib/engine.js';
import { store } from '../lib/store.js';
import { schedule } from '../lib/srs.js';

const REC = { white: ['italian', 'london'], e4: ['caro-kann'], d4: ['qgd', 'slav'] };
const custom = () => store.get('customOpenings', []);
const allOpenings = () => [...OPENINGS, ...custom()];
const findOpening = id => openingById(id) || custom().find(o => o.id === id);

export function openingList(app) {
  const groups = [
    { t: 'Openings for White', f: o => o.side === 'white' },
    { t: 'Black against 1.e4', f: o => o.side === 'black' && /e4/.test(o.vs || '') },
    { t: 'Black against 1.d4 (and the London)', f: o => o.side === 'black' && !/e4/.test(o.vs || '') },
  ];
  const srs = store.get('opSrs', {});
  const progress = o => { const s = srs[o.id] || {}; const n = (o.lines || []).length; const known = Object.values(s).filter(x => x.box >= 2).length; return n ? `${known}/${n} lines learned` : ''; };
  const isRec = o => Object.values(REC).flat().some(k => o.id.includes(k));
  html(app, `<h1>Openings</h1>
    <p class="muted" style="max-width:820px">Pick <b>one opening for White, one answer to 1.e4 and one to 1.d4</b>, and stick with them. Below 2000 you don't need many lines: learn the ideas and the moves people really play online, then drill them until they're automatic. Green = a good first choice if you have no repertoire yet.</p>
    ${groups.map(g => { const os = allOpenings().filter(g.f); return os.length ? `<div class="op-group"><h2>${g.t}</h2><div class="grid">${os.map(o => `
      <a class="card lcard ${isRec(o) ? 'rec' : ''}" href="#/opening/${encodeURIComponent(o.id)}"><span class="row"><span class="t">${esc(o.name)}</span><span class="spacer"></span><span class="pill">${esc(o.difficulty || '')}</span></span>
      <span class="muted small">${esc(o.style || '')}${o.eco ? ' · ' + esc(o.eco) : ''} · ${(o.lines || []).length} lines</span><span class="small">${esc(progress(o))}</span></a>`).join('')}</div></div>` : ''; }).join('')}
    <h2>Learn any other opening</h2>
    <div class="card"><p>Want something not listed? Paste lines in PGN (one line per row, e.g. <code>1. e4 e5 2. Nf3 Nc6 3. Bc4 {my comment}</code>) and you get the same Learn + Drill + Variations tools.</p>
      <div class="row"><input type="text" id="cname" placeholder="Opening name"/><select id="cside"><option value="white">I play White</option><option value="black">I play Black</option></select><input type="text" id="cprefix" placeholder="Lichess name prefix (optional, e.g. Sicilian Defense: Dragon)" style="flex:1"/></div>
      <textarea id="clines" style="margin-top:.6rem" placeholder="1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6"></textarea>
      <div class="row" style="margin-top:.6rem"><button class="primary" id="cadd">Add opening</button><span id="cerr" class="small"></span></div></div>`);
  $('#cadd', app).addEventListener('click', () => {
    const name = $('#cname', app).value.trim(); const rows = $('#clines', app).value.split('\n').map(s => s.trim()).filter(Boolean);
    if (!name || !rows.length) return ($('#cerr', app).textContent = 'Add a name and at least one line.');
    for (const [i, r] of rows.entries()) { const p = parseLine(START_FEN, r); if (p.error) return ($('#cerr', app).textContent = `Line ${i + 1}: ${p.error}`); }
    const o = { id: 'custom-' + Date.now(), name, side: $('#cside', app).value, vs: $('#cside', app).value === 'white' ? 'all' : '1.e4', custom: true, difficulty: 'Custom', style: 'Your own',
      explorer: $('#cprefix', app).value.trim() ? [$('#cprefix', app).value.trim()] : [], why: '', ideas: [], lines: rows.map((r, i) => ({ name: `Line ${i + 1}: ${parseLine(START_FEN, r).moves.slice(0, 6).map(m => m.san).join(' ')}`, moves: r })) };
    store.set('customOpenings', [...custom(), o]); location.hash = `#/opening/${o.id}`;
  });
}

export function opening(app, [id], q) {
  const o = findOpening(id);
  if (!o) { html(app, `<p>Opening not found. <a href="#/openings">Back</a></p>`); return; }
  const orientation = o.side;
  let tab = q.get('tab') || 'learn';
  let li = 0, box = null, drill = null, destroyed = false;
  const lines = (o.lines || []).map(l => ({ ...l, parsed: parseLine(START_FEN, l.moves) }));
  html(app, `<div class="row"><a href="#/openings">← Openings</a></div>
    <h1 style="margin-top:.6rem">${esc(o.name)} <span class="pill">${o.side === 'white' ? 'You play White' : 'You play Black'}</span> <span class="pill">${esc(o.difficulty || '')}</span></h1>
    ${o.why ? `<div style="max-width:900px">${o.why}</div>` : ''}
    ${o.ideas?.length ? `<details style="margin:.4rem 0 1rem"><summary><b>Key ideas and plans</b></summary><ul>${o.ideas.map(i => `<li>${esc(i)}</li>`).join('')}</ul></details>` : ''}
    <div class="tabs" id="otabs"><button data-t="learn">📘 Learn the lines</button><button data-t="drill">🎯 Drill (memory)</button><button data-t="explore">🌳 All named variations</button>${o.custom ? '<button data-t="delete" class="ghost">Delete</button>' : ''}</div>
    <div class="play"><div><div id="oboard"></div></div><div class="side" id="oside"></div></div>`);
  const board = createBoard($('#oboard', app), { orientation, onMove: (mv, f) => drill?.onMove(mv, f) });
  $$('#otabs button', app).forEach(b => b.addEventListener('click', () => {
    if (b.dataset.t === 'delete') { if (confirm('Delete this opening?')) { store.set('customOpenings', custom().filter(x => x.id !== o.id)); location.hash = '#/openings'; } return; }
    tab = b.dataset.t; show();
  }));
  function show() {
    box?.destroy?.(); box = null; drill = null;
    $$('#otabs button', app).forEach(b => b.classList.toggle('on', b.dataset.t === tab));
    if (tab === 'learn') learn(); else if (tab === 'drill') startDrill(); else explore();
  }

  function learn() {
    const side = $('#oside', app);
    side.innerHTML = `<div class="card"><select id="lsel" style="width:100%">${lines.map((l, i) => `<option value="${i}">${esc(l.name)}</option>`).join('')}</select><div id="lbox" style="margin-top:.8rem"></div></div>
      <p class="small muted">Tip: learn one line per day, then switch to Drill. Lines you drill come back on a schedule until they stick.</p>`;
    const sel = $('#lsel', side); sel.value = li;
    const load = () => { box?.destroy?.(); li = +sel.value; const l = lines[li]; box = lineBox($('#lbox', side), board, { fen: START_FEN, moves: l.parsed.moves, intro: l.parsed.intro, orientation }); };
    sel.addEventListener('change', load); load();
  }

  // ── Drill: spaced repetition per line
  function pickLine() {
    const s = store.get('opSrs', {})[o.id] || {};
    const now = Date.now();
    const scored = lines.map((l, i) => ({ i, st: s[l.name] })).sort((a, b) => (a.st?.due ?? 0) - (b.st?.due ?? 0) || (a.st?.box ?? 0) - (b.st?.box ?? 0));
    const due = scored.filter(x => !x.st || x.st.due <= now);
    return (due[0] || scored[0]).i;
  }
  function startDrill(force) {
    const side = $('#oside', app);
    const i = force ?? pickLine();
    const l = lines[i]; const mv = l.parsed.moves;
    const meW = o.side === 'white';
    let k = 0, mistakes = 0;
    const s = store.get('opSrs', {})[o.id] || {};
    const learned = lines.filter(x => (s[x.name]?.box || 0) >= 2).length;
    const dueN = lines.filter(x => !s[x.name] || s[x.name].due <= Date.now()).length;
    side.innerHTML = `<div class="card"><h3 style="margin-top:0">🎯 ${esc(l.name)}</h3>
      <p class="small muted">Play the ${meW ? 'White' : 'Black'} moves from memory. The site plays the other side. ${learned}/${lines.length} lines learned · ${dueN} due now.</p>
      <div id="dfb" class="feedback info">Your move.</div>
      <div class="comment small" id="dcom" style="margin-top:.6rem"></div>
      <div class="row" style="margin-top:.6rem"><button id="dhint">💡 Show move</button><button id="dnext" class="primary">Next line ▶</button><select id="dsel">${lines.map((x, j) => `<option value="${j}" ${j === i ? 'selected' : ''}>${esc(x.name)} ${s[x.name] ? '· box ' + s[x.name].box : ''}</option>`).join('')}</select></div></div>`;
    $('#dnext', side).onclick = () => startDrill();
    $('#dsel', side).onchange = e => startDrill(+e.target.value);
    $('#dhint', side).onclick = () => { if (mv[k]) { mistakes++; board.shapes([arrow(mv[k].from + mv[k].to)]); } };
    const fb = (t, c) => { const f = $('#dfb', side); f.className = 'feedback ' + c; f.innerHTML = t; };
    const fenAt = n => (n ? mv[n - 1].fen : START_FEN);
    const myTurn = n => (n % 2 === 0) === meW;
    const advance = () => {
      while (k < mv.length && !myTurn(k)) { k++; }
      board.set({ fen: fenAt(k), lastMove: k ? [mv[k - 1].from, mv[k - 1].to] : undefined, interactive: k < mv.length ? o.side : false, orientation });
      if (k >= mv.length) done();
    };
    const done = () => {
      store.update('opSrs', {}, all => { const x = all[o.id] || {}; x[l.name] = schedule(x[l.name] || {}, mistakes === 0); all[o.id] = x; return all; });
      fb(mistakes ? `Line finished with ${mistakes} mistake(s). It comes back soon.` : '✓ Perfect! Next review in a few days.', mistakes ? 'bad' : 'ok');
    };
    drill = {
      onMove(m, f) {
        const want = mv[k];
        if (!want) return;
        if (m.san === want.san) {
          k++; fb('✓', 'ok');
          $('#dcom', side).textContent = want.comment || '';
          board.set({ fen: f, lastMove: [m.from, m.to], interactive: false });
          if (k < mv.length) setTimeout(() => { if (!destroyed && drill) { const opp = mv[k]; if (opp && !myTurn(k)) { $('#dcom', side).textContent = opp.comment || $('#dcom', side).textContent; } advance(); } }, 450);
          else done();
        } else {
          mistakes++;
          board.set({ fen: f, lastMove: [m.from, m.to], interactive: false });
          fb(`✗ In this line you play <b>${esc(want.san)}</b>. Play it to continue.`, 'bad');
          setTimeout(() => board.set({ fen: fenAt(k), interactive: o.side, lastMove: k ? [mv[k - 1].from, mv[k - 1].to] : undefined, shapes: [arrow(want.from + want.to)] }), 700);
        }
      },
    };
    k = 0; advance();
  }

  async function explore() {
    const side = $('#oside', app);
    side.innerHTML = `<div class="card"><p class="small muted">Every named variation of this opening from the Lichess opening database. Click one to see it on the board with a Stockfish evaluation.</p><input type="text" id="xf" placeholder="Filter…" style="width:100%"/><div class="explorer" id="xl" style="margin-top:.6rem">Loading…</div></div><div class="card" id="xv"></div>`;
    const { list } = await openingsData();
    if (destroyed) return;
    const pre = o.explorer || [];
    const mine = list.filter(([, name]) => pre.some(p => name === p || name.startsWith(p + ':') || name.startsWith(p + ',') || name.startsWith(p)));
    const render = f => {
      const rows = mine.filter(r => !f || r[1].toLowerCase().includes(f.toLowerCase())).slice(0, 400);
      $('#xl', side).innerHTML = rows.map((r, i) => `<div data-i="${mine.indexOf(r)}"><span>${esc(r[1].replace(/^[^:]+: ?/, '') || r[1])}</span><span class="muted small">${esc(r[0])}</span></div>`).join('') || '<span class="muted">No named variations found for this opening.</span>';
      $$('#xl div[data-i]', side).forEach(d => d.addEventListener('click', () => pick(mine[+d.dataset.i])));
    };
    $('#xf', side).addEventListener('input', e => render(e.target.value));
    render('');
    async function pick([eco, name, pgn]) {
      box?.destroy?.();
      const p = parseLine(START_FEN, pgn);
      $('#xv', side).innerHTML = `<h3 style="margin-top:0">${esc(name)} <span class="muted small">${esc(eco)}</span></h3><div id="xbox"></div><p class="small" id="xeval">Stockfish: thinking…</p>`;
      box = lineBox($('#xbox', side), board, { fen: START_FEN, moves: p.moves, orientation });
      box.goto(p.moves.length);
      const fen = p.moves[p.moves.length - 1]?.fen || START_FEN;
      engine.cancelAll();
      try {
        const r = await engine.analyse(fen, { depth: 18, multipv: 3, movetime: 3000 });
        const el = $('#xeval', side); if (!el) return;
        el.innerHTML = `<b>Stockfish:</b> ${fmtScore(r.lines[0])} (from White's view). Best continuations: ${r.lines.map(l => `<b>${esc(pvToSan(fen, l.pv, 1)[0])}</b> ${fmtScore(l)}`).join(', ')}`;
      } catch {}
    }
  }
  show();
  return () => { destroyed = true; box?.destroy?.(); };
}
