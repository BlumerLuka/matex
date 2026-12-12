// Openings: pick a repertoire, learn every move with its reason, see all branches, then practise.
import { Chess } from 'chess.js';
import { $, $$, esc, html, icon, seg, bindSegs, tip, empty, plural, dropdown, bindDropdowns, scrollInto } from '../ui.js';
import { createBoard, arrow, pvToSan } from '../lib/board.js';
import { parseLine, START_FEN } from '../lib/line.js';
import { OPENINGS, openingById } from '../lib/lessons.js';
import { openingsData, bookIndex } from '../lib/openings-db.js';
import { engine, fmtScore } from '../lib/engine.js';
import { store } from '../lib/store.js';
import { schedule } from '../lib/srs.js';
import { buildTree, pathOf, keyOf, moverOf, nodeByKey, drillPositions, numbered, miniBoard, commonPrefixFen } from '../lib/optree.js';
import { describeMove } from '../lib/explain.js';
import { logActivity } from '../lib/activity.js';
import { namedOpening, namedHref } from './opening-named.js';
import { searchOpenings, warmSearch } from '../lib/opening-search.js';
import './openings.css';

const REC = ['italian', 'london', 'caro-kann', 'pirc', 'qgd', 'slav'];
// Top level: what the world's best play. Club: practical choices that score well up to 2000 with less theory.
const TOP = ['ruy-lopez', 'italian', 'queens-gambit', 'catalan', 'english', 'najdorf', 'berlin', 'petroff', 'sicilian', 'caro-kann', 'qgd', 'slav', 'nimzo-indian', 'queens-indian', 'grunfeld', 'e5-black', 'kings-indian', 'french'];
const tier = o => (o.custom ? 'own' : TOP.includes(o.id) ? 'top' : 'club');
const custom = () => store.get('customOpenings', []);
const allOpenings = () => [...OPENINGS, ...custom()];
const findOpening = id => openingById(id) || custom().find(o => o.id === id);
const epd = fen => fen.split(' ').slice(0, 4).join(' ');
const known = o => { const t = buildTree(o); const pos = drillPositions(t.root, o.side); const s = store.get('opPos', {})[o.id] || {}; return [pos.filter(n => (s[keyOf(n)]?.box || 0) >= 2).length, pos.length]; };
const fbHtml = (t, c = '') => `<div class="fb ${c} fade-in">${c === 'ok' ? icon('check', 'sm') : c === 'bad' ? icon('x', 'sm') : icon('info', 'sm')}<span>${t}</span></div>`;

export function openingList(app, _args, q = new URLSearchParams()) {
  const groups = [
    ['Openings for White', o => o.side === 'white'],
    ['Black against 1.e4', o => o.side === 'black' && /e4/.test(o.vs || '')],
    ['Black against 1.d4 and the London', o => o.side === 'black' && !/e4|c4|Nf3/.test(o.vs || '')],
    ['Black against 1.c4 and 1.Nf3', o => o.side === 'black' && !/e4/.test(o.vs || '') && /c4|Nf3/.test(o.vs || '')],
  ];
  let lvl = store.get('opTier', 'all');
  const CHIPS = ['Sicilian Najdorf', 'Caro-Kann', 'London System', 'Queen\'s Gambit', 'King\'s Indian', 'Italian Game', 'French Defense', 'Ruy Lopez', 'Scandinavian', 'English Opening'];
  html(app, `<div class="ph"><div><h1>Openings</h1><p class="sub">Search any named opening, from the Sicilian Najdorf to the Englund Gambit. Every move is explained step by step. Openings marked Full course also come with many lines and spaced practice.</p></div></div>
    <div class="card os-search"><div class="input-wrap">${icon('search')}<input class="input" id="osq" type="search" placeholder="Search by name or moves, for example Caro-Kann or 1. d4 Nf6 2. c4 e6" autocomplete="off" spellcheck="false" value="${esc(q.get('q') || '')}"/></div>
      <div class="os-chips">${CHIPS.map(c => `<button type="button" class="chip" data-q="${esc(c)}">${esc(c)}</button>`).join('')}</div></div>
    <div id="osres" class="hidden"></div>
    <div id="obrowse"><div class="row" style="margin-bottom:var(--s2)">${seg('tier', [{ value: 'all', label: 'All' }, { value: 'top', label: 'Top level' }, { value: 'club', label: 'Club level' }], lvl)}<span class="xs muted">Full courses. Top level: what the best players use. Club level: simpler setups that score well up to 2000.</span></div>
    <div id="ogroups"></div></div>`);
  const drawGroups = () => { $('#ogroups', app).innerHTML = groups.map(([t, f]) => { const os = allOpenings().filter(f).filter(o => lvl === 'all' || tier(o) === lvl || tier(o) === 'own'); return os.length ? `<div class="sec-title"><h2>${t}</h2></div><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(240px,1fr))">${os.map(card).join('')}</div>` : ''; }).join(''); };
  drawGroups();
  bindSegs(app, (k, v) => { if (k === 'tier') { lvl = v; store.set('opTier', v); drawGroups(); } });

  // Search: curated full courses first, then every named line from the Lichess database.
  const input = $('#osq', app), res = $('#osres', app), browse = $('#obrowse', app);
  const PAGE = 30; let shown = PAGE, hits = [], token = 0, timer = null;
  const movesStr = sans => sans.map((s, i) => (i % 2 ? s : `${i / 2 + 1}. ${s}`)).join(' ');
  const rowHtml = r => `<a class="op-row os-row" href="${r.curated ? `#/opening/${encodeURIComponent(r.id)}` : namedHref(r.key)}">
      <div class="os-mini">${miniBoard(r.curated ? r.fen : r.epd, r.curated ? r.side : 'white')}</div>
      <div class="grow" style="min-width:0"><div class="row nw" style="gap:6px">${r.eco ? `<span class="tag mono">${esc(r.eco)}</span>` : ''}<b class="ell">${esc(r.name)}</b>${r.curated ? '<span class="tag acc">Full course</span>' : ''}</div>
        <div class="xs muted mono moves-txt">${r.sans.length ? esc(movesStr(r.sans)) : 'Several move orders'}</div></div>${icon('chevRight', 'sm')}</a>`;
  const paint = () => {
    const qq = input.value.trim();
    res.innerHTML = hits.length ? `<div class="os-head"><h2 style="font-size:18px">Results</h2><span class="small muted">${plural(hits.length, 'opening')}</span></div><div class="card"><div class="os-list">${hits.slice(0, shown).map(rowHtml).join('')}</div>${hits.length > shown ? '<button class="btn os-more" id="osmore">Show more</button>' : ''}</div>`
      : `<div class="card">${empty('search', 'No opening found', `Nothing matches "${esc(qq)}". Try a shorter name, like "Sicilian", or moves like "1. e4 c5".`)}</div>`;
    $('#osmore', res)?.addEventListener('click', () => { shown += PAGE; paint(); });
  };
  const run = async () => {
    const qq = input.value.trim(); const t = ++token;
    history.replaceState(null, '', qq ? `#/openings?q=${encodeURIComponent(qq)}` : '#/openings');
    res.classList.toggle('hidden', !qq); browse.classList.toggle('hidden', !!qq);
    if (!qq) return;
    if (!hits.length) res.innerHTML = '<div class="card"><div class="loading"><div class="spinner"></div><span>Searching</span></div></div>';
    const r = await searchOpenings(qq); if (t !== token) return;
    hits = r; shown = PAGE; paint();
  };
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 90); });
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') { const a = $('.os-row', res); if (a && !res.classList.contains('hidden')) location.hash = a.getAttribute('href'); }
    else if (e.key === 'Escape') { input.value = ''; run(); }
  });
  $$('[data-q]', app).forEach(b => b.onclick = () => { input.value = b.dataset.q; run(); input.focus(); });
  warmSearch();
  if (input.value) run();
  return () => clearTimeout(timer);

  function card(o) {
    const t = buildTree(o); const [k, n] = known(o);
    return `<a class="card lcard" href="#/opening/${encodeURIComponent(o.id)}" style="gap:var(--s3)">
      <div style="pointer-events:none">${miniBoard(commonPrefixFen(t.lines), o.side)}</div>
      <div class="row between nw"><span class="t">${esc(o.name)}</span>${REC.includes(o.id) ? '<span class="tag acc">Good first pick</span>' : ''}</div>
      <div class="row" style="gap:6px">${tier(o) === 'top' ? '<span class="tag">Top level</span>' : tier(o) === 'club' ? '<span class="tag good">Club level</span>' : '<span class="tag">Your own</span>'}<span class="xs muted">vs ${esc(o.vs === 'all' ? 'anything' : o.vs || '')}</span></div>
      <span class="d">${esc(o.style || '')} · ${esc(o.difficulty || '')} · ${plural((o.lines || []).length, 'line')}</span>
      <div class="stack sm" style="margin-top:auto"><div class="row between xs muted"><span>Moves you know</span><span>${k}/${n}</span></div><div class="progress good"><div style="width:${n ? (k / n) * 100 : 0}%"></div></div></div></a>`;
  }
}

export function opening(app, [id], q) {
  if (String(id || '').startsWith('eco-')) return namedOpening(app, String(id).slice(4), q);
  const o = findOpening(decodeURIComponent(id || ''));
  if (!o) { html(app, `<div class="card">${empty('openings', 'Opening not found', '', '<a class="btn" href="#/openings">All openings</a>')}</div>`); return; }
  const { root, lines } = buildTree(o);
  const me = o.side;
  let tab = q.get('tab') || 'learn', node = root, pref = null, alive = true, mode = null;
  const offs = [];
  html(app, `<a class="crumb" href="#/openings">${icon('chevLeft', 'sm')}Openings</a>
    <div class="ph"><div><h1>${esc(o.name)}</h1><p class="sub">${me === 'white' ? 'You play White' : 'You play Black'} · ${esc(o.style || '')} · ${esc(o.difficulty || '')}${o.custom ? ' · <a href="#" id="del">Delete</a>' : ''}</p></div>
      <div class="actions">${seg('tab', [{ value: 'learn', label: 'Learn', icon: 'lessons' }, { value: 'practice', label: 'Practice', icon: 'target' }, { value: 'explore', label: 'All variations', icon: 'search' }], tab)}</div></div>
    <div class="play"><div class="bcol"><div class="player"><span class="small muted" id="otop"></span></div><div id="oboard"></div>
      <div class="ctrls"><button class="btn" data-n="first" title="Start">${icon('first')}</button><button class="btn" data-n="prev" title="Back (left arrow)">${icon('chevLeft')}</button><button class="btn" data-n="next" title="Forward (right arrow)">${icon('chevRight')}</button><button class="btn" data-n="flip" title="Flip board">${icon('flip')}</button></div></div>
      <div class="side" id="oside"></div></div>
    <div id="obelow"></div>`);
  $('#del', app)?.addEventListener('click', e => { e.preventDefault(); if (confirm('Delete this opening?')) { store.set('customOpenings', custom().filter(x => x.id !== o.id)); location.hash = '#/openings'; } });
  const board = createBoard($('#oboard', app), { orientation: me, onMove: (mv, f) => mode?.onMove(mv, f) });
  const side = $('#oside', app);
  bindSegs(app.querySelector('.ph'), (k, v) => { if (k === 'tab') { tab = v; show(); } });
  $$('[data-n]', app).forEach(b => b.addEventListener('click', () => mode?.nav?.(b.dataset.n)));
  const onKey = e => { if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return; const m = { ArrowLeft: 'prev', ArrowRight: 'next', ArrowUp: 'first', ArrowDown: 'next' }[e.key]; if (m && mode?.nav) { e.preventDefault(); mode.nav(m); } };
  document.addEventListener('keydown', onKey); offs.push(() => document.removeEventListener('keydown', onKey));
  const ideas = o.ideas?.length ? o.ideas : o.plans || [];
  html($('#obelow', app), o.why || ideas.length ? `<div class="sec-title"><h2>The ideas behind it</h2></div><div class="grid g2">${o.why ? `<div class="card prose">${o.why}</div>` : ''}${ideas.length ? `<div class="card"><h3 style="margin-bottom:var(--s2)">Plans to remember</h3><ul class="prose">${ideas.map(i => `<li class="small">${esc(i)}</li>`).join('')}</ul></div>` : ''}</div>` : '');
  const setTab = v => { tab = v; $$('[data-seg=tab] button', app).forEach(b => b.classList.toggle('on', b.dataset.v === v)); show(); };
  function show() { engine.cancelAll(); board.shapes([]); $('#otop', app).innerHTML = ''; mode = tab === 'learn' ? learn() : tab === 'practice' ? practice() : explore(); }
  show();

  // ───────────── Learn: walk the move tree ─────────────
  function learn() {
    let off = null; // left the repertoire: { base, moves:[san], fen }
    html(side, `<div class="card" style="padding:var(--s3)"><div class="row between nw" style="margin-bottom:var(--s2)"><span class="label">Moves so far</span>${dropdown('line', [{ value: '', label: 'Follow any line' }, ...lines.map((l, i) => ({ value: String(i), label: l.name }))], pref == null ? '' : String(pref), { right: true })}</div><div class="line-moves scroll" id="path" style="max-height:64px"></div></div>
      <div class="card coach scroll" id="why" style="flex:0 0 auto;max-height:42%"></div>
      <div class="card panel-fill"><div class="card-h"><h3 id="nexth">What can happen next</h3><span class="xs muted" id="nexts"></span></div><div class="list scroll" id="next" style="flex:1"></div></div>`);
    bindDropdowns(side, (k, v) => { pref = v === '' ? null : +v; off = null; node = root; paint(); });
    const go = n => { if (!n) return; off = null; node = n; paint(); };
    function pick(n) { if (!n.children.length) return null; if (pref != null) { const c = n.children.find(x => x.lines.includes(lines[pref])); if (c) return c; } return n.children[0]; }
    const api = {
      nav(d) {
        if (d === 'flip') return board.flip();
        if (off) { if (d === 'prev') { off.moves.pop(); off.fens.pop(); if (!off.moves.length) off = null; else off.fen = off.fens.at(-1); } else if (d === 'first') { off = null; node = root; } return paint(); }
        if (d === 'first') node = root;
        else if (d === 'prev') node = node.parent || root;
        else if (d === 'next') { const c = pick(node); if (c) node = c; }
        paint();
      },
      onMove(mv, f) {
        if (off) { off.moves.push(mv.san); off.fens.push(f); off.fen = f; return paint(); }
        const c = node.children.find(x => x.san === mv.san);
        if (c) { node = c; paint(); } else { off = { base: node, moves: [mv.san], fens: [f], fen: f }; paint(); }
      },
    };
    async function paint() {
      const p = pathOf(off ? off.base : node);
      const pathEl = $('#path', side);
      pathEl.innerHTML = p.length || off ? p.map(n => `<span data-k="${esc(keyOf(n))}" class="${n === node && !off ? 'cur' : 'past'}">${n.ply % 2 ? Math.ceil(n.ply / 2) + '.' : ''}${esc(n.san)}</span>`).join(' ') + (off ? ' ' + off.moves.map(s => `<span class="cur" style="box-shadow:inset 0 -2px 0 var(--warn)">${esc(s)}</span>`).join(' ') : '') : '<span class="faint">Start position. Press the right arrow or pick a move below.</span>';
      $$('#path [data-k]', side).forEach(s => s.onclick = () => go(nodeByKey(root, s.dataset.k)));
      const curs = $$('#path .cur', side); if (curs.length) scrollInto(pathEl, curs.at(-1));
      const why = $('#why', side), nx = $('#next', side);
      if (off) {
        const fen = off.fen;
        board.set({ fen, interactive: 'both' });
        why.style.setProperty('--c', 'var(--warn)');
        why.innerHTML = `<div class="head">${icon('info')}<h3>Not in your lines</h3><span class="ev" id="offev"></span></div><p class="small">You left the repertoire with <b>${esc(off.moves[0])}</b>. Keep moving pieces to explore, or press back to return.</p><p class="small muted" id="offname" style="margin-top:var(--s2)"></p>`;
        $('#nexth', side).textContent = 'Stockfish suggests'; $('#nexts', side).textContent = '';
        nx.innerHTML = `<div class="loading" style="padding:var(--s2)"><div class="spinner"></div>Thinking</div>`;
        $('#otop', app).innerHTML = '';
        const nm = (await bookIndex()).get(epd(fen)); if (off?.fen === fen && nm) $('#offname', side).textContent = `Known as: ${nm}`;
        try {
          const r = await engine.analyse(fen, { depth: 16, multipv: 3, movetime: 1500 });
          if (!alive || !off || off.fen !== fen) return;
          $('#offev', side).textContent = fmtScore(r.lines[0]);
          nx.innerHTML = r.lines.map(l => `<div data-u="${l.pv[0]}"><b class="mono" style="min-width:56px">${esc(pvToSan(fen, l.pv, 1)[0] || '')}</b><span class="grow small muted">${esc(pvToSan(fen, l.pv, 5).slice(1).join(' '))}</span><span class="mono small">${fmtScore(l)}</span></div>`).join('');
          $$('[data-u]', nx).forEach(d => d.onclick = () => { const c = new Chess(fen); const m = c.move({ from: d.dataset.u.slice(0, 2), to: d.dataset.u.slice(2, 4), promotion: d.dataset.u[4] }); api.onMove(m, c.fen()); });
        } catch {}
        return;
      }
      const lineHere = pref != null ? lines[pref] : node.lines.length === 1 ? node.lines[0] : null;
      board.set({ fen: node.fen, lastMove: node.san ? [node.from, node.to] : undefined, interactive: 'both', shapes: node.children.slice(0, 4).map((c, i) => arrow(c.from + c.to, i === 0 ? (moverOf(c) === me ? 'green' : 'blue') : 'paleGrey')) });
      $('#otop', app).innerHTML = lineHere ? `Line: <b style="color:var(--text)">${esc(lineHere.name)}</b>` : node.ply ? `${plural(node.lines.length, 'line')} go through this position` : `${plural(lines.length, 'line')} in this opening`;
      if (!node.san) {
        why.style.setProperty('--c', 'var(--acc)');
        why.innerHTML = `<div class="head">${icon('openings')}<h3>How this works</h3></div><p class="small">Step through the moves with the arrow keys or pick a move below. Every move says why it is played. Where the opening branches, all options are listed with what they mean.</p><p class="small muted" style="margin-top:var(--s2)">You can also drag pieces yourself, for both sides. If you leave your lines, Stockfish shows what is good.</p>`;
      } else {
        const mine = moverOf(node) === me;
        why.style.setProperty('--c', mine ? 'var(--good)' : 'var(--acc)');
        let text = node.comment; if (!text) { try { text = describeMove(node.parent.fen, node.from + node.to); } catch { text = ''; } }
        const showIdea = lineHere?.idea && (!node.children.length || node.ply === 1 || pref != null && node.ply <= 2);
        why.innerHTML = `<div class="head"><span class="tag ${mine ? 'good' : 'acc'}">${mine ? 'You play' : 'Opponent plays'}</span><h3 class="mono">${esc(numbered(node))}</h3></div><p>${esc(text)}</p>
          ${showIdea ? `<div class="alt" style="margin-top:var(--s3)"><div class="grow"><div class="k">${!node.children.length ? 'End of the line: what to remember' : 'What this line is about'}</div><span class="small">${esc(lineHere.idea)}</span></div></div>` : ''}`;
      }
      const kids = node.children;
      $('#nexth', side).textContent = !kids.length ? 'End of this line' : kids.length > 1 ? (moverOf(kids[0]) === me ? 'Your options here' : 'Your opponent can play') : moverOf(kids[0]) === me ? 'Your next move' : 'Your opponent usually plays';
      $('#nexts', side).textContent = kids.length > 1 ? `${kids.length} branches` : '';
      let h = kids.map(c => {
        const names = [...new Set(c.lines.map(l => l.name))];
        return `<div data-k="${esc(keyOf(c))}" style="align-items:flex-start"><b class="mono nowrap" style="min-width:64px">${esc(numbered(c))}</b><span class="grow"><span class="small">${esc(c.comment || '')}</span><span class="xs muted" style="display:block;margin-top:2px">${esc(names.slice(0, 2).join(', '))}${names.length > 2 ? ` and ${names.length - 2} more` : ''}</span></span>${icon('chevRight', 'sm')}</div>`;
      }).join('');
      if (!kids.length) h = `<div style="cursor:default" class="small muted">${lines.length > 1 ? 'Go back to a branch point to see the other lines, or practise.' : 'Now practise it until it is automatic.'}</div><div data-act="practice"><span class="grow"><b>Practise this opening</b></span>${icon('chevRight', 'sm')}</div>`;
      nx.innerHTML = h + `<div id="others" style="display:none"></div>`;
      $$('[data-k]', nx).forEach(d => d.onclick = () => go(nodeByKey(root, d.dataset.k)));
      $('[data-act=practice]', nx)?.addEventListener('click', () => setTab('practice'));
      // Other known moves people play here (Lichess names), not in the repertoire.
      const here = node; const bi = await bookIndex(); if (!alive || here !== node || off) return;
      const c = new Chess(node.fen); const others = [];
      for (const m of c.moves({ verbose: true })) { if (kids.some(k => k.san === m.san)) continue; c.move(m); const nm = bi.get(epd(c.fen())); c.undo(); if (nm) others.push([m, nm]); }
      const el = $('#others', nx);
      if (others.length && el) {
        el.outerHTML = `<div style="cursor:default;padding-top:var(--s3)" class="label">Other known moves here, not in your lines</div>${others.slice(0, 8).map(([m, nm]) => `<div data-off="${m.from + m.to + (m.promotion || '')}"><b class="mono" style="min-width:64px">${esc(m.san)}</b><span class="grow xs muted">${esc(nm)}</span>${icon('chevRight', 'sm')}</div>`).join('')}`;
        $$('[data-off]', nx).forEach(d => d.onclick = () => { const cc = new Chess(node.fen); const m = cc.move({ from: d.dataset.off.slice(0, 2), to: d.dataset.off.slice(2, 4), promotion: d.dataset.off[4] }); api.onMove(m, cc.fen()); });
      }
    }
    paint();
    return api;
  }

  // ───────────── Practice ─────────────
  function practice() {
    let pm = store.get('opPracticeMode', 'lines');
    html(side, `${seg('pm', [{ value: 'lines', label: 'Play the lines', icon: 'play' }, { value: 'find', label: 'Find the move', icon: 'target' }], pm, 'wide')}<div class="card panel-fill" id="pp"></div>`);
    const pp = $('#pp', side);
    let sub = null, gen = 0;
    const api = { onMove: (mv, f) => sub?.onMove(mv, f), nav: d => { if (d === 'flip') board.flip(); } };
    bindSegs(side, (k, v) => { pm = v; store.set('opPracticeMode', v); run(); });
    const later = (g, f, ms) => setTimeout(() => { if (alive && g === gen && mode === api) f(); }, ms);
    function run() { $('#otop', app).innerHTML = ''; sub = pm === 'lines' ? playLines() : findMove(); }
    run();
    return api;

    // Play a whole line from memory. Lines you know least come first.
    function playLines(force) {
      const g = ++gen;
      const s = store.get('opSrs', {})[o.id] || {};
      const now = Date.now();
      const order = lines.map((l, i) => ({ i, st: s[l.name] })).sort((a, b) => (a.st?.due ?? 0) - (b.st?.due ?? 0) || (a.st?.box ?? 0) - (b.st?.box ?? 0));
      const i = force ?? (order.find(x => !x.st || x.st.due <= now) || order[0]).i;
      const l = lines[i]; const mv = l.parsed.moves;
      const meW = me === 'white';
      let k = 0, mistakes = 0, done = false;
      const learned = lines.filter(x => (s[x.name]?.box || 0) >= 2).length;
      html(pp, `<div class="stack lg" style="height:100%"><div class="field"><label>Line</label>${dropdown('pline', lines.map((x, j) => ({ value: String(j), label: x.name })), String(i), { width: '100%' })}</div>
        <div class="row nw" style="gap:var(--s5)"><div><div class="xs muted row nw" style="gap:4px">Lines learned</div><b style="font-size:20px">${learned}/${lines.length}</b></div><div><div class="xs muted">Due now</div><b style="font-size:20px">${lines.filter(x => !s[x.name] || s[x.name].due <= now).length}</b></div></div>
        <div id="fb" style="min-height:44px"></div>
        <div class="scroll small" id="dcom" style="flex:1"></div>
        <div class="row"><button class="btn" id="dhint">${icon('bulb', 'sm')}Show move</button><span class="grow"></span><button class="btn pri" id="dnext">Next line${icon('chevRight', 'sm')}</button></div></div>`);
      bindDropdowns(pp, (kk, v) => { sub = playLines(+v); });
      $('#dnext', pp).onclick = () => { sub = playLines(); };
      $('#dhint', pp).onclick = () => { if (mv[k] && !done && myTurn(k)) { mistakes++; board.shapes([arrow(mv[k].from + mv[k].to)]); } };
      $('#otop', app).innerHTML = `Play the ${meW ? 'White' : 'Black'} moves from memory`;
      const fb = (t, c) => { $('#fb', pp).innerHTML = fbHtml(t, c); };
      const com = (n, t) => { $('#dcom', pp).innerHTML = t ? `<span class="label">${esc(n)}</span><p class="small" style="margin-top:4px">${esc(t)}</p>` : ''; };
      const fenAt = n => (n ? mv[n - 1].fen : START_FEN);
      const myTurn = n => (n % 2 === 0) === meW;
      fb(l.idea ? esc(l.idea) : 'Your move.');
      const advance = () => {
        if (k < mv.length && !myTurn(k)) { const om = mv[k]; k++; com(`Opponent: ${om.san}`, om.comment); }
        board.set({ fen: fenAt(k), lastMove: k ? [mv[k - 1].from, mv[k - 1].to] : undefined, interactive: k < mv.length ? me : false, orientation: me });
        if (k >= mv.length) finish();
      };
      const finish = () => {
        if (done) return; done = true; logActivity('op');
        store.update('opSrs', {}, all => { const x = all[o.id] || {}; x[l.name] = schedule(x[l.name] || {}, mistakes === 0); all[o.id] = x; return all; });
        store.update('opPos', {}, all => { const x = all[o.id] || {}; let n = root; for (const m of mv) { if (n.ply % 2 === (meW ? 0 : 1)) { const key = keyOf(n); x[key] = schedule(x[key] || {}, mistakes === 0); } n = n.children.find(c => c.san === m.san); if (!n) break; } all[o.id] = x; return all; });
        fb(mistakes ? `Line finished with ${plural(mistakes, 'mistake')}. It comes back soon.` : 'Perfect. This line comes back in a few days.', mistakes ? 'bad' : 'ok');
      };
      advance();
      return {
        onMove(m, f) {
          const want = mv[k]; if (!want || done) return;
          if (m.san === want.san) {
            k++; fb('Correct.', 'ok'); com(`You: ${want.san}`, want.comment);
            board.set({ fen: f, lastMove: [m.from, m.to] });
            if (k < mv.length) later(g, advance, 550); else finish();
          } else {
            mistakes++;
            board.set({ fen: f, lastMove: [m.from, m.to] });
            fb(`In this line you play <b>${esc(want.san)}</b>. ${esc(want.comment || '')}`, 'bad');
            later(g, () => { if (!done) board.set({ fen: fenAt(k), interactive: me, lastMove: k ? [mv[k - 1].from, mv[k - 1].to] : undefined, shapes: [arrow(want.from + want.to)] }); }, 700);
          }
        },
      };
    }

    // Random positions from the repertoire, chess.com style: play the right move.
    function findMove() {
      const g = ++gen;
      const all = drillPositions(root, me);
      const s = store.get('opPos', {})[o.id] || {};
      const now = Date.now();
      const due = all.filter(n => !s[keyOf(n)] || s[keyOf(n)].due <= now);
      const pool = due.length ? due : all;
      const n = pool[Math.floor(Math.random() * pool.length)];
      const knownN = all.filter(x => (s[keyOf(x)]?.box || 0) >= 2).length;
      let tries = 0, solved = false;
      const answers = n.children;
      html(pp, `<div class="stack lg" style="height:100%"><div class="row nw" style="gap:var(--s5)"><div><div class="xs muted row nw" style="gap:4px">Positions known</div><b style="font-size:20px">${knownN}/${all.length}</b></div><div><div class="xs muted">Due now</div><b style="font-size:20px">${due.length}</b></div></div>
        <div><div class="label">What just happened</div><p class="small" style="margin-top:4px">${n.san ? `Your opponent played <b class="mono">${esc(numbered(n))}</b>. ${esc(n.comment || '')}` : 'The game starts. What is your first move?'}</p></div>
        <div id="fb" style="min-height:44px">${fbHtml('Play the move from your repertoire.')}</div>
        <div class="scroll" id="dcom" style="flex:1"></div>
        <div class="row"><button class="btn" id="fshow">Show answer</button><span class="grow"></span><button class="btn pri" id="fnext">Next position${icon('chevRight', 'sm')}</button></div></div>`);
      board.set({ fen: n.fen, lastMove: n.san ? [n.from, n.to] : undefined, interactive: me, orientation: me });
      const names = [...new Set(n.lines.map(l => l.name))];
      $('#otop', app).innerHTML = `From <b style="color:var(--text)">${esc(names[0])}</b>${names.length > 1 ? ` and ${names.length - 1} more` : ''}`;
      const fb = (t, c) => { $('#fb', pp).innerHTML = fbHtml(t, c); };
      const record = ok => logActivity('op') || store.update('opPos', {}, a => { const x = a[o.id] || {}; x[keyOf(n)] = schedule(x[keyOf(n)] || {}, ok); a[o.id] = x; return a; });
      const reveal = () => { $('#dcom', pp).innerHTML = answers.map(c => `<p class="small" style="margin-bottom:var(--s2)"><b class="mono">${esc(c.san)}</b> ${esc(c.comment || '')}</p>`).join(''); };
      $('#fshow', pp).onclick = () => { if (solved) return; solved = true; record(false); board.set({ fen: n.fen, lastMove: n.san ? [n.from, n.to] : undefined, shapes: answers.map(c => arrow(c.from + c.to)) }); fb(`The move is <b>${esc(answers.map(c => c.san).join(' or '))}</b>. It comes back soon.`); reveal(); };
      $('#fnext', pp).onclick = () => { sub = findMove(); };
      return {
        onMove(m, f) {
          if (solved) return;
          const c = answers.find(x => x.san === m.san);
          board.set({ fen: f, lastMove: [m.from, m.to] });
          if (c) { solved = true; record(tries === 0); fb(`<b>Correct.</b> ${tries ? 'It comes back soon.' : ''}`, 'ok'); reveal(); if (store.get('pzAuto', true) && !tries) later(g, () => { sub = findMove(); }, 2600); }
          else { tries++; fb(`${esc(m.san)} is not in your lines. Try again.`, 'bad'); later(g, () => { if (!solved) board.set({ fen: n.fen, lastMove: n.san ? [n.from, n.to] : undefined, interactive: me }); }, 700); }
        },
      };
    }
  }

  // ───────────── All named variations (Lichess) ─────────────
  function explore() {
    html(side, `<div class="card panel-fill"><div class="card-h"><h3>Every named variation</h3></div><div class="input-wrap" style="margin-bottom:var(--s2)">${icon('search', 'sm')}<input class="input" id="xf" placeholder="Filter variations"/></div><div class="list scroll" id="xl" style="flex:1"><div class="loading"><div class="spinner"></div>Loading</div></div></div>
      <div class="card" id="xv" style="flex:0 0 auto"><p class="small muted">Pick a variation to see it.</p></div>`);
    let moves = [], at = 0;
    board.set({ fen: START_FEN, orientation: me });
    const setPos = () => { const m = moves[at - 1]; board.set({ fen: m ? m.fen : START_FEN, lastMove: m ? [m.from, m.to] : undefined }); $$('#xmoves span', side).forEach((s, i) => { s.className = i < at ? (i === at - 1 ? 'cur' : 'past') : 'future'; }); };
    const api = { onMove: () => {}, nav(d) { if (d === 'flip') return board.flip(); if (!moves.length) return; at = d === 'first' ? 0 : d === 'prev' ? Math.max(0, at - 1) : Math.min(moves.length, at + 1); setPos(); } };
    (async () => {
      const { list } = await openingsData(); if (!alive || mode !== api) return;
      const pre = o.explorer || [];
      const mine = list.filter(([, name]) => pre.some(p => name === p || name.startsWith(p)));
      const render = f => {
        const rows = mine.filter(r => !f || r[1].toLowerCase().includes(f.toLowerCase())).slice(0, 400);
        $('#xl', side).innerHTML = rows.map(r => `<div data-i="${mine.indexOf(r)}"><span class="grow small">${esc(r[1].includes(':') ? r[1].split(':').slice(1).join(':').trim() : r[1])}</span><span class="xs faint mono">${esc(r[0])}</span></div>`).join('') || '<div class="small muted" style="cursor:default">No named variations found.</div>';
        $$('#xl [data-i]', side).forEach(d => d.onclick = () => { $$('#xl [data-i]', side).forEach(x => x.classList.toggle('on', x === d)); pickVar(mine[+d.dataset.i]); });
      };
      $('#xf', side).oninput = e => render(e.target.value);
      render('');
    })();
    async function pickVar([, name, pgn]) {
      moves = parseLine(START_FEN, pgn).moves; at = moves.length;
      $('#xv', side).innerHTML = `<h3>${esc(name)}</h3><div class="line-moves" id="xmoves" style="margin-top:var(--s2)">${moves.map((m, i) => `<span>${i % 2 ? '' : i / 2 + 1 + '.'}${esc(m.san)}</span>`).join(' ')}</div><p class="small muted" id="xeval" style="margin-top:var(--s2)">Stockfish is thinking</p>`;
      $$('#xmoves span', side).forEach((s, i) => s.onclick = () => { at = i + 1; setPos(); });
      setPos();
      const fen = moves.at(-1)?.fen || START_FEN;
      engine.cancelAll();
      try {
        const r = await engine.analyse(fen, { depth: 18, multipv: 3, movetime: 2500 });
        const el = $('#xeval', side); if (!el || !alive) return;
        el.innerHTML = `Stockfish: <b>${fmtScore(r.lines[0])}</b> (plus is good for White). Best next moves: ${r.lines.map(l => `<b class="mono">${esc(pvToSan(fen, l.pv, 1)[0])}</b> <span class="mono">${fmtScore(l)}</span>`).join(', ')}`;
      } catch {}
    }
    return api;
  }
  return () => { alive = false; offs.forEach(f => f()); engine.cancelAll(); };
}
