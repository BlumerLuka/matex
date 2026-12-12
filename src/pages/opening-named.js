// Generated page for any named opening from the Lichess database (#/opening/eco-<key>):
// step through the moves with a plain-English reason for each, see the idea, the plans, the engine verdict
// and the named continuations, then practise the line from memory.
import { Chess } from 'chess.js';
import { $, $$, esc, html, icon, seg, bindSegs, empty, plural, scrollInto } from '../ui.js';
import { createBoard, arrow, pvToSan } from '../lib/board.js';
import { START_FEN } from '../lib/line.js';
import { OPENINGS } from '../lib/lessons.js';
import { namedLines, lineByKey, bookIndex } from '../lib/openings-db.js';
import { engine, fmtScore } from '../lib/engine.js';
import { miniBoard } from '../lib/optree.js';
import { familyOf } from '../lib/opening-families.js';
import { explainOpeningMove, evalWords } from '../lib/opening-explain.js';
import { logActivity } from '../lib/activity.js';
import { store } from '../lib/store.js';

export const namedHref = key => `#/opening/eco-${key}`;
const epd = fen => fen.split(' ').slice(0, 4).join(' ');
const num = (i, san) => `${Math.floor(i / 2) + 1}${i % 2 ? '...' : '.'} ${san}`;
const movesText = sans => sans.map((s, i) => (i % 2 ? s : `${i / 2 + 1}. ${s}`)).join(' ');
const fbHtml = (t, c = '') => `<div class="fb ${c} fade-in">${c === 'ok' ? icon('check', 'sm') : c === 'bad' ? icon('x', 'sm') : icon('info', 'sm')}<span>${t}</span></div>`;
const isPrefix = (a, b) => a.length < b.length && a.every((s, i) => s === b[i]);
// Openings named "Defense" are usually studied from Black's side.
const guessSide = name => (/Defen[cs]e|Countergambit|Counter-?attack/.test(name.split(':')[0]) ? 'black' : 'white');

export function namedOpening(app, key, q) {
  let alive = true, mode = null;
  const offs = [];
  html(app, `<a class="crumb" href="#/openings">${icon('chevLeft', 'sm')}Openings</a><div class="card"><div class="loading"><div class="spinner"></div><span>Loading the opening</span></div></div>`);
  (async () => {
    const row = await lineByKey(key);
    if (!alive) return;
    if (!row) { html(app, `<a class="crumb" href="#/openings">${icon('chevLeft', 'sm')}Openings</a><div class="card">${empty('openings', 'Opening not found', 'Try the search on the Openings page.', '<a class="btn" href="#/openings">All openings</a>')}</div>`); return; }
    render(row, await namedLines(), await bookIndex());
  })();

  function render(row, all, book) {
    // Play the line once: positions, moves and reasons.
    const c = new Chess(); const plies = []; let prev = null;
    for (const san of row.sans) {
      const before = c.fen(); let m;
      try { m = c.move(san); } catch { break; }
      const ex = explainOpeningMove(before, san, prev, plies.length + 1);
      plies.push({ san: m.san, from: m.from, to: m.to, before, fen: c.fen(), ...ex, named: book.get(epd(c.fen())) || null });
      prev = m;
    }
    const finalFen = plies.at(-1)?.fen || START_FEN;
    const fam = familyOf(row.name, row.sans[0]);
    const [base, ...rest] = row.name.split(':');
    const variation = rest.join(':').trim();
    const course = OPENINGS.find(o => (o.explorer || []).some(p => row.name === p || row.name.startsWith(p + ':') || row.name.startsWith(p + ',')));
    // Related lines in the database.
    const longer = all.filter(r => isPrefix(row.sans, r.sans));
    const children = longer.filter(r => !longer.some(o => o !== r && isPrefix(o.sans, r.sans) && o.sans.length > row.sans.length && o.sans.join(' ') !== r.sans.join(' ')))
      .sort((a, b) => a.sans.length - b.sans.length || a.name.localeCompare(b.name));
    const parents = all.filter(r => isPrefix(r.sans, row.sans)).sort((a, b) => b.sans.length - a.sans.length);
    const sameMoves = all.filter(r => r !== row && r.sans.join(' ') === row.sans.join(' '));
    const otherOrders = all.filter(r => r !== row && r.name === row.name);

    let ply = q.get('ply') != null ? Math.max(0, Math.min(plies.length, +q.get('ply'))) : 0;
    let tab = q.get('tab') === 'practice' ? 'practice' : 'learn';
    let pside = store.get('opNamedSide', {})[row.key] || guessSide(row.name);

    html(app, `<a class="crumb" href="#/openings">${icon('chevLeft', 'sm')}Openings</a>
      <div class="ph"><div><h1>${esc(base)}${variation ? `<span class="on-var">${esc(variation)}</span>` : ''}</h1>
        <p class="sub"><span class="tag mono">${esc(row.eco)}</span> ${esc(fam.title)} · ${plural(Math.ceil(plies.length / 2), 'move')} · <span class="mono">${esc(movesText(row.sans))}</span></p></div>
        <div class="actions">${seg('tab', [{ value: 'learn', label: 'Learn', icon: 'lessons' }, { value: 'practice', label: 'Practise this line', icon: 'target' }], tab)}</div></div>
      ${course ? `<a class="card on-course row nw" href="#/opening/${encodeURIComponent(course.id)}">${icon('openings')}<span class="grow"><b>Full course available: ${esc(course.name)}</b><span class="small muted" style="display:block">Many lines with a reason for every move, plus spaced practice.</span></span><span class="tag acc">Full course</span>${icon('chevRight', 'sm')}</a>` : ''}
      <div class="play"><div class="bcol"><div class="player"><span class="small muted" id="otop"></span></div><div id="oboard"></div>
        <div class="ctrls"><button class="btn" data-n="first" title="Start">${icon('first')}</button><button class="btn" data-n="prev" title="Back (left arrow)">${icon('chevLeft')}</button><button class="btn" data-n="next" title="Forward (right arrow)">${icon('chevRight')}</button><button class="btn" data-n="last" title="End">${icon('last')}</button><button class="btn" data-n="flip" title="Flip board">${icon('flip')}</button></div></div>
        <div class="side" id="oside"></div></div>
      <div id="obelow"></div>`);
    const board = createBoard($('#oboard', app), { orientation: tab === 'practice' ? pside : guessSide(row.name), onMove: (mv, f) => mode?.onMove(mv, f) });
    const side = $('#oside', app);
    bindSegs(app.querySelector('.ph'), (k, v) => { if (k === 'tab') { tab = v; show(); } });
    $$('[data-n]', app).forEach(b => b.addEventListener('click', () => mode?.nav?.(b.dataset.n)));
    const onKey = e => { if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return; const m = { ArrowLeft: 'prev', ArrowRight: 'next', ArrowUp: 'first', ArrowDown: 'last', Home: 'first', End: 'last' }[e.key]; if (m && mode?.nav) { e.preventDefault(); mode.nav(m); } };
    document.addEventListener('keydown', onKey); offs.push(() => document.removeEventListener('keydown', onKey));

    // Below the board: idea, plans, continuations.
    const tail = (sans, from) => sans.slice(from).map((x, i) => { const j = from + i; return j % 2 ? (i ? x : `${Math.floor(j / 2) + 1}... ${x}`) : `${j / 2 + 1}. ${x}`; }).join(' ');
    const rowLink = (r, from) => `<a class="op-row on-row" href="${namedHref(r.key)}"><div class="on-mini">${miniBoard(r.epd)}</div><div class="grow" style="min-width:0"><div class="row nw" style="gap:6px"><span class="tag mono">${esc(r.eco)}</span><b class="ell">${esc(r.name)}</b></div><div class="xs muted mono ell">${from != null ? `then ${esc(tail(r.sans, from))}` : esc(movesText(r.sans))}</div></div>${icon('chevRight', 'sm')}</a>`;
    const CH = 12;
    html($('#obelow', app), `<div class="sec-title"><h2>The idea behind it</h2></div>
      <div class="grid g2 on-ideas"><div class="card prose"><h3 style="margin-bottom:var(--s2)">${esc(fam.title)}</h3><p>${esc(fam.intro)}</p>${variation ? `<p class="small muted">This page shows the <b>${esc(variation)}</b>, one of the named lines in this family.</p>` : ''}</div>
        <div class="card stack"><div><h3 style="margin-bottom:var(--s2)">Typical plans for White</h3><ul class="prose">${fam.white.map(t => `<li class="small">${esc(t)}</li>`).join('')}</ul></div>
          <div><h3 style="margin-bottom:var(--s2)">Typical plans for Black</h3><ul class="prose">${fam.black.map(t => `<li class="small">${esc(t)}</li>`).join('')}</ul></div></div></div>
      <div class="sec-title"><h2>Main continuations</h2><span class="muted">${children.length ? `${plural(children.length, 'named line')} go on from here` : ''}</span></div>
      <div class="card">${children.length ? `<div class="on-list" id="kids">${children.slice(0, CH).map(r => rowLink(r, row.sans.length)).join('')}</div>${children.length > CH ? `<button class="btn sm" id="morekids" style="margin-top:var(--s2)">Show all ${children.length}</button>` : ''}` : '<p class="small muted">No named lines go further than this one. From here on, the usual opening rules decide: finish development, castle, and make a plan.</p>'}</div>
      ${parents.length || sameMoves.length || otherOrders.length ? `<div class="sec-title"><h2>Related</h2></div><div class="grid g2">
        ${parents.length ? `<div class="card"><div class="label" style="margin-bottom:var(--s2)">Comes from</div><div class="on-list">${parents.slice(0, 3).map(r => rowLink(r)).join('')}</div></div>` : ''}
        ${sameMoves.length || otherOrders.length ? `<div class="card"><div class="label" style="margin-bottom:var(--s2)">${sameMoves.length ? 'Also known as' : 'Same name, other move orders'}</div><div class="on-list">${[...sameMoves, ...otherOrders].slice(0, 4).map(r => rowLink(r)).join('')}</div></div>` : ''}</div>` : ''}`);
    $('#morekids', app)?.addEventListener('click', e => { $('#kids', app).innerHTML = children.map(r => rowLink(r, row.sans.length)).join(''); e.target.remove(); });

    // Engine verdict on the final position, shared by both tabs.
    let verdict = null; const onVerdict = [];
    (async () => {
      try {
        const r = await engine.analyse(finalFen, { depth: 14, multipv: 3, movetime: 2500 });
        if (!alive) return;
        verdict = r; onVerdict.forEach(f => f());
      } catch {}
    })();
    const verdictHtml = () => {
      if (!verdict?.lines?.length) return `<div class="loading" style="padding:0"><div class="spinner"></div>Stockfish is looking at the final position</div>`;
      const top = verdict.lines[0];
      return `<div class="row between nw"><b>${esc(evalWords(top))}</b><span class="mono small muted">${fmtScore(top)}</span></div>
        <p class="xs muted" style="margin-top:4px">Stockfish, depth ${top.depth}, after the last move. Plus means good for White.</p>
        <div class="xs muted" style="margin-top:var(--s2)">Good next moves: ${verdict.lines.map(l => `<b class="mono" style="color:var(--text)">${esc(pvToSan(finalFen, l.pv, 1)[0] || '')}</b> <span class="mono">${fmtScore(l)}</span>`).join(', ')}</div>`;
    };
    const boardLink = `#/board?fen=${encodeURIComponent(finalFen)}`;

    function show() {
      $$('[data-seg=tab] button', app).forEach(b => b.classList.toggle('on', b.dataset.v === tab));
      board.shapes([]); $('#otop', app).innerHTML = '';
      mode = tab === 'learn' ? learn() : practice();
    }
    show();

    // ───────────── Learn: step through, every move explained ─────────────
    function learn() {
      html(side, `<div class="card" style="padding:var(--s3)"><div class="label" style="margin-bottom:var(--s2)">Moves</div><div class="line-moves scroll" id="path" style="max-height:72px">${plies.map((p, i) => `<span data-i="${i + 1}">${i % 2 ? '' : i / 2 + 1 + '.'}${esc(p.san)}</span>`).join(' ')}</div></div>
        <div class="card coach scroll" id="why" style="flex:1 1 auto;min-height:0"></div>
        <div class="card" id="verdict" style="flex:0 0 auto"><div class="row between nw" style="margin-bottom:var(--s2)"><span class="label">After the full line</span><a class="small" href="${boardLink}">Analyse on the board${icon('chevRight', 'sm')}</a></div><div id="vbody">${verdictHtml()}</div></div>`);
      const vb = () => { const el = $('#vbody', side); if (el) el.innerHTML = verdictHtml(); };
      onVerdict.push(vb);
      $$('#path [data-i]', side).forEach(s => s.onclick = () => { ply = +s.dataset.i; paint(); });
      const api = {
        nav(d) {
          if (d === 'flip') return board.flip();
          ply = d === 'first' ? 0 : d === 'prev' ? Math.max(0, ply - 1) : d === 'last' ? plies.length : Math.min(plies.length, ply + 1);
          paint();
        },
        onMove(mv) {
          const want = plies[ply];
          if (want && mv.san === want.san) { ply++; paint(); return; }
          paint(want ? `<div class="alt" style="margin-top:var(--s3)"><div class="grow"><div class="k">Not this line</div><span class="small">${esc(mv.san)} is a different move. In this line the next move is <b class="mono">${esc(want.san)}</b>. To explore other moves freely, use the analysis board.</span></div></div>` : '');
        },
      };
      function paint(extra = '') {
        if (!alive) return;
        const p = plies[ply - 1], nx = plies[ply];
        board.set({ fen: p ? p.fen : START_FEN, lastMove: p ? [p.from, p.to] : undefined, interactive: nx ? 'both' : false, shapes: nx ? [arrow(nx.from + nx.to, ply % 2 ? 'blue' : 'green')] : [] });
        $$('#path [data-i]', side).forEach(s => { const i = +s.dataset.i; s.className = i === ply ? 'cur' : i < ply ? 'past' : 'future'; });
        const cur = $('#path .cur', side); if (cur) scrollInto($('#path', side), cur);
        $('#otop', app).innerHTML = ply ? `Step ${ply} of ${plies.length}` : `${plural(plies.length, 'step')} in this line. Press the right arrow to start.`;
        const why = $('#why', side);
        if (!p) {
          why.style.setProperty('--c', 'var(--acc)');
          why.innerHTML = `<div class="head">${icon('openings')}<h3>${esc(row.name)}</h3></div><p class="small">${esc(fam.intro)}</p><p class="small muted" style="margin-top:var(--s2)">Step through with the arrow keys or the buttons. Every move gets a short reason. The arrow on the board shows the next move.</p>${extra}`;
          return;
        }
        const white = (ply - 1) % 2 === 0;
        why.style.setProperty('--c', white ? 'var(--text)' : 'var(--acc)');
        const prevName = ply > 1 ? plies[ply - 2].named : null;
        const nameNote = p.named && p.named !== prevName ? `<div class="alt" style="margin-top:var(--s3)"><div class="grow"><div class="k">${ply === plies.length ? 'This position is called' : 'Named position'}</div><span class="small">${esc(p.named)}</span></div></div>` : '';
        const end = ply === plies.length ? `<div class="alt best" style="margin-top:var(--s3)"><div class="grow"><div class="k">End of the line</div><span class="small">Now check the plans below, or press Practise this line to play it from memory.</span></div></div>` : '';
        why.innerHTML = `<div class="head"><span class="tag ${white ? '' : 'acc'}">${white ? 'White plays' : 'Black plays'}</span><h3 class="mono">${esc(num(ply - 1, p.san))}</h3></div>
          <p>${esc(p.text)}</p>${p.tags.length ? `<div class="row" style="gap:6px;margin-top:var(--s2)">${p.tags.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>` : ''}${nameNote}${end}${extra}`;
      }
      paint();
      return api;
    }

    // ───────────── Practise: play your side from memory ─────────────
    function practice() {
      let k = 0, mistakes = 0, done = false, gen = 0;
      const meW = () => pside === 'white';
      const myTurn = n => (n % 2 === 0) === meW();
      html(side, `<div class="card stack">
          <div class="row between nw"><span class="label">You play</span>${seg('pside', [{ value: 'white', label: 'White' }, { value: 'black', label: 'Black' }], pside)}</div>
          <div class="row nw" style="gap:var(--s5)"><div><div class="xs muted">Step</div><b style="font-size:20px" id="pk">0/${plies.length}</b></div><div><div class="xs muted">Mistakes</div><b style="font-size:20px" id="pm">0</b></div></div></div>
        <div id="fb" style="min-height:44px"></div>
        <div class="card scroll small" id="pcom" style="flex:1 1 auto;min-height:0"><p class="muted">Play the ${pside === 'white' ? 'White' : 'Black'} moves of this line from memory. The board answers with the other side. If you go wrong, you see the right move and try again.</p></div>
        <div class="row"><button class="btn" id="phint">${icon('bulb', 'sm')}Show move</button><button class="btn" id="pre">${icon('retry', 'sm')}Start again</button><span class="grow"></span><a class="btn" href="${boardLink}">Analyse${icon('chevRight', 'sm')}</a></div>`);
      bindSegs(side, (kk, v) => { if (kk !== 'pside') return; pside = v; store.update('opNamedSide', {}, a => { a[row.key] = v; return a; }); mode = practice(); });
      const fb = (t, cl) => { $('#fb', side).innerHTML = fbHtml(t, cl); };
      const stats = () => { $('#pk', side).textContent = `${k}/${plies.length}`; $('#pm', side).textContent = mistakes; };
      const com = p => { $('#pcom', side).innerHTML = `<span class="label">${esc(num(plies.indexOf(p), p.san))}</span><p class="small" style="margin-top:4px">${esc(p.text)}</p>`; };
      const later = (g, f, ms) => setTimeout(() => { if (alive && g === gen && mode === api) f(); }, ms);
      const posAt = n => ({ fen: n ? plies[n - 1].fen : START_FEN, lastMove: n ? [plies[n - 1].from, plies[n - 1].to] : undefined });
      const step = () => {
        const g = gen;
        if (k >= plies.length) return finish();
        if (!myTurn(k)) {
          board.set({ ...posAt(k), interactive: false, orientation: pside });
          later(g, () => { const p = plies[k]; k++; com(p); stats(); board.set({ ...posAt(k), interactive: k < plies.length ? pside : false }); if (k >= plies.length) finish(); else fb('Your move.'); }, k ? 550 : 350);
        } else { board.set({ ...posAt(k), interactive: pside, orientation: pside }); fb(k ? 'Your move.' : 'You start. What is the first move?'); }
      };
      const finish = () => {
        if (done) return; done = true; logActivity('op');
        board.set({ ...posAt(plies.length), interactive: false });
        fb(mistakes ? `Line done with ${plural(mistakes, 'mistake')}. Press Start again to repeat it.` : 'Perfect, you know this line.', mistakes ? 'bad' : 'ok');
      };
      const restart = () => { gen++; k = 0; mistakes = 0; done = false; stats(); board.set({ fen: START_FEN, interactive: false, orientation: pside }); step(); };
      $('#pre', side).onclick = restart;
      $('#phint', side).onclick = () => { const p = plies[k]; if (!p || done || !myTurn(k)) return; mistakes++; stats(); board.shapes([arrow(p.from + p.to)]); };
      $('#otop', app).innerHTML = `Play the ${pside === 'white' ? 'White' : 'Black'} moves from memory`;
      const api = {
        nav(d) { if (d === 'flip') board.flip(); },
        onMove(mv, f) {
          const want = plies[k]; if (!want || done || !myTurn(k)) return;
          const g = gen;
          if (mv.san === want.san) {
            k++; stats(); com(want); fb('Correct.', 'ok');
            board.set({ fen: f, lastMove: [mv.from, mv.to], interactive: false });
            later(g, step, 300);
          } else {
            mistakes++; stats();
            board.set({ fen: f, lastMove: [mv.from, mv.to], interactive: false });
            fb(`Not in this line. Here the move is <b class="mono">${esc(want.san)}</b>. Try it.`, 'bad');
            later(g, () => { if (!done) board.set({ ...posAt(k), interactive: pside, shapes: [arrow(want.from + want.to)] }); }, 800);
          }
        },
      };
      board.set({ fen: START_FEN, interactive: false, orientation: pside });
      mode = api; step();
      return api;
    }
  }
  return () => { alive = false; offs.forEach(f => f()); engine.cancelAll(); };
}
