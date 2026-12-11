import { $, esc, html } from '../ui.js';
import { playerStats } from '../lib/chesscom.js';
import { getUser, setUser, store } from '../lib/store.js';

const STAGES = [
  { id: 1, to: 1600, title: 'Up to 1600: stop hanging pieces', focus: 'Most games at this level are decided by a piece left loose or a simple tactic missed. Fix that first; nothing else moves the rating as much.',
    week: [['Tactics, 2.5 h', 'Every day 15-20 min of easy themed puzzles (hanging piece, fork, pin, mate in 2), plus 2 × 20 min repeating the same set of ~100 easy puzzles (Review failed + Easier).'],
      ['Play, 2 h', '4-5 rapid games at 15+10. Do a blunder check before EVERY move.'],
      ['Review, 1 h', 'Analyse every rapid loss here, then do "Learn from your mistakes".'],
      ['Endgames, 0.5 h', 'King + pawn vs king, opposition, basic mates (Lessons → Endgames, Core).'],
      ['Openings', 'Principles only. One answer to 1.e4 and one to 1.d4, about 5 moves deep.']] },
  { id: 2, to: 1800, title: '1600-1800: calculation and the first mistake', focus: 'You no longer blunder every game, but you miss tactics a few moves deep and drift when there is no tactic.',
    week: [['Tactics, 2 h', '3 × 20 min rated puzzles at your level, 1 × 20 min "Harder" puzzles where you calculate the whole line before you move. 10 min fast easy puzzles as warm-up.'],
      ['Play, 2 h', '4 rapid games at 15+10, plus a few 5+3 blitz games to practise the clock.'],
      ['Review, 1 h', 'All losses plus one win. Find the FIRST mistake, not the last.'],
      ['Endgames, 0.5 h', 'Lucena, Philidor, outside passed pawn, active rook.'],
      ['Openings, 0.5 h', 'Build a small repertoire in Openings and drill the lines that came up in your games.']] },
  { id: 3, to: 2000, title: '1800-2000: plans, conversion and time', focus: 'Tactics are decent. Games are now lost by aimless middlegames, failing to convert, and clock trouble.',
    week: [['Tactics and calculation, 1.5 h', 'Harder puzzles; once a week, write the lines down before moving.'],
      ['Play, 2 h', '3 rapid games and 6-8 blitz games.'],
      ['Review, 1.25 h', 'Also check clock use per move, and keep your "why I lost" verdicts in the Analyse page.'],
      ['Endgames, 0.5 h', 'Rook endings and converting won positions.'],
      ['Openings and middlegame, 0.75 h', 'Strategy lessons, and the plans behind your openings.']] },
];

export default function plan(app) {
  html(app, `<div class="plan" style="max-width:960px">
    <h1>Your plan to 2000</h1>
    <p class="muted">Built from research on how chess players improve, and from what coaches recommend. Where something is only coach advice (not hard evidence), it says so.</p>
    <div class="row"><input type="text" id="u" value="${esc(getUser())}" placeholder="chess.com username" style="width:180px"/><button class="primary" id="go">Show my numbers</button></div>
    <div id="me" style="margin-top:1rem"></div>

    <h2>The 10 rules that matter most</h2>
    <ol>
      <li><b>Study alone, seriously, not just play.</b> In the best-known study of chess skill, hours of serious solo study predicted rating better than hours of playing or lessons. Practice explains roughly a third of the difference between players: necessary, not everything. <a href="https://www.bps.org.uk/research-digest/exploding-10000-hours-myth-its-no-guarantee-greatness" target="_blank" rel="noopener">source</a></li>
      <li><b>Blunder-check every move.</b> Below ~1800 most players play "hope chess": they make a move without checking what the opponent can do back. Before you move: what are ALL their checks, captures and threats after my move? <a href="https://www.chess.com/article/view/passive-vs-basic-hope-chess" target="_blank" rel="noopener">Dan Heisman</a></li>
      <li><b>Tactics first, and repeat them.</b> Puzzle rating and game rating move together. Re-solving the same set until it is instant (the Woodpecker method) builds pattern memory. Use <a href="#/puzzles?mode=review">Review failed</a> for that.</li>
      <li><b>Mix easy volume with a few hard ones.</b> Fast easy puzzles train pattern spotting; hard puzzles you solve completely before moving train calculation. Puzzles that are always too hard are a common plateau cause (coach advice).</li>
      <li><b>Review your own games, yourself first.</b> Find the key moments without the engine, decide what you'd play, then check. Following the eval bar skips the thinking that builds skill. (Tick "Guess the turning point" on the Analyse page.) <a href="https://www.chess.com/blog/GMRoelandPruijssers/how-to-analyze-your-own-chess-games-correctly" target="_blank" rel="noopener">GM Pruijssers</a></li>
      <li><b>Fix the first mistake, not the last.</b> The final blunder is often a result of an earlier bad decision. The Analyse page points you to the first one.</li>
      <li><b>Don't copy the engine.</b> Use it to check your thinking. If the engine's move needs 8 moves of calculation, learn the idea and the simpler move that is almost as good. That is what the "Easier and nearly as good" box is for.</li>
      <li><b>Openings: a small repertoire you understand.</b> Learn plans and the moves people actually play online, just far enough to reach a normal middlegame. Don't keep switching. (Coach consensus.)</li>
      <li><b>Rapid is your training ground.</b> Longer games let you actually think and calculate; blitz then trains speed on top. Bullet trains almost nothing you need for 2000 rapid (coach opinion, but widely shared).</li>
      <li><b>Learn endgames by level, and track why you lose.</b> Master the Core endgames first, then Club, then Advanced. Keep your "why I lost" verdicts and fix the top one each month. Take a few days off every few weeks: many players report jumps after a break.</li>
    </ol>

    <h2>Your weekly routine (about 6 hours)</h2>
    <div id="stages" style="display:grid;gap:1rem"></div>

    <h2>How to review one game in 10 minutes</h2>
    <ol>
      <li><b>1 min, no engine:</b> where did it feel like the game turned? Where did you think longest?</li>
      <li><b>2 min, replay quickly, engine off:</b> mark 2-3 moments: where you left opening knowledge, your longest think, where the result swung. (Analyse page with "Guess the turning point" on.)</li>
      <li><b>3 min, solve one moment yourself:</b> list candidate moves, then checks, captures and threats for both sides. Pick a move and say why.</li>
      <li><b>2 min, engine on:</b> only look at big swings (mistakes and blunders). Ignore tiny differences. Find the FIRST big mistake.</li>
      <li><b>1 min, name the cause:</b> missed their threat, missed my tactic, bad plan, time trouble, opening gap, or endgame technique. Click it under "Takeaways".</li>
      <li><b>1 min, one takeaway:</b> do "Learn from your mistakes". The positions go into Puzzles → My mistakes and come back until you get them right.</li>
    </ol>

    <h2>Every day, 30 minutes minimum</h2>
    <ul>
      <li>10 min: <a href="#/puzzles?mode=mistakes">My mistakes</a> and <a href="#/puzzles?mode=review">Review failed</a> (spaced repetition).</li>
      <li>15 min: <a href="#/puzzles">rated puzzles</a>, or the theme of your weakest area (shown on the Puzzles page).</li>
      <li>5 min: drill one opening line in <a href="#/openings">Openings</a>.</li>
      <li>Then play a rapid game, and analyse it if you lost.</li>
    </ul>
    <p class="small muted">Sources and further reading: Charness et al. 2005 / Burgoyne et al. 2019 on deliberate practice in chess; Dan Heisman (Real Chess, time management); Smith & Tikkanen, The Woodpecker Method; Jeremy Silman, Complete Endgame Course; chess.com and Lichess coach articles.</p>
  </div>`);
  const draw = cur => {
    $('#stages', app).innerHTML = STAGES.map(s => `<div class="card stage ${cur === s.id ? 'now' : ''}"><h3 style="margin-top:0">${cur === s.id ? '👉 ' : ''}${esc(s.title)}</h3><p>${esc(s.focus)}</p>
      <table class="t">${s.week.map(([a, b]) => `<tr><td style="width:200px"><b>${esc(a)}</b></td><td>${esc(b)}</td></tr>`).join('')}</table></div>`).join('');
  };
  draw(store.get('planStage', 1));
  const go = async () => {
    const u = $('#u', app).value.trim(); if (!u) return; setUser(u);
    const el = $('#me', app); el.innerHTML = '<span class="muted">Loading…</span>';
    try {
      const s = await playerStats(u);
      const r = k => s[k]?.last?.rating; const rec = k => s[k]?.record || { win: 0, loss: 0, draw: 0 };
      const n = k => rec(k).win + rec(k).loss + rec(k).draw;
      const rapid = r('chess_rapid'), blitz = r('chess_blitz');
      const low = Math.min(rapid || 9999, blitz || 9999);
      const stage = low < 1600 ? 1 : low < 1800 ? 2 : 3;
      store.set('planStage', stage); draw(stage);
      const barFor = (label, v) => v ? `<div style="margin:.6rem 0"><div class="row small"><b>${label}</b><span class="spacer"></span>${v} → 2000 <span class="muted">(${Math.max(0, 2000 - v)} to go)</span></div><div class="bar2k"><div style="width:${Math.min(100, ((v - 800) / 1200) * 100)}%"></div></div></div>` : '';
      const bullet = n('chess_bullet'), slow = n('chess_rapid') + n('chess_blitz');
      el.innerHTML = `<div class="card">${barFor('Rapid', rapid)}${barFor('Blitz', blitz)}
        <p class="small muted">Games played: rapid ${n('chess_rapid')}, blitz ${n('chess_blitz')}, bullet ${bullet}. Best rapid ever: ${s.chess_rapid?.best?.rating ?? '–'}. Puzzle rating here: ${Math.round(store.get('pzRating', 1500))}.</p>
        ${bullet > slow * 2 ? `<p><b>Biggest lever for you:</b> you've played ${bullet.toLocaleString()} bullet games against ${slow.toLocaleString()} rapid and blitz. Your bullet rating shows you already have good pattern recognition. What's missing for 2000 rapid is the slow part: blunder-checking and calculating. Swap most bullet sessions for one 15+10 game you analyse afterwards.</p>` : ''}
        <p>Your current stage is highlighted below.</p></div>`;
    } catch (e) { el.innerHTML = `<div class="feedback bad">${esc(e.message)}</div>`; }
  };
  $('#go', app).addEventListener('click', go);
  if (getUser()) go();
}
