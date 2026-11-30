// Deterministic screenshot scenes: ?shot=start|day|night|end&seed=1.
import { makeWorld } from './world.js';
import { makeForager } from './player.js';
import { makeNightPack } from './enemies.js';
import { makeCraftBench } from './craft.js';

export function applyShotScene(game, s) {
  const seed = 1;
  game.world = makeWorld(seed);
  game.bench = makeCraftBench();
  game.particles = [];
  game.wolves = [];
  game.frozen = true;
  game.animTime = 3.7;
  game.shake = 0;
  if (s === 'start') {
    game.phase = 'title';
    game.day = 1; game.timeOfDay = 0.1; game.weather = 'clear';
    game.player = makeForager(game.world.clearing.x, game.world.clearing.y + 40);
    game.blink = true;
  } else if (s === 'day') {
    game.phase = 'play';
    game.day = 2; game.timeOfDay = 0.22; game.weather = 'clear';
    const p = makeForager(game.world.clearing.x - 30, game.world.clearing.y + 60);
    p.wood = 6; p.stone = 4; p.berries = 3; p.shards = 2; p.hunger = 82; p.hasAxe = true;
    p.swing = 0.2;
    game.player = p;
    game.bench.fires.push({ x: p.x + 130, y: p.y - 40, lit: true, hp: 999 });
    game.bench.torches.push({ x: p.x + 70, y: p.y + 90, lit: true, hp: 999 });
    game.bench.fences.push({ x: p.x + 190, y: p.y + 30, hp: 30, maxHp: 30 });
    game.bench.selected = 'fire';
    game.banner = 1; game.bannerText = 'Day 2 — gather by day, build before dark';
    game.stats = { days: 1, shards: 2, gathered: 14, fires: 1, kills: 0 };
  } else if (s === 'night') {
    game.phase = 'play';
    game.day = 3; game.timeOfDay = 0.72; game.weather = 'clear';
    const p = makeForager(game.world.clearing.x, game.world.clearing.y);
    p.wood = 2; p.stone = 1; p.berries = 1; p.shards = 5; p.hp = 86; p.hunger = 54; p.hasAxe = true;
    game.player = p;
    game.bench.fires.push({ x: p.x - 90, y: p.y + 30, lit: true, hp: 999 });
    game.bench.fires.push({ x: p.x + 150, y: p.y - 60, lit: true, hp: 999 });
    game.bench.torches.push({ x: p.x + 40, y: p.y + 110, lit: true, hp: 999 });
    game.bench.fences.push({ x: p.x + 120, y: p.y + 90, hp: 22, maxHp: 30 });
    game.bench.selected = 'axe';
    game.wolves = makeNightPack(3);
    game.wolves[0].x = p.x + 260; game.wolves[0].y = p.y - 90;
    game.wolves[1].x = p.x - 280; game.wolves[1].y = p.y + 120;
    game.wolves[2].x = p.x + 200; game.wolves[2].y = p.y + 200;
    game.wolves[3].x = p.x - 180; game.wolves[3].y = p.y - 220;
    game.wolves[4].x = p.x + 330; game.wolves[4].y = p.y + 40;
    game.banner = 1; game.bannerText = 'Night 3 — the gloomwolves are here. Stay in the light!';
    game.stats = { days: 2, shards: 5, gathered: 31, fires: 2, kills: 3 };
  } else {
    game.phase = 'over';
    game.day = 4; game.timeOfDay = 0.62; game.weather = 'clear';
    game.player = makeForager(game.world.clearing.x, game.world.clearing.y);
    game.player.hp = 0; game.player.hunger = 0;
    game.bench.fires.push({ x: game.player.x - 90, y: game.player.y + 30, lit: true, hp: 999 });
    game.wolves = makeNightPack(4);
    game.wolves[0].x = game.player.x + 120; game.wolves[0].y = game.player.y - 60;
    game.stats = { days: 4, shards: 9, gathered: 31, fires: 3, kills: 5 };
  }
  game.cam = cameraFor(game);
  return game;
}

export function cameraFor(game) {
  const p = game.player;
  return {
    x: Math.max(0, Math.min(2200 - 1280, p.x - 640)),
    y: Math.max(0, Math.min(1500 - 720, p.y - 360)),
  };
}
