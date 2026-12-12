// Sounds: move, capture, check, right and wrong answers. Sound sets from lichess (AGPLv3+ / CC BY-NC-SA, see profile).
import { profile } from './profile.js';

export const SOUND_SETS = [
  ['standard', 'Standard'], ['piano', 'Piano'], ['nes', 'Retro'], ['sfx', 'Arcade'], ['futuristic', 'Futuristic'], ['lisp', 'Lisp'], ['off', 'Off'],
];
const FILE = { move: 'Move', capture: 'Capture', check: 'Check', error: 'Error', correct: 'Confirmation', victory: 'Victory', notify: 'GenericNotify' };
const cache = {};

export function play(kind, set) {
  const p = profile();
  set = set || p.sound || 'standard';
  if (set === 'off' || !FILE[kind]) return;
  const url = `${import.meta.env.BASE_URL}sounds/${set}/${FILE[kind]}.mp3`;
  let a = cache[url];
  if (!a) { a = cache[url] = new Audio(url); a.preload = 'auto'; }
  const n = a.paused ? a : a.cloneNode();
  n.volume = Math.max(0, Math.min(1, p.volume ?? 0.7));
  n.play().catch(() => {});
}

// Pick the right sound for a position change: check, capture or a normal move.
const count = fen => (fen.split(' ')[0].match(/[a-z]/gi) || []).length;
export function moveSound(prevFen, fen, inCheck) {
  if (inCheck) return play('check');
  play(prevFen && count(fen) < count(prevFen) ? 'capture' : 'move');
}
