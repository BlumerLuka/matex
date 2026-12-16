// The personal coach: turns your reviewed games into a short list of what to fix, in plain words, with
// exactly what to do about it. Used by the Improve page (all recent games) and by each game review (one game).
import { store } from './store.js';

// Every reason a move went wrong belongs to one of these six areas.
export const TAG_AREA = {
  'hung-piece': 'safety', 'allowed-tactic': 'safety', 'allowed-mate': 'safety', 'missed-threat': 'safety',
  'missed-win': 'chances', 'missed-mate': 'chances',
  time: 'clock', rushed: 'clock',
  opening: 'opening', endgame: 'endgame',
  positional: 'plan', 'king-safety': 'plan',
};

// In blitz the clock advice is different: you cannot think 30 seconds a move, you have to choose where.
export const BLITZ_CLOCK = {
  habit: 'Play the opening and simple recaptures fast. Save your thinking for moves where something can be taken or there is a check. Try to still have a third of your time at move 25.',
  todo: [
    ['Puzzle Rush: see patterns fast', '5 min', '#/puzzles?mode=rush', 'Puzzle Rush'],
    ['Know your first 8 opening moves so they cost no time', '10 min', '#/repertoire', 'Your repertoire'],
    ['Lesson: time management', 'once', '#/lesson/time-management', 'Open lesson'],
  ],
  check: 'You lose fewer than 1 in 5 blitz games on time, and the review rarely says "moved too fast".',
};
export const AREAS = {
  safety: {
    title: 'You leave things loose',
    short: 'Loose pieces and missed threats',
    what: n => `${n} of your mistakes were a piece left unprotected, or a threat you did not see coming.`,
    why: 'This is the number one way games are lost below 2000. One loose piece undoes 30 good moves. The good news: it is the easiest thing to fix, because you can see it one move ahead.',
    habit: 'Before you let go of a piece, ask two questions. 1: What does my opponent want to do now (checks, captures, threats)? 2: After my move, can anything of mine be taken for free?',
    todo: [
      ['Hanging pieces drill, one round a day', '5 min', '#/drills/hanging', 'Start drill'],
      ['Threat spotter, one round a day', '5 min', '#/drills/threats', 'Start drill'],
      ['Lesson: the blunder check', 'once', '#/lesson/blunder-check', 'Open lesson'],
    ],
    check: 'You go 5 rapid games in a row without a single loose piece in the review.',
  },
  chances: {
    title: 'You miss your chances',
    short: 'Missed wins',
    what: n => `${n} times your opponent gave you something (a free piece, a mate, a winning trick) and you played something else.`,
    why: 'Your opponents make mistakes too. If you take what they give, you win games you would otherwise draw or lose. Spotting it is pattern recognition, and puzzles train exactly that.',
    habit: 'After every opponent move, ask: did that move leave something loose? Look at all their pieces that are not protected, and at every check you can give.',
    todo: [
      ['Puzzles at your level, every day', '15 min', '#/puzzles', 'Puzzles'],
      ['Puzzle Streak, try to beat your best', '5 min', '#/drills/streak', 'Start streak'],
      ['Lesson: candidate moves (checks, captures, threats)', 'once', '#/lesson/candidate-moves', 'Open lesson'],
    ],
    check: 'In your reviews, the "Missed chance" label shows up less than once per game.',
  },
  clock: {
    title: 'The clock decides your games',
    short: 'Clock and rushing',
    what: n => `${n} of your mistakes came when you were low on time or moved too fast at a key moment.`,
    why: 'A good position does not help if you blunder in a hurry or lose on time. Most of your thinking time should go to the few moments where pieces can be taken, not to normal moves.',
    habit: 'Move fast when nothing is attacked. Slow down (10 to 30 seconds) when there is a capture, a check or a threat on the board.',
    todo: [
      ['Play 15+10 instead of 10 min for a week', 'per game', '#/road?a=time', 'Why it helps'],
      ['Lesson: time management', 'once', '#/lesson/time-management', 'Open lesson'],
      ['Calculation trainer: think before you move', '10 min', '#/drills/calculation', 'Start drill'],
    ],
    check: 'You rarely drop under 1 minute, and the review rarely says "moved too fast".',
  },
  opening: {
    title: 'You come out of the opening worse',
    short: 'Opening',
    what: n => `${n} of your mistakes were in the first moves of the game.`,
    why: 'Starting every game a bit worse means you are always defending. You do not need to memorise a lot: one opening for White and one answer to 1.e4 and 1.d4, known about 6 to 8 moves deep, is enough.',
    habit: 'In the first 10 moves: get your knights and bishops out, castle, and do not move the same piece twice without a reason.',
    todo: [
      ['Your repertoire: see where you score badly', '10 min', '#/repertoire', 'Open repertoire'],
      ['Pick one opening and practise its line', '10 min', '#/openings', 'Openings'],
      ['Lesson: opening principles', 'once', '#/lesson/opening-principles', 'Open lesson'],
    ],
    check: 'Your opening accuracy in Stats is as high as your middlegame accuracy.',
  },
  endgame: {
    title: 'You let endgames slip',
    short: 'Endgame',
    what: n => `${n} of your mistakes were in the endgame, when few pieces were left.`,
    why: 'Endgames are where won games are turned into wins. A few basic positions come up again and again, and knowing them saves many half points.',
    habit: 'When the queens come off: bring your king to the centre, push your passed pawn, and put your rook behind it.',
    todo: [
      ['Endgame trainer: play the basic positions', '10 min', '#/train/endgames', 'Endgame trainer'],
      ['Lessons: opposition, rule of the square, Lucena', 'one a day', '#/learn', 'Lessons'],
    ],
    check: 'Your endgame accuracy in Stats goes above 80.',
  },
  plan: {
    title: 'You drift when there is no tactic',
    short: 'Plans and king safety',
    what: n => `${n} of your mistakes were not about material: your pieces or your king got worse step by step.`,
    why: 'When nothing can be taken, there is still a best way to improve. The simple method: find your worst piece and make it better, and do not open up your own king.',
    habit: 'When there is no tactic: which of my pieces does least? Put it on a better square. Do not push the pawns in front of your castled king.',
    todo: [
      ['Lesson: improve your worst piece', 'once', '#/lesson/worst-piece', 'Open lesson'],
      ['Lesson: making a plan', 'once', '#/lesson/making-a-plan', 'Open lesson'],
      ['Sparring with Stockfish at your level', '20 min', '#/drills/sparring', 'Start a game'],
    ],
    check: 'Your reviews say "slightly worse plan" more often than "loses a piece". That means the big leaks are fixed.',
  },
};

// How far ahead a mistake was. Only "now" and "soon" are worth training first.
const hzOf = m => m.hz || (TAG_AREA[m.tag] === 'safety' ? 'now' : null);

// One game: which areas went wrong, with the moves, and which mistakes to ignore.
export function gameCoach(plies, userColor) {
  const mine = plies.filter(p => p.color === userColor && !p.book && ['inaccuracy', 'mistake', 'blunder', 'miss'].includes(p.cls));
  const by = {}; const ignore = [];
  for (const p of mine) {
    const x = p.explanation; const hz = x?.horizon;
    if (hz === 'deep' && p.cls !== 'blunder') { ignore.push(p); continue; }
    const area = TAG_AREA[x?.tags?.[0]] || (p.phase === 'opening' ? 'opening' : p.phase === 'endgame' ? 'endgame' : 'plan');
    (by[area] ||= []).push(p);
  }
  const w = p => ({ blunder: 4, miss: 3, mistake: 2, inaccuracy: 1 }[p.cls] || 1);
  const areas = Object.entries(by).map(([a, ps]) => ({ area: a, moves: ps, weight: ps.reduce((s, p) => s + w(p), 0) })).sort((a, b) => b.weight - a.weight);
  return { areas, ignore, total: mine.length };
}

// All recent reviewed games: the top things to fix, numbers to back them up, and what is going well.
const W = { inaccuracy: 0.3, mistake: 1, miss: 1.2, blunder: 2 };
export function overallCoach(limit = 30, tc = 'all') {
  const all = Object.entries(store.get('analysed', {})).map(([id, g]) => ({ id, ...g })).filter(g => g.full && (tc === 'all' || g.tc === tc)).sort((a, b) => (b.t || 0) - (a.t || 0));
  const games = all.slice(0, limit);
  if (!games.length) return null;
  const score = {}; const examples = {}; const counts = {};
  const add = (a, v) => { score[a] = (score[a] || 0) + v; };
  let hzNow = 0, hzDeep = 0, hzKnown = 0;
  for (const g of games) {
    // Each mistake counts once, for its main reason. Newer reviews store that per move (g.bad); older ones only
    // have totals per reason, where one mistake can count for several, so those count less.
    // 'positional' is the general fallback reason, so it counts half: concrete reasons say more.
    // A blunder weighs much more than a small slip. In blitz and bullet a slow plan matters less than loose
    // pieces, and a mistake made with almost no time left is a clock problem first.
    const fast = g.tc === 'blitz' || g.tc === 'bullet';
    const half = t => (t === 'positional' || t === 'king-safety' ? (fast ? 0.35 : 0.5) : 1);
    const area = m => (m.lt && m.cls !== 'inaccuracy' ? 'clock' : TAG_AREA[m.tag]);
    if (g.bad?.length) for (const m of g.bad) {
      const a = area(m); if (!a) continue;
      add(a, (W[m.cls] ?? 0.3) * (a === 'clock' ? 1 : half(m.tag)));
      if (m.cls !== 'inaccuracy') counts[a] = (counts[a] || 0) + 1;
    }
    else for (const [t, v] of Object.entries(g.tags || {})) { const a = TAG_AREA[t]; if (!a) continue; const w = (t === 'time' ? 0.4 : 1) * half(t); add(a, v * w); counts[a] = (counts[a] || 0) + Math.round(v * (t === 'time' ? 0.4 : 1)); }
    // Older reviews do not mark time trouble per move: use how long you were low on time.
    if (g.lowTime >= 3 && !g.bad?.some(m => 'lt' in m)) { add('clock', Math.min(3, g.lowTime / 5)); counts.clock = (counts.clock || 0) + 1; }
    // Examples: the worst move of this game for each reason, at most one per game, so you see different games.
    const seen = new Set();
    for (const m of [...(g.bad || [])].sort((x, y) => (W[y.cls] ?? 0) - (W[x.cls] ?? 0))) {
      const a = area(m); if (a && !seen.has(a) && (examples[a] ||= []).length < 3) { seen.add(a); examples[a].push({ ...m, id: g.id, opp: g.opp }); }
    }
    for (const m of g.bad || []) {
      const h = hzOf(m); if (h) { hzKnown++; if (h === 'now' || h === 'soon') hzNow++; if (h === 'deep') hzDeep++; }
    }
  }
  // Phase accuracy far below the rest also counts, even without tags.
  const avg = k => { const v = games.map(g => g.phase?.[k]).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const ph = { opening: avg('opening'), middlegame: avg('middlegame'), endgame: avg('endgame') };
  const base = ph.middlegame ?? 70;
  if (ph.opening != null && ph.opening < base - 6) add('opening', (base - ph.opening) / 3);
  if (ph.endgame != null && ph.endgame < base - 6) add('endgame', (base - ph.endgame) / 3);
  // Your best phase is not a weak spot, even if a few mistakes happened there.
  const bestPh = Object.entries(ph).filter(([, v]) => v != null).sort((a, b) => b[1] - a[1])[0]?.[0];
  if ((bestPh === 'opening' || bestPh === 'endgame') && score[bestPh]) score[bestPh] *= 0.4;
  const per = k => games.reduce((s, g) => s + (g.counts?.[k] || 0), 0) / games.length;
  const big = per('blunder') + per('mistake') + per('miss');
  const top = Object.entries(score).filter(([, v]) => v > 0.5).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([a, v]) => ({ area: a, score: v, count: counts[a] || 0, examples: examples[a] || [] }));
  // Trend: big mistakes per game, newest half vs older half.
  let trend = null;
  if (games.length >= 8) {
    const h = Math.floor(games.length / 2), bm = gs => gs.reduce((s, g) => s + (g.counts?.blunder || 0) + (g.counts?.mistake || 0) + (g.counts?.miss || 0), 0) / gs.length;
    trend = { recent: bm(games.slice(0, h)), before: bm(games.slice(h)) };
  }
  const best = Object.entries(ph).filter(([, v]) => v != null).sort((a, b) => b[1] - a[1])[0];
  return { n: games.length, top, ph, big, blunders: per('blunder'), hz: hzKnown >= 5 ? { fixable: hzNow / hzKnown, deep: hzDeep / hzKnown, n: hzKnown } : null, trend, best, games };
}
