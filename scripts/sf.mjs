// Usage: node scripts/sf.mjs "<fen>" [depth=18] [multipv=3]
// Prints Stockfish's top lines in SAN with evals from White's point of view.
import { spawn } from 'node:child_process';
import { Chess } from 'chess.js';
const [fen, depth = '18', multipv = '3'] = process.argv.slice(2);
const eng = spawn('node', [new URL('../node_modules/stockfish/src/stockfish-17.1-lite-single-03e3232.js', import.meta.url).pathname]);
const lines = {};
let buf = '';
eng.stdout.on('data', d => {
  buf += d; let i;
  while ((i = buf.indexOf('\n')) >= 0) {
    const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
    if (l.startsWith('info') && l.includes(' pv ') && l.includes(`depth ${depth} `)) {
      const mp = +(/multipv (\d+)/.exec(l) || [0, 1])[1];
      lines[mp] = l;
    }
    if (l.startsWith('bestmove')) { print(); eng.kill(); }
  }
});
function print() {
  const stm = fen.split(' ')[1];
  for (const k of Object.keys(lines).sort()) {
    const l = lines[k];
    const cp = /score cp (-?\d+)/.exec(l), mate = /score mate (-?\d+)/.exec(l);
    let ev = cp ? (+cp[1] / 100) * (stm === 'w' ? 1 : -1) : null;
    let evs = cp ? (ev > 0 ? '+' : '') + ev.toFixed(2) : `mate ${(+mate[1]) * (stm === 'w' ? 1 : -1) > 0 ? '' : '-'}${Math.abs(+mate[1])} (${(+mate[1]) > 0 ? 'side to move mates' : 'side to move gets mated'})`;
    const pv = l.split(' pv ')[1].split(' ');
    const c = new Chess(fen); const san = [];
    for (const u of pv.slice(0, 12)) { try { san.push(c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san); } catch { break; } }
    console.log(`#${k} ${evs}  ${san.join(' ')}`);
  }
}
eng.stdin.write(`uci\nsetoption name MultiPV value ${multipv}\nposition fen ${fen}\ngo depth ${depth}\n`);
