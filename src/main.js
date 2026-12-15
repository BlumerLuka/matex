import './styles.css';
import { $, $$, icon, logo, esc, toast, confirmDialog, leave } from './ui.js';
import { store } from './lib/store.js';
import games from './pages/games.js';
import home from './pages/home.js';
import { SITE_NAME, SITE_TAGLINE } from './config.js';
document.title = `${SITE_NAME} · ${SITE_TAGLINE}`;
const foot = document.querySelector('.foot'); if (foot) foot.innerHTML = foot.innerHTML.replace('Matex', SITE_NAME);
import board from './pages/board.js';
import train from './pages/train.js';
import game from './pages/game.js';
import { learnList, lesson } from './pages/learn.js';
import { openingList, opening } from './pages/openings.js';
import puzzles from './pages/puzzles.js';
import improve from './pages/improve.js';
import coachPage from './pages/coach.js';
import drills from './pages/drills.js';
import scout from './pages/scout.js';
import repertoire from './pages/repertoire.js';
import notes from './pages/notes.js';
import stats from './pages/stats.js';
import profilePage from './pages/profile.js';
import { engine } from './lib/engine.js';
import { applyBoard, profile } from './lib/profile.js';
import { initSync, onAuth } from './lib/sync.js';
import welcome, { isOnboarded } from './pages/welcome.js';
import { startAutoReview } from './lib/autoreview.js';

const NAV = [
  ['games', 'Games', 'games'], ['improve', 'Improve', 'target'], ['puzzles', 'Puzzles', 'puzzles'], ['openings', 'Openings', 'openings'],
  ['learn', 'Lessons', 'lessons'], ['stats', 'Stats', 'stats'],
];
const routes = { welcome, '': home, home, board, train, games, game, analyse: game, learn: learnList, lesson, openings: openingList, opening, puzzles, plan: (app, r) => coachPage(app, r, new URLSearchParams('t=how')), road: improve, improve: coachPage, drills, scout, repertoire, notes, stats, profile: profilePage };
const section = n => ({ game: 'games', analyse: 'games', '': 'home', board: 'home', train: 'home', lesson: 'learn', opening: 'openings', plan: 'improve', road: 'improve', drills: 'puzzles', scout: 'stats', repertoire: 'stats', notes: 'home' }[n] ?? n);

function renderNav() {
  const p = profile();
  $('#nav').innerHTML = `<a class="brand" href="#/">${logo(28)}<span>${SITE_NAME}</span></a>
    <div class="links"><a href="#/" data-r="home" class="only-sm" title="Home">${icon('home')}<span>Home</span></a>${NAV.map(([r, label, ic]) => `<a href="#/${r}" data-r="${r}">${icon(ic)}<span>${label}</span></a>`).join('')}</div>
    <a class="me" href="#/profile" data-r="profile" title="Profile"><span class="av">${p.avatar || p.chessAvatar ? `<img src="${esc(p.avatar || p.chessAvatar)}" alt=""/>` : icon('profile')}</span><span class="lbl">Profile</span></a>`;
  markNav();
}
// The sidebar can be hidden for a full-width page; a small button brings it back.
function setNavHidden(h) {
  store.set('navHidden', h);
  document.body.classList.toggle('nav-hidden', h);
  const b = document.getElementById('navtoggle');
  if (b) b.title = b.ariaLabel = h ? 'Show the menu' : 'Hide the menu';
}
{
  // One toggle, always in the same top-left spot, whether the menu is open or hidden.
  const b = document.createElement('button');
  b.className = 'nav-toggle'; b.id = 'navtoggle';
  b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M9.5 4.5v15"/></svg>';
  b.onclick = () => setNavHidden(!document.body.classList.contains('nav-hidden'));
  document.body.appendChild(b);
  setNavHidden(!!store.get('navHidden'));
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

let ready = false;
function route() {
  if (!ready) { $('#app').innerHTML = '<div class="loading" style="min-height:50vh;justify-content:center"><div class="spinner"></div></div>'; return; }
  const authing = AUTH_RE.test(location.hash);
  let [path, query = ''] = authing ? ['profile'] : location.hash.replace(/^#\/?/, '').split('?');
  // Everything is locked until onboarding is done: account, chess.com, board, goals, tour.
  if (!isOnboarded() && path.split('/')[0] !== 'welcome') { path = 'welcome'; query = ''; history.replaceState(null, '', location.pathname + '#/welcome'); }
  if (isOnboarded()) startAutoReview();
  const [name, ...rest] = path.split('/');
  const page = routes[name] || home;
  try { cleanup?.(); } catch {}
  leave.guard = null;
  engine.cancelAll();
  const app = $('#app'); app.innerHTML = ''; app.className = 'page-' + (section(name) || 'home');
  markNav();
  cleanup = page(app, rest.map(decodeURIComponent), new URLSearchParams(query)) || null;
  window.scrollTo(0, 0);
}
applyBoard();
renderNav();
window.addEventListener('profile', renderNav);
// Leaving a page that is in the middle of something (Puzzle Rush) asks first.
let curHash = location.hash, skipNext = false;
window.addEventListener('hashchange', async () => {
  if (skipNext) { skipNext = false; curHash = location.hash; return; }
  const q = leave.guard?.();
  if (q) {
    const to = location.hash; skipNext = true; location.hash = curHash;
    if (await confirmDialog(q.title, q.text)) { leave.guard = null; location.hash = to; }
    return;
  }
  curHash = location.hash; route();
});
window.addEventListener('beforeunload', e => { if (leave.guard?.()) { e.preventDefault(); e.returnValue = ''; } });
route();
// Wait for the login session (max 6 seconds, e.g. offline) before deciding which page to show.
Promise.race([initSync().catch(() => {}), new Promise(r => setTimeout(r, 6000))]).then(() => {
  ready = true;
  if (authReturn) {
    const err = new URLSearchParams(location.hash.slice(1)).get('error_description');
    history.replaceState(null, '', location.pathname + (isOnboarded() ? '#/profile' : '#/welcome'));
    if (err) setTimeout(() => toast(err.replace(/\+/g, ' ')), 300);
  }
  route();
  // Signed out or session lost: back to onboarding (which then shows only the sign-in step).
  onAuth(() => { if (!isOnboarded() && !location.hash.startsWith('#/welcome')) route(); });
});

// The nav is a fixed sidebar on desktop and a fixed bottom bar on mobile, so it never moves.
