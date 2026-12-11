// Tactics lessons. Every quiz start position and every quiz move was checked with Stockfish (depth 18):
// the user's moves are the engine's #1 choice, and clearly better than #2.
export default [
  {
    id: 'hanging-pieces',
    cat: 'tactics',
    title: 'Hanging pieces and counting',
    level: 'Core',
    summary: 'Most games under 2000 are decided by a piece left undefended. Count attackers and defenders before every capture.',
    puzzleThemes: ['hangingPiece'],
    steps: [
      {
        title: 'The idea',
        text: '<p>A piece is <b>hanging</b> when it can be taken for free. A piece is <b>loose</b> when nothing defends it, even if nothing attacks it yet. Loose pieces are the raw material for almost every tactic: forks, skewers and discovered attacks all need a loose target.</p><p>When a piece is attacked AND defended, <b>count</b>: if it is attacked more times than it is defended, you can usually win it. Capture with your <b>least valuable piece first</b>, so your opponent runs out of defenders before you run out of attackers.</p>',
      },
      {
        title: 'How to spot it',
        text: '<p>After every opponent move ask: <b>what did that piece stop defending?</b> A piece that moves away often leaves a friend behind it loose. Also scan the long diagonals and open files: backward and long-range captures (a bishop from b2 to h8, a queen from d8 to g5) are the ones club players miss.</p><p>Habit: before you move, list every enemy piece that is loose. Then list your own.</p>',
      },
      {
        title: 'Count before you capture',
        text: '<p>The pawn on e5 is attacked twice (knight on f3, rook on e1) and defended once (knight on c6). Two beats one, so White wins it. Start with the knight, the cheaper attacker.</p>',
        fen: 'r4rk1/pp3ppp/2n1b3/4p3/8/2N2N2/PP3PPP/R3R1K1 w - - 0 1',
        orientation: 'white',
        arrows: [['f3', 'e5'], ['e1', 'e5'], ['c6', 'e5']],
        moves: '1. Nxe5 {Attacker number one.} 1... Nxe5 {Defender number one.} 2. Rxe5 {Attacker number two. Black has no defenders left, so White is a pawn up.}',
      },
      {
        title: 'Your turn',
        text: '<p>White to move. Black just put a knight on e5. Is it safe?</p>',
        fen: 'r1bq1rk1/pp3ppp/2p1p3/3pn3/2P5/1P2P3/PB1N1PPP/R2Q1RK1 w - - 0 1',
        orientation: 'white',
        quiz: '1. Bxe5 {The knight was loose on the long diagonal. Nothing defends e5, so White is simply a piece up.}',
      },
      {
        title: 'Your turn',
        text: '<p>Black to move. White just played Ne5, attacking the knight on c6. What did that move stop defending?</p>',
        fen: 'r2q1rk1/pb3ppp/1pn1p3/3pN1B1/3P4/2P5/PP3PPP/R2Q1RK1 b - - 0 1',
        orientation: 'black',
        quiz: '1... Qxg5 {The knight on f3 used to guard g5. When it jumped to e5, the bishop became loose and the queen picks it up along the d8 to g5 diagonal. Note that 1...Nxe5 would be a mistake: 2.Bxd8 takes your queen first.}',
      },
      {
        title: 'Rule to remember',
        text: '<p><b>Loose pieces drop off.</b> Before every move, name the loose pieces on both sides, and count attackers versus defenders before you capture.</p>',
      },
    ],
  },

  {
    id: 'forks',
    cat: 'tactics',
    title: 'Forks',
    level: 'Core',
    summary: 'One piece attacks two targets at once. Knights, pawns and queens are the usual forkers.',
    puzzleThemes: ['fork'],
    steps: [
      {
        title: 'The idea',
        text: '<p>A <b>fork</b> is one move that attacks two (or more) things at once. Your opponent can only deal with one, so you win the other. The strongest forks include a <b>check</b> (a royal fork), because the king must move first.</p><p>Knights are the classic forkers because their attack pattern is hard to see. Pawn forks are deadly because a pawn is worth less than anything it attacks. Queen forks often hit a king and a loose piece far away.</p>',
      },
      {
        title: 'How to spot it',
        text: '<p>Look for <b>two enemy targets a knight jump apart</b> from the same square, especially the king plus the queen or a rook. Also look for two enemy pieces side by side on the same rank, one square apart: a pawn push between them forks both.</p><p>Every time you see a loose enemy piece, ask: can my queen check the king AND hit that piece in one move?</p>',
      },
      {
        title: 'The fork trick',
        text: '<p>A pawn fork that is part of normal opening theory. Black gives a knight on e4 for a moment, then wins it back with a pawn fork.</p>',
        fen: 'start',
        orientation: 'black',
        moves: '1. e4 e5 2. Nf3 Nc6 3. Nc3 Nf6 4. Bc4 Nxe4 {This looks like a blunder: the knight can be taken.} 5. Nxe4 d5 {The fork: the pawn hits the bishop on c4 and the knight on e4. Black wins the piece back with a fine position.}',
        arrows: [],
      },
      {
        title: 'Your turn',
        text: '<p>White to move. The black king and queen are a knight jump apart from one square.</p>',
        fen: 'r3r1k1/pp1q1p1p/3p2p1/3N4/4P3/4Q3/PP3PPP/2R2RK1 w - - 0 1',
        orientation: 'white',
        quiz: '1. Nf6+ {Check to g8, and the knight also hits d7 and e8.} 1... Kf8 2. Nxd7+ {White wins the queen.}',
      },
      {
        title: 'Your turn',
        text: '<p>Black to move. Two white pieces stand side by side on c3 and e3.</p>',
        fen: 'r1bq1rk1/pp2bppp/2n2n2/2pp4/8/2NPBN2/PPP1BPPP/R2Q1RK1 b - - 0 1',
        orientation: 'black',
        quiz: '1... d4 {The pawn forks the knight and the bishop. Only one can be saved, for example 2.Bf4 dxc3, and Black wins a piece.}',
      },
      {
        title: 'Your turn',
        text: '<p>White to move. The knight on a5 is loose, and the diagonal to g8 is open.</p>',
        fen: 'r3qrk1/pp2b1pp/3p1p2/n7/4P3/5N2/PP3PPP/R1BQ1RK1 w - - 0 1',
        orientation: 'white',
        quiz: '1. Qd5+ {Check along the diagonal, and the queen also attacks a5 along the fifth rank.} 1... Qf7 2. Qxa5 {The loose knight drops.}',
      },
      {
        title: 'Rule to remember',
        text: '<p><b>King and queen a knight jump apart, or two loose pieces in a line: look for a fork.</b></p>',
      },
    ],
  },

  {
    id: 'pins',
    cat: 'tactics',
    title: 'Pins',
    level: 'Core',
    summary: 'A piece cannot move without exposing something more valuable behind it. Attack the pinned piece again.',
    puzzleThemes: ['pin'],
    steps: [
      {
        title: 'The idea',
        text: '<p>A <b>pin</b> is an attack on a piece that has a more valuable piece behind it on the same line. In an <b>absolute pin</b> the piece behind is the king, so the pinned piece is not allowed to move at all. In a <b>relative pin</b> the piece behind is a queen or rook: moving is legal, but it costs material.</p><p>A pinned piece is a bad defender. It cannot recapture and it cannot run. That is how you exploit it: <b>attack it again</b>, ideally with a pawn.</p>',
      },
      {
        title: 'How to spot it',
        text: '<p>Draw a line from every enemy king and queen: <b>is there exactly one enemy piece between it and one of your bishops, rooks or queen?</b> That piece is pinned, or can be. When you see a pinned piece, ask: what is it pretending to defend? That target is probably free.</p><p>Warning: a relative pin can be broken. Do not grab a piece that is only "pinned" to a queen without checking what happens if the queen is given up.</p>',
      },
      {
        title: "A relative pin is not a real pin: Legal's mate",
        text: "<p>White breaks Black's pin on the f3 knight by giving up the queen, because the pin was only on the queen, not the king.</p>",
        fen: 'start',
        orientation: 'white',
        moves: '1. e4 e5 2. Nf3 d6 3. Bc4 Bg4 {The bishop pins the knight to the queen.} 4. Nc3 g6 5. Nxe5 {Ignoring the pin.} 5... Bxd1 {Greedy. Black should take the knight instead.} 6. Bxf7+ Ke7 7. Nd5# {Three minor pieces deliver mate.}',
      },
      {
        title: 'Your turn',
        text: '<p>White to move. The knight on d7 is pinned to the king by the bishop on b5. What is it supposed to defend?</p>',
        fen: 'r1bqk2r/pppnbppp/4p3/1B2n3/4P3/2NP1N2/PPP2PPP/R1BQ1RK1 w kq - 0 1',
        orientation: 'white',
        arrows: [['b5', 'e8']],
        quiz: '1. Nxe5 {The d7 knight cannot recapture because it is pinned to the king. White wins a piece.}',
      },
      {
        title: 'Your turn',
        text: '<p>Black to move. The white queen and king are on the same diagonal.</p>',
        fen: 'r4bk1/pq3ppp/1p6/8/3Q4/5P2/PP4PP/R4RK1 b - - 0 1',
        orientation: 'black',
        quiz: '1... Bc5 {The bishop pins the queen to the king on g1. The queen cannot step away, so Black wins it for the bishop.}',
      },
      {
        title: 'Rule to remember',
        text: '<p><b>A pinned piece is not a defender. Attack it again, preferably with a pawn.</b></p>',
      },
    ],
  },

  {
    id: 'skewers',
    cat: 'tactics',
    title: 'Skewers',
    level: 'Core',
    summary: 'A pin in reverse: attack the big piece, it moves, and you take what was behind it.',
    puzzleThemes: ['skewer'],
    steps: [
      {
        title: 'The idea',
        text: '<p>A <b>skewer</b> attacks a valuable piece (often the king, with check) that has another piece behind it on the same line. The front piece has to move, and you capture the piece behind.</p><p>Skewers are most common in endgames, where kings walk in the open and long lines are empty.</p>',
      },
      {
        title: 'How to spot it',
        text: '<p>Trigger: <b>king and queen, or king and rook, on the same rank, file or diagonal</b>. Ask: can I check the king along that line? In rook endgames, a king in front of its own rook on the same rank is a target.</p>',
      },
      {
        title: 'Rook skewer',
        text: '<p>The black king and rook share the 7th rank.</p>',
        fen: '8/2k4r/8/8/8/8/5K2/R7 w - - 0 1',
        orientation: 'white',
        arrows: [['a1', 'a7']],
        moves: '1. Ra7+ {Check along the 7th rank.} 1... Kc6 2. Rxh7 {The rook behind the king falls.}',
      },
      {
        title: 'Your turn',
        text: '<p>White to move. A famous rook endgame trick: the black king is not on g7 or h7.</p>',
        fen: 'R7/P4k2/8/8/8/6K1/r7/8 w - - 0 1',
        orientation: 'white',
        quiz: '1. Rh8 {Clear the a8 square. If Black takes the pawn, the rook skewers along the 7th rank.} 1... Rxa7 2. Rh7+ Ke6 3. Rxa7 {White is a full rook up.}',
      },
      {
        title: 'Your turn',
        text: '<p>White to move. The black king and queen are on the same file.</p>',
        fen: '4q3/8/6p1/5p2/4k3/8/5PK1/R7 w - - 0 1',
        orientation: 'white',
        quiz: '1. Re1+ {Check along the e-file. The king must step aside.} 1... Kf4 2. Rxe8',
      },
      {
        title: 'Rule to remember',
        text: '<p><b>King in line with a bigger piece behind it: check along that line.</b></p>',
      },
    ],
  },

  {
    id: 'discovered-attacks',
    cat: 'tactics',
    title: 'Discovered attacks and discovered check',
    level: 'Core',
    summary: 'Move one piece out of the way to unleash the piece behind it. Two attacks for the price of one move.',
    puzzleThemes: ['discoveredAttack'],
    steps: [
      {
        title: 'The idea',
        text: '<p>When one of your pieces stands in front of your own bishop, rook or queen, moving it <b>uncovers</b> an attack from the piece behind. The moving piece can make its own threat at the same time, so your opponent faces two attacks in one move.</p><p>If the uncovered attack is on the king, it is a <b>discovered check</b>, and it is crushing: the moving piece can go almost anywhere (even somewhere it can be taken) because your opponent must answer the check first.</p>',
      },
      {
        title: 'How to spot it',
        text: '<p>Trigger: <b>your own piece sits between your long-range piece and an enemy king or queen</b>. Ask: where can the front piece go with a threat of its own? Check your opponent too: an enemy knight or bishop in front of their rook on the file of your queen is a loaded gun.</p>',
      },
      {
        title: 'A classic opening trap',
        text: '<p>In the Petrov Defense, Black copies White one move too many.</p>',
        fen: 'start',
        orientation: 'white',
        moves: '1. e4 e5 2. Nf3 Nf6 3. Nxe5 Nxe4 {Copying is a mistake here.} 4. Qe2 {The queen lines up on the e-file with the black king.} 4... Nf6 {Retreating looks safe.} 5. Nc6+ {Discovered check from the queen on e2, and the knight attacks the queen on d8. White wins the queen.}',
      },
      {
        title: 'Your turn',
        text: '<p>White to move. The rook on e1 faces the black king, with your knight in between.</p>',
        fen: 'rnb1kb1r/ppp2ppp/1q3n2/4N3/2P5/2N5/PP3PPP/R1BQR1K1 w kq - 0 1',
        orientation: 'white',
        quiz: '1. Nc6+ {Discovered check from the rook, and the knight covers d8 while attacking b8 and e7.} 1... Be7 2. Qd8# {The open d-file finishes it. The knight on c6 guards d8.}',
      },
      {
        title: 'Your turn',
        text: '<p>White to move. Your rook on d1 is aimed at the black queen, but your own bishop is in the way.</p>',
        fen: 'r4rk1/pb3ppp/1p1qpn2/2p5/8/1P1B4/PBP1QPPP/3R1RK1 w - - 0 1',
        orientation: 'white',
        quiz: '1. Bxh7+ {The bishop leaves the d-file with check. Black must answer the check, and then the rook takes the queen on d6.}',
      },
      {
        title: 'Rule to remember',
        text: '<p><b>Your piece blocking your own line to their king or queen: move it with a threat.</b></p>',
      },
    ],
  },

  {
    id: 'double-check',
    cat: 'tactics',
    title: 'Double check',
    level: 'Club',
    summary: 'Two pieces give check at once. The king must move: no blocks, no captures.',
    puzzleThemes: ['doubleCheck'],
    steps: [
      {
        title: 'The idea',
        text: '<p>A <b>double check</b> is a discovered check where the moving piece also gives check. Against two checks at once you cannot block or capture both, so <b>the king must move</b>. If it has no square, it is mate, even when both checking pieces are hanging.</p>',
      },
      {
        title: 'How to spot it',
        text: '<p>Look for a discovered check where the front piece can ALSO land on a checking square. Then look at the king: <b>how many squares does it have?</b> A king boxed in by its own pieces (uncastled king with pieces on d8 and f8, or a castled king behind its pawns) dies to double check.</p>',
      },
      {
        title: 'Reti vs Tartakower, Vienna 1910',
        text: '<p>The most famous double check in history. White gives the queen to set it up.</p>',
        fen: 'start',
        orientation: 'white',
        moves: '1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Nf6 5. Qd3 e5 6. dxe5 Qa5+ 7. Bd2 Qxe5 8. O-O-O {The rook goes to the d-file, behind the bishop.} 8... Nxe4 9. Qd8+ {A queen sacrifice to pull the king onto the d-file.} 9... Kxd8 10. Bg5+ {Double check: the bishop from g5 and the rook from d1.} 10... Kc7 11. Bd8#',
      },
      {
        title: 'Your turn',
        text: '<p>White to move and mate in one.</p>',
        fen: 'r1bqkbnr/pp1p2pp/2n2p2/8/4N3/8/PPP2PPP/R1BQR1K1 w - - 0 1',
        orientation: 'white',
        quiz: '1. Nd6# {Check from the knight and from the rook on e1. The king cannot block both, and d6 also covers f7.}',
      },
      {
        title: 'Your turn',
        text: '<p>White to move and mate in three. Remember Reti.</p>',
        fen: 'rnb1kbnr/ppp2ppp/8/4q3/8/3Q4/PPPB1PPP/2KR1BNR w kq - 0 1',
        orientation: 'white',
        quiz: '1. Qd8+ {Pull the king onto the d-file.} 1... Kxd8 2. Bg5+ {Double check.} 2... Ke8 3. Rd8#',
      },
      {
        title: 'Rule to remember',
        text: '<p><b>A double check can only be met by a king move. Count the king\'s squares.</b></p>',
      },
    ],
  },

  {
    id: 'removing-the-defender',
    cat: 'tactics',
    title: 'Removing the defender',
    level: 'Club',
    summary: 'Capture or chase away the piece that guards your real target.',
    puzzleThemes: ['capturingDefender'],
    steps: [
      {
        title: 'The idea',
        text: '<p>If a target is defended only once, <b>get rid of the defender</b> and the target falls. The simplest way is to capture it, even giving up material for it (a bishop for a knight, a rook for a knight). Often the defender is a knight guarding a mating square like h7.</p>',
      },
      {
        title: 'How to spot it',
        text: '<p>When a target you want is defended, ask: <b>who is the only defender, and can I take it or hit it?</b> Count again after the capture: if the target is now loose, it is yours.</p>',
      },
      {
        title: 'Take the guard of h7',
        text: '<p>The queen and bishop aim at h7. Only the knight on f6 defends it.</p>',
        fen: 'r2q1rk1/pp2bppp/2n1pn2/3p2B1/3P4/2PQ1N2/PPB2PPP/R4RK1 w - - 0 1',
        orientation: 'white',
        arrows: [['d3', 'h7'], ['f6', 'h7']],
        moves: '1. Bxf6 {Remove the defender.} 1... Bxf6 {Natural, but now nothing guards h7.} 2. Qxh7# {Black had to play 1...g6 and accept losing a piece.}',
      },
      {
        title: "Morphy's Opera Game, 1858",
        text: '<p>Morphy removes the defenders of d7 one by one. The finish comes in the Deflection lesson.</p>',
        fen: 'start',
        orientation: 'white',
        moves: '1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 {Pins the f6 knight.} 9... b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 {This knight is pinned to the king.} 12. O-O-O Rd8 13. Rxd7 {Removing a defender with a rook.} 13... Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 {All the defenders are gone or tied down.}',
      },
      {
        title: 'Your turn',
        text: '<p>White to move. The bishop on g4 is attacked by your queen. Who defends it?</p>',
        fen: 'r2q1rk1/pp3ppp/4pn2/3p2B1/3P2b1/2N5/PPP2PPP/R2Q1RK1 w - - 0 1',
        orientation: 'white',
        arrows: [['d1', 'g4'], ['f6', 'g4']],
        quiz: '1. Bxf6 {The knight was the only guard of g4. After any recapture, the queen takes g4. If Black tries 1...Bxd1, then 2.Bxd8 and White still comes out well ahead.}',
      },
      {
        title: 'Your turn',
        text: '<p>White to move. Find the knockout.</p>',
        fen: 'r2q1rk1/pp2bppp/2n1pn2/3p2B1/3P4/2PQ1N2/PPB2PPP/R4RK1 w - - 0 1',
        orientation: 'white',
        quiz: '1. Bxf6 {Take the guard of h7. Any recapture allows Qxh7#, so Black must give up a piece.}',
      },
      {
        title: 'Rule to remember',
        text: '<p><b>Target defended once? Remove the one defender, then take the target.</b></p>',
      },
    ],
  },

  {
    id: 'deflection',
    cat: 'tactics',
    title: 'Deflection',
    level: 'Club',
    summary: 'Force a defender to leave the square or line it is guarding.',
    puzzleThemes: ['deflection'],
    steps: [
      {
        title: 'The idea',
        text: '<p>A defender only works where it stands. <b>Deflection</b> forces it away, usually with a check or a capture it must answer, so the square it guarded becomes free. Compared with removing the defender, you do not capture it: you lure it somewhere useless.</p>',
      },
      {
        title: 'How to spot it',
        text: '<p>Find the key square: the mating square, the promotion square, or the square of a piece you want. Find the one piece guarding it. Then ask: <b>can I offer that piece something it must take, or attack it with check?</b></p>',
      },
      {
        title: 'Deflect the guard of the queening square',
        text: '<p>The black rook on b8 is the only guard of d8.</p>',
        fen: '1r6/3P1pkp/6p1/8/8/7P/5PP1/4R1K1 w - - 0 1',
        orientation: 'white',
        moves: '1. Re8 {The rook attacks b8 and covers d8. If 1...Rxe8 2.dxe8=Q.} 1... Rb1+ 2. Kh2 Rd1 {Trying to stop the pawn from behind.} 3. d8=Q Rxd8 4. Rxd8 {White is a rook up.}',
      },
      {
        title: 'Your turn',
        text: '<p>The Opera Game continues. White to move and mate in two. The knight on d7 is the only thing stopping Rd8.</p>',
        fen: '4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 0 16',
        orientation: 'white',
        quiz: '1. Qb8+ {A queen sacrifice. The knight must take, and it leaves d7.} 1... Nxb8 2. Rd8# {The bishop on g5 guards d8.}',
      },
      {
        title: 'Your turn',
        text: '<p>Black to move. Your pawn on d2 wants to queen, but the rook on b1 guards d1.</p>',
        fen: '4r1k1/5pp1/7p/8/8/6P1/3p1PKP/1R6 b - - 0 1',
        orientation: 'black',
        quiz: '1... Re1 {Hits the rook and guards d1. If 2.Rxe1 dxe1=Q, and if the rook leaves the first rank, the pawn queens.}',
      },
      {
        title: 'Rule to remember',
        text: '<p><b>One defender, one key square: give the defender a reason to leave.</b></p>',
      },
    ],
  },

  {
    id: 'attraction',
    cat: 'tactics',
    title: 'Attraction (decoy)',
    level: 'Club',
    summary: 'Sacrifice to drag the king (or another piece) onto a square where it gets mated or forked.',
    puzzleThemes: ['attraction'],
    steps: [
      {
        title: 'The idea',
        text: '<p><b>Attraction</b> is the opposite of deflection: you pull an enemy piece <b>onto</b> a bad square, usually with a sacrifice it must accept. Most often it is the king, dragged into a mating net or onto a fork square.</p>',
      },
      {
        title: 'How to spot it',
        text: '<p>Ask: <b>if the king stood on THAT square, would I have mate or a fork?</b> If yes, look for a check that forces it there, even a piece sacrifice. Open files next to the enemy king (the h-file after a pawn trade) are the classic place.</p>',
      },
      {
        title: 'Drag the king to the h-file',
        text: '<p>Black to move. The h-file is open and the white king is short of squares.</p>',
        fen: 'r1bq2k1/ppp2ppp/8/3p4/3P2nr/4P3/PPP2PP1/RNBQ1BK1 b - - 0 1',
        orientation: 'black',
        moves: '1... Rh1+ {The rook is given away to pull the king to h1.} 2. Kxh1 Qh4+ {Now the queen checks on the open file.} 3. Kg1 Qh2# {The knight on g4 guards h2.}',
      },
      {
        title: 'Your turn',
        text: '<p>White to move and mate in three.</p>',
        fen: 'r2q1bk1/ppp2pp1/2np4/6N1/8/8/PPP1QPP1/2KR3R w - - 0 1',
        orientation: 'white',
        quiz: '1. Rh8+ {Drag the king into the corner.} 1... Kxh8 2. Qh5+ {Check on the open h-file.} 2... Kg8 3. Qh7# {The knight on g5 guards h7.}',
      },
      {
        title: 'Your turn',
        text: '<p>White to move and mate in two. The rook on e8 can be decoyed.</p>',
        fen: '4r2k/pp4pp/7N/8/2Q5/8/PP3PPP/6K1 w - - 0 1',
        orientation: 'white',
        quiz: '1. Qg8+ {The queen is protected by the knight, so only the rook can take.} 1... Rxg8 2. Nf7# {Smothered mate: the rook now blocks its own king.}',
      },
      {
        title: 'Rule to remember',
        text: '<p><b>If their king on a certain square would be mate, find the sacrifice that forces it there.</b></p>',
      },
    ],
  },

  {
    id: 'overloading',
    cat: 'tactics',
    title: 'Overloading',
    level: 'Club',
    summary: 'One defender, two jobs. Make it do one, and the other falls.',
    puzzleThemes: ['deflection', 'capturingDefender'],
    steps: [
      {
        title: 'The idea',
        text: '<p>A piece is <b>overloaded</b> when it guards two things at once. Attack one of them: when the defender does that job, it abandons the other. The most common overloaded piece in club games is a rook guarding both a piece and the back rank.</p>',
      },
      {
        title: 'How to spot it',
        text: '<p>For each enemy defender ask: <b>what else is it guarding?</b> If the answer is "two things", take one of them and see whether the recapture drops the other. Back-rank weakness (no escape square for the king) makes almost every defender overloaded.</p>',
      },
      {
        title: 'The rook cannot do both',
        text: '<p>The rook on b8 guards the queen on b7 and also the back rank.</p>',
        fen: '1r4k1/1q3ppp/p7/8/8/1Q5P/P4PP1/3R2K1 w - - 0 1',
        orientation: 'white',
        arrows: [['b8', 'b7'], ['d1', 'd8']],
        moves: '1. Qxb7 {Take the queen.} 1... Rxb7 {If the rook recaptures, the back rank is empty.} 2. Rd8# {So Black cannot recapture, and is simply a queen down.}',
      },
      {
        title: 'Your turn',
        text: '<p>White to move. What is the rook on d8 doing?</p>',
        fen: '3r2k1/5ppp/p7/1p1q4/8/1P6/P4PPP/3QR1K1 w - - 0 1',
        orientation: 'white',
        quiz: '1. Qxd5 {The rook guards both the queen and the back rank. 1...Rxd5 2.Re8# is mate, so Black is a queen down.}',
      },
      {
        title: 'Your turn',
        text: '<p>Black to move. The white rook on c1 has two jobs.</p>',
        fen: '4r1k1/2q2pp1/p6p/1p6/8/P1Q5/5PPP/2R3K1 b - - 0 1',
        orientation: 'black',
        quiz: '1... Qxc3 {If 2.Rxc3, then 2...Re1# because the rook left the back rank. White loses the queen.}',
      },
      {
        title: 'Rule to remember',
        text: '<p><b>A defender with two jobs has none. Take one target and watch the other fall.</b></p>',
      },
    ],
  },

  {
    id: 'back-rank-mate',
    cat: 'tactics',
    title: 'Back-rank mate',
    level: 'Core',
    summary: 'A castled king walled in by its own pawns is mated by a rook or queen on the back rank.',
    puzzleThemes: ['backRankMate'],
    steps: [
      {
        title: 'The idea',
        text: '<p>After castling, the king sits behind three pawns. If nothing guards the first (or eighth) rank, <b>a rook or queen landing there is mate</b>. Many tactics in the other lessons (overloading, deflection) work only because of this weakness.</p><p>The cure is <b>luft</b>: a quiet pawn move like h3 (or ...h6) that gives the king an escape square. Make it when you have a spare move, before you need it.</p>',
      },
      {
        title: 'How to spot it',
        text: '<p>Trigger: <b>enemy king on the back rank with no escape square, and you control an open file</b>. Count who guards the back rank. If it is one rook, try to trade it off, overload it or deflect it.</p>',
      },
      {
        title: 'The basic pattern',
        text: '<p>The king on g8 has no square. The a-file is open.</p>',
        fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1',
        orientation: 'white',
        moves: '1. Ra8# {If Black had played ...h6 earlier, the king would escape to h7.}',
      },
      {
        title: 'Your turn',
        text: '<p>White to move and mate in two.</p>',
        fen: '2rr2k1/pp3ppp/q7/8/8/6Q1/PP1R1PPP/3R2K1 w - - 0 1',
        orientation: 'white',
        quiz: '1. Rxd8+ {Two rooks against one guard on d8.} 1... Rxd8 2. Rxd8#',
      },
      {
        title: 'Your turn',
        text: '<p>Black to move and mate in two. White\'s back rank is guarded by two rooks, but how many times is e1 attacked?</p>',
        fen: '4r1k1/pp2qppp/8/8/8/8/PPQ2PPP/3RR1K1 b - - 0 1',
        orientation: 'black',
        quiz: '1... Qxe1+ {The queen and rook beat the rook on e1.} 2. Rxe1 Rxe1#',
      },
      {
        title: 'Rule to remember',
        text: '<p><b>King with no escape square plus an open file = check the back rank. And give your own king luft in time.</b></p>',
      },
    ],
  },

  {
    id: 'intermezzo',
    cat: 'tactics',
    title: 'Intermezzo (in-between move)',
    level: 'Club',
    summary: 'Before you recapture, look for a stronger move first: a check or a bigger threat.',
    puzzleThemes: ['intermezzo'],
    steps: [
      {
        title: 'The idea',
        text: '<p>During a trade, the "obvious" recapture is not forced. An <b>intermezzo</b> (German: Zwischenzug) is a move played in between, usually a check or a capture with check, that gains something before you take back. Your opponent cannot ignore a check, so the recapture is still there afterwards.</p>',
      },
      {
        title: 'How to spot it',
        text: '<p>Trigger: <b>a trade is happening</b>. Before you recapture automatically, spend five seconds on checks and captures. And when YOU start a trade, ask whether your opponent has an in-between check that ruins it.</p>',
      },
      {
        title: 'The Elephant Trap',
        text: '<p>A trap in the Queen\'s Gambit Declined. White thinks the knight on f6 is pinned to the queen.</p>',
        fen: 'start',
        orientation: 'black',
        moves: '1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Nbd7 5. cxd5 exd5 6. Nxd5 {White grabs a pawn, counting on the pin.} 6... Nxd5 {Black ignores the pin!} 7. Bxd8 {White wins the queen. Or does he? Find Black\'s in-between move in the next step.}',
      },
      {
        title: 'Your turn',
        text: '<p>Black to move. Your queen is gone. Do not recapture yet.</p>',
        fen: 'r1bBkb1r/pppn1ppp/8/3n4/3P4/8/PP2PPPP/R2QKBNR b KQkq - 0 7',
        orientation: 'black',
        quiz: '7... Bb4+ {Check first. White must block with 8.Qd2, then 8...Bxd2+ 9.Kxd2 Kxd8 and Black has won the queen back and is a piece up.}',
      },
      {
        title: 'Your turn',
        text: '<p>White to move. Black has just taken your queen on d1. Take back at once?</p>',
        fen: 'rnb2rk1/ppp1bppp/8/3N4/8/2P5/PP3PPP/R1Bq1RK1 w - - 0 1',
        orientation: 'white',
        quiz: '1. Nxe7+ {Grab the bishop with check first.} 1... Kh8 2. Rxd1 {Now recapture. Material is level, while 1.Rxd1 at once lets Black save the bishop and leaves you a piece down.}',
      },
      {
        title: 'Rule to remember',
        text: '<p><b>Recaptures can wait. Check for an in-between check or capture first.</b></p>',
      },
    ],
  },

  {
    id: 'clearance-interference',
    cat: 'tactics',
    title: 'Clearance and interference',
    level: 'Advanced',
    summary: 'Clearance: move your own piece out of the way. Interference: put a piece in the way of their defender.',
    puzzleThemes: ['clearance', 'interference'],
    steps: [
      {
        title: 'The idea',
        text: '<p><b>Clearance</b>: one of your pieces is blocking a square or line that another of your pieces needs. Move it away, ideally with a threat or a check, so the follow-up cannot be stopped.</p><p><b>Interference</b>: an enemy piece defends along a line. Drop one of your pieces onto that line to cut it, so the defense no longer reaches.</p>',
      },
      {
        title: 'How to spot it',
        text: '<p>Clearance: <b>"I would have mate if my own piece were not standing there."</b> Then move it with tempo. Interference: <b>a long-range defender guards a key square from far away</b>; look for a square on that line where you can put a piece.</p>',
      },
      {
        title: 'Clear the g-file',
        text: '<p>Queen and bishop both aim at g7, but the knight on g5 blocks the queen.</p>',
        fen: 'r1bq1rk1/pp3ppp/2n1p3/6N1/8/6Q1/PB3PPP/R4RK1 w - - 0 1',
        orientation: 'white',
        arrows: [['g3', 'g7'], ['b2', 'g7']],
        moves: '1. Nxe6 {The knight leaves with a double threat: Qxg7 mate and Nxd8.} 1... fxe6 2. Qxg7# {Black\'s best is 1...g6, but then 2.Nxd8 wins the queen.}',
      },
      {
        title: 'Your turn',
        text: '<p>White to move and mate in two. Your rook stands on the square your queen wants.</p>',
        fen: '2r3k1/pp3Rpp/8/q2Q2N1/8/8/PP4PP/6K1 w - - 0 1',
        orientation: 'white',
        quiz: '1. Rf8+ {Double check from rook and queen, and f7 is now free.} 1... Kxf8 2. Qf7# {The knight on g5 guards f7.}',
      },
      {
        title: 'Your turn',
        text: '<p>White to move. The rook on e8 guards b8 along the back rank. Cut the line.</p>',
        fen: '4r2k/1P4pp/8/8/8/7P/5PP1/2R3K1 w - - 0 1',
        orientation: 'white',
        quiz: '1. Rc8 {Interference: the rook blocks e8 from b8. If 1...Rxc8 2.bxc8=Q+, and otherwise the pawn queens.}',
      },
      {
        title: 'Rule to remember',
        text: '<p><b>Your own piece in the way: move it with a threat. Their defender far away: block the line.</b></p>',
      },
    ],
  },

  {
    id: 'x-ray',
    cat: 'tactics',
    title: 'X-ray attacks',
    level: 'Advanced',
    summary: 'A long-range piece works through another piece on the same line, friend or enemy.',
    puzzleThemes: ['xRayAttack'],
    steps: [
      {
        title: 'The idea',
        text: '<p>A rook, bishop or queen keeps "seeing" through a piece on its line. When the front piece is traded off, the one behind takes over. So a <b>battery</b> (queen in front of rook, or bishop behind queen) counts as two attackers on the same square, and <b>whoever starts the trade on a doubled line often wins it</b>.</p>',
      },
      {
        title: 'How to spot it',
        text: '<p>When counting attackers and defenders, <b>include the pieces standing behind on the same line</b>. A queen and rook stacked on one file, or a queen in front of a bishop on a diagonal, are two hits on the target.</p>',
      },
      {
        title: 'Who moves first wins',
        text: '<p>Both sides have queen and rook on the d-file. Black to move.</p>',
        fen: '3r2k1/pp1q1ppp/8/8/8/8/PP1Q1PPP/3R2K1 b - - 0 1',
        orientation: 'black',
        moves: '1... Qxd2 {The rook on d8 backs up the queen through it.} 2. Rxd2 Rxd2 {Black wins a whole rook. With White to move, White would win it instead.}',
      },
      {
        title: 'Your turn',
        text: '<p>White to move.</p>',
        fen: '3r2k1/pp1q1ppp/8/8/8/8/PP1Q1PPP/3R2K1 w - - 0 1',
        orientation: 'white',
        quiz: '1. Qxd7 {Strike first.} 1... Rxd7 2. Rxd7 {Your rook was behind your queen, so the last capture is yours.}',
      },
      {
        title: 'Your turn',
        text: '<p>White to move and mate in one. Look at the long diagonal.</p>',
        fen: 'r4rk1/pp1q1ppp/8/8/8/2Q5/PB3PPP/6K1 w - - 0 1',
        orientation: 'white',
        quiz: '1. Qxg7# {The bishop on b2 supports the queen through c3, so the king cannot take.}',
      },
      {
        title: 'Rule to remember',
        text: '<p><b>Count the piece behind. Two pieces on one line are two attackers.</b></p>',
      },
    ],
  },

  {
    id: 'trapped-pieces',
    cat: 'tactics',
    title: 'Trapped pieces',
    level: 'Club',
    summary: 'A piece with no safe squares can be won by simply attacking it.',
    puzzleThemes: ['trappedPiece'],
    steps: [
      {
        title: 'The idea',
        text: '<p>A piece is <b>trapped</b> when every square it can go to is unsafe. Then you do not need a combination: you attack it, or take away its last square, and it falls. Bishops that grab rim pawns (a2, h2, a7, h7) and queens that grab b2 or b7 are the usual victims.</p>',
      },
      {
        title: 'How to spot it',
        text: '<p>Trigger: <b>an enemy piece on the edge of the board, or deep in your camp</b>. Count its escape squares. If you can cover the last one with a pawn move, do it. And before you grab a rim pawn yourself, check how your piece gets back.</p>',
      },
      {
        title: 'Bishop trapped on a7',
        text: '<p>White\'s bishop has just taken the a7 pawn. Black to move.</p>',
        fen: '2r2rk1/Bpp2ppp/8/8/8/8/PPP2PPP/3R2K1 b - - 0 1',
        orientation: 'black',
        moves: '1... b6 {Cuts off the escape route. The rook on c8 already covers b8.} 2. c4 Rcd8 3. Rd5 Ra8 {The bishop is lost.}',
      },
      {
        title: 'Your turn',
        text: '<p>White to move. Black\'s bishop has just taken your h2 pawn.</p>',
        fen: '2r3k1/pp3ppp/8/8/8/1P2P3/P4PPb/3R1K2 w - - 0 1',
        orientation: 'white',
        quiz: '1. g3 {The bishop has no way out: g1 is covered by your king. Next comes Kg2, and Black can only get two pawns for the bishop.}',
      },
      {
        title: 'Your turn',
        text: "<p>Black to move. This is Noah's Ark Trap in the Ruy Lopez: White has just taken on d4 with the queen.</p>",
        fen: 'r1bqkbnr/2p2ppp/p2p4/1p6/3QP3/1B6/PPP2PPP/RNB1K2R b KQkq - 0 8',
        orientation: 'black',
        quiz: '8... c5 {Hit the queen. After the queen moves, ...c4 boxes in the bishop on b3 and it will be lost.}',
      },
      {
        title: 'Rule to remember',
        text: '<p><b>Enemy piece on the rim or deep in your camp: count its escape squares and take the last one.</b></p>',
      },
    ],
  },

  {
    id: 'mating-patterns-1',
    cat: 'tactics',
    title: 'Mating patterns: smothered, Anastasia, Arabian',
    level: 'Club',
    summary: 'Three knight-based mates you should recognise at a glance.',
    puzzleThemes: ['smotheredMate', 'anastasiaMate', 'arabianMate'],
    steps: [
      {
        title: 'The idea',
        text: '<p>Strong players do not calculate every mate: they <b>recognise the picture</b>. Learn these three:</p><p><b>Smothered mate</b>: a knight checks a king that is boxed in by its own pieces (typically king h8, rook g8, pawns g7 h7).</p><p><b>Anastasia\'s mate</b>: a knight on e7 covers g8 and g6, a rook or queen mates on the h-file.</p><p><b>Arabian mate</b>: king in the corner, rook on h7 (or the 7th) protected by a knight on f6.</p>',
      },
      {
        title: 'How to spot it',
        text: '<p>Trigger: <b>a king in the corner with few squares, and your knight can reach f7, f6 or e7</b>. Then look for a sacrifice that opens the h-file or blocks the last escape square.</p>',
      },
      {
        title: 'Smothered mate in the opening',
        text: '<p>The Blackburne Shilling Gambit trap. White grabs too much.</p>',
        fen: 'start',
        orientation: 'black',
        moves: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4 4. Nxe5 Qg5 5. Nxf7 Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3# {The king on e1 is smothered by its own pieces.}',
      },
      {
        title: 'Your turn: smothered',
        text: '<p>White to move and mate in two.</p>',
        fen: '5r1k/pp4pp/7N/3Q4/8/8/PPq2PPP/6K1 w - - 0 1',
        orientation: 'white',
        quiz: '1. Qg8+ {The knight on h6 guards g8, so only the rook can take.} 1... Rxg8 2. Nf7#',
      },
      {
        title: "Your turn: Anastasia's mate",
        text: '<p>White to move and mate in two. Your knight on e7 already covers g8 and g6.</p>',
        fen: 'r4r1k/pp2N1pp/8/7Q/8/4R3/Pq3PPP/6K1 w - - 0 1',
        orientation: 'white',
        quiz: '1. Qxh7+ {Open the h-file by force.} 1... Kxh7 2. Rh3#',
      },
      {
        title: 'Your turn: Arabian mate',
        text: '<p>White to move and mate in one.</p>',
        fen: 'r3r2k/pp4pp/5N2/8/8/7R/PP3PPP/6K1 w - - 0 1',
        orientation: 'white',
        quiz: '1. Rxh7# {The knight on f6 protects the rook and covers g8.}',
      },
      {
        title: 'Rule to remember',
        text: '<p><b>Cornered king plus your knight near f6, f7 or e7: look for these three pictures before anything else.</b></p>',
      },
    ],
  },

  {
    id: 'mating-patterns-2',
    cat: 'tactics',
    title: "Mating patterns: Boden's, hook, dovetail",
    level: 'Advanced',
    summary: 'Three more mating pictures, with bishops, rook plus knight, and a lone queen.',
    puzzleThemes: ['bodenMate', 'hookMate', 'dovetailMate'],
    steps: [
      {
        title: 'The idea',
        text: "<p><b>Boden's mate</b>: two bishops on criss-crossing diagonals mate a king castled queenside, usually after a queen sacrifice on c6 or c3.</p><p><b>Hook mate</b>: a rook next to the king, protected by a knight, which is protected by a pawn. The king's last square is blocked by its own pawn.</p><p><b>Dovetail mate</b>: the queen checks from a diagonally adjacent square, protected, and the king's two escape squares behind it are blocked by its own pieces.</p>",
      },
      {
        title: 'How to spot it',
        text: '<p>Trigger: <b>the enemy king\'s escape squares are filled with its own pieces</b>. Then you only need to cover the few remaining squares. For Boden, look for a king on c8 (or c1) and an open b-pawn file after a sacrifice on c6.</p>',
      },
      {
        title: 'Schulder vs Boden, London 1853',
        text: "<p>The game that named the pattern. Black gives the queen to open the b-file for the bishops.</p>",
        fen: 'start',
        orientation: 'black',
        moves: '1. e4 e5 2. Nf3 d6 3. c3 f5 4. Bc4 Nf6 5. d4 fxe4 6. dxe5 exf3 7. exf6 Qxf6 8. gxf3 Nc6 9. f4 Bd7 10. Be3 O-O-O 11. Nd2 Re8 12. Qf3 Bf5 13. O-O-O d5 14. Bxd5 Qxc3+ {The sacrifice.} 15. bxc3 Ba3# {The bishops on a3 and f5 cover every square around the king.}',
      },
      {
        title: "Your turn: Boden's mate",
        text: '<p>White to move and mate in two.</p>',
        fen: '2kr3r/pp1nqppp/2n5/8/5B2/5Q2/PPP1BPPP/R4RK1 w - - 0 1',
        orientation: 'white',
        quiz: '1. Qxc6+ {Open the b-file.} 1... bxc6 2. Ba6# {The bishop on f4 covers b8 and c7, the bishop on a6 covers b7.}',
      },
      {
        title: 'Your turn: hook mate',
        text: '<p>White to move and mate in one.</p>',
        fen: '5k2/p5pp/3N4/2P5/8/8/2r2PPP/4R1K1 w - - 0 1',
        orientation: 'white',
        quiz: '1. Re8# {The knight protects the rook and covers f7, the pawn on c5 protects the knight, and g7 is blocked.}',
      },
      {
        title: 'Your turn: dovetail mate',
        text: '<p>White to move and mate in one.</p>',
        fen: '3r2r1/pp4kp/8/4P3/8/5Q2/5PPP/6K1 w - - 0 1',
        orientation: 'white',
        quiz: '1. Qf6# {The pawn on e5 protects the queen. The king\'s escapes g8 and h7 are blocked by its own rook and pawn.}',
      },
      {
        title: 'Rule to remember',
        text: '<p><b>A king surrounded by its own pieces needs only one check. Look for the piece that can give it safely.</b></p>',
      },
    ],
  },

  {
    id: 'greek-gift',
    cat: 'tactics',
    title: 'The Greek gift (Bxh7+)',
    level: 'Advanced',
    summary: 'The classic bishop sacrifice on h7, followed by Ng5+ and Qh5.',
    puzzleThemes: ['sacrifice', 'kingsideAttack'],
    steps: [
      {
        title: 'The idea',
        text: '<p>White sacrifices the bishop on h7 with check, then brings the knight to g5 with check and the queen to h5. The king is dragged out and mated, or Black has to give back more than the bishop.</p>',
      },
      {
        title: 'How to spot it (the checklist)',
        text: '<p>Check these before you sacrifice:</p><p><b>1.</b> Bishop on d3 (or c2) aiming at h7. <b>2.</b> Knight that can reach g5 safely (on f3), ideally backed by a pawn on h4 or a bishop on c1. <b>3.</b> Queen that can reach h5 (d-file and diagonal open). <b>4.</b> No black knight on f6 (a white pawn on e5 kicks it away). <b>5.</b> Black has no quick ...Nf6 or ...Bf5 defence, and no ...Bxg5 that refutes it.</p><p>If most of these are true, calculate Bxh7+ Kxh7 Ng5+ and the three king moves (Kg8, Kg6, Kh6).</p>',
      },
      {
        title: 'The textbook line',
        text: '<p>A French Defense structure. Pawn on e5, bishop on d3, knight on f3, pawn on h4.</p>',
        fen: 'rnbq1rk1/pppnbppp/4p3/3pP3/3P3P/3B1N2/PPP2PP1/RNBQK2R w KQ - 0 1',
        orientation: 'white',
        arrows: [['d3', 'h7'], ['f3', 'g5'], ['d1', 'h5']],
        moves: '1. Bxh7+ Kxh7 2. Ng5+ Bxg5 {Taking the knight opens the h-file for White\'s rook.} 3. hxg5+ Kg8 4. Qh5 {Queen and rook on the h-file: mate on h7 or h8 cannot be stopped.}',
      },
      {
        title: 'Your turn',
        text: '<p>White to move. Run the checklist.</p>',
        fen: 'rnbq1rk1/pp1nbppp/4p3/2ppP3/3P3P/2PB1N2/PP3PP1/RNBQK2R w KQ - 0 1',
        orientation: 'white',
        quiz: '1. Bxh7+ {Every condition is there. After 1...Kxh7 2.Ng5+ Black is in deep trouble, and declining with 1...Kh8 still leaves White a pawn up with a raging attack.}',
      },
      {
        title: 'Your turn',
        text: '<p>White to move. Same idea, slightly different setup.</p>',
        fen: 'r1bq1rk1/pp1nbppp/2n1p3/2ppP3/3P3P/2PB1N2/PP3PP1/RNBQK2R w KQ - 0 1',
        orientation: 'white',
        quiz: '1. Bxh7+ {The knight on c6 is too far away to help the king.}',
      },
      {
        title: 'Rule to remember',
        text: '<p><b>Bishop on d3, knight to g5, queen to h5, no knight on f6: consider Bxh7+.</b></p>',
      },
    ],
  },

  {
    id: 'promotion-tactics',
    cat: 'tactics',
    title: 'Promotion tactics and underpromotion',
    level: 'Club',
    summary: 'A pawn close to queening is worth a lot of sacrifices. Sometimes a knight is better than a queen.',
    puzzleThemes: ['promotion', 'underPromotion', 'advancedPawn'],
    steps: [
      {
        title: 'The idea',
        text: '<p>A pawn on the 7th rank is a huge threat. Tactics around promotion usually do one of three things: <b>break through</b> with pawn sacrifices, <b>remove or block the guard</b> of the queening square, or <b>promote to a knight</b> when a knight gives check or a fork and a queen would not.</p>',
      },
      {
        title: 'How to spot it',
        text: '<p>Trigger: <b>a pawn two squares or less from promotion</b>. Ask: who guards the queening square, and can I deflect or block that guard? When you promote, ask: does a queen get mated or stalemated here, and does a knight fork?</p>',
      },
      {
        title: 'The Lasker Trap',
        text: '<p>In the Albin Countergambit, Black wins with a knight promotion on move 7.</p>',
        fen: 'start',
        orientation: 'black',
        moves: '1. d4 d5 2. c4 e5 3. dxe5 d4 4. e3 Bb4+ 5. Bd2 dxe3 6. Bxb4 exf2+ 7. Ke2 fxg1=N+ {A queen would be taken by the rook. The knight comes with check.} 8. Ke1 Qh4+ 9. Kd2 Nc6 {Black is winning.}',
      },
      {
        title: 'Your turn',
        text: '<p>White to move. Three pawns against three, and the black king is far away.</p>',
        fen: '8/ppp3k1/8/PPP5/8/8/8/7K w - - 0 1',
        orientation: 'white',
        quiz: '1. b6 {The breakthrough.} 1... axb6 2. c6 {Again.} 2... bxc6 3. a6 {Nothing stops the a-pawn.}',
      },
      {
        title: 'Your turn',
        text: '<p>White to move. Black threatens ...Qd1+ with mate. Promote, but to what?</p>',
        fen: '8/p3P1kp/1N1q2p1/8/8/8/5PPP/6K1 w - - 0 1',
        orientation: 'white',
        quiz: '1. e8=N+ {A knight promotion with check that forks king and queen. 1.e8=Q? Qd1+ 2.Qe1 Qxe1 is mate.} 1... Kh6 2. Nxd6',
      },
      {
        title: 'Rule to remember',
        text: '<p><b>Pawn near the end: deflect or block the guard. When you promote, check whether a knight is better.</b></p>',
      },
    ],
  },
];
