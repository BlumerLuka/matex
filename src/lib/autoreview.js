// Automatic reviews: every new chess.com game is analysed in the background while Matex is open.
// Only games that end after this was first switched on (no backfill). Uses a second engine that waits
// whenever a page needs the main engine.
import { recentGames } from './chesscom.js';
import { parseGame, runAnalysis, saveSummary, bgEngine } from './analysis.js';
import { store } from './store.js';
import { username } from './profile.js';
import { toast } from '../ui.js';

let running = false;
export const reviewing = { id: null, left: 0, batch: false }; // batch: a review asked for on the Improve page
const emit = () => window.dispatchEvent(new CustomEvent('autoreview', { detail: { ...reviewing } }));

// days: also review older unreviewed games from the last N days (the Improve page asks for this).
let queued = null; // a request made while a review was running; it runs right after
export async function checkNewGames(opts = {}) {
  const { days = 0, limit = 0 } = opts;
  const user = username();
  if (!user || !store.get('onboarded')) return;
  if (running) { if (days) queued = opts; return; }
  running = true;
  try {
    let since = store.get('autoFrom');
    if (!since) { since = Date.now(); store.set('autoFrom', since); }
    if (days) since = Math.min(since, Date.now() - days * 864e5);
    const done = store.get('analysed', {});
    // Newest first, so the latest games (and your plan) are up to date soonest. Looks back 60 games (or the
    // latest `limit` from the Improve page), not 20:
    // a busy blitz session easily has more games than that between two visits.
    const todo = (await recentGames(user, limit || 60))
      .filter(g => g.end_time * 1000 > since && g.url && !done[g.url.split('/').pop()]?.full);
    reviewing.left = todo.length; reviewing.batch = !!days; emit();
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
  running = false;
  if (queued) { const q = queued; queued = null; return checkNewGames(q); }
  reviewing.id = null; reviewing.left = 0; reviewing.batch = false; emit();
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
