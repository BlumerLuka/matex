// Tiny localStorage helpers. Everything is stored in the browser only.
const P = 'ct:';
export const store = {
  get(k, d = null) { try { const v = localStorage.getItem(P + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(P + k, JSON.stringify(v)); } catch (e) { console.warn('storage full?', e); } },
  update(k, d, fn) { const v = fn(store.get(k, d)); store.set(k, v); return v; },
};
export const getUser = () => store.get('username', '');
export const setUser = u => store.set('username', (u || '').trim());
