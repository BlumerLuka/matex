// Automatic reviews: every new chess.com game is analysed in the background while Matex is open.
// Only games that end after this was first switched on (no backfill). Uses a second engine that waits
// whenever a page needs the main engine.
import { recentGames } from './chesscom.js';
import { parseGame, runAnalysis, saveSummary, bgEngine } from './analysis.js';
import { store } from './store.js';
import { username } from './profile.js';
import { toast } from '../ui.js';

let running = false;
export const reviewing = { id: null, left: 0 };
const emit = () => window.dispatchEvent(new CustomEvent('autoreview', { detail: { ...reviewing } }));

export async function checkNewGames() {
  const user = username();
  if (running || !user || !store.get('onboarded')) return;
  running = true;
  try {
    let since = store.get('autoFrom');
    if (!since) { since = Date.now(); store.set('autoFrom', since); }
    const done = store.get('analysed', {});
    const todo = (await recentGames(user, 20))
      .filter(g => g.end_time * 1000 > since && g.url && !done[g.url.split('/').pop()]?.full)
      .reverse(); // oldest first
    reviewing.left = todo.length; emit();
    for (const g of todo) {
      const id = g.url.split('/').pop();
      if (store.get('analysed', {})[id]?.full) { reviewing.left--; continue; }
      reviewing.id = id; emit();
      const G = await parseGame(g.pgn, user);
      await runAnalysis(G, { id, eng: bgEngine });
      const sum = saveSummary(G, { id, url: g.url, timeClass: g.time_class, endTime: g.end_time * 1000 });
      store.update('newReviews', [], l => [id, ...l.filter(x => x !== id)].slice(0, 20));
      reviewing.left--; reviewing.id = null; emit();
      toast(`Your game against ${sum.opp} is reviewed: ${sum.acc != null ? sum.acc.toFixed(0) + '% accuracy' : 'open it on Games'}.`, 5000);
    }
  } catch (e) { console.warn('auto review', e.message); }
  reviewing.id = null; reviewing.left = 0; emit();
  running = false;
}
export const markSeen = id => store.update('newReviews', [], l => l.filter(x => x !== id));

// Watch chess.com for new games. Pages listen for 'newgames' and add them to what they show,
// and every new game starts its review straight away.
let lastSeen = 0;
async function watch() {
  const user = username();
  if (document.hidden || !user) return;
  try {
    const gs = await recentGames(user, 10);
    const latest = gs.reduce((m, g) => Math.max(m, g.end_time || 0), 0);
    if (lastSeen && latest > lastSeen) {
      window.dispatchEvent(new CustomEvent('newgames', { detail: gs.filter(g => g.end_time > lastSeen) }));
      checkNewGames();
    }
    lastSeen = Math.max(lastSeen, latest);
  } catch {}
}
let started = false;
export function startAutoReview() {
  if (started) return; started = true;
  checkNewGames(); watch();
  setInterval(watch, 30 * 1000);
  setInterval(checkNewGames, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { watch(); checkNewGames(); } });
}
