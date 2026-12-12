# Content format (lessons + openings)

All content is plain JS modules in `src/content/`. Every move is checked by `npm run validate`.
Moves are written as PGN movetext from the given FEN: `1. e4 e5 2. Nf3 {comment} Nc6`.
Move numbers are optional and ignored; `{...}` comments attach to the move before them
(a comment before the first move is the intro). Use standard SAN (`O-O`, `exd5`, `e8=Q+`).

Audience: adult ~1500-1700 online player aiming for 2000. Plain, short English. No em dashes.
Explain WHY in one or two sentences, in human terms (what it attacks, defends, threatens), never "the engine says".

## Lessons: `src/content/<category>.js`
```js
export default [
  {
    id: 'fork',                    // unique, kebab-case
    cat: 'tactics',                // 'tactics' | 'strategy' | 'endgames' | 'thinking'
    title: 'Forks',
    level: 'Core',                 // 'Core' (must know <1600) | 'Club' (1600-1800) | 'Advanced' (1800-2000)
    summary: 'One piece attacks two targets at once.',   // one line
    puzzleThemes: ['fork'],        // Lichess puzzle theme tags for practice (see list below)
    steps: [
      { title: 'The idea', text: '<p>HTML, 1-3 short paragraphs. Use <b>bold</b> for the key rule.</p>' },  // text-only step allowed
      { title: 'Knight fork', text: '<p>...</p>', fen: '<FEN>', orientation: 'white',
        moves: '1. Nc7+ {Check AND attacks the rook.} 1... Kd8 2. Nxa8',   // optional demo line, stepped through by the user
        arrows: [['c7','a8'],['c7','e8']] },                                 // optional [from,to] arrows on the START position
      { title: 'Your turn', text: '<p>White to move. Win material.</p>', fen: '<FEN>', orientation: 'white',
        quiz: '1. Nc7+ Kd8 2. Nxa8' },  // user must play the side-to-move moves; the other side's replies are auto-played.
                                         // Only include quizzes where the user's moves are clearly the only good moves (Stockfish-verified).
      { title: 'Your turn', text: '<p>...</p>', fen: '<FEN>', last: 'd1d2',          // optional: highlight the opponent's last move
        hint: 'Text shown on the first Hint click.',                                  // optional: 2nd click marks the piece to move
        quiz: '...' },
      { title: 'Question: ...', text: '<p>...</p>', fen: '<FEN>',                   // fen optional; arrows/marks work too
        choice: { q: 'What is White threatening?', options: ['...', '...', '...'], answer: 1,   // answer = index
                  why: ['feedback if option 0 is picked', '', '...'],            // optional, one per option
                  explain: 'Shown when the right option is picked.' } },
    ],
    // optional: replace the puzzle-theme buttons on the summary card (for lessons with no puzzle theme)
    practice: [{ href: '#/games', label: 'Review your last game', icon: 'games' }],
    practiceText: 'One line under the summary, telling the learner what to do next.',
  },
];
```

Lesson shape that works: plain intro (what it is, why it wins games) -> example -> "How to spot it" checklist ->
3 or more exercises from easy to harder (move quizzes or `choice` questions) -> keyPoints. Use `choice` for ideas an
engine cannot check (plans, which piece is worst, tagging a mistake); use `quiz` only when the move is clearly best.
The lesson page counts exercises solved first time (no hint, no answer) and lets the learner retry the missed ones.

Note: `npm run validate` does not catch a FEN where the side NOT to move is in check (an illegal position).
Stockfish then answers `bestmove (none)`; check new FENs for that.

## Openings: `src/content/openings.js`
```js
export default [
  {
    id: 'caro-kann', name: 'Caro-Kann Defense', side: 'black',   // side = the side YOU play
    vs: '1.e4',                                                  // what it answers (or 'all' for White openings)
    eco: 'B10-B19', difficulty: 'Easy' | 'Medium' | 'Hard',
    style: 'Solid',                                              // short tag
    explorer: ['Caro-Kann Defense'],                             // Lichess opening-name prefixes to show "all named variations"
    why: '<p>Why pick it, 2-3 sentences.</p>',
    ideas: ['Key plan 1', 'Key plan 2', '...'],                  // 4-6 bullets: pawn breaks, piece setups, typical plans
    lines: [
      { name: 'Advance Variation (3.e5)', moves: '1. e4 c6 2. d4 d5 3. e5 Bf5 {Get the bishop out before ...e6.} 4. Nf3 e6 ...' },
      // 5-10 lines: main lines + the critical sidelines you will actually meet online + 1-2 traps (name starts with "Trap: ").
      // Each line 8-16 moves deep, ending in a position where the plan is clear. Comment the key moves, not every move.
    ],
  },
];
```

## Lichess puzzle themes you can reference
advancedPawn advantage anastasiaMate arabianMate attackingF2F7 attraction backRankMate bishopEndgame bodenMate
capturingDefender castling clearance crushing defensiveMove deflection discoveredAttack doubleBishopMate doubleCheck
dovetailMate enPassant endgame equality exposedKing fork hangingPiece hookMate interference intermezzo
kingsideAttack knightEndgame long master mate mateIn1 mateIn2 mateIn3 mateIn4 mateIn5 middlegame oneMove opening
pawnEndgame pin promotion queenEndgame queenRookEndgame queensideAttack quietMove rookEndgame sacrifice short
skewer smotheredMate superGM trappedPiece underPromotion veryLong xRayAttack zugzwang

## Checking your work
- `npm run validate` replays every line/quiz and reports illegal moves or bad FENs.
- `node scripts/sf.mjs "<FEN>" 18 3` prints Stockfish's top 3 lines (eval from White's view). Use it to confirm
  that every quiz answer is the best move and that claims like "wins a piece" or "White is better" are true.
