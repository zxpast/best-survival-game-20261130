// Wren the forager: health, hunger, inventory, swing, and eating.
import { clampNumber, WORLD_W, WORLD_H } from './sim.js';

export function makeForager(x, y) {
  return {
    x, y, hp: 100, maxHp: 100, hunger: 100, maxHunger: 100,
    wood: 0, stone: 0, berries: 0, shards: 0,
    hasAxe: false, face: 1, swing: 0, swingTarget: null, hurtFlash: 0,
    walkCycle: 0, moving: false, gathered: 0,
  };
}

export function moveForager(p, dx, dy, dt, blocked) {
  const len = Math.hypot(dx, dy);
  if (len < 0.01) { p.moving = false; return; }
  const nx = p.x + (dx / len) * 185 * dt;
  const ny = p.y + (dy / len) * 185 * dt;
  const cx = clampNumber(nx, 30, WORLD_W - 30);
  const cy = clampNumber(ny, 30, WORLD_H - 30);
  if (!blocked(cx, p.y)) p.x = cx;
  if (!blocked(p.x, cy)) p.y = cy;
  p.face = dx !== 0 ? Math.sign(dx) : p.face;
  p.moving = true;
  p.walkCycle += dt * 10;
}

export function eatBerry(p) {
  if (p.berries <= 0 || p.hunger >= p.maxHunger) return false;
  p.berries -= 1;
  p.hunger = clampNumber(p.hunger + 26, 0, p.maxHunger);
  return true;
}

export function hurtForager(p, dmg) {
  p.hp = clampNumber(p.hp - dmg, 0, p.maxHp);
  p.hurtFlash = 0.5;
  return p.hp <= 0;
}

export function drainHunger(p, dt, night) {
  p.hunger = clampNumber(p.hunger - dt * (night ? 0.62 : 0.42), 0, p.maxHunger);
  if (p.hunger <= 0) p.hp = clampNumber(p.hp - dt * 2, 0, p.maxHp);
  else if (p.hunger > 60) p.hp = clampNumber(p.hp + dt * 1.5, 0, p.maxHp);
  if (p.hurtFlash > 0) p.hurtFlash -= dt;
  if (p.swing > 0) p.swing -= dt;
}
