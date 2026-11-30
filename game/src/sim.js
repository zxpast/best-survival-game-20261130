// Shared survival numbers: recipes, day length, world size, tuning.
export const FIVE_CRAFT_RECIPES = [
  { key: '1', id: 'fire', name: 'Campfire', wood: 5, stone: 3, desc: 'Light + warmth. Wolves fear its glow.' },
  { key: '2', id: 'torch', name: 'Torch', wood: 2, stone: 0, desc: 'Small light. Wolves keep their distance.' },
  { key: '3', id: 'axe', name: 'Stone Axe', wood: 3, stone: 2, desc: 'Gather twice as fast. Hits twice as hard.' },
  { key: '4', id: 'fence', name: 'Thorn Fence', wood: 4, stone: 0, desc: 'A spiked wall. Wolves chew through it first.' },
];
export const DAY_LENGTH_SEC = 75;
export const WORLD_W = 2200;
export const WORLD_H = 1500;
export const WIN_DAY = 7;
export const PLAYER_SPEED = 185;
export const GATHER_RANGE = 64;
export const ATTACK_RANGE = 62;
export const FIRE_LIGHT_RADIUS = 200;
export const TORCH_LIGHT_RADIUS = 95;

export function makeSeededRandom(seed) {
  let a = seed >>> 0;
  return function seededRandom() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clampNumber(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function distanceBetween(ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  return Math.sqrt(dx * dx + dy * dy);
}

export function formatClock(timeOfDay) {
  const hours = (6 + timeOfDay * 24) % 24;
  const h = Math.floor(hours);
  const m = Math.floor((hours - h) * 60);
  return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
}
