// localStorage helpers. Everything lives in the browser; when signed in, lib/sync.js copies it to the account.
const P = 'ct:';
const listeners = [];
export const onStoreSet = fn => listeners.push(fn);
const NO_SYNC = k => k.startsWith('an:') || k === 'anKeys' || k === '_ts' || k === 'pzSeen';
function stamp(k) {
  if (NO_SYNC(k)) return;
  try { const ts = JSON.parse(localStorage.getItem(P + '_ts') || '{}'); ts[k] = Date.now(); localStorage.setItem(P + '_ts', JSON.stringify(ts)); } catch {}
  listeners.forEach(f => f(k));
}
export const store = {
  get(k, d = null) { try { const v = localStorage.getItem(P + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v, { silent = false } = {}) { try { localStorage.setItem(P + k, JSON.stringify(v)); if (!silent) stamp(k); } catch (e) { console.warn('storage full?', e); } },
  update(k, d, fn) { const v = fn(store.get(k, d)); store.set(k, v); return v; },
  keys() { return Object.keys(localStorage).filter(k => k.startsWith(P)).map(k => k.slice(P.length)).filter(k => !NO_SYNC(k)); },
  stamps() { return store.get('_ts', {}); },
};
export const getUser = () => store.get('profile', {}).username ?? store.get('username', '');
