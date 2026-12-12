// Opening: Queen's Gambit. Format: see CONTENT_GUIDE.md.
export default {
  "id": "queens-gambit",
  "name": "Queen's Gambit",
  "side": "white",
  "vs": "1...d5",
  "eco": "D06-D69",
  "difficulty": "Medium",
  "style": "Positional",
  "explorer": [
    "Queen's Gambit",
    "Queen's Gambit Declined",
    "Queen's Gambit Accepted",
    "Slav Defense"
  ],
  "why": "<p>The classic way to fight for the center with 1.d4. c4 attacks Black's d5 pawn; Black can never really keep the gambit pawn. You get space and clear plans like the minority attack.</p>",
  "ideas": [
    "c4 attacks d5. If Black takes, you win c4 back with e3 and Bxc4.",
    "Exchange QGD: take on d5 first, then Bg5, e3, Bd3, Qc2. Later push b4-b5 to attack Black's c6 pawn (the minority attack).",
    "Elephant trap: after Bg5 and ...Nbd7, do not grab d5 with your knight. It looks free, but you lose a piece.",
    "Against the Albin (...e5) develop with Nf3 and g3. Playing e3 too early walks into a known trap."
  ],
  "lines": [
    {
      "name": "QGD Exchange (minority attack)",
      "idea": "Take on d5 early, set up Bg5, e3, Bd3 and Qc2, castle, then push b4-b5 to leave Black with a weak pawn on c6. Remember the plan, not just the moves.",
      "moves": "1. d4 {White takes the center and prepares c4 to attack Black's d5 pawn.} 1... d5 {Black takes an equal share of the center and stops your e4 push.} 2. c4 {Attack d5 with a pawn. This is the Queen's Gambit: c4 tries to pull Black's pawn away from the center.} 2... e6 {Black declines the pawn and supports d5, keeping a pawn in the center.} 3. Nc3 {Add a second attacker on d5 and develop a piece.} 3... Nf6 {Black develops and adds another defender of d5.} 4. cxd5 {Trade pawns now to fix the pawn structure, so your plan for the whole game is clear.} 4... exd5 {Black recaptures with the pawn to keep a pawn on d5.} 5. Bg5 {Pin the f6 knight to the queen, so it guards d5 and e4 less well.} 5... Be7 {Black breaks the pin by putting the bishop between knight and queen.} 6. e3 {Support d4 and open a path for the f1 bishop.} 6... c6 {Black supports d5 again and gives the queen a path to b6 and a5.} 7. Bd3 {Develop the bishop so it aims at h7 and controls f5.} 7... Nbd7 {Black develops the last knight, which can later go to f8 and g6.} 8. Qc2 {Stop ...Bf5, which would trade off your good bishop, and add pressure on h7.} 8... O-O {Black castles the king to safety.} 9. Nf3 {Develop the knight and prepare to castle.} 9... Re8 {Black's rook goes to e8 so the knight can use f8 next.} 10. O-O {Castle. Your king is safe and your rooks are connected.} 10... Nf8 {Black's knight heads to g6 or e6 to help defend the kingside.} 11. Rab1 {The rook supports b4 and b5. You push two pawns against Black's three to break up c6: the minority attack.}"
    },
    {
      "name": "Avoid the Elephant trap",
      "idea": "After Bg5 and ...Nbd7, d5 looks free but is not: Nxd5?? loses a piece to a queen trick and ...Bb4+. Remember the trap, then play f3 and e4 for a big center.",
      "moves": "1. d4 {White takes the center and prepares c4 to attack Black's d5 pawn.} 1... d5 {Black takes an equal share of the center and stops your e4 push.} 2. c4 {Attack d5 with a pawn. This is the Queen's Gambit: c4 tries to pull Black's pawn away from the center.} 2... e6 {Black keeps a pawn on d5 by supporting it with e6.} 3. Nc3 {Add pressure on d5 and develop a piece.} 3... Nf6 {Black develops and defends d5 again.} 4. Bg5 {Pin the knight on f6 to the queen, so it defends d5 less well.} 4... Nbd7 {A trap: now d5 looks weak, because the f6 knight seems to be stuck in the pin.} 5. cxd5 {Trade pawns and fix the structure, the safe way.} 5... exd5 {Black recaptures with the pawn and keeps a pawn on d5.} 6. e3 {Calm development. Do NOT play 6.Nxd5?? Nxd5 7.Bxd8 Bb4+ and Black wins a piece.} 6... c6 {Black supports d5 and keeps the center solid.} 7. Bd3 {Develop the bishop toward Black's king, aiming at h7.} 7... Be7 {Black develops and gets ready to castle.} 8. Qc2 {Stop ...Bf5, which would trade your good bishop, and add pressure on h7.} 8... O-O {Black castles the king to safety.} 9. Nge2 {Knight to e2 instead of f3, so your f-pawn can go to f3 and support e4.} 9... Re8 {Black's rook goes to e8 to watch the e-file and free f8 for the knight.} 10. O-O {Castle and bring your king to safety.} 10... Nf8 {Black's knight goes to f8 to defend h7 and head for g6.} 11. f3 {Prepare e4. Once e4 comes, you have a big pawn center and lots of space.}"
    },
    {
      "name": "QGA 2...dxc4 3.e3",
      "idea": "If Black takes on c4, do not panic: e3 and Bxc4 win it back. Remember: develop fast, castle, and use your active pieces.",
      "moves": "1. d4 {White takes the center and prepares c4 to attack Black's d5 pawn.} 1... d5 {Black takes an equal share of the center and stops your e4 push.} 2. c4 {Attack d5 with a pawn. This is the Queen's Gambit: c4 tries to pull Black's pawn away from the center.} 2... dxc4 {Black takes the pawn, but cannot keep it for long.} 3. e3 {Open a path for the f1 bishop so it can win back c4.} 3... Nf6 {Black develops and stops your e4 push.} 4. Bxc4 {Win the pawn back. Material is equal and your bishop is active.} 4... e6 {Black opens the f8 bishop and prepares to castle.} 5. Nf3 {Develop the knight and prepare to castle.} 5... c5 {Black hits your d4 pawn to fight for the center.} 6. O-O {Castle first so your king is safe before the center opens.} 6... a6 {Black prepares ...b5 to kick your bishop and gain space.} 7. Qe2 {The queen protects c4 and prepares Rd1, then the push e4 or d5 to open the center.} 7... b5 {Black kicks your bishop and gains space on the queenside.} 8. Bd3 {Bishop goes back to d3, where it aims at Black's kingside.} 8... cxd4 {Black trades pawns in the center.} 9. exd4 {Your d4 pawn is now isolated, with no pawns beside it, but your pieces are free and ready to attack.}"
    },
    {
      "name": "Trap: QGA 3...b5? 4.a4",
      "idea": "If Black tries to keep the c4 pawn with ...b5, hit it with a4. After axb5 cxb5, Qf3 attacks the a8 rook and wins a piece.",
      "moves": "1. d4 {White takes the center and prepares c4 to attack Black's d5 pawn.} 1... d5 {Black takes an equal share of the center and stops your e4 push.} 2. c4 {Attack d5 with a pawn. This is the Queen's Gambit: c4 tries to pull Black's pawn away from the center.} 2... dxc4 {Black takes the pawn and hopes to keep it.} 3. e3 {Open a path for the f1 bishop so it can win back c4.} 3... b5? {Black tries to hold on to the extra pawn by protecting c4.} 4. a4 {Hit the b5 pawn, the pawn that holds c4.} 4... c6 {Black defends b5 with another pawn.} 5. axb5 {Take on b5. After ...cxb5 the long diagonal from f3 to a8 opens up.} 5... cxb5 {Black recaptures, but now the a8 rook stands on an open diagonal.} 6. Qf3 {The queen attacks the a8 rook down the long diagonal. Every way to block it loses material.} 6... Nc6 {Black blocks with the knight, but it is pinned and nothing protects it.} 7. Qxc6+ {Take the knight with check. Nothing can recapture.} 7... Bd7 {Black blocks the check and attacks your queen.} 8. Qe4 {The queen escapes. White has won a whole knight for one pawn.} 8... Nf6 {Black develops and kicks your queen again.} 9. Qc2 {Queen to safety. Next Nf3, Be2, and you can pick off the weak b5 or c4 pawn too.}"
    },
    {
      "name": "QGA 3...e5 (center strike)",
      "idea": "Against ...e5, take back on c4 and accept an isolated d4 pawn. Remember: active pieces and pressure on the e-file make up for the lone pawn.",
      "moves": "1. d4 {White takes the center and prepares c4 to attack Black's d5 pawn.} 1... d5 {Black takes an equal share of the center and stops your e4 push.} 2. c4 {Attack d5 with a pawn. This is the Queen's Gambit: c4 tries to pull Black's pawn away from the center.} 2... dxc4 {Black takes the pawn and plans to hit your center right away.} 3. e3 {Open a path for the f1 bishop so it can win back c4.} 3... e5 {Black strikes at d4 at once, while you spend a move taking back c4.} 4. Bxc4 {Win the pawn back and develop with the bishop aiming at f7.} 4... exd4 {Black trades off the center pawn.} 5. exd4 {Your d4 pawn is isolated, with no pawns beside it, but your pieces are very active.} 5... Nf6 {Black develops the knight and controls d5.} 6. Nf3 {Develop the knight and prepare to castle.} 6... Be7 {Black develops the bishop and prepares to castle.} 7. O-O {Castle and bring your king to safety.} 7... O-O {Black castles the king to safety too.} 8. Nc3 {Develop the last knight. Next h3, Re1 and pressure down the open e-file.}"
    },
    {
      "name": "Slav 2...c6",
      "idea": "In the Slav, when Black takes on c4, play a4 to stop ...b5 and win the pawn back with e3 and Bxc4. Then aim for e4.",
      "moves": "1. d4 {White takes the center and prepares c4 to attack Black's d5 pawn.} 1... d5 {Black takes an equal share of the center and stops your e4 push.} 2. c4 {Attack d5 with a pawn. This is the Queen's Gambit: c4 tries to pull Black's pawn away from the center.} 2... c6 {The Slav: Black defends d5 with the c-pawn and keeps the c8 bishop free.} 3. Nf3 {Develop the knight and control e5.} 3... Nf6 {Black develops and adds a defender to d5.} 4. Nc3 {Add more pressure on d5 and develop a piece.} 4... dxc4 {Black takes the pawn and hopes to hold it with ...b5.} 5. a4 {Stop ...b5, so Black cannot hold on to the extra pawn.} 5... Bf5 {Black develops the bishop outside the pawn chain before playing ...e6.} 6. e3 {Open a path for the f1 bishop to win back c4.} 6... e6 {Black opens the f8 bishop and prepares to castle.} 7. Bxc4 {Win back the pawn. Material is equal again.} 7... Bb4 {Black pins your c3 knight to the king, making e4 harder.} 8. O-O {Castle. Now the knight is no longer pinned to the king.} 8... O-O {Black castles the king to safety too.} 9. Qe2 {Prepare e4 to grab the center. White has more space.}"
    },
    {
      "name": "Trap: Albin Countergambit (Lasker trap avoided)",
      "idea": "Against the Albin, keep the extra pawn and develop with Nf3, g3, Bg2 and castle. Remember: no early e3, it walks into the Lasker trap.",
      "moves": "1. d4 {White takes the center and prepares c4 to attack Black's d5 pawn.} 1... d5 {Black takes an equal share of the center and stops your e4 push.} 2. c4 {Attack d5 with a pawn. This is the Queen's Gambit: c4 tries to pull Black's pawn away from the center.} 2... e5 {The Albin Countergambit: Black gives a pawn to get fast, tricky play.} 3. dxe5 {Take the pawn. Now you are a pawn up.} 3... d4 {Black's pawn pushes forward, cramping you and taking away the c3 and e3 squares.} 4. Nf3 {Develop and hit d4. Not 4.e3? Bb4+ 5.Bd2 dxe3 6.Bxb4?? exf2+ 7.Ke2 fxg1=N+, a knight promotion with check.} 4... Nc6 {Black defends d4 and attacks your e5 pawn.} 5. g3 {Prepare Bg2, so the bishop sits on the long diagonal and protects your king.} 5... Be6 {Black develops and keeps an eye on c4 and your queenside.} 6. Nbd2 {Develop the knight. From d2 it can go to b3 to attack d4.} 6... Qd7 {Black prepares to castle queenside and attack your king.} 7. Bg2 {The bishop now controls the long diagonal toward Black's queenside.} 7... Nge7 {Black's knight heads for g6 to win back the e5 pawn.} 8. O-O {Castle. White is a pawn up and safe. Next b4 or Qa4 on the queenside.}"
    },
    {
      "name": "Baltic Defense 2...Bf5",
      "idea": "Against an early ...Bf5, take on d5 at once. Black gets the pawn back, but you keep both bishops and often win a pawn later.",
      "moves": "1. d4 {White takes the center and prepares c4 to attack Black's d5 pawn.} 1... d5 {Black takes an equal share of the center and stops your e4 push.} 2. c4 {Attack d5 with a pawn. This is the Queen's Gambit: c4 tries to pull Black's pawn away from the center.} 2... Bf5 {Black develops the bishop early instead of defending d5.} 3. cxd5 {Take on d5 now, since no black pawn protects it.} 3... Bxb1 {Black gives up the bishop for your knight to win back the pawn.} 4. Rxb1 {Recapture with the rook. You now have both bishops, a long-term plus.} 4... Qxd5 {Black wins the pawn back, but the queen is out early and can be chased.} 5. a3 {Take the b4 square away from Black's bishop and queen. You plan to develop fast and use your two bishops.} 5... Nc6 {Black develops and adds pressure on d4.} 6. Nf3 {Develop the knight and defend d4.} 6... e5 {Black offers a pawn to open lines for the pieces.} 7. dxe5 {Take the pawn. Trading queens is fine for you, because two bishops are strong in an endgame.} 7... Qe4 {Black's queen attacks your rook on b1.} 8. Qd3 {Block the attack on b1 and offer a queen trade.} 8... Qxd3 {Black trades queens, since your queen on d3 attacks the black queen on e4.} 9. exd3 {White has the two bishops and an extra pawn in a calm endgame.}"
    }
  ]
};
