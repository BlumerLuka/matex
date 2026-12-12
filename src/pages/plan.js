// Training plan: what to do each week at your level, based on research and coach advice.
import { $, esc, html, icon } from '../ui.js';
import { playerStats } from '../lib/chesscom.js';
import { store } from '../lib/store.js';
import { profile, goalFor } from '../lib/profile.js';

const STAGES = [
  { id: 1, to: 1600, title: 'Up to 1600: stop hanging pieces', focus: 'Most games at this level are decided by a piece left loose or a simple tactic missed. Fix that first; nothing else moves your rating as much.',
    week: [['Tactics, 2.5 h', 'Every day 15 to 20 minutes of easy themed puzzles (hanging piece, fork, pin, mate in 2), plus twice 20 minutes in Review, repeating the puzzles you missed.'],
      ['Play, 2 h', '4 or 5 rapid games at 15+10. Do a blunder check before every move.'],
      ['Review, 1 h', 'Review every rapid loss here and practise your mistakes from it.'],
      ['Endgames, 0.5 h', 'King and pawn against king, opposition, basic mates (Lessons, Endgames, Core).'],
      ['Openings', 'Principles only. One answer to 1.e4 and one to 1.d4, about 5 moves deep.']] },
  { id: 2, to: 1800, title: '1600 to 1800: calculation and the first mistake', focus: 'You no longer blunder every game, but you miss tactics a few moves deep and drift when there is no tactic.',
    week: [['Tactics, 2 h', 'Three times 20 minutes of rated puzzles, once 20 minutes on Harder where you calculate the whole line before moving. 10 minutes of Puzzle Rush as a warm-up.'],
      ['Play, 2 h', '4 rapid games at 15+10, plus a few 5+3 blitz games to practise the clock.'],
      ['Review, 1 h', 'All losses plus one win. Find the first mistake, not the last.'],
      ['Endgames, 0.5 h', 'Lucena, Philidor, outside passed pawn, active rook.'],
      ['Openings, 0.5 h', 'Pick your repertoire in Openings and practise the lines that came up in your games.']] },
  { id: 3, to: 2000, title: '1800 to 2000: plans, converting and the clock', focus: 'Your tactics are decent. Games are now lost by aimless middlegames, failing to convert, and time trouble.',
    week: [['Tactics and calculation, 1.5 h', 'Harder puzzles; once a week, write the lines down before moving.'],
      ['Play, 2 h', '3 rapid games and 6 to 8 blitz games.'],
      ['Review, 1.25 h', 'Also check your clock use per move, and keep your "why did this game go this way" verdicts.'],
      ['Endgames, 0.5 h', 'Rook endings and converting won positions.'],
      ['Openings and middlegame, 0.75 h', 'Strategy lessons, and the plans behind your openings.']] },
];
const RULES = [
  ['Study alone, seriously, not just play.', 'In the best-known study of chess skill, hours of serious solo study predicted rating better than hours of playing or lessons. Practice explains about a third of the difference between players: necessary, not everything.', 'https://www.bps.org.uk/research-digest/exploding-10000-hours-myth-its-no-guarantee-greatness'],
  ['Blunder-check every move.', 'Below about 1800 most players play "hope chess": they move without checking what the opponent can do back. Before you move: what are all their checks, captures and threats after my move?', 'https://www.chess.com/article/view/passive-vs-basic-hope-chess'],
  ['Tactics first, and repeat them.', 'Puzzle rating and game rating move together. Re-solving the same puzzles until they are instant builds pattern memory. The Review mode in Puzzles does that for you.'],
  ['Mix easy volume with a few hard ones.', 'Fast easy puzzles (Puzzle Rush) train pattern spotting; hard puzzles you solve completely before moving train calculation. Puzzles that are always too hard are a common reason for a plateau (coach advice).'],
  ['Review your own games, yourself first.', 'Find the key moments without the engine, decide what you would play, then check. Following the eval bar skips the thinking that builds skill. Use Find the turning point in the game review.', 'https://www.chess.com/blog/GMRoelandPruijssers/how-to-analyze-your-own-chess-games-correctly'],
  ['Fix the first mistake, not the last.', 'The final blunder is often the result of an earlier bad decision. The game review points you to the first one.'],
  ['Do not copy the engine.', 'Use it to check your thinking. If the best move needs 8 moves of calculation, learn the idea and the simpler move that is almost as good. That is what the "Easier and nearly as good" box is for.'],
  ['Openings: a small repertoire you understand.', 'Learn the plans and the moves people actually play online, just far enough to reach a normal middlegame. Do not keep switching (coach consensus).'],
  ['Rapid is your training ground.', 'Longer games let you think and calculate; blitz then trains speed on top. Bullet trains almost nothing you need for 2000 rapid (coach opinion, widely shared).'],
  ['Learn endgames by level, and track why you lose.', 'Core endgames first, then Club, then Advanced. Keep your verdicts and fix the top one each month. Take a few days off every few weeks: many players report a jump after a break.'],
];

export default function plan(app) {
  const p = profile();
  html(app, `<div class="ph"><div><h1>How to get better</h1><p class="sub">The method behind Matex: what to do after each game, every day and every month. Built from research on how chess players improve and from what coaches recommend.</p></div></div>
    <div class="card pad-lg"><h2 style="margin-bottom:var(--s4)">The Matex method</h2><a class="ia-banner" href="#/improve">${icon('target')}<span class="grow"><b>Get better at each area</b><span class="small muted" style="display:block">Tactics, openings, middlegame, endgame and the clock: what to train and how.</span></span>${icon('chevRight')}</a><ol class="method-list"><li><span class="n">1</span><div class="grow"><b>Play rapid games</b><p class="small muted">Play 15+10 or longer on chess.com, three to five a week. Slow games give you time to think, so they show your real mistakes, not just your reflexes.</p><a class="btn sm" href="https://www.chess.com/play/online" target="_blank" rel="noopener">Play on chess.com</a></div></li><li><span class="n">2</span><div class="grow"><b>Write down what you felt</b><p class="small muted">Straight after the game, before any engine: where did you think it went wrong, and where were you short on time? One sentence is enough.</p></div></li><li><span class="n">3</span><div class="grow"><b>Learn from the game</b><p class="small muted">Matex reviews every game automatically. Open it and follow the four steps under the board: spot the turning point yourself, go through the key moments, find the better move, and name the reason.</p><a class="btn sm" href="#/games">Your games</a></div></li><li><span class="n">4</span><div class="grow"><b>Fix your mistakes until they stick</b><p class="small muted">Every mistake from your games goes into Review. It comes back after a day, then three days, then a week, until you find the move every time. 10 minutes a day.</p><a class="btn sm" href="#/puzzles?mode=review">Open Review</a></div></li><li><span class="n">5</span><div class="grow"><b>Train your weak spot</b><p class="small muted">Stats shows what costs you the most points (for example missing your opponent’s threat). Do the lesson for it, then themed puzzles, until it stops showing up.</p><a class="btn sm" href="#/stats">Your stats</a></div></li><li><span class="n">6</span><div class="grow"><b>Daily tactics</b><p class="small muted">15 to 20 minutes of puzzles. Most games below 2000 are decided by a tactic, and puzzle rating and game rating move together.</p><a class="btn sm" href="#/puzzles">Puzzles</a></div></li><li><span class="n">7</span><div class="grow"><b>Check in every month</b><p class="small muted">Look at your accuracy and played-like rating over the last 20 games in Stats. If one area does not improve, change what you train.</p><a class="btn sm" href="#/stats">Stats</a></div></li></ol></div>
    <div id="me" style="margin-top:var(--s5)"></div>
    <div class="sec-title"><h2>Your week, about 6 hours</h2><span class="muted">Your stage is marked</span></div>
    <div class="stack" id="stages"></div>
    <div class="sec-title"><h2>The 10 rules that matter most</h2></div>
    <div class="grid g2">${RULES.map(([t, d, src], i) => `<div class="card stack sm"><div class="row nw" style="gap:var(--s2);align-items:baseline"><span class="mono faint">${String(i + 1).padStart(2, '0')}</span><h3>${esc(t)}</h3></div><p class="small muted">${esc(d)}${src ? ` <a href="${src}" target="_blank" rel="noopener">Source</a>` : ''}</p></div>`).join('')}</div>
    <div class="grid g2" style="margin-top:var(--s5)">
      <div class="card"><h3 style="margin-bottom:var(--s3)">Review one game in 10 minutes</h3><ol class="prose small">
        <li><b>1 min, no engine:</b> where did it feel like the game turned? Where did you think longest?</li>
        <li><b>2 min, replay quickly:</b> mark 2 or 3 moments: where you left your opening, your longest think, where the result swung. Find the turning point does this with you.</li>
        <li><b>3 min, solve one moment yourself:</b> list candidate moves, then checks, captures and threats for both sides. Pick a move and say why.</li>
        <li><b>2 min, engine on:</b> look only at big swings. Find the first big mistake.</li>
        <li><b>1 min, name the cause:</b> missed their threat, missed my tactic, bad plan, time trouble, opening gap or endgame technique.</li>
        <li><b>1 min, practise it:</b> the positions go into Puzzles, Review, and come back until you get them right.</li></ol></div>
      <div class="card"><h3 style="margin-bottom:var(--s3)">Every day, 30 minutes minimum</h3><div class="list">
        <a href="#/puzzles?mode=review"><span class="mono faint">10 min</span><span class="grow">Review: your game mistakes and missed puzzles</span>${icon('chevRight', 'sm')}</a>
        <a href="#/puzzles"><span class="mono faint">15 min</span><span class="grow">Rated puzzles, or your weakest theme</span>${icon('chevRight', 'sm')}</a>
        <a href="#/openings"><span class="mono faint">5 min</span><span class="grow">Practise one opening</span>${icon('chevRight', 'sm')}</a>
        <a href="#/games"><span class="mono faint">Then</span><span class="grow">Play a rapid game, and review it if you lost</span>${icon('chevRight', 'sm')}</a></div></div>
    </div>
    <p class="xs faint" style="margin-top:var(--s5)">Sources: Charness et al. 2005 and Burgoyne et al. 2019 on deliberate practice in chess; Dan Heisman on hope chess and time use; Smith and Tikkanen, The Woodpecker Method; Jeremy Silman, Complete Endgame Course; chess.com and Lichess coach articles.</p>`);
  const draw = cur => {
    $('#stages', app).innerHTML = STAGES.map(s => `<div class="card" style="${cur === s.id ? 'border-color:var(--acc)' : ''}"><div class="row between nw" style="margin-bottom:var(--s2)"><h3>${esc(s.title)}</h3>${cur === s.id ? '<span class="tag acc">You are here</span>' : ''}</div><p class="small muted">${esc(s.focus)}</p>
      <table class="tbl" style="margin-top:var(--s3)"><tbody>${s.week.map(([a, b]) => `<tr><td style="width:210px"><b>${esc(a)}</b></td><td class="small">${esc(b)}</td></tr>`).join('')}</tbody></table></div>`).join('');
  };
  draw(store.get('planStage', 1));
  if (!p.username) { $('#me', app).innerHTML = `<div class="card row between"><span class="small muted">Connect your chess.com account to see which stage you are in.</span><a class="btn sm" href="#/profile">Go to profile</a></div>`; return; }
  $('#me', app).innerHTML = `<div class="card"><div class="loading"><div class="spinner"></div>Loading your ratings</div></div>`;
  playerStats(p.username).then(s => {
    const r = k => s[k]?.last?.rating; const n = k => { const x = s[k]?.record || { win: 0, loss: 0, draw: 0 }; return x.win + x.loss + x.draw; };
    const rapid = r('chess_rapid'), blitz = r('chess_blitz');
    const low = Math.min(rapid || 9999, blitz || 9999);
    const stage = low < 1600 ? 1 : low < 1800 ? 2 : 3;
    store.set('planStage', stage); draw(stage);
    const bar = (label, v) => v ? `<div class="meter"><div class="top"><span class="small muted">${label}</span><span class="small"><b style="font-size:15px">${v}</b> <span class="muted">/ ${goalFor(p, label.toLowerCase())}</span></span></div><div class="bar"><div style="width:${Math.max(0, Math.min(100, ((v - 800) / (goalFor(p, label.toLowerCase()) - 800)) * 100))}%;background:var(--acc)"></div></div></div>` : '';
    const bullet = n('chess_bullet'), slow = n('chess_rapid') + n('chess_blitz');
    $('#me', app).innerHTML = `<div class="card stack"><div class="grid g2">${bar('Rapid', rapid)}${bar('Blitz', blitz)}</div>
      ${bullet > slow * 2 ? `<div class="fb warn">${icon('info', 'sm')}<span><b>Biggest lever for you:</b> you have played ${bullet.toLocaleString()} bullet games against ${slow.toLocaleString()} rapid and blitz. Your pattern recognition is already good. What is missing for ${goalFor(p, "rapid")} rapid is the slow part: blunder-checking and calculating. Swap most bullet sessions for one 15+10 game you review afterwards.</span></div>` : ''}</div>`;
  }).catch(e => { $('#me', app).innerHTML = `<div class="fb bad">${icon('info', 'sm')}${esc(e.message)}</div>`; });
}
