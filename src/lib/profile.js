// The user's profile and settings: one place for the chess.com username, goals and board look.
import { store } from './store.js';

export const BOARDS = [
  ['Charcoal', '#b9b9b9', '#5b5b5b'], ['Classic green', '#eeeed2', '#769656'], ['Brown', '#f0d9b5', '#b58863'], ['Blue grey', '#dee3e6', '#8ca2ad'],
  ['Ice', '#e8edf9', '#b7c0d8'], ['Slate', '#c8cdd3', '#6f7a86'], ['Walnut', '#e6cfa7', '#8a5a3c'], ['Purple', '#e5dcef', '#8f76b2'],
  ['Sand', '#ede3cf', '#c2a878'], ['Teal', '#e0efe9', '#5f9e8f'], ['Grey', '#e9e9e9', '#9a9a9a'], ['Night', '#7c8594', '#3f4756'],
  ['Tournament', '#f2f0e6', '#5c8a6b'], ['Rose', '#f4e1e1', '#c07c7c'], ['Olive', '#ece7c9', '#8c8a4f'], ['Ocean', '#d7e7f0', '#4f7fa0'],
  ['Mint', '#e6f2ea', '#86b59a'], ['Dark wood', '#d8b58a', '#7a4b2a'], ['Paper', '#fbfaf6', '#cfc8b8'], ['Coral', '#f6e5d8', '#d48c6e'],
];

// Piece designs from the lichess open-source collection (credits shown on the profile page).
export const PIECES = [
  ['cburnett', 'Classic', 'Colin M.L. Burnett, GPLv2+'], ['merida', 'Merida', 'Armando H. Marroquin, GPLv2+'], ['chessnut', 'Chessnut', 'Alexis Luengas, Apache 2.0'],
  ['maestro', 'Maestro', 'sadsnake1, CC BY-NC-SA 4.0'], ['staunty', 'Staunty', 'sadsnake1, CC BY-NC-SA 4.0'], ['cardinal', 'Cardinal', 'sadsnake1, CC BY-NC-SA 4.0'],
  ['fresca', 'Fresca', 'sadsnake1, CC BY-NC-SA 4.0'], ['icpieces', 'IC Pieces', 'sadsnake1, CC BY-NC-SA 4.0'], ['california', 'California', 'Jerry S., CC BY-NC-SA 4.0'],
  ['companion', 'Companion', 'David L. Brown, freeware'], ['horsey', 'Horsey', 'cham and michael1241, CC BY-NC-SA 4.0'], ['pixel', 'Pixel', 'therealqtpi, AGPLv3+'],
];
// Highlight colour for the last move and the selected piece.
export const HIGHLIGHTS = [['Yellow', '#f5d04c'], ['Blue', '#5b9bd5'], ['Green', '#6fbf73'], ['Teal', '#3fb6a8'], ['Purple', '#a77bd6'], ['Red', '#e0605a'], ['Orange', '#f0954a'], ['Grey', '#9aa3ae']];
export const TCS = ['rapid', 'blitz', 'bullet'];

const DEFAULTS = {
  username: '', displayName: '', avatar: '', chessAvatar: '',
  goalRating: 2000, goalTc: 'rapid+blitz', goalDate: '',
  board: 0, customLight: '', customDark: '', coords: true, animation: true, highlight: true,
  pieces: 'cburnett', hl: 0, customHl: '', goals: null, sound: 'standard', volume: 0.7,
};
export const profile = () => ({ ...DEFAULTS, ...store.get('profile', {}), username: store.get('profile', {}).username ?? store.get('username', '') });
export function saveProfile(patch) {
  const p = { ...profile(), ...patch };
  store.set('profile', p);
  if ('username' in patch) store.set('username', p.username);
  applyBoard();
  window.dispatchEvent(new CustomEvent('profile', { detail: p }));
  return p;
}
export const username = () => profile().username;

export function boardColors(p = profile()) {
  if (p.board === -1 && p.customLight && p.customDark) return [p.customLight, p.customDark];
  const b = BOARDS[p.board] || BOARDS[0];
  return [b[1], b[2]];
}
export function boardImage(light, dark) {
  let rects = '';
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) if ((r + f) % 2) rects += `<rect x="${f}" y="${r}" width="1" height="1"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8" shape-rendering="crispEdges"><rect width="8" height="8" fill="${light}"/><g fill="${dark}">${rects}</g></svg>`;
  return `url('data:image/svg+xml,${encodeURIComponent(svg)}')`;
}
export function applyBoard() {
  const p = profile(); const [l, d] = boardColors(p);
  const s = document.documentElement.style;
  s.setProperty('--board-img', boardImage(l, d));
  s.setProperty('--bl', l); s.setProperty('--bd', d);
  document.documentElement.classList.toggle('no-coords', !p.coords);
  s.setProperty('--hl', hlColor(p));
  let st = document.getElementById('piece-css');
  if (!st) { st = document.createElement('style'); st.id = 'piece-css'; document.head.appendChild(st); }
  const set = PIECES.some(x => x[0] === p.pieces) ? p.pieces : 'cburnett';
  if (st.dataset.set !== set) { st.textContent = set === 'cburnett' ? '' : pieceCss(set); st.dataset.set = set; }
}
export const goalTcs = p => (p.goals ? TCS.filter(t => p.goals[t]) : (p.goalTc || 'rapid+blitz').split('+'));
export const goalFor = (p, tc) => p.goals?.[tc] || p.goalRating || 2000;
export const hlColor = (p = profile()) => (p.hl === -1 && p.customHl ? p.customHl : (HIGHLIGHTS[p.hl] || HIGHLIGHTS[0])[1]);
const ROLE = { P: 'pawn', N: 'knight', B: 'bishop', R: 'rook', Q: 'queen', K: 'king' };
export const pieceUrl = (set, c, r) => `${import.meta.env.BASE_URL}pieces/${set}/${c}${r}.svg`;
function pieceCss(set) {
  let css = '';
  for (const c of ['w', 'b']) for (const r of Object.keys(ROLE)) css += `.cg-wrap piece.${ROLE[r]}.${c === 'w' ? 'white' : 'black'}{background-image:url('${pieceUrl(set, c, r)}')}`;
  return css;
}
