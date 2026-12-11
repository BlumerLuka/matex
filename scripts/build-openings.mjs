// Lichess chess-openings (CC0) -> public/openings.json : { list: [[eco, name, pgn, epd]] }
import { readFileSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';
const list = [];
for (const f of 'abcde') {
  for (const line of readFileSync(`data-src/${f}.tsv`, 'utf8').split('\n').slice(1)) {
    if (!line.trim()) continue;
    const [eco, name, pgn] = line.split('\t');
    const c = new Chess(); c.loadPgn(pgn);
    list.push([eco, name, pgn, c.fen().split(' ').slice(0, 4).join(' ')]);
  }
}
writeFileSync('public/openings.json', JSON.stringify({ list }));
console.log(list.length, 'openings');
