// Emberfall Vale: the loop, day-night rhythm, gathering, building, wolves.
import { DAY_LENGTH_SEC, WIN_DAY, GATHER_RANGE, ATTACK_RANGE, makeSeededRandom, clampNumber } from './sim.js';
import { makeWorld, nearestGatherable, pointBlockedByPond } from './world.js';
import { makeForager, moveForager, eatBerry, hurtForager, drainHunger } from './player.js';
import { makeNightPack, updateNightPack, hurtWolf } from './enemies.js';
import { makeCraftBench, recipeById, canAffordRecipe, placeStructure } from './craft.js';
import { makeRenderer } from './render.js';
import { makeSoundBank } from './audio.js';
import { makeInput } from './input.js';
import { cameraFor } from './shots.js';

export function makeEmberfallGame(canvas) {
  const renderer = makeRenderer(canvas);
  const audio = makeSoundBank();
  const input = makeInput(canvas);
  const game = {
    phase: 'title', day: 1, timeOfDay: 0.08, weather: 'clear',
    world: makeWorld(20261130), player: null, wolves: [],
    bench: makeCraftBench(), particles: [], shake: 0,
    animTime: 0, banner: 0, bannerText: '', blink: false,
    frozen: false, stats: { days: 0, shards: 0, gathered: 0, fires: 0, kills: 0 },
    cam: { x: 0, y: 0 },
  };
  game.player = makeForager(game.world.clearing.x, game.world.clearing.y + 40);
  game.cam = cameraFor(game);

  function resetGame() {
    game.phase = 'play';
    game.day = 1; game.timeOfDay = 0.08; game.weather = 'clear';
    game.world = makeWorld(20261130);
    game.player = makeForager(game.world.clearing.x, game.world.clearing.y + 40);
    game.wolves = []; game.bench = makeCraftBench(); game.particles = [];
    game.stats = { days: 0, shards: 0, gathered: 0, fires: 0, kills: 0 };
    game.banner = 4; game.bannerText = 'Day 1 — gather by day, build before dark';
    game.cam = cameraFor(game);
  }

  function addTextParticle(x, y, text, color) {
    game.particles.push({ kind: 'text', x, y, text, color: color || '#ffffff', life: 1.2, vy: -34 });
  }
  function addSparks(x, y, n) {
    for (let i = 0; i < n; i++) {
      game.particles.push({ kind: 'spark', x: x + (Math.random() - 0.5) * 20, y: y + (Math.random() - 0.5) * 20, life: 0.4 + Math.random() * 0.3, vx: (Math.random() - 0.5) * 90, vy: (Math.random() - 0.5) * 90 });
    }
  }

  function tryGatherOrAttack(wx, wy) {
    const p = game.player;
    // 1) Attack a wolf in range.
    const wolf = hurtWolf(game.wolves, wx, wy, ATTACK_RANGE + 20, p.hasAxe ? 2 : 1);
    if (wolf) {
      p.swing = 0.28;
      audio.chop();
      addSparks(wolf.x, wolf.y, 8);
      if (wolf.hp <= 0) {
        game.stats.kills += 1;
        game.stats.shards += 1;
        p.shards += 1;
        addTextParticle(wolf.x, wolf.y - 20, '+1 🔥 shard', '#ff9a2a');
        audio.pickup();
      }
      return;
    }
    // 2) Gather the nearest tree / rock / bush.
    const target = nearestGatherable(game.world, p.x, p.y, GATHER_RANGE);
    if (target && Math.hypot(target.item.x - wx, target.item.y - wy) < 70) {
      p.swing = 0.28;
      p.swingTarget = target;
      audio.chop();
      target.item.hp -= p.hasAxe ? 2 : 1;
      addSparks(target.item.x, target.item.y - 10, 5);
      if (target.item.hp <= 0) {
        if (target.kind === 'tree') { p.wood += 2; game.stats.gathered += 2; addTextParticle(target.item.x, target.item.y - 30, '+2 🪵 wood', '#c9e39a'); }
        if (target.kind === 'rock') { p.stone += 2; game.stats.gathered += 2; addTextParticle(target.item.x, target.item.y - 30, '+2 🪨 stone', '#dfe3e6'); }
        if (target.kind === 'bush') { p.berries += 2; game.stats.gathered += 2; addTextParticle(target.item.x, target.item.y - 30, '+2 🫐 berries', '#ff8a9a'); }
        audio.pickup();
      }
      return;
    }
    // 3) Place the selected structure (fire / torch / fence) near Wren.
    const sel = game.bench.selected;
    if (sel !== 'axe' && Math.hypot(wx - p.x, wy - p.y) < 230 && !pointBlockedByPond(game.world, wx, wy)) {
      const built = placeStructure(game.bench, p, sel, wx, wy);
      if (built) {
        audio.craft();
        addSparks(wx, wy, 10);
        if (built.built === 'fire') { game.stats.fires += 1; addTextParticle(wx, wy - 24, 'Campfire lit!', '#ffd94a'); }
        if (built.built === 'fence') addTextParticle(wx, wy - 24, 'Thorn fence raised', '#c9e39a');
      }
    }
  }

  function update(dt) {
    game.animTime += dt;
    if (game.blinkTimer === undefined) game.blinkTimer = 0;
    game.blinkTimer += dt;
    if (game.blinkTimer > 0.5) { game.blink = !game.blink; game.blinkTimer = 0; }
    if (game.phase !== 'play') return;
    const wasNight = game.timeOfDay >= 0.5;
    game.timeOfDay += dt / DAY_LENGTH_SEC;
    if (game.timeOfDay >= 1) {
      game.timeOfDay -= 1;
      game.day += 1;
      if (game.day > WIN_DAY) {
        game.phase = 'win';
        game.stats.days = WIN_DAY;
        return;
      }
      game.wolves = [];
      const rng = makeSeededRandom(game.day * 31 + 7);
      game.weather = rng() < 0.25 ? 'rain' : 'clear';
      game.banner = 4;
      game.bannerText = `Day ${game.day} — gather by day, build before dark`;
      audio.dawn();
    } else if (!wasNight && game.timeOfDay >= 0.5) {
      game.wolves = makeNightPack(game.day);
      game.banner = 4;
      game.bannerText = `Night ${game.day} — the gloomwolves are here. Stay in the light!`;
      audio.dusk();
      audio.growl();
    }
    const night = game.timeOfDay >= 0.5;
    const mv = input.moveVector();
    moveForager(game.player, mv.dx, mv.dy, dt, (x, y) => pointBlockedByPond(game.world, x, y));
    drainHunger(game.player, dt, night);
    if (game.player.hp <= 0) {
      game.phase = 'over';
      game.stats.days = game.day;
      game.stats.shards = game.player.shards;
      return;
    }
    updateNightPack(game.wolves, dt, game.player, game.bench);
    for (const w of game.wolves) {
      if (w.didHit) {
        const died = hurtForager(game.player, 12);
        game.shake = 1;
        audio.hurt();
        addTextParticle(game.player.x, game.player.y - 30, '-12 ❤', '#ff6a5e');
        if (died) { game.phase = 'over'; game.stats.days = game.day; game.stats.shards = game.player.shards; return; }
      }
    }
    if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 2.2);
    if (game.banner > 0) game.banner -= dt;
    // Particles: fire embers rise, leaves drift, text floats.
    for (const f of game.bench.fires) {
      if (Math.random() < dt * 14) {
        game.particles.push({ kind: 'ember', x: f.x + (Math.random() - 0.5) * 16, y: f.y - 8, life: 0.9, vy: -46 - Math.random() * 30, vx: (Math.random() - 0.5) * 12 });
      }
    }
    if (Math.random() < dt * 2) {
      game.particles.push({ kind: 'leaf', x: game.cam.x + Math.random() * 1280, y: game.cam.y - 10, life: 6, vy: 26, vx: 12 });
    }
    for (let i = game.particles.length - 1; i >= 0; i--) {
      const pt = game.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) { game.particles.splice(i, 1); continue; }
      if (pt.vx) pt.x += pt.vx * dt;
      if (pt.vy) pt.y += pt.vy * dt;
    }
    // Mothdeer wander.
    for (const c of game.world.critters) {
      c.t += dt;
      if (c.t > 3) { c.dir = Math.random() * 6.28; c.t = 0; }
      c.x += Math.cos(c.dir) * 14 * dt;
      c.y += Math.sin(c.dir) * 14 * dt;
    }
    game.cam = cameraFor(game);
  }

  function handleInput() {
    if (input.consumePressed('Enter')) {
      if (game.phase === 'title') { audio.ensure(); resetGame(); }
    }
    const click = input.consumeClick();
    if (click) {
      audio.ensure();
      if (game.phase === 'title') { resetGame(); return; }
      if (game.phase === 'play') {
        const wx = click.x + game.cam.x, wy = click.y + game.cam.y;
        tryGatherOrAttack(wx, wy);
      }
    }
    if (input.consumePressed('Space') && game.phase === 'play') {
      tryGatherOrAttack(game.player.x + game.player.face * 40, game.player.y);
    }
    if (input.consumePressed('KeyQ') && game.phase === 'play') {
      if (eatBerry(game.player)) { audio.eat(); addTextParticle(game.player.x, game.player.y - 30, '+26 🍖', '#ffb02e'); }
    }
    if (input.consumePressed('KeyM')) audio.toggleMute();
    if (input.consumePressed('KeyP') && (game.phase === 'play' || game.phase === 'pause')) {
      game.phase = game.phase === 'play' ? 'pause' : 'play';
    }
    if (input.consumePressed('KeyR') && (game.phase === 'over' || game.phase === 'win')) resetGame();
    for (const r of ['Digit1', 'Digit2', 'Digit3', 'Digit4']) {
      if (input.consumePressed(r)) {
        const id = ['fire', 'torch', 'axe', 'fence'][Number(r.slice(-1)) - 1];
        if (id === 'axe') {
          const recipe = recipeById('axe');
          if (!game.player.hasAxe && canAffordRecipe(game.player, recipe)) {
            placeStructure(game.bench, game.player, 'axe', 0, 0);
            audio.craft();
            addTextParticle(game.player.x, game.player.y - 30, 'Stone Axe crafted!', '#ffd94a');
          }
        } else {
          game.bench.selected = id;
        }
      }
    }
  }

  let last = 0;
  function frame(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000 || 0.016);
    last = ts;
    if (!game.frozen) {
      handleInput();
      update(dt);
      input.endFrame();
    }
    renderer.draw(game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return game;
}
