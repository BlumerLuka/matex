import './styles.css';
import { $, $$, icon, logo, esc, toast } from './ui.js';
import games from './pages/games.js';
import game from './pages/game.js';
import { learnList, lesson } from './pages/learn.js';
import { openingList, opening } from './pages/openings.js';
import puzzles from './pages/puzzles.js';
import plan from './pages/plan.js';
import stats from './pages/stats.js';
import profilePage from './pages/profile.js';
import { engine } from './lib/engine.js';
import { applyBoard, profile } from './lib/profile.js';
import { initSync } from './lib/sync.js';

const NAV = [
  ['games', 'Games', 'games'], ['puzzles', 'Puzzles', 'puzzles'], ['openings', 'Openings', 'openings'],
  ['learn', 'Lessons', 'lessons'], ['stats', 'Stats', 'stats'],
];
const routes = { '': games, games, game, analyse: game, learn: learnList, lesson, openings: openingList, opening, puzzles, plan, stats, profile: profilePage };
const section = n => ({ game: 'games', analyse: 'games', '': 'games', lesson: 'learn', opening: 'openings', plan: 'learn' }[n] ?? n);

function renderNav() {
  const p = profile();
  $('#nav').innerHTML = `<a class="brand" href="#/">${logo(28)}<span>Matex</span></a>
    <div class="links">${NAV.map(([r, label, ic]) => `<a href="#/${r}" data-r="${r}">${icon(ic)}<span>${label}</span></a>`).join('')}</div>
    <a class="me" href="#/profile" data-r="profile" title="Profile">${p.avatar || p.chessAvatar ? `<img src="${esc(p.avatar || p.chessAvatar)}" alt=""/>` : icon('profile')}</a>`;
  markNav();
}
function markNav() {
  const name = location.hash.replace(/^#\/?/, '').split(/[/?]/)[0];
  $$('#nav [data-r]').forEach(a => a.classList.toggle('on', a.dataset.r === section(name)));
}

let cleanup = null;
// Email links (confirm sign-up, reset password) come back with the login code in the address.
// Keep only that part so the account library can read it, and show the profile meanwhile.
const AUTH_RE = /(access_token|error_description)=/;
const authReturn = AUTH_RE.test(location.hash);
if (authReturn) { const h = location.hash; history.replaceState(null, '', location.pathname + h.slice(h.lastIndexOf('#', h.search(AUTH_RE)))); }

function route() {
  const authing = AUTH_RE.test(location.hash);
  const [path, query = ''] = authing ? ['profile'] : location.hash.replace(/^#\/?/, '').split('?');
  const [name, ...rest] = path.split('/');
  const page = routes[name] || games;
  try { cleanup?.(); } catch {}
  engine.cancelAll();
  const app = $('#app'); app.innerHTML = ''; app.className = 'page-' + (section(name) || 'games');
  markNav();
  cleanup = page(app, rest.map(decodeURIComponent), new URLSearchParams(query)) || null;
  window.scrollTo(0, 0);
}
applyBoard();
renderNav();
window.addEventListener('profile', renderNav);
window.addEventListener('hashchange', route);
route();
initSync().then(() => {
  if (!authReturn) return;
  const err = new URLSearchParams(location.hash.slice(1)).get('error_description');
  if (location.hash !== '#/profile') location.hash = '#/profile';
  if (err) setTimeout(() => toast(err.replace(/\+/g, ' ')), 300);
});
