// Opening: Scandinavian Defense. Format: see CONTENT_GUIDE.md.
export default {
  "id": "scandinavian",
  "name": "Scandinavian Defense",
  "side": "black",
  "vs": "1.e4",
  "eco": "B01",
  "difficulty": "Easy",
  "style": "Direct",
  "explorer": [
    "Scandinavian Defense"
  ],
  "why": "<p>One move and the center is challenged. The same setup comes up almost every game: queen to a5, knight to f6, ...c6, bishop to f5 or g4 and ...e6. Very little theory to learn.</p>",
  "ideas": [
    "After 2...Qxd5 3.Nc3 move the queen to a5, safe from attacks.",
    "Setup: ...Nf6, ...c6, ...Bf5 or ...Bg4, ...e6, ...Nbd7, ...Be7 or ...Bb4.",
    "Bishop out BEFORE ...e6, or it gets locked in.",
    "...c6 gives the queen a retreat to c7 and stops Nb5 and Bb5 tricks."
  ],
  "lines": [
    {
      "name": "Main line 3.Nc3 Qa5 4.d4",
      "idea": "Your queen comes out early, so put it on a safe square (a5) and develop fast. The setup is always the same: ...Nf6, ...c6, ...Bf5, ...e6, then pressure on the c3 knight.",
      "moves": "1. e4 {White grabs the center and opens lines for the queen and the f1 bishop.} 1... d5 {Hit e4 straight away. White has to deal with the attacked pawn now.} 2. exd5 {White takes the pawn, which is what most players do.} 2... Qxd5 {Win the pawn back at once. The queen comes out early, but you lose no material.} 3. Nc3 {White develops and attacks your queen, gaining a move.} 3... Qa5 {A safe square, away from White's pieces. From a5 the queen also watches the c3 knight.} 4. d4 {White takes the center and opens the c1 bishop.} 4... Nf6 {Develop the knight. It covers d5, so a White knight cannot jump there easily.} 5. Nf3 {White develops and gets ready to castle.} 5... c6 {A retreat square for the queen on c7, and it covers d5 and b5.} 6. Bc4 {White aims the bishop at f7, the weak spot next to your king.} 6... Bf5 {Bishop out before ...e6, so it does not get locked in.} 7. Bd2 {White develops. Now if the c3 knight moves, the d2 bishop attacks your queen.} 7... e6 {With the bishop out, ...e6 opens the f8 bishop and makes f7 and d5 safer.} 8. Qe2 {White gets ready to castle queenside and lines up the queen on the e-file.} 8... Bb4 {Develop with pressure on the c3 knight. If it moves, your bishop can take on d2.} 9. O-O-O {White castles queenside to bring the king to safety and the rook to d1.} 9... Nbd7 {Develop the last knight. It supports the queen and the c5 and e5 squares.} 10. a3 {White asks your bishop to decide: take on c3 or step back.} 10... Bxc3 {Trade instead of retreating. It removes a White attacker and saves time.} 11. Bxc3 {White recaptures with the bishop, which now attacks your queen.} 11... Qc7 {Step back to c7, the square ...c6 made for it. Black castles kingside next.}"
    },
    {
      "name": "3.Nc3 Qa5 4.d4 Nf6 5.Bd2",
      "idea": "White sets up a trick: Nd5 would uncover an attack on your queen. Play ...c6 at once to cover d5, then use the same setup as always.",
      "moves": "1. e4 {White grabs the center and opens lines for the queen and the f1 bishop.} 1... d5 {Hit e4 straight away and fight for the center.} 2. exd5 {White takes the pawn, which is what most players do.} 2... Qxd5 {Win the pawn back at once. Material is level.} 3. Nc3 {White develops and attacks your queen, gaining a move.} 3... Qa5 {A safe square, away from White's pieces, watching the c3 knight.} 4. d4 {White takes the center and opens the c1 bishop.} 4... Nf6 {Develop the knight and cover the d5 square.} 5. Bd2 {Threat: Nd5. The knight jumps away and the d2 bishop attacks your queen.} 5... c6 {Now Nd5 can be taken by the c6 pawn, so the trick is gone.} 6. Bc4 {White aims the bishop at f7, the weak spot next to your king.} 6... Bf5 {Bishop out before ...e6, so it does not get locked in.} 7. Qe2 {White gets ready to castle queenside and lines up on the e-file.} 7... e6 {Open the f8 bishop and make your kingside safer.} 8. Nf3 {White develops the last knight toward the kingside.} 8... Bb4 {Develop with pressure on the c3 knight. If it moves, your bishop can take on d2.} 9. a3 {White asks your bishop to decide: take on c3 or step back.} 9... Bxc3 {Trade instead of retreating. It removes a White attacker and saves time.} 10. Bxc3 {White recaptures with the bishop, which now attacks your queen.} 10... Qc7 {Same setup again. Castle and play ...Nbd7.}"
    },
    {
      "name": "3.Nf3 (no Nc3)",
      "idea": "If White does not chase your queen, leave it on d5 and develop fast. Pin the f3 knight, castle queenside so your rook hits d4, and strike with ...e5.",
      "moves": "1. e4 {White grabs the center and opens lines for the queen and the f1 bishop.} 1... d5 {Hit e4 straight away and fight for the center.} 2. exd5 {White takes the pawn, which is what most players do.} 2... Qxd5 {Win the pawn back at once. Material is level.} 3. Nf3 {White develops instead of chasing your queen with Nc3.} 3... Bg4 {Pin the knight: if it moves, your bishop attacks White's queen on d1.} 4. Be2 {White breaks the pin by putting the bishop in between.} 4... Nc6 {Fast development. The knight also eyes d4 and e5.} 5. d4 {White takes the center, but the d4 pawn becomes a target.} 5... O-O-O {Castle queenside: your rook lands on d8 and hits d4 right away.} 6. c3 {White props up d4 with another pawn.} 6... e5 {Strike the center. Your pieces are ready for an open fight.} 7. h3 {White asks your bishop to decide: trade or step back.} 7... Bh5 {Keep the bishop on the same diagonal, still pressing on the f3 knight.} 8. O-O {White castles to get the king safe.} 8... e4 {Kick the f3 knight away so it stops defending d4.} 9. Nfd2 {The knight steps back to d2, its only good square.} 9... Bxe2 {Trade bishops. White's queen must take back and loses a little time.} 10. Qxe2 {White recaptures with the queen, which now stands on the e-file.} 10... Nf6 {Develop the last minor piece. Black is active and the game is balanced.}"
    },
    {
      "name": "3.d4 (queen stays)",
      "idea": "White builds the center and ignores your queen. Develop calmly: bishop to f5 first, then ...e6, ...c6, and bring the queen home when it gets chased.",
      "moves": "1. e4 {White grabs the center and opens lines for the queen and the f1 bishop.} 1... d5 {Hit e4 straight away and fight for the center.} 2. exd5 {White takes the pawn, which is what most players do.} 2... Qxd5 {Win the pawn back at once. Material is level.} 3. d4 {White ignores your queen and builds the center first.} 3... Nf6 {Develop. Your queen is fine on d5 as long as no knight can hit it.} 4. Nf3 {White develops and gets ready to castle.} 4... Bf5 {Same plan: bishop out, then ...e6 and ...c6.} 5. Be2 {White develops and gets ready to castle.} 5... e6 {With the bishop out, ...e6 opens the f8 bishop.} 6. O-O {White castles to get the king safe.} 6... c6 {Cover d5 and b5 and give your queen a safe retreat.} 7. c4 {White chases your queen with a pawn and grabs space.} 7... Qd8 {Back home, safe. No White piece can bother it there.} 8. Nc3 {White develops the last knight and controls d5.} 8... Be7 {Develop and get ready to castle.} 9. Be3 {White develops the last minor piece and protects d4.} 9... O-O {Castle. Your position is solid and safe, with no weak points.}"
    },
    {
      "name": "2.Nc3 and 2.e5 sidelines",
      "idea": "If White pushes past with 2.e5, it becomes like a Caro-Kann: bishop out to f5, then ...e6 and ...c5 to attack the d4 pawn.",
      "moves": "1. e4 {White grabs the center and opens lines for the queen and the f1 bishop.} 1... d5 {Hit e4 straight away and fight for the center.} 2. e5 {White pushes past instead of trading. It becomes like a Caro-Kann Advance.} 2... Bf5 {Get the bishop out before ...e6 locks it in.} 3. d4 {White supports the e5 pawn with a second center pawn.} 3... e6 {Support d5 and open the way for the f8 bishop.} 4. c3 {White props up d4 so its center chain is solid.} 4... c5 {Hit d4, like a French but with the bishop outside.} 5. Nf3 {White develops and defends d4 again.} 5... Nc6 {Develop with a second attack on d4.} 6. Be2 {White develops and gets ready to castle.} 6... Qb6 {A third attacker on d4. The queen also eyes the b2 pawn.} 7. O-O {White castles to get the king safe.} 7... cxd4 {Trade to open the c-file for your rook and queen.} 8. cxd4 {White recaptures and keeps a pawn on d4.} 8... Nge7 {Pressure on d4. Next ...Nf5 attacks it a fourth time.}"
    },
    {
      "name": "6.Bc4 and the Nd5 trick",
      "idea": "Watch out for Nd5: the knight jumps and uncovers an attack on your queen from d2. Do not take the knight; move the queen back to d8 and you are fine.",
      "moves": "1. e4 {White grabs the center and opens lines for the queen and the f1 bishop.} 1... d5 {Hit e4 straight away and fight for the center.} 2. exd5 {White takes the pawn, which is what most players do.} 2... Qxd5 {Win the pawn back at once. Material is level.} 3. Nc3 {White develops and attacks your queen, gaining a move.} 3... Qa5 {A safe square, away from White's pieces, watching the c3 knight.} 4. d4 {White takes the center and opens the c1 bishop.} 4... Nf6 {Develop the knight and cover the d5 square.} 5. Nf3 {White develops and gets ready to castle.} 5... Bf5 {Bishop out before ...e6, so it does not get locked in.} 6. Bc4 {White aims the bishop at f7, the weak spot next to your king.} 6... c6 {Give your queen a way back via c7 and cover d5. Always know where your queen can go.} 7. Bd2 {White develops and sets up the Nd5 trick against your queen.} 7... e6 {Open the f8 bishop and guard d5 once more.} 8. Nd5 {A known trick: the queen is attacked and the knight wants Nxf6+ or Nc7+.} 8... Qd8 {Step back. Do not take the knight: cxd5 Bxa5 loses your queen.} 9. Nxf6+ {White trades the knight for yours with check.} 9... Qxf6 {Back on f6, all safe. Black is fine.}"
    }
  ]
};
