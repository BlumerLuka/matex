// Thinking-process lessons: how to choose moves, review games, use the clock, convert and defend.
// Quiz positions were checked with Stockfish (depth 18).
export default [
  {
    id: 'blunder-check',
    cat: 'thinking',
    title: 'The blunder check',
    level: 'Core',
    summary: 'Before every move: checks, captures and threats, for both sides. This one habit is worth hundreds of rating points.',
    puzzleThemes: ['hangingPiece', 'defensiveMove'],
    steps: [
      {
        title: 'Hope Chess vs Real Chess',
        text: '<p>Coach Dan Heisman noticed that most club players play <b>Hope Chess</b>: they make a move and hope the opponent has nothing good against it. <b>Real Chess</b> means that before you touch a piece you ask, for the move you want to play: <b>"What are ALL the checks, captures and threats my opponent has after this move, and can I meet each of them?"</b></p><p>At 1500 to 1600, most games are not lost to deep plans. They are lost to a one-move or two-move shot that a 10-second check would have caught.</p>',
      },
      {
        title: 'The routine (every move)',
        text: '<p><b>1. What did their last move do?</b> What does it attack, what does it threaten, what did it stop defending?</p><p><b>2. Find your candidate move</b> (see the next lesson).</p><p><b>3. Blunder check it.</b> Imagine the move played. Now list every opponent check, every capture, and every threat (a move that attacks something or threatens mate). Can you answer each one?</p><p><b>4. Only then play it.</b> If a reply hurts, go back to step 2.</p><p>Do it for <b>both sides</b>: the same scan on your own position often finds a check or capture you were about to miss.</p>',
      },
      {
        title: 'What one missed threat costs',
        text: '<p>The shortest example. Black develops naturally, but never asks what White\'s queen and bishop are threatening.</p>',
        fen: 'start',
        orientation: 'black',
        moves: '1. e4 e5 2. Bc4 Nc6 3. Qh5 {Step 1: what does this move do? It attacks e5 AND, together with the bishop, f7 next to the king.} 3... Nf6 {Hope Chess: the knight attacks the queen, so it must be fine. A blunder check finds Qxf7 in one second. 3...g6 or 3...Qe7 were safe.} 4. Qxf7#',
      },
      {
        title: 'Make it fast',
        text: '<p>In blitz you cannot do a full check every move, so make it a <b>reflex</b> rather than a calculation:</p><p>- Checks first: can any piece of theirs reach my king?<br>- Captures: is anything of mine loose or attacked more than it is defended?<br>- Back rank: does my king have an escape square?<br>- Their last move: what is it aiming at?</p><p>Train the reflex in rapid games (15+10 or longer) where you have time, and it will start running on its own in blitz.</p>',
      },
      {
        title: 'Rule to remember',
        text: '<p><b>Before you let go of the piece: checks, captures, threats for my opponent. Every move.</b></p>',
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
    steps: [
      {
        title: 'The idea',
        text: '<p>Weaker players see one move they like and calculate only that. Stronger players first make a short list of <b>candidate moves</b> (2 to 4), then compare them. This stops you from playing the first good move when there is a winning one.</p><p>Look at candidates in this order: <b>checks, captures, threats</b> (forcing moves), and only then quiet moves. Forcing moves limit your opponent\'s replies, so they are easier to calculate and they are where the tactics are.</p>',
      },
      {
        title: 'How to calculate a candidate',
        text: '<p>- Write the line in your head move by move: my move, <b>their best reply</b>, my move. Do not assume they play the move you want.<br>- Stop when the position is quiet (no more captures or checks) and evaluate it: material, king safety, active pieces.<br>- If a line wins material or mates, blunder check the final position before you play the first move.<br>- If nothing forcing works, choose a quiet move with a plan (improve your worst piece, fix a weakness).</p>',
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
      },
      {
        title: 'Rule to remember',
        text: '<p><b>Make a list before you calculate. Checks, captures, threats first, for both sides.</b></p>',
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
    steps: [
      {
        title: 'Why review at all',
        text: '<p>Playing more games mostly repeats your habits. Reviewing shows you <b>which</b> habit lost the game. You do not need an hour: 10 minutes per rapid game, done right after the game while you still remember what you were thinking, is enough.</p>',
      },
      {
        title: 'Step 1: engine off (3 minutes)',
        text: '<p>Go through the game <b>without the engine</b>. At each critical moment, write down what you were thinking and what you were afraid of. Mark the moments where you were unsure. This is the part that improves your thinking. If you start with the engine, you only learn what the computer thinks, not why you went wrong.</p>',
      },
      {
        title: 'Step 2: find the FIRST mistake (3 minutes)',
        text: '<p>Now switch the engine on and look for the <b>first</b> big swing in the evaluation (roughly 1.5 pawns or more), not the last blunder before you resigned. The last blunder is often just a result of the position you were already in. The first mistake is the one that changed the game.</p><p>Also check: was the opening fine? Where did you leave your preparation?</p>',
      },
      {
        title: 'Step 3: tag the cause (2 minutes)',
        text: '<p>Give each big mistake ONE tag:</p><p><b>Missed threat</b>: your opponent\'s idea that you did not see (blunder check failure).<br><b>Missed tactic</b>: you had a win and did not look at forcing moves.<br><b>Bad plan</b>: no tactic, but your moves had no clear goal, or the wrong goal.<br><b>Time trouble</b>: you knew better but had no time left.<br><b>Opening gap</b>: you did not know the line and drifted.<br><b>Endgame technique</b>: a won or drawn ending went wrong.</p><p>Keep a simple tally. After 20 games the biggest tag tells you exactly what to study next.</p>',
      },
      {
        title: 'Step 4: write one takeaway (2 minutes)',
        text: '<p>Write <b>one sentence</b> you can use in the next game, for example "When my opponent\'s queen and bishop point at my king, check every capture on h7 first." One concrete rule per game beats ten vague ones. If the mistake was an opening gap, add the correct line to your repertoire file.</p>',
      },
      {
        title: 'Rule to remember',
        text: '<p><b>Engine off first, find the first mistake, tag the cause, write one sentence.</b></p>',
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
    steps: [
      {
        title: 'The idea',
        text: '<p>Your clock is a resource like a pawn. Most players spend it evenly, or worse, spend a lot early and then blunder in a rush. The goal is to <b>bank time on easy moves and spend it on critical ones</b>.</p>',
      },
      {
        title: 'Critical moments (slow down)',
        text: '<p>Stop and think when:</p><p>- The position becomes <b>forcing</b>: captures, checks, sacrifices.<br>- You are about to <b>change the structure</b> for good: a pawn break, a trade of pieces, castling on opposite sides.<br>- Your opponent\'s last move was <b>unexpected</b>. It may contain a threat.<br>- You are about to <b>trade into an endgame</b>. That decision is often the whole game.<br>- You feel "this looks winning". Check it once more.</p>',
      },
      {
        title: 'Easy moves (speed up)',
        text: '<p>Move quickly when the move is <b>forced</b> (only recapture), when you are still in <b>known opening theory</b>, and when the position is quiet and you have a clear plan you already checked. Do not re-calculate the same line twice.</p>',
      },
      {
        title: 'Practical budgets',
        text: '<p><b>Rapid 15+10:</b> aim to have about 10 minutes left at move 20 and never drop below 2 minutes without a reason. Use the increment: in a long ending, 10 seconds per move is plenty for simple moves.</p><p><b>Blitz 3+2 or 5+0:</b> play the opening in seconds, spend your thinking on the one or two critical moments of the middlegame, and when you are under 30 seconds, switch to safe moves: keep pieces defended, keep your king safe, do not open the position.</p><p>When your opponent is short of time, <b>keep the position complicated</b> and avoid trades. When you are short of time, simplify.</p>',
      },
      {
        title: 'Rule to remember',
        text: '<p><b>Fast on forced and known moves, slow on forcing and irreversible ones.</b></p>',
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
    steps: [
      {
        title: 'The idea',
        text: '<p>Many club players reach a won position and then lose it, because they keep "attacking" and forget that the opponent also gets moves. Once you are clearly ahead, <b>your job changes</b>: you no longer need brilliance, you need to remove every chance your opponent has.</p>',
      },
      {
        title: 'The rules of conversion',
        text: '<p><b>1. Trade pieces, not pawns.</b> When you are a piece up, every piece trade makes your extra piece count for more. Every pawn trade brings your opponent closer to a draw (no pawns left often means no win).</p><p><b>2. Kill counterplay first.</b> Before you go for anything, ask what your opponent wants: a passed pawn, an attack on your king, a back-rank trick, a perpetual check. Stop it.</p><p><b>3. Improve your worst piece.</b> Bring every piece into the game before you strike.</p><p><b>4. Keep your king safe.</b> Make luft, stay away from perpetual checks.</p><p><b>5. Do not rush.</b> In a won position there is no hurry. Take the simple, safe line over the fast, risky one.</p>',
      },
      {
        title: 'Typical traps when winning',
        text: '<p>- Grabbing one more pawn while your back rank is weak.<br>- Letting the opponent\'s queen in for a perpetual check.<br>- Trading into a pawn ending you did not calculate.<br>- Stalemate: when your opponent has only a king and few pawns, check that every move leaves them a legal move.<br>- Relaxing and playing fast. Keep doing the blunder check until the game is over.</p>',
      },
      {
        title: 'Rule to remember',
        text: '<p><b>Ahead in material: trade pieces, keep pawns, and stop their best idea before you play yours.</b></p>',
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
    steps: [
      {
        title: 'The idea',
        text: '<p>At club level, a "lost" position is often only lost if you help. Your opponent is also short of time and also blunders. A player who <b>keeps setting problems</b> saves many half points and wins some full points.</p>',
      },
      {
        title: 'How to defend',
        text: '<p><b>1. Do not resign early.</b> In online blitz and rapid, play on until it is clearly hopeless (for example a queen down with no counterplay in an endgame).</p><p><b>2. Keep pieces on the board</b> when you are down material (the opposite of converting). Complications favour the defender.</p><p><b>3. Create threats.</b> One active move that your opponent must answer is worth more than three passive ones. Activate your king in the endgame and your rooks always.</p><p><b>4. Know the drawing tools:</b> perpetual check, stalemate, opposite-coloured bishops, rook versus rook with your king in front of the pawn, the wrong-coloured rook pawn.</p><p><b>5. Make it practical.</b> When your opponent is short of time, choose the move that is hardest to answer, not the one the engine likes best.</p>',
      },
      {
        title: 'A stalemate resource',
        text: '<p>Black to move. White threatens Qg7 mate. Notice that the black king and pawn have no legal moves, so if Black can get rid of the queen, it is stalemate.</p>',
        fen: '2q4k/5Q1p/7P/8/8/7K/8/8 b - - 0 1',
        orientation: 'black',
        moves: '1... Qg4+ {A crazy-looking check.} 2. Kxg4 {If White takes, Black has no legal move and it is stalemate. If the king runs instead, the queen keeps checking. Either way, a draw.}',
      },
      {
        title: 'Rule to remember',
        text: '<p><b>When worse: stay active, keep pieces on, set one problem every move, and do not resign while there is a trick left.</b></p>',
      },
    ],
  },
];
