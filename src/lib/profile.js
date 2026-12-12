// The user's profile and settings: one place for the chess.com username, goals and board look.
import { store } from './store.js';

export const BOARDS = [
  ['Charcoal', '#b9b9b9', '#5b5b5b'], ['Classic green', '#eeeed2', '#769656'], ['Brown', '#f0d9b5', '#b58863'], ['Blue grey', '#dee3e6', '#8ca2ad'],
  ['Ice', '#e8edf9', '#b7c0d8'], ['Slate', '#c8cdd3', '#6f7a86'], ['Walnut', '#e6cfa7', '#8a5a3c'], ['Purple', '#e5dcef', '#8f76b2'],
  ['Sand', '#ede3cf', '#c2a878'], ['Teal', '#e0efe9', '#5f9e8f'], ['Grey', '#e9e9e9', '#9a9a9a'], ['Night', '#7c8594', '#3f4756'],
  ['Tournament', '#f2f0e6', '#5c8a6b'], ['Rose', '#f4e1e1', '#c07c7c'], ['Olive', '#ece7c9', '#8c8a4f'], ['Ocean', '#d7e7f0', '#4f7fa0'],
  ['Mint', '#e6f2ea', '#86b59a'], ['Dark wood', '#d8b58a', '#7a4b2a'], ['Paper', '#fbfaf6', '#cfc8b8'], ['Coral', '#f6e5d8', '#d48c6e'],
];

const DEFAULTS = {
  username: '', displayName: '', avatar: '', chessAvatar: '',
  goalRating: 2000, goalTc: 'rapid+blitz', goalDate: '',
  board: 0, customLight: '', customDark: '', coords: true, animation: true, highlight: true,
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
}
export const goalTcs = p => (p.goalTc || 'rapid+blitz').split('+');
