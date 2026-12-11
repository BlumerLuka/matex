# Road to 2000 · free chess trainer

A free, static chess training site. Everything runs in the browser, no account or server needed.

- **Analyse**: paste a chess.com game link (or PGN). Stockfish 17.1 (WASM) analyses every move, labels it (best, inaccuracy, mistake, blunder…), explains mistakes in plain English, suggests an easier "practical" alternative to hard engine moves, and lets you retry your mistakes.
- **My games**: rating trend, results by opening and colour, how games end, and your recurring mistake types across analysed games.
- **Puzzles**: ~26,000 rated puzzles from the Lichess open database, by theme or adaptive rating, plus spaced-repetition review of failed puzzles and of mistakes from your own games.
- **Openings**: curated repertoires with commented lines, a memory drill (spaced repetition), and every named variation with engine evaluation. Add your own openings too.
- **Lessons**: tactics, thinking habits, middlegame strategy and endgames, with interactive quizzes.
- **Plan**: an evidence-based improvement plan toward 2000.

Progress is stored in your browser (localStorage).

## Develop
```
npm install
npm run dev        # local server
npm run validate   # replays every lesson/opening line with chess.js
npm run build      # static site in dist/
```
Data scripts (need `data-src/`): `npm run puzzles` (from lichess_db_puzzle.csv.zst), `npm run openings` (from lichess-org/chess-openings TSVs).
`node scripts/sf.mjs "<FEN>" 18 3` prints Stockfish's top lines for content checks.

## Credits and licence
Stockfish (GPLv3), chessground (GPLv3), chess.js (BSD), Lichess puzzle and opening databases (CC0), chess.com Published-Data API. This project is GPL-3.0.
