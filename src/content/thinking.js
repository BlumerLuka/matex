// Thinking-process lessons: how to choose moves, review games, use the clock, convert and defend.
// Quiz positions were checked with Stockfish (depth 18).
// Arrow colours: green = your idea, red = threat or danger, blue = defence, yellow = other.
export default [
  {
    id: 'blunder-check',
    cat: 'thinking',
    title: 'The blunder check',
    level: 'Core',
    summary: 'Before every move: checks, captures and threats, for both sides. This one habit is worth hundreds of rating points.',
    puzzleThemes: ['hangingPiece', 'defensiveMove'],
    keyPoints: [
      'Before you let go: their checks, captures and threats.',
      'Ask what their last move attacks and stops defending.',
      'Train the habit in rapid so it runs in blitz.',
    ],
    cover: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
    steps: [
      {
        title: 'Hope Chess vs Real Chess',
        text: '<p>Coach Dan Heisman noticed that most club players play <b>Hope Chess</b>: they move and hope the opponent has nothing good. <b>Real Chess</b> means asking first: what are ALL their checks, captures and threats after my move?</p><p>Here Black develops naturally, but never asks what the queen and bishop are aiming at.</p>',
        fen: 'start',
        orientation: 'black',
        moves: '1. e4 e5 2. Bc4 Nc6 3. Qh5 {What does this move do? It attacks e5 AND, together with the bishop, f7 next to the king.} 3... Nf6 {Hope Chess: the knight attacks the queen, so it must be fine. A blunder check finds Qxf7 in one second. 3...g6 or 3...Qe7 were safe.} 4. Qxf7#',
        callout: { kind: 'mistake', text: 'At 1500 to 1600, most games are lost to a one or two-move shot, not to a deep plan.' },
      },
      {
        title: 'What did their move do?',
        text: '<p>The position after 3.Qh5. Before you choose a move, look at the arrows: the queen hits e5 and f7, and the bishop also hits f7.</p><p><b>f7 is attacked twice and defended once</b>, by the king. That is the threat to stop.</p>',
        fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3',
        orientation: 'black',
        marks: ['f7', 'e5'],
        arrows: [['h5', 'f7', 'red'], ['c4', 'f7', 'red'], ['h5', 'e5', 'red']],
        callout: { kind: 'tip', text: 'After every enemy move ask: what does it attack, and what did it stop defending?' },
      },
      {
        title: 'The routine (every move)',
        text: '<p><b>1.</b> What did their last move do?<br><b>2.</b> Find your candidate move.<br><b>3.</b> Imagine it played. List every check, capture and threat they have. Can you answer each one?<br><b>4.</b> Only then play it. If a reply hurts, go back to step 2.</p>',
        callout: { kind: 'rule', text: 'Before you let go of the piece: checks, captures and threats for my opponent. Every move.' },
      },
      {
        title: 'Make it fast',
        text: '<p>In blitz, make the check a <b>reflex</b>, not a calculation:</p><p>- Checks: can any of their pieces reach my king?<br>- Captures: is anything of mine loose, or attacked more than defended?<br>- Back rank: does my king have an escape square?<br>- Their last move: what is it aiming at?</p>',
        callout: { kind: 'tip', text: 'Train the reflex in rapid games (15+10 or longer) and it starts running on its own in blitz.' },
      },
    ],
  },

  {
    id: 'candidate-moves',
    cat: 'thinking',
    title: 'Candidate moves: forcing moves first',
    level: 'Core',
    summary: 'List a few candidate moves before you calculate, and always look at checks, captures and threats first.',
    puzzleThemes: ['mateIn2', 'crushing'],
    keyPoints: [
      'List 2 to 4 candidates before you calculate any.',
      'Checks, captures and threats first, then quiet moves.',
      'Calculate their best reply, not the one you want.',
    ],
    cover: '2r3k1/pb3ppp/1p6/6q1/8/8/PP2QPPP/4R1K1 w - - 0 1',
    steps: [
      {
        title: 'Make a list first',
        text: '<p>Weaker players calculate the first move they like. Stronger players first list <b>2 to 4 candidates</b>, in this order: <b>checks, captures, threats</b>, then quiet moves.</p><p>White\'s forcing moves here: Bxf7+, Nxe5 and Ng5. The first two lose a piece, and Ng5 does nothing after ...O-O. So White picks a quiet move like castling.</p>',
        fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 0 5',
        orientation: 'white',
        arrows: [['c4', 'f7', 'yellow'], ['f3', 'e5', 'yellow'], ['f3', 'g5', 'yellow']],
        callout: { kind: 'tip', text: 'Forcing moves leave few replies, so they are quick to check and they are where the tactics are.' },
      },
      {
        title: 'How to calculate a candidate',
        text: '<p>- Play the line in your head: my move, <b>their best reply</b>, my move.<br>- Stop when the position is quiet and judge it: material, king safety, active pieces.<br>- If a line wins, blunder check the final position first.<br>- If nothing forcing works, choose a quiet move with a plan.</p>',
        callout: { kind: 'mistake', text: 'Assuming the opponent will play the reply you want.' },
      },
      {
        title: 'Your turn',
        text: '<p>White to move. Black threatens ...Qxg2 mate. Do not defend at once: look at your checks first.</p>',
        fen: '2r3k1/pb3ppp/1p6/6q1/8/8/PP2QPPP/4R1K1 w - - 0 1',
        orientation: 'white',
        quiz: '1. Qe8+ {A check is the most forcing candidate. The rook must take.} 1... Rxe8 2. Rxe8# {Mate comes first, so Black never gets to play ...Qxg2.}',
      },
      {
        title: 'Your turn',
        text: '<p>White to move. Go through captures carefully: what is the black rook defending?</p>',
        fen: '2r3k1/5ppp/p1q5/8/1P6/P6P/2Q2PP1/4R1K1 w - - 0 1',
        orientation: 'white',
        quiz: '1. Qxc6 {If 1...Rxc6, then 2.Re8 is mate because Black has no escape square. So Black is just a queen down.}',
        callout: { kind: 'rule', text: 'Make a list before you calculate: checks, captures, threats first, for both sides.' },
      },
    ],
  },

  {
    id: 'game-review',
    cat: 'thinking',
    title: 'Review your own game in 10 minutes',
    level: 'Club',
    summary: 'A short, honest review after every serious game teaches more than playing ten more games.',
    puzzleThemes: [],
    keyPoints: [
      'Engine off first: write down what you were thinking.',
      'Find the first big mistake, not the last one.',
      'Tag the cause and write one sentence for next time.',
    ],
    cover: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
    steps: [
      {
        title: 'Step 1: engine off (3 minutes)',
        text: '<p>Playing more games mostly repeats your habits. A review shows <b>which</b> habit lost the game.</p><p>Right after the game, go through it <b>without the engine</b>. At each critical moment, note what you were thinking and what you feared. Mark where you were unsure.</p>',
        callout: { kind: 'mistake', text: 'Starting with the engine: you learn what the computer thinks, not why you went wrong.' },
      },
      {
        title: 'Step 2: find the FIRST mistake (3 minutes)',
        text: '<p>Now switch the engine on. Look for the <b>first</b> big swing (about 1.5 pawns or more), not the last blunder.</p><p>Here the game ended with Qxf7 mate, but the real mistake came one move earlier: 3...Nf6 ignored the threat on f7.</p>',
        fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
        orientation: 'black',
        marks: ['f7', 'f6'],
        arrows: [['h5', 'f7', 'red'], ['c4', 'f7', 'red']],
        callout: { kind: 'tip', text: 'Also check the opening: where did you leave your preparation?' },
      },
      {
        title: 'Step 3: tag the cause (2 minutes)',
        text: '<p>Give each big mistake one tag:</p><p><b>Missed threat</b>: you did not see their idea.<br><b>Missed tactic</b>: you had a win and did not look.<br><b>Bad plan</b>: no clear goal, or the wrong one.<br><b>Time trouble</b>: you knew better but had no time.<br><b>Opening gap</b>: you did not know the line.<br><b>Endgame</b>: a good ending went wrong.</p>',
        callout: { kind: 'tip', text: 'Keep a tally: after 20 games, the biggest tag tells you exactly what to study next.' },
      },
      {
        title: 'Step 4: write one takeaway (2 minutes)',
        text: '<p>Write <b>one sentence</b> you can use in the next game. For example: "When their queen and bishop point at my king, check every capture on h7 first."</p><p>If the mistake was an opening gap, add the correct line to your repertoire.</p>',
        callout: { kind: 'rule', text: 'Engine off first, find the first mistake, tag the cause, write one sentence.' },
      },
    ],
  },

  {
    id: 'time-management',
    cat: 'thinking',
    title: 'Time management in blitz and rapid',
    level: 'Club',
    summary: 'Spend time where the game is decided, and move fast where it is not.',
    puzzleThemes: [],
    keyPoints: [
      'Bank time on easy moves, spend it on critical ones.',
      'Slow down for forcing or irreversible moves.',
      'Short of time: simplify. Their clock low: keep it complex.',
    ],
    cover: 'rnbq1rk1/pppnbppp/4p3/3pP3/3P3P/3B1N2/PPP2PP1/RNBQK2R w KQ - 0 1',
    steps: [
      {
        title: 'Critical moments: slow down',
        text: '<p>Your clock is a resource like a pawn. <b>Bank time on easy moves and spend it on critical ones.</b></p><p>A position like this deserves your time: a sacrifice on h7 is in the air, and the choice cannot be taken back.</p>',
        fen: 'rnbq1rk1/pppnbppp/4p3/3pP3/3P3P/3B1N2/PPP2PP1/RNBQK2R w KQ - 0 1',
        orientation: 'white',
        marks: ['h7'],
        arrows: [['d3', 'h7', 'yellow']],
        callout: { kind: 'rule', text: 'Fast on forced and known moves, slow on forcing and irreversible ones.' },
      },
      {
        title: 'When to stop and think',
        text: '<p>- The position turns <b>forcing</b>: captures, checks, sacrifices.<br>- You are about to <b>change the structure</b> for good: a pawn break, castling on opposite sides.<br>- Their last move was <b>unexpected</b>.<br>- You are about to <b>trade into an endgame</b>.<br>- You feel "this looks winning". Check once more.</p>',
        callout: { kind: 'tip', text: 'Move quickly on forced recaptures, known theory, and quiet positions where your plan is already checked.' },
      },
      {
        title: 'Practical budgets',
        text: '<p><b>Rapid 15+10:</b> aim for about 10 minutes left at move 20. Do not drop below 2 minutes without a reason.</p><p><b>Blitz 3+2 or 5+0:</b> play the opening in seconds. Under 30 seconds, switch to safe moves: pieces defended, king safe, position closed.</p>',
        callout: { kind: 'tip', text: 'When your opponent is short of time, keep it complicated. When you are, simplify.' },
      },
    ],
  },

  {
    id: 'converting-advantage',
    cat: 'thinking',
    title: 'Converting a winning position',
    level: 'Club',
    summary: 'Being a piece up is not the same as winning. Trade pieces, keep pawns, and kill counterplay.',
    puzzleThemes: ['advantage', 'crushing'],
    keyPoints: [
      'Ahead in material: trade pieces, keep pawns.',
      'Stop their best idea before you play yours.',
      'No hurry: choose the simple, safe line.',
    ],
    cover: '3r4/pp2kpp1/2p4p/8/8/2N5/PPP2PPP/3R2K1 w - - 0 1',
    steps: [
      {
        title: 'Trade pieces, not pawns',
        text: '<p>Once you are clearly ahead, <b>your job changes</b>: you no longer need brilliance, you need to remove their chances.</p><p>White is a knight up. <b>Rxd8</b> trades the last rooks, and the knight ending is an easy win. Every pawn trade, in contrast, brings Black closer to a draw.</p>',
        fen: '3r4/pp2kpp1/2p4p/8/8/2N5/PPP2PPP/3R2K1 w - - 0 1',
        orientation: 'white',
        marks: ['d8'],
        arrows: [['d1', 'd8', 'green']],
        callout: { kind: 'rule', text: 'Ahead in material: trade pieces, keep pawns. No pawns left often means no win.' },
      },
      {
        title: 'The rules of conversion',
        text: '<p><b>1. Kill counterplay first.</b> What do they want: a passed pawn, an attack, a back-rank trick, a perpetual? Stop it.<br><b>2. Improve your worst piece</b> before you strike.<br><b>3. Keep your king safe.</b> Make luft, avoid perpetual checks.<br><b>4. Do not rush.</b> Take the simple line over the fast, risky one.</p>',
        callout: { kind: 'tip', text: 'Before every move in a won position, ask: what is my opponent hoping for?' },
      },
      {
        title: 'Typical traps when winning',
        text: '<p>- Grabbing one more pawn with a weak back rank.<br>- Letting their queen in for a perpetual check.<br>- Trading into a pawn ending you did not calculate.<br>- Stalemate: against a lone king, check that they still have a legal move.</p>',
        callout: { kind: 'mistake', text: 'Relaxing and playing fast. Keep doing the blunder check until the game is over.' },
      },
    ],
  },

  {
    id: 'defending-worse-positions',
    cat: 'thinking',
    title: 'Defending worse positions',
    level: 'Club',
    summary: 'Lost positions are not lost until mate. Set problems, look for tricks, and make your opponent prove it.',
    puzzleThemes: ['defensiveMove', 'equality'],
    keyPoints: [
      'Set one problem every move.',
      'Keep pieces on when you are behind.',
      'Know your drawing tools, and do not resign early.',
    ],
    cover: '2q4k/5Q1p/7P/8/8/7K/8/8 b - - 0 1',
    steps: [
      {
        title: 'Make them prove it',
        text: '<p>At club level, a "lost" position is often only lost if you help. Your opponent is also short of time, and also blunders.</p><p>- <b>Keep pieces on</b>: complications favour the defender.<br>- <b>Create threats</b>: one active move beats three passive ones.<br>- <b>Be practical</b>: in their time trouble, pick the move that is hardest to answer.</p>',
        callout: { kind: 'mistake', text: 'Resigning too early. Play on until it is clearly hopeless, like a queen down in an endgame with no counterplay.' },
      },
      {
        title: 'Drawing tool: the wrong rook pawn',
        text: '<p>White is a bishop and pawn up, but it is a <b>draw</b>. The bishop is light-squared and can never control h8, so the black king cannot be driven out of the corner.</p>',
        fen: '7k/8/6K1/7P/8/3B4/8/8 w - - 0 1',
        orientation: 'black',
        marks: ['h8'],
        arrows: [['h8', 'g8', 'blue']],
        callout: { kind: 'rule', text: 'Drawing tools: perpetual check, stalemate, opposite-coloured bishops, the wrong rook pawn, and your king in front of the pawn in rook endings.' },
      },
      {
        title: 'Drawing tool: stalemate',
        text: '<p>Black to move. White threatens Qg7 mate. But the black king and pawn have <b>no legal moves</b>. If Black gets rid of the queen, it is stalemate.</p>',
        fen: '2q4k/5Q1p/7P/8/8/7K/8/8 b - - 0 1',
        orientation: 'black',
        marks: ['h8', 'h7'],
        moves: '1... Qg4+ {A crazy-looking check.} 2. Kxg4 {If White takes, Black has no legal move and it is stalemate. If the king runs instead, the queen keeps checking. Either way, a draw.}',
        callout: { kind: 'tip', text: 'When your king has no moves, look for a way to give away your last active piece.' },
      },
    ],
  },
];
