// chess.com public API (CORS-enabled). Docs: https://www.chess.com/news/view/published-data-api
const API = 'https://api.chess.com/pub/player/';
const cache = new Map();
async function getJson(url) {
  if (cache.has(url)) return cache.get(url);
  const r = await fetch(url);
  if (r.status === 404) throw new Error('Player not found on chess.com. Check the username.');
  if (!r.ok) throw new Error(`chess.com answered ${r.status}. Try again in a minute.`);
  const j = await r.json(); cache.set(url, j); return j;
}
export function parseGameUrl(s) {
  const m = /chess\.com\/(?:analysis\/)?(?:game\/)?(live|daily)\/(?:game\/)?(\d+)/i.exec(s) || /chess\.com\/game\/(live|daily)\/(\d+)/i.exec(s);
  return m ? { type: m[1].toLowerCase(), id: m[2] } : null;
}
export async function archives(user) {
  return (await getJson(`${API}${encodeURIComponent(user.toLowerCase())}/games/archives`)).archives || [];
}
export async function monthGames(url) { return (await getJson(url)).games || []; }
export async function recentGames(user, n = 40) {
  const arcs = await archives(user); const out = [];
  for (let i = arcs.length - 1; i >= 0 && out.length < n; i--) out.push(...(await monthGames(arcs[i])).reverse());
  return out.filter(g => g.rules === 'chess').slice(0, n);
}
export async function findGame(user, id, maxMonths = 36, onProgress) {
  const arcs = await archives(user);
  for (let i = arcs.length - 1, k = 0; i >= 0 && k < maxMonths; i--, k++) {
    onProgress?.(arcs[i].split('/').slice(-2).join('-'));
    const g = (await monthGames(arcs[i])).find(g => g.url && g.url.endsWith('/' + id));
    if (g) return g;
  }
  return null;
}
export async function playerStats(user) { return getJson(`${API}${encodeURIComponent(user.toLowerCase())}/stats`); }
export async function allGames(user, months = 6, onProgress) {
  const arcs = (await archives(user)).slice(-months); const out = [];
  for (const a of arcs) { onProgress?.(a.split('/').slice(-2).join('-')); out.push(...await monthGames(a)); }
  return out.filter(g => g.rules === 'chess');
}
