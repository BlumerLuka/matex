// Trainers: endgames to play out against Stockfish, and board vision (find squares fast).
import { $, esc, html, icon, seg, bindSegs } from '../ui.js';
import { createBoard } from '../lib/board.js';
import { miniBoard } from '../lib/optree.js';
import { store } from '../lib/store.js';
import { logActivity } from '../lib/activity.js';

// Every position checked with Stockfish (result at depth 20).
export const ENDGAMES = [
  { id: 'kq', title: 'Queen mate', level: 'Core', goal: 'win', fen: '8/8/8/4k3/8/8/8/4K2Q w - - 0 1', tip: 'Box the king in with the queen a knight jump away, bring your own king, then mate on the edge. Watch out for stalemate.' },
  { id: 'kr', title: 'Rook mate', level: 'Core', goal: 'win', fen: '8/8/3k4/8/8/2K5/8/4R3 w - - 0 1', tip: 'Cut the king off with the rook, walk your king up into opposition, then check. Shrink the box one line at a time.' },
  { id: 'kp-front', title: 'King in front of the pawn', level: 'Core', goal: 'win', fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1', tip: 'Your king on the sixth rank in front of the pawn wins. Use your king to push theirs aside before you push the pawn.' },
  { id: 'kp-opp', title: 'Opposition: hold the pawn', level: 'Core', goal: 'draw', fen: '8/4k3/8/4P3/4K3/8/8/8 b - - 0 1', tip: 'Stay in front of the pawn. When their king comes up, take the opposition: kings face each other with one square between.' },
  { id: 'lucena', title: 'Lucena: build a bridge', level: 'Club', goal: 'win', fen: '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1', tip: 'Check the enemy king away first, lift your rook to the fourth rank, then walk out. The rook blocks the checks (the bridge).' },
  { id: 'philidor', title: 'Philidor: rook on the third rank', level: 'Club', goal: 'draw', fen: '4k3/R7/7r/3KP3/8/8/8/8 b - - 0 1', tip: 'Keep your rook on your third rank until the pawn advances. Then go behind it and check from far away.' },
];

export default function train(app, [kind = 'endgames']) {
  if (kind === 'coords') return coords(app);
  const done = store.get('egDone', {});
  html(app, `<a class="crumb" href="#/">${icon('chevLeft', 'sm')}Home</a>
    <div class="ph"><div><h1>Endgame trainer</h1><p class="sub">Play key endgames against Stockfish until you can do them blind. Win the won ones, hold the drawn ones. Every club player needs these six.</p></div>
      <div class="actions"><span class="tag">${Object.keys(done).filter(k => ENDGAMES.some(e => e.id === k)).length}/${ENDGAMES.length} done</span></div></div>
    <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(240px,1fr))">${ENDGAMES.map(e => {
      const side = e.fen.split(' ')[1];
      return `<a class="card lcard eg ${done[e.id] ? 'done' : ''}" href="#/board?fen=${encodeURIComponent(e.fen)}&play=${side}&goal=${e.goal}&id=${e.id}&title=${encodeURIComponent(e.title)}">
        <div style="pointer-events:none">${miniBoard(e.fen, side === 'w' ? 'white' : 'black')}</div>
        <span class="t">${esc(e.title)}</span><span class="d">${esc(e.tip)}</span>
        <span class="meta"><span class="tag ${e.goal === 'win' ? 'good' : ''}">${e.goal === 'win' ? 'Win it' : 'Hold the draw'}</span><span class="tag">${e.level}</span>${done[e.id] ? `<span class="tag good" style="margin-left:auto">${icon('check', 'sm')}Done</span>` : ''}</span></a>`; }).join('')}</div>
    <p class="small muted" style="margin-top:var(--s4)">Want another position? Paste any FEN on the <a href="#/board">analysis board</a> and press Play vs Stockfish.</p>`);
}

// Board vision: a square name appears, click it. 30 seconds.
function coords(app) {
  let side = store.get('cvSide', 'white'), running = false, score = 0, target = '', t0 = 0, timer = null, miss = 0;
  const best = () => store.get('cvBest', {})[side] || 0;
  html(app, `<a class="crumb" href="#/">${icon('chevLeft', 'sm')}Home</a>
    <div class="ph"><div><h1>Board vision</h1><p class="sub">A square appears. Click it as fast as you can. Knowing the squares without thinking makes calculation and notation much easier.</p></div></div>
    <div class="play"><div class="bcol"><div class="cv-wrap"><div id="cvb"></div><div class="cv-target" id="cvt"></div></div></div>
      <div class="side auto stack"><div class="card stack"><div class="row between"><span class="label">Play as</span>${seg('side', [{ value: 'white', label: 'White' }, { value: 'black', label: 'Black' }], side)}</div>
        <div class="row nw" style="gap:var(--s5)"><div><div class="xs muted">Score</div><b class="big" id="sc">0</b></div><div><div class="xs muted">Time</div><b class="big mono" id="tm">30</b></div><div><div class="xs muted">Best</div><b class="big" id="bs">${best()}</b></div></div>
        <button class="btn pri" id="go">${icon('target', 'sm')}Start</button>
        <p class="xs muted">Tip: say the square out loud as you click. Coordinates are hidden on the board while you play.</p></div></div></div>`);
  const b = createBoard($('#cvb', app), { orientation: side });
  b.set({ fen: '8/8/8/8/8/8/8/8 w - - 0 1', orientation: side });
  // Read the clicked square from the pointer position (chessground does not report clicks on empty squares).
  $('#cvb', app).addEventListener('pointerdown', e => {
    const r = $('#cvb cg-board', app)?.getBoundingClientRect(); if (!r) return;
    const fx = Math.floor(((e.clientX - r.left) / r.width) * 8), fy = Math.floor(((e.clientY - r.top) / r.height) * 8);
    if (fx < 0 || fx > 7 || fy < 0 || fy > 7) return;
    const white = b.orientation() === 'white';
    click('abcdefgh'[white ? fx : 7 - fx] + (white ? 8 - fy : fy + 1));
  });
  bindSegs(app, (k, v) => { if (running) return; side = v; store.set('cvSide', v); b.set({ fen: '8/8/8/8/8/8/8/8 w - - 0 1', orientation: v }); $('#bs', app).textContent = best(); });
  const rnd = () => { let s; do { s = 'abcdefgh'[Math.floor(Math.random() * 8)] + (1 + Math.floor(Math.random() * 8)); } while (s === target); return s; };
  function next() { target = rnd(); $('#cvt', app).textContent = target; $('#cvt', app).classList.remove('pop'); void $('#cvt', app).offsetWidth; $('#cvt', app).classList.add('pop'); }
  function click(sq) {
    if (!running) return;
    if (sq === target) { score++; $('#sc', app).textContent = score; b.shapes([{ orig: sq, brush: 'green' }]); next(); }
    else { miss++; b.shapes([{ orig: sq, brush: 'red' }, { orig: target, brush: 'green' }]); }
  }
  $('#go', app).onclick = () => {
    if (running) return; running = true; score = 0; miss = 0; $('#sc', app).textContent = 0; t0 = Date.now(); next();
    $('#go', app).disabled = true;
    timer = setInterval(() => {
      const left = Math.max(0, 30 - Math.floor((Date.now() - t0) / 1000)); $('#tm', app).textContent = left;
      if (left > 0) return;
      clearInterval(timer); running = false; $('#cvt', app).textContent = ''; b.shapes([]);
      const isBest = score > best();
      if (isBest) store.update('cvBest', {}, x => { x[side] = score; return x; });
      if (score) logActivity('tr');
      $('#bs', app).textContent = best(); $('#go', app).disabled = false; $('#go', app).innerHTML = `${icon('retry', 'sm')}Again`;
      $('#cvt', app).innerHTML = `<span class="cv-res">${score} ${isBest ? '<small>New best</small>' : `<small>${miss === 1 ? '1 miss' : miss + ' misses'}</small>`}</span>`;
    }, 200);
  };
  return () => clearInterval(timer);
}
