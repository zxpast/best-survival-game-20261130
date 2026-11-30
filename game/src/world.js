// The vale itself: trees to chop, rocks to mine, berry bushes, a pond, mothdeer.
import { WORLD_W, WORLD_H, makeSeededRandom } from './sim.js';

export function makeWorld(seed) {
  const rng = makeSeededRandom(seed);
  const trees = [];
  const rocks = [];
  const bushes = [];
  const grassDots = [];
  const critters = [];
  const pond = { x: WORLD_W * 0.72, y: WORLD_H * 0.68, rx: 210, ry: 130 };
  const clearing = { x: WORLD_W / 2, y: WORLD_H / 2, r: 150 };
  function farFromPondAndClearing(x, y, pad) {
    const inPond = ((x - pond.x) / (pond.rx + pad)) ** 2 + ((y - pond.y) / (pond.ry + pad)) ** 2 < 1;
    const dx = x - clearing.x, dy = y - clearing.y;
    return !inPond && (dx * dx + dy * dy) > (clearing.r + pad) * (clearing.r + pad);
  }
  for (let i = 0; i < 46; i++) {
    const x = 60 + rng() * (WORLD_W - 120);
    const y = 60 + rng() * (WORLD_H - 120);
    if (!farFromPondAndClearing(x, y, 40)) continue;
    trees.push({ x, y, hp: 3, maxHp: 3, size: 26 + rng() * 18, sway: rng() * 6.28 });
  }
  for (let i = 0; i < 26; i++) {
    const x = 60 + rng() * (WORLD_W - 120);
    const y = 60 + rng() * (WORLD_H - 120);
    if (!farFromPondAndClearing(x, y, 30)) continue;
    rocks.push({ x, y, hp: 3, maxHp: 3, size: 18 + rng() * 14, rot: rng() * 6.28 });
  }
  for (let i = 0; i < 18; i++) {
    const x = 60 + rng() * (WORLD_W - 120);
    const y = 60 + rng() * (WORLD_H - 120);
    if (!farFromPondAndClearing(x, y, 30)) continue;
    bushes.push({ x, y, hp: 1, maxHp: 1, size: 20 + rng() * 8, berries: 2 });
  }
  for (let i = 0; i < 700; i++) {
    grassDots.push({ x: rng() * WORLD_W, y: rng() * WORLD_H, s: 2 + rng() * 4, tone: rng() });
  }
  for (let i = 0; i < 3; i++) {
    critters.push({ x: clearing.x - 260 + i * 220, y: clearing.y + 180, dir: rng() * 6.28, t: rng() * 4 });
  }
  return { seed, trees, rocks, bushes, grassDots, critters, pond, clearing };
}

export function nearestGatherable(world, x, y, range) {
  let best = null, bestD = range;
  const consider = (list, kind) => {
    for (const it of list) {
      if (it.hp <= 0) continue;
      const d = Math.hypot(it.x - x, it.y - y);
      if (d < bestD) { bestD = d; best = { kind, item: it, dist: d }; }
    }
  };
  consider(world.trees, 'tree');
  consider(world.rocks, 'rock');
  consider(world.bushes, 'bush');
  return best;
}

export function pointBlockedByPond(world, x, y) {
  const p = world.pond;
  return ((x - p.x) / p.rx) ** 2 + ((y - p.y) / p.ry) ** 2 < 1;
}
