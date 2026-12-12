// Stockfish 17.1 (lite, single-threaded WASM) in a Web Worker, with a simple job queue.
// Scores are converted to White's point of view: { cp } or { mate } (positive = good for White).
const ENGINE_URL = `${import.meta.env.BASE_URL}engine/stockfish-17.1-lite-single-03e3232.js`;

export class Engine {
  constructor() { this.queue = []; this.busy = false; this.worker = null; this.ready = null; }
  start() {
    if (this.ready) return this.ready;
    this.worker = new Worker(ENGINE_URL);
    this.ready = new Promise(res => {
      const onReady = e => { if (String(e.data).startsWith('readyok')) { this.worker.removeEventListener('message', onReady); res(); } };
      this.worker.addEventListener('message', onReady);
      this.send('uci'); this.send('setoption name Hash value 64'); this.send('isready');
    });
    this.worker.addEventListener('message', e => this.onLine(String(e.data)));
    return this.ready;
  }
  send(c) { this.worker.postMessage(c); }
  // opts: { depth, multipv, movetime, onInfo }
  analyse(fen, opts = {}) {
    return new Promise((resolve, reject) => { this.queue.push({ fen, opts, resolve, reject }); this.pump(); });
  }
  cancelAll() {
    for (const j of this.queue) j.reject(new Error('cancelled'));
    this.queue = [];
    if (this.current) { this.current.cancelled = true; this.send('stop'); }
  }
  async pump() {
    if (this.busy || !this.queue.length) return;
    this.busy = true;
    await this.start();
    const job = this.current = this.queue.shift();
    job.lines = {};
    const { depth = 14, multipv = 1, movetime = 4000 } = job.opts;
    this.send(`setoption name MultiPV value ${multipv}`);
    this.send(`position fen ${job.fen}`);
    this.send(`go depth ${depth} movetime ${movetime}`);
  }
  onLine(line) {
    const job = this.current; if (!job) return;
    if (line.startsWith('info') && line.includes(' pv ') && line.includes(' score ')) {
      const stmWhite = job.fen.split(' ')[1] === 'w';
      const mp = +(/ multipv (\d+)/.exec(line) || [0, 1])[1];
      const depth = +/ depth (\d+)/.exec(line)[1];
      const cp = / score cp (-?\d+)/.exec(line), mate = / score mate (-?\d+)/.exec(line);
      if (/ (lowerbound|upperbound)/.test(line)) return;
      const score = cp ? { cp: (stmWhite ? 1 : -1) * +cp[1] } : { mate: (stmWhite ? 1 : -1) * +mate[1] };
      job.lines[mp] = { multipv: mp, depth, ...score, pv: line.split(' pv ')[1].trim().split(' ') };
      job.opts.onInfo?.(Object.values(job.lines));
    } else if (line.startsWith('bestmove')) {
      this.current = null; this.busy = false;
      const lines = Object.values(job.lines).sort((a, b) => a.multipv - b.multipv);
      if (job.cancelled) job.reject(new Error('cancelled'));
      else job.resolve({ lines, best: line.split(' ')[1] });
      this.pump();
    }
  }
}
export const engine = new Engine();

// Win probability (0-100) for White, Lichess formula.
export function winPct(score) {
  if (!score) return 50;
  if (score.mate !== undefined && score.mate !== null) return score.mate > 0 ? 100 : score.mate < 0 ? 0 : 50;
  const cp = Math.max(-1500, Math.min(1500, score.cp));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
}
export function fmtScore(s) {
  if (!s) return '';
  if (s.mated) return '#';
  if (s.mate !== undefined && s.mate !== null) return s.mate === 0 ? '#' : `${s.mate > 0 ? '' : '-'}M${Math.abs(s.mate)}`;
  const v = s.cp / 100; return (v > 0 ? '+' : '') + v.toFixed(1);
}
