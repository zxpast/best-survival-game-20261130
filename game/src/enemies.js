// Gloomwolves: they rise at night, fear firelight, chew fences, hunt Wren.
import { WORLD_W, WORLD_H, FIRE_LIGHT_RADIUS, TORCH_LIGHT_RADIUS, makeSeededRandom, clampNumber } from './sim.js';

export function makeNightPack(day) {
  const rng = makeSeededRandom(1000 + day * 77);
  const count = 2 + day;
  const wolves = [];
  for (let i = 0; i < count; i++) {
    const edge = i % 4;
    const x = edge === 0 ? 40 : edge === 1 ? WORLD_W - 40 : 80 + rng() * (WORLD_W - 160);
    const y = edge === 2 ? 40 : edge === 3 ? WORLD_H - 40 : 80 + rng() * (WORLD_H - 160);
    wolves.push({
      x, y, hp: 3, maxHp: 3, speed: 92 + day * 4 + rng() * 14,
      cooldown: 0, flash: 0, growled: false, phase: rng() * 6.28,
    });
  }
  return wolves;
}

export function updateNightPack(wolves, dt, player, bench) {
  let kills = 0;
  for (const w of wolves) {
    if (w.hp <= 0) continue;
    if (w.flash > 0) w.flash -= dt;
    if (w.cooldown > 0) w.cooldown -= dt;
    const dPlayer = Math.hypot(player.x - w.x, player.y - w.y);
    // Firelight repels: a wolf inside a fire's glow backs off and circles.
    let repelX = 0, repelY = 0;
    for (const f of bench.fires) {
      const d = Math.hypot(f.x - w.x, f.y - w.y);
      if (d < FIRE_LIGHT_RADIUS + 30) {
        const s = (FIRE_LIGHT_RADIUS + 30 - d) / (FIRE_LIGHT_RADIUS + 30);
        repelX += ((w.x - f.x) / (d || 1)) * s;
        repelY += ((w.y - f.y) / (d || 1)) * s;
      }
    }
    for (const t of bench.torches) {
      const d = Math.hypot(t.x - w.x, t.y - w.y);
      if (d < TORCH_LIGHT_RADIUS + 20) {
        const s = (TORCH_LIGHT_RADIUS + 20 - d) / (TORCH_LIGHT_RADIUS + 20);
        repelX += ((w.x - t.x) / (d || 1)) * s * 0.7;
        repelY += ((w.y - t.y) / (d || 1)) * s * 0.7;
      }
    }
    // A fence in the way gets chewed before the wolf walks on.
    let blocked = false;
    for (const fn of bench.fences) {
      if (fn.hp <= 0) continue;
      const d = Math.hypot(fn.x - w.x, fn.y - w.y);
      if (d < 46 && dPlayer > 60) {
        blocked = true;
        if (w.cooldown <= 0) { fn.hp -= 8; w.cooldown = 0.9; }
        break;
      }
    }
    let mx = (player.x - w.x) / (dPlayer || 1);
    let my = (player.y - w.y) / (dPlayer || 1);
    const repelLen = Math.hypot(repelX, repelY);
    if (repelLen > 0.25) {
      mx = (mx * 0.25 + (repelX / repelLen) * 0.9);
      my = (my * 0.25 + (repelY / repelLen) * 0.9);
      const m = Math.hypot(mx, my) || 1;
      mx /= m; my /= m;
    }
    if (!blocked) {
      w.x += mx * w.speed * dt;
      w.y += my * w.speed * dt;
    }
    w.x = clampNumber(w.x, 24, WORLD_W - 24);
    w.y = clampNumber(w.y, 24, WORLD_H - 24);
    if (dPlayer < 30 && w.cooldown <= 0) {
      w.cooldown = 0.9;
      w.didHit = true;
    } else {
      w.didHit = false;
    }
  }
  return kills;
}

export function hurtWolf(wolves, x, y, range, dmg) {
  let hit = null;
  for (const w of wolves) {
    if (w.hp <= 0) continue;
    const d = Math.hypot(w.x - x, w.y - y);
    if (d < range && (!hit || d < hit.d)) hit = { wolf: w, d };
  }
  if (!hit) return null;
  hit.wolf.hp -= dmg;
  hit.wolf.flash = 0.25;
  const d = Math.hypot(hit.wolf.x - x, hit.wolf.y - y) || 1;
  hit.wolf.x += ((hit.wolf.x - x) / d) * 26;
  hit.wolf.y += ((hit.wolf.y - y) / d) * 26;
  return hit.wolf;
}
