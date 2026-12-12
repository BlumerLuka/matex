// Daily activity log: drives the streak, the 4-week calendar and the daily plan on the home page.
import { store } from './store.js';

export const dayKey = (d = new Date()) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
// kind: pz (puzzle), rush, op (opening practice), ls (lesson), gm (game reviewed), tr (trainer)
export function logActivity(kind, n = 1) {
  store.update('activity', {}, a => {
    const k = dayKey(); const d = a[k] || {}; d[kind] = (d[kind] || 0) + n; a[k] = d;
    const keys = Object.keys(a).sort(); for (const old of keys.slice(0, Math.max(0, keys.length - 400))) delete a[old];
    return a;
  });
}
export const today = () => store.get('activity', {})[dayKey()] || {};
export const total = d => Object.values(d || {}).reduce((a, b) => a + b, 0);
export function streak() {
  const a = store.get('activity', {}); let n = 0; const d = new Date();
  if (!total(a[dayKey(d)])) d.setDate(d.getDate() - 1); // today not done yet: count up to yesterday
  while (total(a[dayKey(d)])) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
export function lastDays(n = 28) {
  const a = store.get('activity', {}); const out = []; const d = new Date(); d.setDate(d.getDate() - n + 1);
  for (let i = 0; i < n; i++) { out.push([dayKey(d), total(a[dayKey(d)]), new Date(d)]); d.setDate(d.getDate() + 1); }
  return out;
}
