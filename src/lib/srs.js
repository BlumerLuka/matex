// Spaced repetition (Leitner boxes). Intervals in days per box.
import { store } from './store.js';
const DAYS = [0, 1, 3, 7, 16, 35, 90];
const DAY = 864e5;
export function schedule(item, correct) {
  const box = correct ? Math.min((item.box || 0) + 1, DAYS.length - 1) : 0;
  return { ...item, box, due: Date.now() + (correct ? DAYS[box] * DAY : 10 * 60 * 1000), seen: (item.seen || 0) + 1 };
}
// Mistakes deck: positions from your own games
export function addToDeck(item) {
  store.update('deck', {}, d => { if (!d[item.id]) d[item.id] = { ...item, box: 0, due: Date.now(), added: Date.now() }; return d; });
}
export const deck = () => store.get('deck', {});
export function deckDue() { const now = Date.now(); return Object.values(deck()).filter(x => x.due <= now).sort((a, b) => a.due - b.due); }
export function updateDeck(id, correct) { store.update('deck', {}, d => { if (d[id]) d[id] = schedule(d[id], correct); return d; }); }
