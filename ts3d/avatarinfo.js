// The avatars' tables without three.js: emotes, hoodie colours, the species list and speciesId. ui.js and main.js read them before the
// 3D plaza is loaded (the landing, 2026-11-29: three.js comes only with the plaza); ts3d/avatars.js re-exports them as before.
import { REACTIONS } from './gestures.js?v=202611300040';

export const EMOTES = {
  1: { anim: 'Pray', glyph: '🙏', label: '대박기원' },
  2: { anim: 'Jump', glyph: '🎆', label: '폭죽발사' },
  3: { anim: 'Cheer', glyph: '🙌', label: '만세' },
  4: { anim: 'Dance', glyph: '💃', label: 'K-댄스', hold: 6 },
};
// Quick reactions (24 glyphs, each with its own gesture) live in ts3d/gestures.js with the gesture table; sent to others
// as a 'react' broadcast by index, so every client plays the same gesture.
export { REACTIONS };
// Hoodie colours: the player's one colour paints the hoodie (material Main), the foot ring and the name-tag dot. Sixteen, in
// picker order; the eight from before (pink, sky, amber, green, purple, orange, white, blue) are all still here, so a saved one
// stays valid. Any #rrggbb is accepted by the server; this list is what the picker offers.
export const AVATAR_COLOR_NAMES = Object.freeze({
  '#ff3d9a': '핑크', '#ffa3c7': '연분홍', '#ff4a4a': '빨강', '#ff6a3d': '주황', '#ffcf5a': '호박', '#ffe94a': '노랑',
  '#9cff57': '연두', '#39f58a': '초록', '#2dd4bf': '청록', '#3fe6ff': '하늘', '#4d7cff': '파랑', '#b84dff': '보라',
  '#c9a7ff': '라벤더', '#8b5a3c': '갈색', '#2b2f3a': '먹색', '#f4f6ff': '흰색',
});
export const AVATAR_COLORS = Object.freeze(Object.keys(AVATAR_COLOR_NAMES));
// A newcomer's random colour, and a peer's when its presence has none: bright ones only. White, brown and charcoal are
// there to choose, but on a white rabbit or at night they read as "no colour".
export const STARTER_COLORS = Object.freeze(AVATAR_COLORS.filter((c) => !['#f4f6ff', '#8b5a3c', '#2b2f3a'].includes(c)));
// thumb: the picker's tile picture (ui.js speciesPicker); the glyph stands in while it is missing or fails. hood: the hoodie's
// coverage in the same frame (tools/blender/render_animal.py --hoods): the picker multiplies the chosen colour through it.
export const SPECIES = [
  { id: 1, label: '쥐', glyph: '🐭', thumb: '/assets/avatars/mouse.png', hood: '/assets/avatars/mouse-hood.png' },
  { id: 2, label: '고양이', glyph: '🐱', thumb: '/assets/avatars/cat.png', hood: '/assets/avatars/cat-hood.png' },
  { id: 3, label: '곰', glyph: '🐻', thumb: '/assets/avatars/bear.png', hood: '/assets/avatars/bear-hood.png' },
  { id: 4, label: '토끼', glyph: '🐰', thumb: '/assets/avatars/rabbit.png', hood: '/assets/avatars/rabbit-hood.png' },
  { id: 5, label: '강아지', glyph: '🐶', thumb: '/assets/avatars/puppy.png', hood: '/assets/avatars/puppy-hood.png' },
  { id: 6, label: '판다', glyph: '🐼', thumb: '/assets/avatars/panda.png', hood: '/assets/avatars/panda-hood.png' },
  { id: 7, label: '여우', glyph: '🦊', thumb: '/assets/avatars/fox.png', hood: '/assets/avatars/fox-hood.png' },
  { id: 8, label: '펭귄', glyph: '🐧', thumb: '/assets/avatars/penguin.png', hood: '/assets/avatars/penguin-hood.png' },
  { id: 9, label: '햄스터', glyph: '🐹', thumb: '/assets/avatars/hamster.png', hood: '/assets/avatars/hamster-hood.png' },
  { id: 10, label: '호랑이', glyph: '🐯', thumb: '/assets/avatars/tiger.png', hood: '/assets/avatars/tiger-hood.png' },
];
export const SPECIES_MAX = 10;
// Any input to a species id: an integer 1..SPECIES_MAX, anything else (0, 11, 2.5, '7a', null) is the mouse.
export function speciesId(id) {
  const n = typeof id === 'number' ? id : typeof id === 'string' && /^\s*\d{1,2}\s*$/.test(id) ? Number(id) : NaN; // a number, or digits from storage or JSON
  return Number.isInteger(n) && n >= 1 && n <= SPECIES_MAX ? n : 1;
}
