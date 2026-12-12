// Drills hub (#/drills) and the six drills (#/drills/<kind>): Puzzle Streak, Blindfold, Calculation,
// Hanging pieces, Threat spotter and Sparring. Each drill lives in its own drill-*.js file.
import './drills.css';
import { esc, html, icon } from '../ui.js';
import { store } from '../lib/store.js';
import { fmtTime, ROUND } from '../lib/drill-logic.js';
import streakDrill from './drill-streak.js';
import blindDrill from './drill-blind.js';
import calcDrill from './drill-calc.js';
import hangingDrill from './drill-hanging.js';
import threatDrill from './drill-threat.js';
import sparDrill from './drill-spar.js';

const KINDS = { streak: streakDrill, blindfold: blindDrill, calculation: calcDrill, hanging: hangingDrill, threats: threatDrill, sparring: sparDrill };

function tiles() {
  const blind = store.get('drBlind', null), calc = store.get('drCalc', null), hang = store.get('drHangBest', null), thr = store.get('drThreatBest', null), spar = store.get('drSpar', null);
  const streak = store.get('drStreakBest', 0);
  return [
    { k: 'streak', ic: 'flame', name: 'Puzzle Streak', tv: streak || 'Go', note: streak ? 'Your best streak' : 'How far can you go?', trains: 'accuracy under no time pressure' },
    { k: 'blindfold', ic: 'eye', name: 'Blindfold puzzles', tv: blind?.best || 'Go', note: blind?.best ? 'Best streak' : 'Solve it in your head', trains: 'visualisation and board memory' },
    { k: 'calculation', ic: 'target', name: 'Calculation', tv: calc?.n ? `${calc.ok}/${calc.n}` : 'Go', note: calc?.n ? 'Lines found' : 'See the whole line first', trains: 'calculating 2 to 4 moves deep' },
    { k: 'hanging', ic: 'search', name: 'Hanging pieces', tv: hang ? `${hang.score}/${ROUND}` : 'Go', note: hang ? `Best round, ${fmtTime(hang.ms)}` : 'The blunder check', trains: 'spotting loose pieces before you move' },
    { k: 'threats', ic: 'bulb', name: 'Threat spotter', tv: thr ? `${thr.score}/${ROUND}` : 'Go', note: thr ? 'Best round' : 'What does your opponent want?', trains: 'seeing your opponent\'s ideas' },
    { k: 'sparring', ic: 'rapid', name: 'Sparring', tv: spar?.games ? `${spar.w}-${spar.d}-${spar.l}` : 'Play', note: spar?.games ? 'Won, drawn, lost' : 'Full games with a blunder alarm', trains: 'playing whole games without blunders' },
  ];
}

export default function drills(app, params = [], q) {
  const kind = params[0];
  if (kind && KINDS[kind]) { app.classList.add('dr-page'); return KINDS[kind](app, params.slice(1), q); }
  html(app, `<div class="ph"><div><h1>Drills</h1><p class="sub">Short, focused training for the skills that decide club games: seeing threats, not hanging pieces, calculating and seeing the board in your head.</p></div>
      <div class="actions"><a class="btn" href="#/puzzles">${icon('puzzles', 'sm')}Puzzles</a></div></div>
    <div class="dr-tiles">${tiles().map((t, i) => `<a class="tile t${i + 1}" href="#/drills/${t.k}"><span class="ti">${icon(t.ic)}</span><b>${esc(t.name)}</b><span class="tv">${esc(t.tv)}</span><span class="small">${esc(t.note)}</span><span class="dr-trains">Trains: ${esc(t.trains)}</span></a>`).join('')}</div>
    <div class="card dr-how">
      <h3>A good daily mix</h3>
      <ol class="small muted"><li>Warm up with one round of Hanging pieces and one of Threat spotter.</li><li>Five Calculation or Blindfold puzzles, slowly.</li><li>One Sparring game with the alarm on. Then look at it on the analysis board.</li></ol>
    </div>`);
}
