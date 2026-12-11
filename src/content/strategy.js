// Middlegame strategy lessons. Every quiz was checked with Stockfish (depth 18):
// the quiz move is the engine's first choice and at least ~0.7 pawns better than the next move.
export default [
  // 1 ─────────────────────────────────────────────────────────────
  {
    id: 'opening-principles',
    cat: 'strategy',
    title: 'Opening principles and what comes next',
    level: 'Core',
    summary: 'Develop, take the centre, castle, connect your rooks. Then look for a plan.',
    puzzleThemes: ['opening', 'advantage'],
    steps: [
      {
        title: 'The idea',
        text: '<p>The opening has one job: get all your pieces into the game quickly and safely. In order: <b>put a pawn in the centre, develop knights and bishops, castle, then connect your rooks</b> by moving the queen off the back rank.</p><p>Three habits lose games at club level: moving the same piece twice without a reason, bringing the queen out early to grab pawns, and leaving the king in the centre. Each one gives your opponent free moves.</p><p>The question to ask: <b>"Are all my minor pieces out and is my king safe?"</b> If not, that comes before any attack or pawn grab.</p>',
      },
      {
        title: 'A healthy setup',
        text: '<p>Watch how each move brings a new piece into play. By move 9 both sides have developed, castled and can start thinking about a plan.</p>',
        fen: 'start',
        orientation: 'white',
        moves: '1. e4 {Takes centre space and opens lines for the queen and bishop.} 1... e5 2. Nf3 {Develops with a threat on e5.} 2... Nc6 3. Bc4 {Bishop to an active diagonal aiming at f7.} 3... Bc5 4. c3 {Prepares d4 later.} 4... Nf6 5. d3 d6 6. O-O {King safe, rook ready to come to the centre.} 6... O-O 7. Re1 {The rook supports e4. Every piece now has a job.} 7... a6 8. Bb3 Ba7 9. Nbd2 {The last minor piece comes out, heading for f1 and g3. Now White can start a plan.}',
      },
      {
        title: 'Morphy shows the cost of slow development',
        text: '<p>Morphy vs Duke of Brunswick and Count Isouard, Paris 1858. Black gives up the bishop pair, moves the queen early and makes pawn moves while White develops with tempo.</p>',
        fen: 'start',
        orientation: 'white',
        moves: '1. e4 e5 2. Nf3 d6 3. d4 Bg4 {Pins the knight, but Black will have to give this bishop up.} 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 {Developing with a threat: Qxf7 mate.} 6... Nf6 7. Qb3 {Double attack on f7 and b7.} 7... Qe7 {Defends, but the queen blocks the f8 bishop.} 8. Nc3 {Morphy keeps developing instead of grabbing b7.} 8... c6 9. Bg5 b5 {Another pawn move. Black has only one minor piece out and the king is still in the centre.}',
      },
      {
        title: 'Your turn: open the lines',
        text: '<p>Same game, White to move. White has four pieces developed, Black has one, and the black king is in the centre. A lead like this only counts if you open lines quickly. Find Morphy\'s move.</p>',
        fen: 'rn2kb1r/p3qppp/2p2n2/1p2p1B1/2B1P3/1QN5/PPP2PPP/R3K2R w KQkq - 0 10',
        orientation: 'white',
        quiz: '10. Nxb5 {A knight for two pawns, and the files toward the black king are open.} 10... cxb5 11. Bxb5+ {Check, with the bishop pinning the knight.} 11... Nbd7 12. O-O-O {Castling brings the last rook straight to the d-file, where it hits the pinned knight.}',
      },
      {
        title: 'How it ended',
        text: '<p>White simply piles up on the pinned knight. Every White piece is working; half of Black\'s are still at home.</p>',
        fen: 'r3kb1r/p2nqppp/5n2/1B2p1B1/4P3/1Q6/PPP2PPP/2KR3R b kq - 2 12',
        orientation: 'white',
        moves: '12... Rd8 13. Rxd7 {Removes a defender.} 13... Rxd7 14. Rd1 {Brings the last piece with gain of time.} 14... Qe6 15. Bxd7+ Nxd7 16. Qb8+ {A queen sacrifice to deflect the knight.} 16... Nxb8 17. Rd8# {Mate with the last two pieces.}',
      },
      {
        title: 'Your turn: the queen that grabbed a pawn',
        text: '<p>French Defence. Black\'s queen went to b6 early and has just taken a pawn on d4. White to move. Punish the greedy queen.</p>',
        fen: 'r1b1kbnr/pp3ppp/4p3/3pP3/3q4/3B4/PP3PPP/RNBQK2R w KQkq - 0 9',
        orientation: 'white',
        quiz: '9. Bb5+ {The bishop moves with check and uncovers the d1 queen\'s attack on d4. Black has to deal with the check, and then the queen on d4 falls.}',
      },
      {
        title: 'Remember',
        text: '<p><b>Develop every piece, castle and connect your rooks before you go hunting. A lead in development must be used fast by opening lines.</b></p>',
      },
    ],
  },

  // 2 ─────────────────────────────────────────────────────────────
  {
    id: 'activity-vs-material',
    cat: 'strategy',
    title: 'Piece activity vs material',
    level: 'Club',
    summary: 'Active pieces are often worth more than a pawn, or even an exchange.',
    puzzleThemes: ['sacrifice', 'advantage'],
    steps: [
      {
        title: 'The idea',
        text: '<p>Material is not everything. A piece that attacks, controls key squares or defends your king can be worth more than a pawn, and sometimes more than an exchange (rook for a minor piece).</p><p>Before you grab material, ask: <b>"What does it cost me in time and activity?"</b> Before you defend passively, ask: <b>"Can I give something back to make my pieces work?"</b></p>',
      },
      {
        title: 'Greed punished',
        text: '<p>London System. Black\'s queen has just taken the b2 pawn. It feels like a free pawn, but White gains several tempi chasing the queen and the black king is still at home.</p>',
        fen: 'rnb1kbnr/pp2pppp/8/2pp4/3P1B2/2N1P3/PqP2PPP/R2QKBNR w KQkq - 0 5',
        orientation: 'white',
        moves: '5. Nxd5 {Grabs a centre pawn back and threatens Nc7+, forking king and rook.} 5... g5 6. Be5 {The bishop stays active and hits h8.} 6... f6 7. Rb1 {Develops a rook with tempo on the queen.} 7... Qxa2 8. Nc7+ Kf7 {Black has an extra pawn, but the king is exposed and nothing is developed. White is close to winning.}',
      },
      {
        title: 'The Dragon setup',
        text: '<p>Sicilian Dragon, Yugoslav Attack. White castles long and throws the h-pawn at the black king. Black\'s rook will land on c4, pointing at the c3 knight: White\'s best defender of the queenside and a key attacker, since it can jump to d5.</p>',
        fen: '2rq1rk1/pp1bppbp/2np1np1/8/2BNP3/2N1BP2/PPPQ2PP/2KR3R w - - 7 11',
        orientation: 'black',
        moves: '11. Bb3 Ne5 12. h4 {The pawn storm begins.} 12... Nc4 13. Bxc4 Rxc4 14. h5 Nxh5 15. g4 Nf6 16. Bh6 {Trading the Dragon bishop, Black\'s best defender.} 16... Bxh6 17. Qxh6 {The queen arrives next to the king. If the f6 knight is removed, Qxh7 is mate.}',
      },
      {
        title: 'Your turn: give the exchange',
        text: '<p>Black to move. Passive defence loses here: White wants Nd5 or e5 to remove the f6 knight. Find the move that kills White\'s attack, even though it costs material.</p>',
        fen: '3q1rk1/pp1bpp1p/3p1npQ/8/2rNP1P1/2N2P2/PPP5/2KR3R b - - 0 17',
        orientation: 'black',
        quiz: '17... Rxc3 {Rook for knight. The knight can no longer jump to d5, White\'s king loses its pawn cover, and Black gets play with ...Qa5. Any other move and White\'s attack crashes through.}',
      },
      {
        title: 'Remember',
        text: '<p><b>Count activity, not just material. Grabbing a pawn with your last developed piece is usually wrong; giving material to stop the opponent\'s best piece is often right.</b></p>',
      },
    ],
  },

  // 3 ─────────────────────────────────────────────────────────────
  {
    id: 'worst-piece',
    cat: 'strategy',
    title: 'Improve your worst piece',
    level: 'Core',
    summary: 'No tactic? Find your least active piece and give it a better square.',
    puzzleThemes: ['quietMove', 'middlegame'],
    steps: [
      {
        title: 'The idea',
        text: '<p>When there is no tactic and no clear plan, you can almost always make progress with this simple method: <b>find your worst piece and improve it.</b></p><p>A piece is "worst" if it attacks nothing, defends nothing important, or is blocked by its own pawns. Typical cases: a knight on the edge, a bishop stuck behind its pawns, a rook on a closed file, a king hiding too long in the endgame.</p><p>Ask: <b>"Which of my pieces is doing the least, and where would it be happiest?"</b> Then find a route, even if it takes three moves.</p>',
      },
      {
        title: 'Knight from the rim',
        text: '<p>Sicilian Sveshnikov. White\'s knight on a3 is badly placed: it attacks nothing. White plays c3 and brings it via c2 to e3, where it supports the great knight on d5.</p>',
        fen: 'r1bqkb1r/5p1p/p1np4/1p1Npp2/4P3/N7/PPP2PPP/R2QKB1R w KQkq - 0 11',
        orientation: 'white',
        moves: '11. c3 {Opens the c2 square for the knight.} 11... Bg7 12. exf5 Bxf5 13. Nc2 {Step one.} 13... O-O 14. Nce3 {Step two. The rim knight now guards d5 and hits f5. The position is about equal, but White\'s worst piece has become a good one.}',
      },
      {
        title: 'Rerouting in a closed centre',
        text: '<p>King\'s Indian Defence. The centre is locked, so pieces must find new jobs. White\'s f3 knight does little against the coming ...f5, so it goes to d3, where it supports the c4-c5 break. Black\'s f6 knight goes to d7 to make way for the f-pawn.</p>',
        fen: 'start',
        orientation: 'white',
        moves: '1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. Nf3 O-O 6. Be2 e5 7. O-O Nc6 8. d5 {The centre is now closed.} 8... Ne7 9. Ne1 {Heading for d3.} 9... Nd7 {Clears the way for ...f5.} 10. Nd3 {From d3 the knight supports c5 and watches f4.} 10... f5 11. Bd2 Nf6 12. f3 f4 {White plays on the queenside, Black on the kingside. Each side has improved its worst knight.}',
      },
      {
        title: 'Remember',
        text: '<p><b>When you don\'t know what to do, find your worst piece and give it a better square.</b></p>',
      },
    ],
  },

  // 4 ─────────────────────────────────────────────────────────────
  {
    id: 'pawn-weaknesses',
    cat: 'strategy',
    title: 'Pawn weaknesses: isolated, doubled, backward, islands',
    level: 'Core',
    summary: 'Pawns cannot move back. Weak pawns become long-term targets.',
    puzzleThemes: ['endgame', 'advantage'],
    steps: [
      {
        title: 'The idea',
        text: '<p>Pieces can retreat, pawns cannot. So pawn weaknesses last the whole game, and they decide many endgames.</p><ul><li><b>Isolated pawn:</b> no friendly pawn on the files next to it. Only pieces can defend it.</li><li><b>Doubled pawns:</b> two pawns on one file. They cannot protect each other.</li><li><b>Backward pawn:</b> its neighbours have advanced and it cannot safely move forward. The square in front of it is a perfect home for an enemy piece.</li><li><b>Pawn islands:</b> groups of connected pawns. Fewer islands is usually better.</li></ul><p>Ask: <b>"Which pawns can my opponent never defend with a pawn, and can I aim pieces at them?"</b></p>',
      },
      {
        title: 'Islands and isolated pawns',
        text: '<p>Fischer vs Petrosian, 1971. Black has three pawn islands with isolated pawns on a6 and d5. White has two healthy islands. Nothing dramatic is happening, yet White already has the easier game: those pawns need defending forever.</p>',
        fen: 'r1b1k2r/4bppp/p4n2/3p4/N7/3B4/PP3PPP/R1B1R1K1 b kq - 0 14',
        orientation: 'white',
        arrows: [['d3', 'a6'], ['a4', 'c5']],
      },
      {
        title: 'Backward pawn and its hole',
        text: '<p>Sicilian Sveshnikov. Black\'s pawn on d6 is backward: the c- and e-pawns are gone or advanced, so it can never be defended by a pawn, and d5 in front of it belongs to White. The knight on d5 is the result.</p>',
        fen: 'r1bqkb1r/5p1p/p1np1p2/1p1Np3/4P3/N7/PPP2PPP/R2QKB1R b KQkq - 1 10',
        orientation: 'white',
        arrows: [['d5', 'd6']],
      },
      {
        title: 'Doubled pawns are not always bad',
        text: '<p>Nimzo-Indian. Black gives up the bishop to double White\'s c-pawns. White gets the bishop pair and a strong centre in return. Doubled pawns are a weakness only if the opponent can attack them.</p>',
        fen: 'start',
        orientation: 'black',
        moves: '1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. a3 Bxc3+ 5. bxc3 {Doubled c-pawns, but White has the bishop pair and more central pawns.} 5... b6 6. f3 Ba6 {Black attacks the weak c4 pawn.} 7. e4 Nc6 {The knight heads for a5. Black plays against the doubled pawns, White builds a big centre and looks to the kingside.}',
      },
      {
        title: 'Remember',
        text: '<p><b>Pawn weaknesses are permanent. Fix them, put pieces in front of them, and attack them in the endgame.</b></p>',
      },
    ],
  },

  // 5 ─────────────────────────────────────────────────────────────
  {
    id: 'passed-pawns',
    cat: 'strategy',
    title: 'Passed pawns',
    level: 'Club',
    summary: 'A passed pawn must be pushed, supported from behind and blockaded by the defender.',
    puzzleThemes: ['advancedPawn', 'promotion', 'pawnEndgame'],
    steps: [
      {
        title: 'The idea',
        text: '<p>A passed pawn has no enemy pawns in front of it or on the files next to it. Only pieces can stop it, and a piece busy stopping a pawn is a piece not doing anything else.</p><p>Three rules: <b>passed pawns must be pushed</b>, <b>rooks belong behind passed pawns</b> (yours or the opponent\'s), and <b>the defender should blockade</b> the square in front of it, ideally with a knight.</p><p>Ask: <b>"Do I have a passed pawn, or can I create one with a pawn break?"</b></p>',
      },
      {
        title: 'Rook behind, rook in front',
        text: '<p>Black to move. White\'s rook is behind the a-pawn: every time the pawn moves, the rook gets more active. Black\'s rook is in front of it, stuck on a passive square. White is much better.</p>',
        fen: 'r5k1/5ppp/8/P7/8/8/5PPP/R5K1 b - - 0 1',
        orientation: 'white',
        moves: '1... Ra6 {Black tries to stay active.} 2. Kf1 Kf8 3. Ke2 Ke7 4. Kd3 {White\'s king walks over to support the pawn, while Black\'s rook can only wait.}',
      },
      {
        title: 'Push it',
        text: '<p>White to move. The b-pawn is far from the black king. Pushing at once forces the black rook into a passive spot.</p>',
        fen: '8/5pk1/6p1/1P5p/r7/6P1/5PKP/1R6 w - - 0 1',
        orientation: 'white',
        moves: '1. b6 {The pawn gains a square and threatens b7.} 1... Ra8 2. b7 Rb8 {The black rook is now tied to b8 forever.} 3. Kf3 {White\'s king walks to the queenside or eats the kingside pawns. Winning.}',
      },
      {
        title: 'Your turn: create a passed pawn',
        text: '<p>White to move. Three pawns against three, and the black king is too far away. A classic breakthrough makes a new queen.</p>',
        fen: '8/ppp5/8/PPP3k1/8/8/8/6K1 w - - 0 1',
        orientation: 'white',
        quiz: '1. b6 {Offers the middle pawn.} 1... axb6 2. c6 {Again! If ...bxc6, the a-pawn runs.} 2... bxc6 3. a6 {Nothing can stop it.}',
      },
      {
        title: 'Remember',
        text: '<p><b>Passed pawns must be pushed. Put rooks behind them, and blockade the enemy ones.</b></p>',
      },
    ],
  },

  // 6 ─────────────────────────────────────────────────────────────
  {
    id: 'outposts',
    cat: 'strategy',
    title: 'Outposts: homes for your knights',
    level: 'Core',
    summary: 'A knight on a square no enemy pawn can attack is a monster.',
    puzzleThemes: ['middlegame', 'quietMove'],
    steps: [
      {
        title: 'The idea',
        text: '<p>An <b>outpost</b> is a square in or near the enemy half that no enemy pawn can ever attack, ideally protected by one of your pawns. Knights love outposts because they need to be close to the action and are easily chased away by pawns.</p><p>Ask: <b>"Which squares can my opponent\'s pawns no longer control?"</b> Then bring a knight there, even if it takes several moves. The opponent\'s only way to remove it is to give up a piece for it.</p>',
      },
      {
        title: 'Kasparov\'s octopus',
        text: '<p>Karpov vs Kasparov, World Championship 1985, game 16. Black\'s knight jumps to d3, deep in White\'s camp. No white pawn can ever attack it. It cuts White\'s position in half and White\'s pieces cannot coordinate.</p>',
        fen: 'r2qr1k1/5ppp/p4n2/1pbP1bB1/1n6/N1N2B2/PP1Q1PPP/R4RK1 w - - 0 16',
        orientation: 'black',
        moves: '16. Rad1 Nd3 {The octopus. It hits b2, f2, c1 and e1.} 17. Nab1 {White\'s knights are pushed back to the first rank.} 17... h6 18. Bh4 b4 {Kicks the c3 knight out of the centre.} 19. Na4 Bd6 20. Bg3 Rc8 21. b3 g5 22. Bxd6 Qxd6 23. g3 Nd7 24. Bg2 Qf6 {White is paralysed. Black went on to win a famous game.}',
      },
      {
        title: 'Your turn: claim the hole',
        text: '<p>Sicilian Sveshnikov. Black has played ...e5 and ...b5, and the f6 knight is gone. The d5 square can never be attacked by a black pawn. White to move: where does the knight belong?</p>',
        fen: 'r1bqkb1r/5p1p/p1np1p2/1p2p3/4P3/N1N5/PPP2PPP/R2QKB1R w KQkq - 0 10',
        orientation: 'white',
        quiz: '10. Nd5 {The knight lands on the outpost. It hits f6, c7 and e7, and Black can only remove it by trading a piece for it.}',
      },
      {
        title: 'Remember',
        text: '<p><b>Look for squares the enemy pawns can no longer attack, and put a knight there.</b></p>',
      },
    ],
  },

  // 7 ─────────────────────────────────────────────────────────────
  {
    id: 'open-files-seventh-rank',
    cat: 'strategy',
    title: 'Open files and the 7th rank',
    level: 'Club',
    summary: 'Rooks need open files. A rook on the 7th rank attacks pawns and traps the king.',
    puzzleThemes: ['middlegame', 'advantage'],
    steps: [
      {
        title: 'The idea',
        text: '<p>Rooks are useless behind closed pawns. Put them on <b>open files</b> (no pawns) or half-open files (only enemy pawns). The file is a road; the goal at the end of it is the <b>7th rank</b> (2nd rank for Black).</p><p>A rook on the 7th attacks pawns from the side, where they cannot defend each other, and keeps the enemy king on the back rank. Two rooks on the 7th often win by themselves.</p><p>Ask: <b>"Which file will open, and can I get there first?"</b></p>',
      },
      {
        title: 'Fischer takes the c-file',
        text: '<p>Fischer vs Petrosian, Candidates final 1971, game 7. White takes the only fully open file, goes to the 7th rank, and then brings the second rook too.</p>',
        fen: 'r4k2/3r1ppp/p4n2/3pR3/1P6/3B1P2/P5PP/R5K1 w - - 0 23',
        orientation: 'white',
        moves: '23. Rc1 {Takes the open file.} 23... Rd6 24. Rc7 {On the 7th, attacking f7. Black\'s pieces are tied to defence.} 24... Nd7 25. Re2 {Retreats only to go round to the 7th later.} 25... g6 26. Kf2 h5 27. f4 h4 28. Kf3 f5 29. Ke3 d4+ 30. Kd2 Nb6',
      },
      {
        title: 'Your turn: double on the 7th',
        text: '<p>Same game, White to move. One rook is already on the 7th. Bring the other one, then go after the king.</p>',
        fen: 'r4k2/2R5/pn1r2p1/5p2/1P1p1P1p/3B4/P2KR1PP/8 w - - 2 31',
        orientation: 'white',
        quiz: '31. Ree7 {Two rooks on the 7th. Black\'s king is trapped on the back rank.} 31... Nd5 32. Rf7+ {Fischer starts collecting pawns with check. Black resigned a few moves later.}',
      },
      {
        title: 'Your turn: invade',
        text: '<p>White to move. White owns the open c-file. Black\'s queen and the b7 bishop both stand on the 7th rank.</p>',
        fen: 'r4rk1/pb2qpp1/1p2pn1p/8/1PR5/P2B2P1/2Q2P1P/1N3RK1 w - - 1 21',
        orientation: 'white',
        quiz: '21. Rc7 {The rook attacks the queen and the bishop at the same time.} 21... Qd6 22. Rxb7 {White wins a piece.}',
      },
      {
        title: 'Remember',
        text: '<p><b>Rooks belong on open files. The 7th rank is where they do the damage.</b></p>',
      },
    ],
  },

  // 8 ─────────────────────────────────────────────────────────────
  {
    id: 'good-bad-bishop',
    cat: 'strategy',
    title: 'Good bishop, bad bishop',
    level: 'Club',
    summary: 'A bishop blocked by its own pawns is bad. Trade it, free it, or put pawns on the other colour.',
    puzzleThemes: ['middlegame', 'bishopEndgame'],
    steps: [
      {
        title: 'The idea',
        text: '<p>A bishop moves only on one colour. If your centre pawns stand on that same colour, they block it: that is a <b>bad bishop</b>. A bishop whose pawns stand on the other colour is <b>good</b>.</p><p>What to do with a bad bishop: trade it for the opponent\'s good bishop, get it outside the pawn chain, or change the pawn structure. What to do against one: trade off the other pieces and keep its pawns fixed on its colour.</p><p>Ask: <b>"Which colour are my centre pawns on, and which of my bishops does that hurt?"</b></p>',
      },
      {
        title: 'The French bishop',
        text: '<p>French Defence, Advance Variation. Black\'s pawns stand on e6 and d5, light squares. The light-squared bishop on c8 is the classic bad bishop. White\'s pawns on d4 and e5 make the c1 bishop the bad one for White, but it is less of a problem because it can come out on the kingside.</p>',
        fen: 'start',
        orientation: 'black',
        moves: '1. e4 e6 2. d4 d5 3. e5 {The chain is set. Black\'s c8 bishop is locked in.} 3... b6 {Plan: ...Ba6 to trade the bad bishop for White\'s good one.} 4. Nf3 Qd7 {Prepares ...Ba6.} 5. c3 Ba6 {Black offers the trade.} 6. Bxa6 Nxa6 {White is still a little better, but Black\'s worst piece is gone and the knight will come back via b8 or c7.}',
      },
      {
        title: 'Bishop or knight: pick the right trade',
        text: '<p>Fischer vs Petrosian, 1971. Fischer gives up his strong knight for Black\'s bishop! The point: his own bishop on d3 is good (it attacks a6 and the light squares), while Black\'s remaining knight has no stable squares. Trading the right pair of pieces matters more than which piece looks better.</p>',
        fen: 'r4k2/r2b1ppp/p4n2/2NpR3/1P6/3B1P2/P5PP/R5K1 w - - 3 22',
        orientation: 'white',
        moves: '22. Nxd7+ {Surprising, but it removes Black\'s only good minor piece.} 22... Rxd7 23. Rc1 {Now White\'s rooks and bishop dominate.}',
      },
      {
        title: 'Remember',
        text: '<p><b>Put your pawns on the opposite colour to your bishop. If your bishop is bad, trade it.</b></p>',
      },
    ],
  },

  // 9 ─────────────────────────────────────────────────────────────
  {
    id: 'weak-squares',
    cat: 'strategy',
    title: 'Weak squares and holes',
    level: 'Club',
    summary: 'A square no pawn can defend is a hole. Holes near the king are deadly.',
    puzzleThemes: ['kingsideAttack', 'middlegame'],
    steps: [
      {
        title: 'The idea',
        text: '<p>Every pawn move leaves squares behind that it can no longer defend. When no pawn can ever defend a square, it is a <b>hole</b>. Enemy pieces can settle there for good.</p><p>Holes are worst around the king. If you play ...g6 and then lose your dark-squared bishop, f6 and h6 become holes that the enemy queen and bishop can use.</p><p>Ask: <b>"Which squares did my last pawn move give away?"</b> And about the opponent: <b>"Which of their squares can no pawn defend, and which piece can reach it?"</b></p>',
      },
      {
        title: 'Dark holes around the king',
        text: '<p>Black has played ...g6 and has no dark-squared bishop. f6 and h6 are holes. White\'s queen and c3 bishop aim straight at them. White is clearly better.</p>',
        fen: 'r2q1rk1/pb1n1p1p/4p1p1/4P3/8/2B2N2/PP1Q1PPP/R4RK1 w - - 0 1',
        orientation: 'white',
        arrows: [['d2', 'h6'], ['c3', 'f6']],
        moves: '1. Rad1 {Lines up with the queen against the d7 knight.} 1... Bxf3 2. gxf3 {White does not mind: the g-file opens toward the black king.} 2... Nb6 3. Qh6 {The queen settles in the hole. Ideas like Bf6 or Rd4-h4 follow.} 3... Nd5 4. Rd4',
      },
      {
        title: 'Creating the hole on purpose',
        text: '<p>Sicilian Sveshnikov. White gives up the bishop for the f6 knight. Why? That knight was the only black piece that could fight for d5. Removing the defender of a hole is a common way to make it yours.</p>',
        fen: 'start',
        orientation: 'white',
        moves: '1. e4 c5 2. Nf3 Nc6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 e5 {Black accepts a hole on d5 for active play.} 6. Ndb5 d6 7. Bg5 a6 8. Na3 b5 9. Bxf6 {Removes the knight that guards d5.} 9... gxf6 10. Nd5 {The knight takes up its post in the hole. Black has the bishop pair as compensation.}',
      },
      {
        title: 'Remember',
        text: '<p><b>Pawn moves create holes. Occupy the opponent\'s holes and think twice before creating your own, especially near your king.</b></p>',
      },
    ],
  },

  // 10 ────────────────────────────────────────────────────────────
  {
    id: 'attacking-the-king',
    cat: 'strategy',
    title: 'King safety and attacking the castled king',
    level: 'Club',
    summary: 'With opposite castling, race with pawns. Open lines and remove the defenders.',
    puzzleThemes: ['kingsideAttack', 'attackingF2F7', 'exposedKing'],
    steps: [
      {
        title: 'The idea',
        text: '<p>An attack on the king needs three things: <b>more attackers than defenders</b> near the king, <b>open lines</b> (files and diagonals) to reach it, and <b>a removed or weakened defender</b>.</p><p>When the kings are on <b>opposite sides</b>, you can throw your pawns forward without weakening your own king. It becomes a race: whoever opens lines first usually wins. When the kings are on the <b>same side</b>, pawn storms are riskier and attacks usually come with pieces.</p><p>Ask: <b>"Who are the defenders of the enemy king, and how can I trade or chase them away?"</b></p>',
      },
      {
        title: 'The Yugoslav Attack plan',
        text: '<p>Sicilian Dragon. White castled long and Black short. White\'s recipe is famous: h4-h5 to open the h-file, Bh6 to trade the Dragon bishop, then remove the f6 knight and mate on h7.</p>',
        fen: '2rq1rk1/pp1bppbp/2np1np1/8/2BNP3/2N1BP2/PPPQ2PP/2KR3R w - - 7 11',
        orientation: 'white',
        moves: '11. Bb3 {Gets the bishop out of the way of ...Ne5 with tempo.} 11... Ne5 12. h4 {The h-pawn runs.} 12... Nc4 13. Bxc4 Rxc4 14. h5 {Offers a pawn to open the h-file.} 14... Nxh5 15. g4 {Kicks the knight back.} 15... Nf6 16. Bh6 {Trades the best defender.} 16... Bxh6 17. Qxh6 {Now the f6 knight is the last defender of h7.}',
      },
      {
        title: 'Your turn: remove the last defender',
        text: '<p>Black played the slow 17...Re8 instead of ...Rxc3. White to move. Only the f6 knight stops Qxh7+. Chase it away.</p>',
        fen: '3qr1k1/pp1bpp1p/3p1npQ/8/2rNP1P1/2N2P2/PPP5/2KR3R w - - 1 18',
        orientation: 'white',
        quiz: '18. e5 {The pawn attacks the knight. If it moves away, Qxh7+ breaks in. If ...dxe5, Nf5 uncovers the d1 rook against the black queen and threatens Qg7 mate.}',
      },
      {
        title: 'Remember',
        text: '<p><b>Count attackers vs defenders. Open lines toward the king and trade off its best defenders. With opposite castling, push your pawns fast.</b></p>',
      },
    ],
  },

  // 11 ────────────────────────────────────────────────────────────
  {
    id: 'isolated-queen-pawn',
    cat: 'strategy',
    title: 'The isolated queen pawn (IQP)',
    level: 'Advanced',
    summary: 'With the IQP: attack and push d5. Against it: blockade d5 and trade pieces.',
    puzzleThemes: ['middlegame', 'kingsideAttack'],
    steps: [
      {
        title: 'The idea',
        text: '<p>An isolated d-pawn gives its owner space, open files and the strong squares e5 and c5. Its downside is that it can only be defended by pieces, and the square in front of it (d5 for White) is a perfect blockade square for the opponent.</p><p><b>Plan with the IQP:</b> keep pieces on, aim at the king (Bc2/Qd3 battery, Re1, Ne5), and look for the <b>d4-d5 break</b> that opens everything.</p><p><b>Plan against the IQP:</b> blockade d5 with a knight, trade pieces (every trade weakens the attack), and win the pawn in the endgame.</p><p>Ask: <b>"Which side benefits from trades here?"</b></p>',
      },
      {
        title: 'Typical IQP setup',
        text: '<p>Queen\'s Gambit, Semi-Tarrasch. White gets the IQP and builds the classic attacking setup: bishop on c2, queen on d3 aiming at h7, rook on e1.</p>',
        fen: 'start',
        orientation: 'white',
        moves: '1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Nf3 c5 5. cxd5 Nxd5 6. e3 Nc6 7. Bd3 cxd4 8. exd4 {The IQP is born.} 8... Be7 9. O-O O-O 10. Re1 Nf6 11. a3 {Stops ...Nb4 from hitting the bishop.} 11... b6 12. Bc2 Bb7 13. Qd3 {Battery on h7. Black must play ...g6 at some point, which weakens the dark squares.}',
      },
      {
        title: 'Your turn: the d5 break',
        text: '<p>Same setup. Black has just played ...Re8, taking a defender away from the kingside. White to move. Time for the IQP\'s main idea.</p>',
        fen: 'r2qr1k1/pb2bppp/1pn1pn2/8/3P4/P1NQ1N2/1PB2PPP/R1B1R1K1 w - - 4 14',
        orientation: 'white',
        quiz: '14. d5 {The pawn break. After ...exd5 the e-file and the b1-h7 diagonal open, and Bg5 adds pressure on f6 and h7. White\'s pieces suddenly come alive.}',
      },
      {
        title: 'The other side: blockade',
        text: '<p>Caro-Kann, Panov Attack. Here Black handles it well: a knight goes to d5, the square right in front of the pawn. From there it cannot be chased by pawns and it blocks the d-pawn. Black is fine.</p>',
        fen: '2rq1rk1/pb2bppp/1pn1pn2/6B1/2BP4/2NQ1N2/PP3PPP/3RR1K1 b - - 5 13',
        orientation: 'black',
        moves: '13... Nb4 {Hits the queen and heads for d5.} 14. Qe2 Nbd5 {The blockade. Now Black wants to trade pieces, for example ...Nxc3, and later attack the lonely d4 pawn.}',
      },
      {
        title: 'Remember',
        text: '<p><b>With the IQP, attack and break with d5. Against it, blockade d5 and trade pieces.</b></p>',
      },
    ],
  },

  // 12 ────────────────────────────────────────────────────────────
  {
    id: 'minority-attack',
    cat: 'strategy',
    title: 'The minority attack (Carlsbad structure)',
    level: 'Advanced',
    summary: 'Two queenside pawns attack three to create a weak pawn in the enemy camp.',
    puzzleThemes: ['queensideAttack', 'middlegame'],
    steps: [
      {
        title: 'The idea',
        text: '<p>The Carlsbad structure comes from the Queen\'s Gambit Exchange: White pawns on a2, b2, d4, e3; Black pawns on a7, b7, c6, d5. White has two pawns against three on the queenside.</p><p>The <b>minority attack</b> is b4-b5. When White plays bxc6, Black either recaptures with the b-pawn (leaving a weak, backward c6 pawn on a half-open file) or with a piece (leaving d5 isolated). Either way Black gets a long-term target.</p><p>Black\'s counterplay is on the kingside: ...Ne4, ...f5, or pieces toward White\'s king.</p><p>Ask: <b>"Can I create a weak pawn on the side where I have fewer pawns?"</b></p>',
      },
      {
        title: 'The plan in action',
        text: '<p>Queen\'s Gambit Declined, Exchange Variation. Watch White put the rook on b1 and push the b-pawn.</p>',
        fen: 'start',
        orientation: 'white',
        moves: '1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. cxd5 exd5 {The Carlsbad structure.} 5. Bg5 Be7 6. e3 c6 7. Bd3 Nbd7 8. Qc2 O-O 9. Nf3 Re8 10. O-O Nf8 11. Rab1 {The rook supports the b-pawn.} 11... Ng6 {Black regroups toward the kingside.} 12. b4 a6 13. a4 {Prepares b5.} 13... Bd6 14. b5 {The attack hits.} 14... axb5 15. axb5 {Next comes bxc6. Black must accept a weak pawn on c6 or d5.}',
        arrows: [['b2', 'b5']],
      },
      {
        title: 'Remember',
        text: '<p><b>In the Carlsbad structure, White pushes b4-b5 to create a weak c6 or d5 pawn. Black must find counterplay on the kingside.</b></p>',
      },
    ],
  },

  // 13 ────────────────────────────────────────────────────────────
  {
    id: 'space-advantage',
    cat: 'strategy',
    title: 'Space advantage and how to use it',
    level: 'Club',
    summary: 'More space means more room for your pieces. Avoid trades; the cramped side wants them.',
    puzzleThemes: ['middlegame'],
    steps: [
      {
        title: 'The idea',
        text: '<p>Space is the area behind your pawns. Advanced pawns give your pieces more squares and take squares away from the opponent.</p><p><b>With more space:</b> avoid trades (the cramped side wants them), stop the freeing pawn breaks, and open a second front where you are stronger.</p><p><b>With less space:</b> trade pieces and play a pawn break (...c5, ...f6, ...f5, ...b5) to hit the base of the enemy chain.</p><p>Ask: <b>"Which pawn break frees my position, and can my opponent stop it?"</b></p>',
      },
      {
        title: 'Fight the chain at its base',
        text: '<p>French Advance. White\'s pawn on e5 gives space on the kingside. Black hits the base of the chain with ...c5, then grabs space of his own on the queenside with ...c4.</p>',
        fen: 'start',
        orientation: 'black',
        moves: '1. e4 e6 2. d4 d5 3. e5 {White gains space.} 3... c5 {Attacks d4, the base of the chain.} 4. c3 Nc6 5. Nf3 Qb6 {Three pieces now hit d4.} 6. a3 c4 {Black locks the queenside and gains space there. Each side has its own wing.}',
      },
      {
        title: 'Space on both wings',
        text: '<p>King\'s Indian. White has space on the queenside and plays c4-c5. Black has space on the kingside and storms with ...f5-f4 and ...g5. Neither side wants to trade: each needs pieces for its attack.</p>',
        fen: 'start',
        orientation: 'white',
        moves: '1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. Nf3 O-O 6. Be2 e5 7. O-O Nc6 8. d5 {White gains space and locks the centre.} 8... Ne7 9. Ne1 Nd7 10. Nd3 f5 11. Bd2 Nf6 12. f3 f4 {Black has kingside space, White will push c5 on the other side. The position is roughly balanced.}',
      },
      {
        title: 'Remember',
        text: '<p><b>More space: avoid trades and stop the freeing break. Less space: trade pieces and break the chain at its base.</b></p>',
      },
    ],
  },

  // 14 ────────────────────────────────────────────────────────────
  {
    id: 'when-to-trade',
    cat: 'strategy',
    title: 'When to trade pieces',
    level: 'Club',
    summary: 'Ahead in material: trade pieces, not pawns. Attacking: keep pieces on.',
    puzzleThemes: ['endgame', 'advantage'],
    steps: [
      {
        title: 'The idea',
        text: '<p>Every trade changes the position. Simple rules:</p><ul><li><b>Ahead in material: trade pieces, not pawns.</b> An extra pawn is worth more with fewer pieces on the board.</li><li><b>Behind or defending: trade pawns, keep pieces</b>, or trade the opponent\'s attackers.</li><li><b>Attacking: avoid trades.</b> The defender wants them.</li><li><b>Cramped: trade</b> to give your remaining pieces room.</li><li>Trade your bad pieces for their good ones, never the other way round.</li></ul><p>Ask: <b>"After this trade, whose remaining pieces are better?"</b></p>',
      },
      {
        title: 'The defender trades',
        text: '<p>Caro-Kann, Panov Attack. Black is playing against White\'s isolated d-pawn. Every trade of minor pieces takes away attacking power from White and makes the d4 pawn weaker.</p>',
        fen: '2rq1rk1/pb2bppp/1pn1pn2/6B1/2BP4/2NQ1N2/PP3PPP/3RR1K1 b - - 5 13',
        orientation: 'black',
        moves: '13... Nb4 {Hits the queen.} 14. Qe2 Nbd5 {Blockade on d5, inviting trades.} 15. Ba6 Nxc3 {One pair of knights goes.} 16. bxc3 Bxa6 17. Qxa6 {A pair of bishops goes too. White\'s attack has lost its punch, and the c3 and d4 pawns are targets. Black is comfortable.}',
      },
      {
        title: 'Your turn: trade into a winning ending',
        text: '<p>White to move, a pawn up with an outside passed a-pawn. In the rook ending Black can still fight. Find the trade that makes it simple.</p>',
        fen: '3rk3/5pp1/7p/8/8/7P/P4PP1/3R2K1 w - - 0 1',
        orientation: 'white',
        quiz: '1. Rxd8+ {Trade the rooks. After ...Kxd8 the king and pawn ending is winning: the a-pawn drags the black king away, and White\'s king eats the kingside pawns.}',
      },
      {
        title: 'Remember',
        text: '<p><b>Ahead: trade pieces. Attacking: keep them. Always trade your worst piece for their best one.</b></p>',
      },
    ],
  },

  // 15 ────────────────────────────────────────────────────────────
  {
    id: 'prophylaxis',
    cat: 'strategy',
    title: 'Prophylaxis: what does my opponent want?',
    level: 'Advanced',
    summary: 'Before your move, find your opponent\'s best idea and stop it if it is dangerous.',
    puzzleThemes: ['defensiveMove', 'quietMove'],
    steps: [
      {
        title: 'The idea',
        text: '<p>Most club players only look at their own plans. Strong players ask one more question every move: <b>"What does my opponent want to do next?"</b></p><p>If their idea is dangerous (a strong knight jump, a pin, a pawn break, a check), a quiet move that stops it is often the best move on the board. This is prophylaxis. It also makes your opponent feel they have nothing to do, which leads to mistakes.</p><p>Method: imagine it is your opponent\'s move. What would you play in their place? If it hurts you, prevent it now.</p>',
      },
      {
        title: 'The classic: h3 in the Ruy Lopez',
        text: '<p>White wants to play d4. But if White plays d4 right now, ...Bg4 pins the f3 knight and adds pressure on d4. So White first spends a move on h3.</p>',
        fen: 'start',
        orientation: 'white',
        moves: '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3 {Prophylaxis. It takes g4 away from the bishop and knight. Now d4 can follow without any pin.}',
        arrows: [['h3', 'g4']],
      },
      {
        title: 'Securing e4 in the Maroczy',
        text: '<p>Sicilian, Maroczy Bind. Black\'s bishop on c6 and knight on f6 both aim at e4. White answers with f3: e4 becomes rock solid and Black\'s pieces have nothing to bite on.</p>',
        fen: 'start',
        orientation: 'white',
        moves: '1. e4 c5 2. Nf3 Nc6 3. d4 cxd4 4. Nxd4 g6 5. c4 {The bind: c4 and e4 control d5.} 5... Bg7 6. Be3 Nf6 7. Nc3 O-O 8. Be2 d6 9. O-O Bd7 10. Qd2 Nxd4 11. Bxd4 Bc6 {Pressure on e4.} 12. f3 {Prophylaxis. Black\'s pieces hit a wall. White will slowly expand on the queenside.}',
      },
      {
        title: 'Remember',
        text: '<p><b>Before every move, ask: "What does my opponent want?" If it is dangerous, stop it first.</b></p>',
      },
    ],
  },

  // 16 ────────────────────────────────────────────────────────────
  {
    id: 'making-a-plan',
    cat: 'strategy',
    title: 'Making a plan in 3 steps',
    level: 'Advanced',
    summary: 'Find a weakness, improve your worst piece, prepare a pawn break.',
    puzzleThemes: ['quietMove', 'advantage', 'middlegame'],
    steps: [
      {
        title: 'The idea',
        text: '<p>When there is no tactic, use three questions in this order:</p><ol><li><b>Weakness:</b> which enemy pawn or square is weak and cannot be defended by a pawn? That is your target.</li><li><b>Worst piece:</b> which of my pieces is doing the least? Bring it closer to the target.</li><li><b>Pawn break:</b> which pawn move opens lines toward the target or gains space?</li></ol><p>And before you move, check prophylaxis: what does my opponent want? A plan does not need to be brilliant. It needs to make your position a little better every move.</p>',
      },
      {
        title: 'Fischer\'s plan',
        text: '<p>Fischer vs Petrosian, 1971. The queens are gone. Step 1: Black\'s weaknesses are the isolated a6 and d5 pawns and the light squares. Step 2: White\'s worst piece is the knight on a4. Step 3: b4 takes c5 for the knight. Watch every move serve the plan.</p>',
        fen: 'r5k1/4rppp/p3bn2/3p4/N7/3B4/PP3PPP/R3R1K1 w - - 0 18',
        orientation: 'white',
        moves: '18. b4 {Pawn move: controls c5.} 18... Kf8 19. Nc5 {Worst piece improved: it hits a6 and e6.} 19... Bc8 20. f3 {Prophylaxis: keeps the black knight out of e4.} 20... Rea7 21. Re5 {The rook joins in, eyeing d5.} 21... Bd7 22. Nxd7+ {Trade into good bishop vs knight.} 22... Rxd7 23. Rc1 {Open file next, then the 7th rank. White is clearly better.}',
      },
      {
        title: 'Plan for the minority attack',
        text: '<p>Carlsbad structure, White to move. Step 1: no weakness yet, so create one: c6 after b5 and bxc6. Step 2: the rook is already on b1, so the worst piece is the g5 bishop, which has no target. Step 3: the pawn break b5. White just plays it.</p>',
        fen: 'r1bqr1k1/1p3ppp/p1pb1nn1/3p2B1/PP1P4/2NBPN2/2Q2PPP/1R3RK1 w - - 1 14',
        orientation: 'white',
        moves: '14. b5 {The break.} 14... axb5 15. axb5 h6 16. Bxf6 {The bishop had no future, so it is traded for a defender.} 16... Qxf6 17. e4 {A second break in the centre while Black is busy. White is slightly better.}',
      },
      {
        title: 'Remember',
        text: '<p><b>Weakness, worst piece, pawn break. Ask these three questions whenever you don\'t know what to do.</b></p>',
      },
    ],
  },
];
