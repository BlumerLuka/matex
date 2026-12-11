export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function html(el, s) { el.innerHTML = s; return el; }
export function toast(msg, ms = 2200) {
  let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), ms);
}
export const CLS = {
  brilliant: { label: 'Brilliant', sym: '!!', color: '#1baca6' },
  great: { label: 'Great', sym: '!', color: '#5c8bb0' },
  best: { label: 'Best', sym: '★', color: '#81b64c' },
  excellent: { label: 'Excellent', sym: '👍', color: '#81b64c' },
  good: { label: 'Good', sym: '✓', color: '#95b776' },
  book: { label: 'Book', sym: '📖', color: '#a88865' },
  inaccuracy: { label: 'Inaccuracy', sym: '?!', color: '#f7c045' },
  mistake: { label: 'Mistake', sym: '?', color: '#e58f2a' },
  miss: { label: 'Miss', sym: '✗', color: '#ee6b55' },
  blunder: { label: 'Blunder', sym: '??', color: '#ca3431' },
};
export const badge = c => c && CLS[c] ? `<span class="cls" style="--c:${CLS[c].color}" title="${CLS[c].label}">${CLS[c].sym}</span>` : '';
