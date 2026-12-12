// All lesson + opening content, and helpers to link coaching tags to lessons and puzzle themes.
import { TAGS } from './explain.js';
const mods = import.meta.glob('../content/*.js', { eager: true });
const opMods = import.meta.glob('../content/openings/*.js', { eager: true });
export const LESSONS = Object.values(mods).flatMap(m => m.default || []);
const ORDER = ['italian', 'ruy-lopez', 'scotch', 'vienna', 'london', 'queens-gambit', 'catalan', 'english', 'kia', 'alapin', 'vs-french-caro', 'caro-kann', 'french', 'scandinavian', 'sicilian', 'najdorf', 'accelerated-dragon', 'petroff', 'berlin', 'e5-black', 'pirc', 'qgd', 'slav', 'kings-indian', 'vs-london'];
export const OPENINGS = Object.values(opMods).map(m => m.default).sort((a, b) => (ORDER.indexOf(a.id) + 1 || 99) - (ORDER.indexOf(b.id) + 1 || 99));
export const CATS = [
  { id: 'thinking', title: 'How to think', blurb: 'The habits that stop blunders and find good moves.' },
  { id: 'tactics', title: 'Tactics', blurb: 'The patterns that win material and games.' },
  { id: 'strategy', title: 'Middlegame strategy', blurb: 'What to do when there is no tactic.' },
  { id: 'endgames', title: 'Endgames', blurb: 'Win the won games and save the lost ones.' },
];
export const lessonById = id => LESSONS.find(l => l.id === id);
export const openingById = id => OPENINGS.find(o => o.id === id);
function findLesson(keys) {
  for (const k of keys) {
    const l = LESSONS.find(l => l.id.includes(k.replace(/ /g, '-')) || l.title.toLowerCase().includes(k));
    if (l) return l;
  }
  return null;
}
// tags -> [{label, href}] (lesson + matching puzzles)
export function lessonsFor(tags) {
  const out = []; const seen = new Set();
  for (const t of tags) {
    const def = TAGS[t]; if (!def) continue;
    const l = t === 'opening' ? null : findLesson(def.lesson);
    if (t === 'opening' && !seen.has('op')) { seen.add('op'); out.push({ label: 'Pick an opening', short: 'Openings', icon: 'openings', href: '#/openings' }); }
    if (l && !seen.has(l.id)) { seen.add(l.id); out.push({ label: `Lesson: ${l.title}`, short: 'Lesson', icon: 'lessons', href: `#/lesson/${l.id}` }); }
    const th = def.themes[0];
    if (th && !seen.has(th)) { seen.add(th); out.push({ label: `Puzzles: ${th.replace(/([A-Z])/g, ' $1').toLowerCase()}`, short: 'Puzzles', icon: 'puzzles', href: `#/puzzles?theme=${th}` }); }
  }
  return out.slice(0, 4);
}
