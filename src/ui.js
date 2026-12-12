// Shared UI helpers: DOM, icons, dropdown, tooltips, toast, classification badges.
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function html(el, s) { el.innerHTML = s; return el; }
export function toast(msg, ms = 2400) {
  let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), ms);
}

// Line icons, 24px grid, stroke 2, round caps.
const P = {
  games: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 12h8M8 15h5"/>',
  puzzles: '<path d="M10 3.5h4a2 2 0 1 1 0 .01V3.5h6v6.5h-.5a2 2 0 1 0 0 4h.5v6.5H4V14h.5a2 2 0 1 0 0-4H4V3.5z"/>',
  openings: '<path d="M4 4.5c3-1 6-1 8 1 2-2 5-2 8-1v15c-3-1-6-1-8 1-2-2-5-2-8-1z"/><path d="M12 5.5v15"/>',
  lessons: '<path d="M2.5 9.5L12 5l9.5 4.5L12 14z"/><path d="M6.5 11.5V16c0 1.5 2.5 3 5.5 3s5.5-1.5 5.5-3v-4.5M21.5 9.5v5"/>',
  stats: '<path d="M4 20V13M10 20V8M16 20V4M2 20h20"/>',
  profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/>',
  settings: '<path d="M3 6h3M10 6h11M3 12h11M18 12h3M3 18h5M12 18h9"/><circle cx="8" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="10" cy="18" r="2"/>',
  analyse: '<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M7 14l3-4 3 3 4-5M8 21h8"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
  chevDown: '<path d="M6 9l6 6 6-6"/>', chevLeft: '<path d="M15 6l-6 6 6 6"/>', chevRight: '<path d="M9 6l6 6-6 6"/>',
  first: '<path d="M17 6l-6 6 6 6M7 6v12"/>', last: '<path d="M7 6l6 6-6 6M17 6v12"/>',
  flip: '<path d="M7 4v16M7 4L4 7M7 4l3 3M17 20V4M17 20l-3-3M17 20l3-3"/>',
  home: '<path d="M4 11l8-7 8 7"/><path d="M6 9.5V20h4v-5h4v5h4V9.5"/>',
  flame: '<path d="M12 21c-3.9 0-7-2.8-7-6.6 0-2.9 1.7-5 3.6-6.9.4 1.6 1.3 2.8 2.6 3.3C11 7.5 12.6 4.6 15 3c-.2 2.6.8 4.6 2.2 6.3 1.1 1.4 1.8 3 1.8 5.1 0 3.8-3.1 6.6-7 6.6z"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  star: '<path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
  rapid: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M10 2h4"/>',
  blitz: '<path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z"/>',
  bullet: '<g transform="rotate(45 12 12)"><path d="M9 20v-9c0-3 1.4-5.8 3-7 1.6 1.2 3 4 3 7v9z"/><path d="M9 16h6"/><path d="M8 20h8"/></g>',
  daily: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  retry: '<path d="M4 12a8 8 0 1 0 2.5-5.8"/><path d="M4 4v5h5"/>',
  play: '<path d="M7 5l12 7-12 7z"/>', pause: '<path d="M8 5v14M16 5v14"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  logout: '<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l-5-5 5-5M5 12h11"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  book: '<path d="M5 4h11a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2z"/><path d="M5 18a2 2 0 0 1 2-2h11"/>',
  thumb: '<path d="M7 10v10H4V10zM7 10l4-7c1.5 0 2.5 1 2.2 2.5L12.5 9H19a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 17.8 20H7"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4M10 2h4M19 6l1.5-1.5"/>',
  heart: '<path d="M12 20s-8-4.6-8-10.2A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.8C20 15.4 12 20 12 20z"/>',
  infinity: '<path d="M7 9c-3 0-4 1.5-4 3s1 3 4 3c4 0 6-6 10-6 3 0 4 1.5 4 3s-1 3-4 3c-4 0-6-6-10-6z"/>',
  move: '<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>', arrowUp: '<path d="M12 19V5M6 11l6-6 6 6"/>', arrowDown: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  cloud: '<path d="M7 18a5 5 0 0 1-.6-10A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
};
export const icon = (name, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[name] || ''}</svg>`;
export const tcIcon = tc => icon({ rapid: 'rapid', blitz: 'blitz', bullet: 'bullet', daily: 'daily' }[tc] || 'rapid');
export const tip = text => `<span class="tip" tabindex="0">${icon('info', 'sm')}<span class="tip-b">${text}</span></span>`;

// Brand mark: board grid. Uses the accent colour.
export const logo = (size = 28) => `<svg width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" fill="#a5b4c8"/><path d="M6 6h5v5H6zM16 6h5v5h-5zM11 11h5v5h-5zM21 11h5v5h-5zM6 16h5v5H6zM16 16h5v5h-5zM11 21h5v5h-5zM21 21h5v5h-5z" fill="#0f1217" opacity=".9"/></svg>`;

// Custom dropdown. options: [{value,label}] or [{group}] rows. Returns HTML; wire with bindDropdowns(root, handlers).
export function dropdown(id, options, value, { right = false, width = '' } = {}) {
  const cur = options.find(o => o.value === value) || options.find(o => o.value !== undefined);
  return `<div class="dd${right ? ' right' : ''}" data-dd="${id}" style="${width ? 'width:' + width : ''}"><button type="button" class="dd-btn"><span>${esc(cur?.label ?? '')}</span>${icon('chevDown', 'sm')}</button>
    <div class="dd-menu">${options.map(o => o.group ? `<div class="grp">${esc(o.group)}</div>` : `<div data-v="${esc(o.value)}" class="${o.value === value ? 'on' : ''}"><span>${esc(o.label)}</span>${icon('check', 'sm')}</div>`).join('')}</div></div>`;
}
let ddBound = false;
export function bindDropdowns(root, onChange) {
  $$('.dd', root).forEach(dd => {
    if (dd._b) return; dd._b = true;
    $('.dd-btn', dd).addEventListener('click', e => { e.stopPropagation(); const open = !dd.classList.contains('open'); $$('.dd.open').forEach(x => x.classList.remove('open')); dd.classList.toggle('open', open); });
    $$('.dd-menu [data-v]', dd).forEach(it => it.addEventListener('click', e => {
      e.stopPropagation();
      $$('.dd-menu [data-v]', dd).forEach(x => x.classList.toggle('on', x === it));
      $('.dd-btn span', dd).textContent = it.textContent; dd.classList.remove('open');
      onChange(dd.dataset.dd, it.dataset.v);
    }));
  });
  if (!ddBound) { ddBound = true; document.addEventListener('click', () => $$('.dd.open').forEach(x => x.classList.remove('open'))); }
}
export const seg = (id, options, value, cls = '') => `<div class="seg ${cls}" data-seg="${id}">${options.map(o => `<button type="button" data-v="${esc(o.value)}" class="${o.value === value ? 'on' : ''}">${o.icon ? icon(o.icon, 'sm') : ''}${esc(o.label)}</button>`).join('')}</div>`;
export function bindSegs(root, onChange) {
  $$('[data-seg]', root).forEach(s => $$('button', s).forEach(b => b.addEventListener('click', () => {
    $$('button', s).forEach(x => x.classList.toggle('on', x === b)); onChange(s.dataset.seg, b.dataset.v);
  })));
}
export const sw = (id, label, on) => `<label class="switch"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}/><i></i><span>${label}</span></label>`;
export const loading = text => `<div class="loading"><div class="spinner"></div><span>${esc(text)}</span></div>`;
export const empty = (ic, title, text, action = '') => `<div class="empty">${icon(ic)}<h3>${esc(title)}</h3><p>${text}</p>${action}</div>`;

// Move classifications (chess.com-style colours, no emojis).
export const CLS = {
  brilliant: { label: 'Brilliant', sym: '!!', color: '#26c2a3' },
  great: { label: 'Great', sym: '!', color: '#749bbf' },
  best: { label: 'Best', ic: 'star', color: '#6cc070' },
  excellent: { label: 'Excellent', ic: 'check', color: '#6cc070' },
  good: { label: 'Good', ic: 'check', color: '#8fae8a' },
  book: { label: 'Book', ic: 'book', color: '#a8916f' },
  inaccuracy: { label: 'Inaccuracy', sym: '?!', color: '#e3c047' },
  mistake: { label: 'Mistake', sym: '?', color: '#e58f2a' },
  miss: { label: 'Miss', ic: 'x', color: '#e5735b' },
  blunder: { label: 'Blunder', sym: '??', color: '#e5534b' },
};
export const badge = (c, lg = false) => {
  const d = CLS[c]; if (!d) return '';
  return `<span class="cls${lg ? ' lg' : ''}" style="--c:${d.color}" title="${d.label}">${d.ic ? icon(d.ic) : d.sym}</span>`;
};
export const fmtDate = (d, opts = { day: 'numeric', month: 'short' }) => new Date(d).toLocaleDateString('en-GB', opts);
export const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

// Scroll an element into view inside its own scroll container only (never the page).
export function scrollInto(container, el) {
  if (!container || !el) return;
  const c = container.getBoundingClientRect(), r = el.getBoundingClientRect();
  if (r.top < c.top) container.scrollTop -= c.top - r.top + 8;
  else if (r.bottom > c.bottom) container.scrollTop += r.bottom - c.bottom + 8;
}

// A small "are you sure" dialog. Resolves true when the user confirms.
export function confirmDialog(title, text, ok = 'Leave', cancel = 'Stay') {
  return new Promise(res => {
    const d = document.createElement('div'); d.className = 'modal-back';
    d.innerHTML = `<div class="modal card" role="dialog" aria-modal="true"><h3>${esc(title)}</h3><p class="small muted">${esc(text)}</p><div class="row" style="justify-content:flex-end;margin-top:var(--s4)"><button class="btn" data-a="0">${esc(cancel)}</button><button class="btn pri" data-a="1">${esc(ok)}</button></div></div>`;
    const close = v => { d.remove(); document.removeEventListener('keydown', key); res(v); };
    const key = e => { if (e.key === 'Escape') close(false); };
    d.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) close(b.dataset.a === '1'); else if (e.target === d) close(false); });
    document.addEventListener('keydown', key);
    document.body.appendChild(d); d.querySelector('[data-a="0"]').focus();
  });
}
// Pages can block leaving (e.g. a running Puzzle Rush): set a function that returns a question, or null.
export const leave = { guard: null };
