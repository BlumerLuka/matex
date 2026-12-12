// Opening: French Defense. Format: see CONTENT_GUIDE.md.
export default {
  "id": "french",
  "name": "French Defense",
  "side": "black",
  "vs": "1.e4",
  "eco": "C00-C19",
  "difficulty": "Medium",
  "style": "Counterattacking",
  "explorer": [
    "French Defense"
  ],
  "why": "<p>Black builds a solid pawn chain with ...e6 and ...d5 and then attacks White's center with ...c5 and ...f6. The plans are the same in most lines, so you learn ideas instead of moves.</p>",
  "ideas": [
    "Attack the back of White's pawn chain: ...c5 against d4, later ...f6 against e5.",
    "Pile up on d4 with ...Nc6, ...Qb6 and a knight on f5 (via e7).",
    "The c8 bishop is often stuck behind your e6 pawn. Trade it, or bring it out via d7 to b5 or via ...b6 and ...Ba6.",
    "Do not take on d4 early if Bb5+ can win your queen on the d-file."
  ],
  "lines": [
    {
      "name": "Advance 3.e5 main line",
      "idea": "White grabs space with e5. Attack the pawn on d4 with everything: ...c5, ...Nc6 and ...Qb6. If White tries b4, lock the queenside with ...c4.",
      "moves": "1. e4 {White grabs the center and opens lines for the queen and the f1 bishop.} 1... e6 {Prepares ...d5. The e6 pawn will back up d5 so you can challenge e4 next move.} 2. d4 {White builds a big center with two pawns side by side.} 2... d5 {Hit e4. Now White must decide: defend it, trade it or push past.} 3. e5 {White pushes past to gain space. The pawn also takes f6 away from your knight.} 3... c5 {Hit d4 at once. It is the base of White's pawn chain and holds up e5.} 4. c3 {White props up d4 with another pawn so it can take back on d4.} 4... Nc6 {Develop with a second attack on d4.} 5. Nf3 {White develops and defends d4 again. The knight also guards e5.} 5... Qb6 {Three pieces now attack d4. The queen also eyes the b2 pawn.} 6. a3 {White wants to play b4 to gain space and push your pieces back.} 6... c4 {Lock the queenside with a pawn. It takes b3 and d3 from White and makes b4 less useful.} 7. Nbd2 {White develops and starts to pressure your c4 pawn.} 7... Na5 {The knight supports c4 and eyes b3, a weak square in White's camp.} 8. Be2 {White develops and gets ready to castle.} 8... Bd7 {Develop your problem bishop and prepare to castle queenside.} 9. O-O {White castles to get the king safe.} 9... Ne7 {f6 is taken by the e5 pawn, so this knight uses e7 and heads for c6 or f5.}"
    },
    {
      "name": "Trap: Advance 6.Bd3? (Milner-Barry)",
      "idea": "White offers the d4 pawn with Bd3. Take it only after ...Bd7, because then Bb5+ no longer wins your queen. Then keep your extra pawn and develop.",
      "moves": "1. e4 {White grabs the center and opens lines for the queen and the f1 bishop.} 1... e6 {Prepares ...d5 with a pawn behind it.} 2. d4 {White builds a big center with two pawns side by side.} 2... d5 {Hit e4 and claim your share of the center.} 3. e5 {White pushes past to gain space and keep your knight off f6.} 3... c5 {Attack d4, the pawn that holds up White's whole chain.} 4. c3 {White props up d4 with another pawn.} 4... Nc6 {Develop with a second attack on d4.} 5. Nf3 {White develops and defends d4 and e5.} 5... Qb6 {Three pieces now attack d4. The queen also eyes b2.} 6. Bd3 {White develops and offers the d4 pawn as a gift, hoping for a trap.} 6... cxd4 {Trade pawns first to open the c-file and weaken d4.} 7. cxd4 {White recaptures and leaves d4 defended only by the knight and queen.} 7... Bd7 {Careful! 7...Nxd4? 8.Nxd4 Qxd4?? 9.Bb5+ wins your queen on the d-file.} 8. O-O {White castles and invites you to take on d4.} 8... Nxd4 {Now it is safe: Bb5+ can be met by ...Bxb5.} 9. Nxd4 {White trades knights. After this, taking with the queen is safe.} 9... Qxd4 {Take back with the queen. You are a clean pawn up.} 10. Nc3 {White develops quickly and wants to use the time to chase your queen.} 10... a6 {Stop Nb5. Black is a pawn up; keep the king safe and develop.}"
    },
    {
      "name": "Classical 3.Nc3 Nf6 4.e5",
      "idea": "White kicks your knight and builds a wall with e5 and f4. Hit d4 with ...c5 and ...Nc6, trade off the d4 knight with ...Bc5, and race on the queenside.",
      "moves": "1. e4 {White grabs the center and opens lines for the queen and the f1 bishop.} 1... e6 {Prepares ...d5 with a pawn behind it.} 2. d4 {White builds a big center with two pawns side by side.} 2... d5 {Hit e4 and claim your share of the center.} 3. Nc3 {White develops the knight and defends e4.} 3... Nf6 {Develop and attack e4 a second time.} 4. e5 {White pushes and kicks your knight away.} 4... Nfd7 {Retreat. From d7 the knight supports ...c5 and can later hit e5.} 5. f4 {White defends e5 with a pawn, building a big wall in the center.} 5... c5 {Hit d4, the base of the chain, right away.} 6. Nf3 {White develops and defends d4 and e5.} 6... Nc6 {Develop with a second attack on d4.} 7. Be3 {White defends d4 again with the bishop.} 7... cxd4 {Trade to open the c-file and pull a White piece onto d4.} 8. Nxd4 {White recaptures with the knight on a strong central square.} 8... Bc5 {Attack the d4 knight and offer to trade it. It is White's best piece.} 9. Qd2 {White defends d4 again and gets ready to castle queenside.} 9... O-O {Castle. Your king is safe and the f8 rook can support ...f6 later.} 10. O-O-O {White castles on the other side to attack your king with pawns.} 10... a6 {Kings on opposite sides means a race: prepare ...b5 and ...Qc7 to attack first.}"
    },
    {
      "name": "Classical 4.Bg5",
      "idea": "White pins your f6 knight. Break the pin with ...Be7, let the bishops trade, then attack d4 with ...c5 and ...Nc6.",
      "moves": "1. e4 {White grabs the center and opens lines for the queen and the f1 bishop.} 1... e6 {Prepares ...d5 with a pawn behind it.} 2. d4 {White builds a big center with two pawns side by side.} 2... d5 {Hit e4 and claim your share of the center.} 3. Nc3 {White develops the knight and defends e4.} 3... Nf6 {Develop and attack e4 a second time.} 4. Bg5 {White pins your f6 knight: if it moves, your queen on d8 hangs.} 4... Be7 {Break the pin. Now the knight can move without losing the queen.} 5. e5 {White pushes and kicks your knight away.} 5... Nfd7 {Retreat to d7, where the knight supports ...c5 later.} 6. Bxe7 {White trades bishops to keep the position simple and calm.} 6... Qxe7 {Take back with the queen. It guards the dark squares around your king.} 7. f4 {White defends e5 with a pawn, making a strong chain.} 7... a6 {Stop Nb5, which would attack your c7 pawn.} 8. Nf3 {White develops and defends d4 and e5.} 8... c5 {Hit d4, the base of White's pawn chain.} 9. Qd2 {White develops the queen and gets ready to castle queenside.} 9... Nc6 {Develop with a second attack on d4.} 10. dxc5 {White trades on c5 so you cannot keep piling up on d4.} 10... Nxc5 {Take back with the knight on a great square. Next ...b5 and ...Bb7.}"
    },
    {
      "name": "Tarrasch 3.Nd2 c5",
      "idea": "White's knight goes to d2 to avoid a pin. Hit d4 at once with ...c5, trade pieces calmly, and you get an easy game with no weak points.",
      "moves": "1. e4 {White grabs the center and opens lines for the queen and the f1 bishop.} 1... e6 {Prepares ...d5 with a pawn behind it.} 2. d4 {White builds a big center with two pawns side by side.} 2... d5 {Hit e4 and claim your share of the center.} 3. Nd2 {White defends e4 with the knight and keeps c3 free for a pawn.} 3... c5 {Hit d4 straight away before White is fully developed.} 4. Ngf3 {White develops the knight and adds a defender to d4.} 4... cxd4 {Trade so White cannot keep a strong pawn on d4.} 5. exd5 {White takes on d5 to open lines.} 5... Qxd5 {Take back with the queen. It is safe here and protects your pawn on d4.} 6. Bc4 {White develops and attacks your queen.} 6... Qd6 {Step back to d6, still guarding d4.} 7. O-O {White castles and plans to win back the d4 pawn later.} 7... Nf6 {Develop the knight and protect your kingside before you castle.} 8. Nb3 {White attacks d4 again to win back the pawn.} 8... Nc6 {Develop and defend d4 one more time.} 9. Nbxd4 {White wins the pawn back, so material is equal again.} 9... Nxd4 {Trade knights. Fewer pieces means fewer attacking chances for White.} 10. Nxd4 {White recaptures with the knight, which now stands in the center.} 10... a6 {Stop Nb5, which would hit your queen. Simple development: Black has no weaknesses.}"
    },
    {
      "name": "Exchange 3.exd5",
      "idea": "White trades pawns for a quiet, equal game. Develop fast, trade off White's attacking bishop with ...Bf5, and take the open e-file with your rooks.",
      "moves": "1. e4 {White grabs the center and opens lines for the queen and the f1 bishop.} 1... e6 {Prepares ...d5 with a pawn behind it.} 2. d4 {White builds a big center with two pawns side by side.} 2... d5 {Hit e4 and claim your share of the center.} 3. exd5 {White trades pawns to make the game quiet and open.} 3... exd5 {Symmetrical, but your c8 bishop is now free.} 4. Nf3 {White develops the knight toward the kingside.} 4... Bd6 {Develop to the best square, pointing at White's kingside.} 5. Bd3 {White copies you and aims the bishop at your kingside.} 5... Ne7 {Knight to e7 keeps f6 free for the queen and avoids pins.} 6. O-O {White castles to get the king safe.} 6... O-O {Castle too. Your king is safe and the rooks connect.} 7. Re1 {White puts the rook on the open e-file, hitting your e7 knight.} 7... Nbc6 {Develop the last knight. It also watches d4 and e5.} 8. c3 {White supports d4 and gives the d3 bishop a retreat on c2.} 8... Bf5 {Trade off White's best attacking bishop.} 9. Bxf5 {White trades bishops to keep the position simple and calm.} 9... Nxf5 {Take back. The knight is active on f5 and eyes d4.} 10. Nbd2 {White develops the last knight and keeps the position solid.} 10... Re8 {Easy equality. Trade rooks on the e-file and the game is level.}"
    },
    {
      "name": "King's Indian Attack 2.d3",
      "idea": "White sets up slowly with d3, g3 and Bg2 and attacks your king later. Grab space and race on the queenside with ...c5, ...b5 and ...a5.",
      "moves": "1. e4 {White grabs the center and opens lines for the queen and the f1 bishop.} 1... e6 {Prepares ...d5 with a pawn behind it.} 2. d3 {White avoids the main lines and plans a slow, closed setup.} 2... d5 {Take the center. With d3 instead of d4, White gives you more space.} 3. Nd2 {White keeps e4 defended so it does not have to trade it.} 3... Nf6 {Develop the knight and attack the e4 pawn.} 4. Ngf3 {White develops and gets ready to castle.} 4... c5 {Grab more space in the center and on the queenside.} 5. g3 {White prepares Bg2: the bishop will sit on the long diagonal from h1 to a8.} 5... Nc6 {Develop and control d4 and e5.} 6. Bg2 {White puts the bishop on g2, where it guards the king and eyes the center.} 6... Be7 {Develop and get ready to castle.} 7. O-O {White castles behind the g2 bishop.} 7... O-O {Castle too. Your king is safe.} 8. Re1 {White supports e4 and gets ready to push e5.} 8... b5 {Attack on the queenside, where you have more space.} 9. e5 {White kicks your knight and starts the attack on your king.} 9... Nd7 {Retreat. From d7 the knight keeps an eye on e5 and c5.} 10. Nf1 {White reroutes the knight toward h2 or e3 to join the attack on your king.} 10... a5 {Race: your pawns roll on the queenside while White attacks the kingside.}"
    }
  ]
};
