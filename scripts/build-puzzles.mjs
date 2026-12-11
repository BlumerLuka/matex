// Picks a high-quality sample from the Lichess puzzle database (CC0).
// Input: data-src/puzzles.csv.zst  Output: public/puzzles.json
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { writeFileSync, mkdirSync } from 'node:fs';
const PER_BUCKET = 550, PER_THEME = 300;
const THEMES = `advancedPawn anastasiaMate arabianMate attackingF2F7 attraction backRankMate bishopEndgame bodenMate capturingDefender
clearance defensiveMove deflection discoveredAttack doubleBishopMate doubleCheck dovetailMate enPassant endgame exposedKing fork
hangingPiece hookMate interference intermezzo kingsideAttack knightEndgame mateIn1 mateIn2 mateIn3 mateIn4 opening pawnEndgame pin
promotion queenEndgame quietMove rookEndgame sacrifice skewer smotheredMate trappedPiece underPromotion xRayAttack zugzwang middlegame`.split(/\s+/);
const buckets = new Map(), themes = new Map(), seen = new Map();
const res = (map, key, cap, item, n) => {
  let r = map.get(key); if (!r) map.set(key, r = { n: 0, items: [] });
  r.n++;
  if (r.items.length < cap) r.items.push(item);
  else { const j = Math.floor(Math.random() * r.n); if (j < cap) r.items[j] = item; }
};
const z = spawn('zstd', ['-dc', 'data-src/puzzles.csv.zst']);
const rl = createInterface({ input: z.stdout });
let n = 0;
for await (const line of rl) {
  if (!n++) continue;
  const [id, fen, moves, rating, rd, pop, plays, th] = line.split(',');
  const r = +rating;
  if (+pop < 85 || +plays < 500 || +rd > 90 || r < 500 || r > 2800) continue;
  const item = [id, fen, moves, r, th];
  res(buckets, Math.floor(r / 100), PER_BUCKET, item);
  if (r >= 700 && r <= 2400) for (const t of th.split(' ')) if (THEMES.includes(t)) res(themes, t, PER_THEME, item);
}
for (const m of [buckets, themes]) for (const { items } of m.values()) for (const it of items) seen.set(it[0], it);
const all = [...seen.values()].sort((a, b) => a[3] - b[3]);
mkdirSync('public', { recursive: true });
writeFileSync('public/puzzles.json', JSON.stringify(all));
console.log(`scanned ${n} rows, kept ${all.length}`);
for (const t of THEMES) console.log(t, themes.get(t)?.n ?? 0);
