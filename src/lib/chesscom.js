// chess.com public API (CORS-enabled). Docs: https://www.chess.com/news/view/published-data-api
const API = 'https://api.chess.com/pub/player/';
const cache = new Map();
// Past months never change, so they are kept for the whole visit. The archive list, the current month and
// ratings are fetched again after a minute, so new games show up without reloading the page.
const thisMonth = () => { const d = new Date(); return `/${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, '0')}`; };
const ttl = url => (/\/games\/\d{4}\/\d{2}$/.test(url) ? (url.endsWith(thisMonth()) ? 15e3 : Infinity) : /\/(archives|stats)$/.test(url) ? 15e3 : Infinity);
async function getJson(url) {
  const c = cache.get(url);
  if (c && Date.now() - c.t < ttl(url)) return c.j;
  // Lists that change (this month, archives, ratings) get a changing extra parameter. chess.com's servers
  // sometimes get stuck on the plain address and never answer (Dec 2026), while any fresh address works.
  // Each try gives up after 12 seconds, then tries once more with a new address.
  const live = ttl(url) !== Infinity;
  let lastErr;
  for (let attempt = 0; attempt < 2; attempt++) {
    const u = live ? `${url}?_=${Math.floor(Date.now() / 15e3)}${attempt ? 'r' + Math.random().toString(36).slice(2, 6) : ''}` : attempt ? `${url}?_=r${Date.now()}` : url;
    const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 12e3);
    try {
      const r = await fetch(u, { signal: ctl.signal });
      if (r.status === 404) throw Object.assign(new Error('Player not found on chess.com. Check the username.'), { final: true });
      if (!r.ok) throw new Error(`chess.com answered ${r.status}. Try again in a minute.`);
      const j = await r.json(); cache.set(url, { t: Date.now(), j }); return j;
    } catch (e) {
      lastErr = e.name === 'AbortError' ? new Error('chess.com is not answering right now. Try again in a minute.') : e;
      if (e.final) break;
    } finally { clearTimeout(timer); }
  }
  if (c) return c.j; // keep showing what we had rather than an error
  throw lastErr;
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
  for (let i = arcs.length - 1; i >= 0 && out.length < n; i--) out.push(...[...(await monthGames(arcs[i]))].reverse()); // copy first: reversing the cached list in place flipped its order on every other call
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
export async function player(user) { return getJson(`${API}${encodeURIComponent(user.toLowerCase())}`); }
// Normalised game row for lists.
export function gameRow(g, user) {
  const lu = user.toLowerCase();
  const meW = g.white.username.toLowerCase() === lu;
  const me = meW ? g.white : g.black, them = meW ? g.black : g.white;
  const DR = ['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient'];
  const res = me.result === 'win' ? 'w' : DR.includes(me.result) ? 'd' : 'l';
  const moves = Math.ceil(((g.pgn || '').split(/\n\n/)[1] || '').replace(/\{[^}]*\}/g, '').replace(/\d+\.\.\./g, '').split(/\s+/).filter(t => t && !/^\d+\.$/.test(t) && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(t)).length / 2);
  return {
    id: (g.url || '').split('/').pop(), url: g.url, pgn: g.pgn, tc: g.time_class, timeControl: g.time_control, rated: g.rated,
    white: { name: g.white.username, rating: g.white.rating }, black: { name: g.black.username, rating: g.black.rating },
    meW, res, how: res === 'w' ? them.result : me.result, rating: me.rating, oppRating: them.rating, end: g.end_time * 1000, moves,
    accW: g.accuracies?.white ?? null, accB: g.accuracies?.black ?? null,
    opening: (g.eco || '').split('/').pop().replace(/-/g, ' ').replace(/\s\d.*$/, ''),
  };
}
