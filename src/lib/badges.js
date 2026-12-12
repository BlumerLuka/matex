// Achievements: fun badges computed from data Matex already keeps. Earned dates live in store 'badges' ({ id: time }),
// running maxima (puzzle streak, day streak) in 'badgeMax'. Checked after data changes and on every page change.
import { store, onStoreSet } from './store.js';
import { toast, icon, esc } from '../ui.js';
import { streak } from './activity.js';
import { profile, goalFor, TCS } from './profile.js';

const vals = o => Object.values(o || {});
const sumOf = (arr, f) => arr.reduce((a, x) => a + (+f(x) || 0), 0);
const maxOf = (arr, f) => arr.reduce((a, x) => Math.max(a, +f(x) || 0), 0);
const boxed = (o, min) => vals(o).filter(x => (x?.box || 0) >= min).length;

// Everything the badge rules read, in one object (easy to test with a fake store).
export function badgeData(get = (k, d) => store.get(k, d), now = {}) {
  const an = vals(get('analysed', {}));
  const max = get('badgeMax', {});
  const opSrs = get('opSrs', {}), opPos = get('opPos', {});
  const openingsLearned = new Set([...Object.keys(opSrs).filter(id => boxed(opSrs[id], 2) >= 1), ...Object.keys(opPos).filter(id => boxed(opPos[id], 2) >= 3)]).size;
  const p = now.profile || {};
  const seen = get('ratingsSeen', {});
  return {
    full: an.filter(g => g.full).length,
    analysed: an.length,
    brilliant: sumOf(an, g => g.counts?.brilliant),
    great: sumOf(an, g => g.counts?.great),
    bestAcc: maxOf(an, g => g.acc),
    clean: an.filter(g => g.counts && g.moves >= 25 && !g.counts.blunder && !g.counts.mistake && !g.counts.miss).length,
    bestGr: maxOf(an, g => g.gr),
    bestWin: Math.max(get('bestWin', {})?.rating || 0, maxOf(an.filter(g => g.res === 'w'), g => g.oppR)),
    pz: get('pzCount', 0),
    pzStreak: Math.max(get('pzStreak', 0), max.pzStreak || 0),
    pzRating: Math.round(get('pzRating', 0) || 0),
    rush: Math.max(0, ...vals(get('rushBest', {})).map(Number).filter(Number.isFinite)),
    lessons: Object.keys(get('lessonsDone', {})).length,
    openings: openingsLearned,
    streak: Math.max(now.streak || 0, max.streak || 0),
    fixed: boxed(get('deck', {}), 2),
    learned: an.filter(g => Object.keys(g.learn || {}).length >= 3).length,
    gtm: an.filter(g => g.gtm && g.gtm.max >= 15 && g.gtm.score / g.gtm.max >= 0.8).length,
    scouted: (get('scoutRecent', []) || []).length,
    goal: TCS.some(t => seen[t] && seen[t] >= goalFor(p, t)) ? 1 : 0,
  };
}

// [id, name, how to unlock, icon, data key, target]
export const BADGES = [
  ['first-review', 'First review', 'Review one of your games with full explanations.', 'analyse', 'full', 1],
  ['reviewer', 'Student of the game', 'Review 10 of your games in full.', 'games', 'full', 10],
  ['analyst', 'Data driven', 'Analyse 50 of your games (quick analysis on Stats counts).', 'stats', 'analysed', 50],
  ['brilliant', 'Brilliant', 'Play a brilliant move (!!): a sacrifice that works.', 'star', 'brilliant', 1],
  ['great', 'Only move', 'Find 10 great moves (!): the only good move in the position.', 'bulb', 'great', 10],
  ['acc90', 'Clean game', 'Play a game with 90% accuracy or more.', 'check', 'bestAcc', 90],
  ['nomistake', 'No mistakes', 'Play a game of 25+ moves without a mistake, miss or blunder.', 'thumb', 'clean', 1],
  ['like2000', 'Played like 2000', 'Reach a game rating ("played like") of 2000 in a review.', 'flame', 'bestGr', 2000],
  ['giant', 'Giant slayer', 'Beat a player rated 1800 or more.', 'target', 'bestWin', 1800],
  ['pz25', 'Puzzle habit', 'Do 25 rated puzzles.', 'puzzles', 'pz', 25],
  ['pz250', 'Puzzle machine', 'Do 250 rated puzzles.', 'puzzles', 'pz', 250],
  ['pzstreak', 'On a roll', 'Solve 10 puzzles in a row without a miss.', 'flame', 'pzStreak', 10],
  ['pz1800', 'Sharp eye', 'Reach a puzzle rating of 1800.', 'eye', 'pzRating', 1800],
  ['rush', 'Rush hour', 'Score 20 or more in a Puzzle Rush.', 'timer', 'rush', 20],
  ['lessons', 'Bookworm', 'Finish 10 lessons.', 'lessons', 'lessons', 10],
  ['opening', 'Opening learned', 'Practise an opening until its lines come back days later.', 'openings', 'openings', 1],
  ['openings3', 'Repertoire builder', 'Learn lines in 3 different openings.', 'book', 'openings', 3],
  ['streak7', 'One week streak', 'Train 7 days in a row.', 'flame', 'streak', 7],
  ['streak30', 'Thirty days', 'Train 30 days in a row.', 'heart', 'streak', 30],
  ['fixer', 'Mistake fixer', 'Solve 10 of your own mistakes twice in a row in Puzzles, My mistakes.', 'retry', 'fixed', 10],
  ['learned', 'Lesson learned', 'Finish at least 3 of the 4 steps of Learn from this game.', 'lessons', 'learned', 1],
  ['mindreader', 'Mind reader', 'Score 80% or more in Guess the move (5+ moves).', 'puzzles', 'gtm', 1],
  ['scout', 'Know your opponent', 'Scout an opponent on the Scout page.', 'search', 'scouted', 1],
  ['goal', 'Goal reached', 'Reach your target rating in one time control.', 'star', 'goal', 1],
].map(([id, name, how, ic, key, target]) => ({ id, name, how, ic, key, target }));

export function evaluateBadges(data = badgeData(undefined, { profile: profile(), streak: safeStreak() }), earned = store.get('badges', {}) || {}) {
  return BADGES.map(b => { const v = data[b.key] || 0; return { ...b, v, earned: v >= b.target, at: earned[b.id] || null }; });
}
function safeStreak() { try { return streak(); } catch { return 0; } }

// Compare with what was earned before; toast new ones. The first run only records (no flood of toasts).
export function checkBadges() {
  try {
    const st = safeStreak(), max = store.get('badgeMax', {});
    const pzs = store.get('pzStreak', 0);
    if (st > (max.streak || 0) || pzs > (max.pzStreak || 0)) store.set('badgeMax', { ...max, streak: Math.max(st, max.streak || 0), pzStreak: Math.max(pzs, max.pzStreak || 0) });
    const got = store.get('badges', null);
    const list = evaluateBadges(undefined, got || {});
    const now = list.filter(b => b.earned);
    if (!got) { store.set('badges', Object.fromEntries(now.map(b => [b.id, Date.now()]))); return []; }
    const fresh = now.filter(b => !got[b.id]);
    if (!fresh.length) return [];
    store.set('badges', { ...got, ...Object.fromEntries(fresh.map(b => [b.id, Date.now()])) });
    const names = fresh.map(b => b.name);
    toast(fresh.length === 1 ? `New badge: ${names[0]}. See all badges on your profile.` : `${fresh.length} new badges: ${names.slice(0, -1).join(', ')} and ${names.at(-1)}.`, 4500);
    return fresh;
  } catch (e) { console.warn('badges', e); return []; }
}

// Profile grid: earned bright, locked dimmed with how to unlock and progress.
export function badgeGrid() {
  const list = evaluateBadges();
  const n = list.filter(b => b.earned).length;
  const fmt = v => (v >= 1000 ? v.toLocaleString('en-GB') : Math.round(v));
  const cells = list.sort((a, b) => (b.earned - a.earned) || ((b.at || 0) - (a.at || 0))).map(b => `<div class="bdg ${b.earned ? 'on' : ''}" title="${esc(b.how)}">
    <span class="bdg-ic">${icon(b.earned ? b.ic : 'lock', 'sm')}</span>
    <div class="grow"><b>${esc(b.name)}</b><p class="xs muted">${esc(b.how)}</p>
    ${b.earned ? `<span class="xs good">${b.at ? 'Earned ' + new Date(b.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : 'Earned'}</span>` : b.target > 1 ? `<div class="bdg-bar"><div style="width:${Math.min(100, (b.v / b.target) * 100)}%"></div></div><span class="xs faint">${fmt(Math.min(b.v, b.target))} of ${fmt(b.target)}</span>` : ''}</div></div>`).join('');
  return { n, total: list.length, html: `<div class="bdg-grid">${cells}</div>` };
}

// Re-check after data changes (debounced) and on every page change.
let timer = null;
const IGNORE = new Set(['badges', 'badgeMax', '_ts', '_lastSync', 'navHidden']);
onStoreSet(k => { if (IGNORE.has(k) || /^(st|rep|sc|gl):/.test(k)) return; clearTimeout(timer); timer = setTimeout(checkBadges, 1200); });
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('hashchange', () => { clearTimeout(timer); timer = setTimeout(checkBadges, 800); });
  setTimeout(checkBadges, 2500);
}
