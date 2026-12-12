// Lazy-loaded Lichess opening names (public/openings.json)
let data = null;
export async function openingsData() {
  if (!data) data = fetch(`${import.meta.env.BASE_URL}openings.json`).then(r => r.json());
  return data;
}
let idx = null;
export async function bookIndex() {
  if (idx) return idx;
  const { list } = await openingsData();
  idx = new Map();
  for (const [, name, , epd] of list) idx.set(epd, name);
  return idx;
}
export async function openingName(fen) { return (await bookIndex()).get(fen.split(' ').slice(0, 4).join(' ')) || null; }

// Every named line with a stable, URL-safe key (slug of the name, plus -2, -3 for other move orders of the same name).
export const slugify = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const sansOf = pgn => pgn.replace(/\d+\.+/g, ' ').trim().split(/\s+/).filter(Boolean);
let named = null;
export async function namedLines() {
  if (named) return named;
  const { list } = await openingsData();
  const seen = new Map();
  named = list.map(([eco, name, pgn, epd], i) => {
    const base = slugify(name); const n = (seen.get(base) || 0) + 1; seen.set(base, n);
    return { i, eco, name, pgn, epd, sans: sansOf(pgn), key: n > 1 ? `${base}-${n}` : base };
  });
  return named;
}
export async function lineByKey(key) { return (await namedLines()).find(r => r.key === key) || null; }
