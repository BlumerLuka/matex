// Optional accounts: email + password via Supabase. Progress stays in localStorage and is copied
// to one row per user (table "progress"). Merge rule: per key, the newest write wins.
import { store, onStoreSet } from './store.js';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../config.js';

export const syncEnabled = () => !!(SUPABASE_URL && SUPABASE_ANON_KEY);
let sb = null, session = null, timer = null, pulling = false, recovery = false;
const listeners = new Set();
export const onAuth = fn => { listeners.add(fn); return () => listeners.delete(fn); };
const emit = () => listeners.forEach(f => f(session));
export const currentUser = () => session?.user || null;
export const inRecovery = () => recovery;
const home = () => location.origin + location.pathname;
let pullP = Promise.resolve();
// Resolves when the latest pull of your saved progress has finished (after sign-in or page load).
export const whenPulled = () => pullP;

export async function client() {
  if (!syncEnabled()) return null;
  if (!sb) { const { createClient } = await import('@supabase/supabase-js'); sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { flowType: 'implicit', detectSessionInUrl: true, persistSession: true } }); }
  return sb;
}
export async function initSync() {
  const c = await client(); if (!c) return;
  c.auth.onAuthStateChange((e, s) => {
    const was = session?.user?.id; session = s;
    if (e === 'PASSWORD_RECOVERY') recovery = true;
    if (s && s.user.id !== was) pullP = pull();
    emit();
  });
  const { data } = await c.auth.getSession(); session = data.session;
  if (session) pullP = pull();
  emit();
  onStoreSet(() => { if (session && !pulling) { clearTimeout(timer); timer = setTimeout(push, 2500); } });
  window.addEventListener('beforeunload', () => { if (timer) { clearTimeout(timer); push(); } });
}
export async function signUp(email, password) {
  const c = await client(); const { data, error } = await c.auth.signUp({ email, password, options: { emailRedirectTo: home() } });
  if (error) throw error; return data;
}
export async function signIn(email, password) { const c = await client(); const { error } = await c.auth.signInWithPassword({ email, password }); if (error) throw error; }
export async function resetPassword(email) { const c = await client(); const { error } = await c.auth.resetPasswordForEmail(email, { redirectTo: home() }); if (error) throw error; }
export async function updatePassword(password) { const c = await client(); const { error } = await c.auth.updateUser({ password }); if (error) throw error; recovery = false; emit(); }
export async function signOut() { const c = await client(); await push(); await c.auth.signOut(); }

function snapshot() {
  const ts = store.stamps(); const out = {};
  for (const k of store.keys()) out[k] = { v: store.get(k), t: ts[k] || 0 };
  return out;
}
export async function push() {
  timer = null;
  const c = await client(); if (!c || !session) return;
  const { error } = await c.from('progress').upsert({ user_id: session.user.id, data: snapshot(), updated_at: new Date().toISOString() });
  if (error) console.warn('sync push failed', error.message);
  else store.set('_lastSync', Date.now(), { silent: true });
}
export async function pull() {
  const c = await client(); if (!c || !session) return;
  pulling = true;
  try {
    const { data, error } = await c.from('progress').select('data').eq('user_id', session.user.id).maybeSingle();
    if (error) throw error;
    const remote = data?.data || {}; const ts = store.stamps(); let changed = false, localNewer = !data;
    for (const [k, { v, t }] of Object.entries(remote)) {
      if ((ts[k] || 0) < t) { store.set(k, v, { silent: true }); ts[k] = t; changed = true; }
    }
    for (const k of store.keys()) if ((ts[k] || 0) > (remote[k]?.t || 0)) localNewer = true;
    store.set('_ts', ts, { silent: true });
    if (localNewer) await push();
    if (changed) { window.dispatchEvent(new CustomEvent('profile')); window.dispatchEvent(new HashChangeEvent('hashchange')); }
  } catch (e) { console.warn('sync pull failed', e.message); }
  pulling = false;
}
