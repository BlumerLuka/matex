import { readdirSync } from 'node:fs';
import { Chess, validateFen } from 'chess.js';
import { parseLine, START_FEN } from '../src/lib/line.js';
const dir = new URL('../src/content/', import.meta.url);
let errors = 0, count = 0;
const ids = new Set();
const err = (where, msg) => { errors++; console.log(`✗ ${where}: ${msg}`); };
const files = [...readdirSync(dir).filter(f => f.endsWith('.js')), ...readdirSync(new URL('openings/', dir)).filter(f => f.endsWith('.js')).map(f => 'openings/' + f)];
for (const f of files) {
  const mod = (await import(new URL(f, dir))).default;
  const items = Array.isArray(mod) ? mod : [mod];
  for (const it of items) {
    count++;
    if (ids.has(it.id)) err(f, `duplicate id ${it.id}`); ids.add(it.id);
    if (it.lines) {
      for (const l of it.lines) { const r = parseLine(START_FEN, l.moves); if (r.error) err(`${it.id} / ${l.name}`, r.error); else if (/[{}]/.test(r.moves.map(m => m.comment).join(''))) err(`${it.id} / ${l.name}`, 'stray brace'); }
    }
    for (const [i, s] of (it.steps || []).entries()) {
      const w = `${it.id} step ${i + 1}`;
      if (!s.fen) { if (s.moves || s.quiz) err(w, 'moves/quiz without fen'); continue; }
      const fen = s.fen === 'start' ? START_FEN : s.fen;
      const v = validateFen(fen); if (!v.ok) { err(w, `bad FEN ${fen}: ${v.error}`); continue; }
      try { new Chess(fen); } catch (e) { err(w, `FEN rejected: ${e.message}`); continue; }
      for (const k of ['moves', 'quiz']) if (s[k]) { const r = parseLine(fen, s[k]); if (r.error) err(`${w} ${k}`, r.error); else if (!r.moves.length) err(`${w} ${k}`, 'empty'); }
      for (const a of s.arrows || []) if (!/^[a-h][1-8]$/.test(a[0]) || !/^[a-h][1-8]$/.test(a[1])) err(w, `bad arrow ${a}`);
    }
  }
}
console.log(`${count} items checked, ${errors} errors`);
process.exit(errors ? 1 : 0);
