// Search across the curated openings (full courses) and every named Lichess line, by name, ECO code or moves.
import { OPENINGS } from './lessons.js';
import { buildTree, commonPrefixFen } from './optree.js';
import { namedLines } from './openings-db.js';

export const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const ALIAS = {
  petroff: 'petrov', russian: 'petrov', spanish: 'ruy lopez', kid: 'kings indian defense', kia: 'kings indian attack',
  qgd: 'queens gambit declined', qga: 'queens gambit accepted', qg: 'queens gambit', gruenfeld: 'grunfeld', giuoco: 'italian',
  defence: 'defense', centre: 'center', morra: 'smith morra', hippo: 'hippopotamus', ckd: 'caro kann', bdg: 'blackmar diemer',
};
const SAN = /^([kqrbn]?[a-h]?[1-8]?x?[a-h][1-8](=?[qrbn])?|o-o(-o)?)$/;
const cleanMove = t => t.toLowerCase().replace(/0/g, 'o').replace(/[+#!?]/g, '');
const PARTIAL = /^([kqrbn]|[kqrbn]?[a-h]?[1-8]?x?[a-h]?|o-?o?-?o?)$/;

// Parse "1. e4 c5 2.Nf3" into move tokens; null when the query is not a move list.
function moveQuery(q) {
  const toks = q.replace(/\d+\s*\.+/g, ' ').split(/[\s,]+/).map(cleanMove).filter(Boolean);
  if (!toks.length || !SAN.test(toks[0])) return null;
  const last = toks.at(-1);
  if (!toks.slice(0, -1).every(t => SAN.test(t))) return null;
  if (SAN.test(last)) return { toks, partial: false };
  if (PARTIAL.test(last)) return { toks, partial: true };
  return null;
}
const movesMatch = (sans, mq) => {
  const { toks, partial } = mq;
  if (sans.length < toks.length) return false;
  for (let i = 0; i < toks.length; i++) {
    const s = cleanMove(sans[i]);
    if (i === toks.length - 1 && partial ? !s.startsWith(toks[i]) : s !== toks[i]) return false;
  }
  return true;
};
// Damerau distance <= 1
function near(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  if (i === a.length && i === b.length) return true;
  if (a.slice(i + 1) === b.slice(i + 1)) return true; // substitution
  if (a.slice(i + 1) === b.slice(i)) return true; // extra char in a
  if (a.slice(i) === b.slice(i + 1)) return true; // extra char in b
  return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
}
function wordScore(q, words) {
  let best = 0;
  for (const w of words) {
    let s = 0;
    if (w === q) s = 3; else if (w.startsWith(q)) s = 2.2;
    else if (q.length >= 4 && w.includes(q)) s = 1.2;
    else if (q.length >= 4 && (near(q, w) || (w.length > q.length && near(q, w.slice(0, q.length))))) s = 1;
    if (s > best) best = s;
  }
  return best;
}
const expand = q => norm(q).split(' ').filter(Boolean).flatMap(w => (ALIAS[w] || w).split(' '));
function nameScore(qw, words, famWords) {
  let total = 0;
  for (const q of qw) {
    const s = wordScore(q, words); if (!s) return 0;
    total += s + (wordScore(q, famWords) >= 2.2 ? 0.6 : 0);
  }
  return total;
}

let cur = null;
function curatedItems() {
  if (cur) return cur;
  cur = OPENINGS.map(o => {
    const { lines } = buildTree(o);
    const ms = lines.map(l => l.parsed.moves);
    let k = 0; while (ms.length && ms.every(m => m[k] && m[k].san === ms[0][k].san)) k++;
    const text = norm([o.name, ...(o.explorer || []), o.id.replace(/-/g, ' ')].join(' '));
    return { curated: true, id: o.id, name: o.name, eco: o.eco || '', side: o.side, sans: ms[0] ? ms[0].slice(0, k).map(m => m.san) : [], allSans: ms.map(m => m.map(x => x.san)), fen: commonPrefixFen(lines), words: [...new Set(text.split(' '))], fam: norm(o.name).split(' ') };
  });
  return cur;
}
const ecoIn = (eco, range) => { if (!range) return false; const [a, b = a] = range.toUpperCase().split('-'); const e = eco.toUpperCase(); return e >= a && e <= b; };

let idx = null;
async function index() {
  if (idx) return idx;
  idx = (await namedLines()).map(r => { const n = norm(r.name); const fam = norm(r.name.split(':')[0]); return { ...r, words: n.split(' '), fam: fam.split(' '), nlen: n.length }; });
  return idx;
}
export function warmSearch() { index(); }

// Returns [{ curated, id|key, eco, name, sans, fen, side }], best first.
export async function searchOpenings(query) {
  const q = query.trim(); if (!q) return [];
  const rows = await index(); const curated = curatedItems();
  const out = [];
  if (/^[a-e]\d\d$/i.test(q)) {
    out.push(...curated.filter(c => ecoIn(q, c.eco)));
    out.push(...rows.filter(r => r.eco.toUpperCase() === q.toUpperCase()).sort((a, b) => a.sans.length - b.sans.length));
    return out;
  }
  const mq = moveQuery(q);
  if (mq) {
    out.push(...curated.filter(c => c.allSans.some(s => movesMatch(s, mq))));
    const hits = rows.filter(r => movesMatch(r.sans, mq)).sort((a, b) => a.sans.length - b.sans.length || a.nlen - b.nlen);
    return [...out, ...hits];
  }
  const qw = expand(q); if (!qw.length) return [];
  const cs = curated.map(c => [c, nameScore(qw, c.words, c.fam)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  const scored = [];
  for (const r of rows) { const s = nameScore(qw, r.words, r.fam); if (s) scored.push([r, s - r.nlen * 0.012 - r.sans.length * 0.03]); }
  scored.sort((a, b) => b[1] - a[1]);
  // One row per name in name search; the other move orders are listed on the opening page.
  const seen = new Set(); const hits = [];
  for (const [r] of scored) { if (seen.has(r.name)) continue; seen.add(r.name); hits.push(r); }
  return [...cs, ...hits];
}
