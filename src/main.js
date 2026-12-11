import './styles.css';
import { $, $$ } from './ui.js';
import analyse from './pages/analyse.js';
import games from './pages/games.js';
import { learnList, lesson } from './pages/learn.js';
import { openingList, opening } from './pages/openings.js';
import puzzles from './pages/puzzles.js';
import plan from './pages/plan.js';
import { engine } from './lib/engine.js';

const routes = { '': analyse, analyse, games, learn: learnList, lesson, openings: openingList, opening, puzzles, plan };
let cleanup = null;
function route() {
  const [path, query = ''] = location.hash.replace(/^#\/?/, '').split('?');
  const [name, ...rest] = path.split('/');
  const page = routes[name] || analyse;
  try { cleanup?.(); } catch {}
  engine.cancelAll();
  const app = $('#app'); app.innerHTML = ''; app.className = 'page-' + (name || 'analyse');
  $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.r === (name === 'lesson' ? 'learn' : name === 'opening' ? 'openings' : name || 'analyse')));
  cleanup = page(app, rest.map(decodeURIComponent), new URLSearchParams(query)) || null;
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);
route();
