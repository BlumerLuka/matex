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
