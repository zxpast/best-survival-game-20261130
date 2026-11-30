// All drawing: sky, vale, creatures, firelight, HUD, title and end screens.
import { formatClock, clampNumber, FIVE_CRAFT_RECIPES } from './sim.js';

export function makeRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;

  function skyColors(t) {
    // t: 0 dawn, 0.25 noon, 0.5 dusk, 0.75 midnight.
    if (t < 0.5) {
      const k = t / 0.5;
      return { top: mix('#7fb2e8', '#2b4a7a', k * 0.35), bot: mix('#ffe9b0', '#ffb36b', k * 0.55), night: 0 };
    }
    const k = (t - 0.5) / 0.5;
    return { top: mix('#2b4a7a', '#0a1026', k), bot: mix('#ffb36b', '#1a2340', k), night: k };
  }
  function mix(a, b, k) {
    const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
    const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
    return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * k).toString(16).padStart(2, '0')).join('');
  }

  function drawWorld(g, cam) {
    const sky = skyColors(g.timeOfDay);
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, sky.top); grad.addColorStop(1, sky.bot);
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    // Sun / moon arc across the sky.
    const ang = Math.PI * (1 - g.timeOfDay);
    const sx = W * 0.5 + Math.cos(ang) * W * 0.42;
    const sy = H * 0.42 - Math.sin(ang) * H * 0.3;
    if (g.timeOfDay < 0.5) {
      ctx.fillStyle = '#ffd94a';
      ctx.beginPath(); ctx.arc(sx, sy, 30, 0, 6.29); ctx.fill();
      ctx.fillStyle = 'rgba(255,217,74,0.25)';
      ctx.beginPath(); ctx.arc(sx, sy, 52, 0, 6.29); ctx.fill();
    } else {
      ctx.fillStyle = '#e8ecf7';
      ctx.beginPath(); ctx.arc(sx, sy, 26, 0, 6.29); ctx.fill();
      ctx.fillStyle = sky.top;
      ctx.beginPath(); ctx.arc(sx - 10, sy - 6, 22, 0, 6.29); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      for (let i = 0; i < 40; i++) {
        const px = (i * 173) % W, py = (i * 97) % 260;
        ctx.fillRect(px, py, 2, 2);
      }
    }
    // Ground.
    ctx.save();
    ctx.translate(-cam.x, -cam.y);
    ctx.fillStyle = g.timeOfDay < 0.5 ? '#4a7a3d' : '#2c4a28';
    ctx.fillRect(cam.x - 20, cam.y - 20, W + 40, H + 40);
    for (const d of g.world.grassDots) {
      if (d.x < cam.x - 10 || d.x > cam.x + W + 10 || d.y < cam.y - 10 || d.y > cam.y + H + 10) continue;
      ctx.fillStyle = d.tone > 0.5 ? 'rgba(255,255,200,0.10)' : 'rgba(0,40,0,0.16)';
      ctx.fillRect(d.x, d.y, d.s, d.s);
    }
    // Pond.
    const p = g.world.pond;
    ctx.fillStyle = g.timeOfDay < 0.5 ? '#3f8fbf' : '#1d4a6b';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx - 12, p.ry - 9, 0, 0.4, 2.4); ctx.stroke();
    // Berry bushes, rocks, trees (sorted by y for depth).
    const drawables = [];
    for (const b of g.world.bushes) if (b.hp > 0) drawables.push({ y: b.y, f: () => drawBush(b) });
    for (const r of g.world.rocks) if (r.hp > 0) drawables.push({ y: r.y, f: () => drawRock(r) });
    for (const t of g.world.trees) if (t.hp > 0) drawables.push({ y: t.y, f: () => drawTree(t, g.animTime) });
    for (const c of g.world.critters) drawables.push({ y: c.y, f: () => drawMothdeer(c, g.animTime) });
    for (const f of g.bench.fences) if (f.hp > 0) drawables.push({ y: f.y, f: () => drawFence(f) });
    for (const f of g.bench.fires) drawables.push({ y: f.y, f: () => drawCampfire(f, g.animTime) });
    for (const t of g.bench.torches) drawables.push({ y: t.y, f: () => drawTorch(t, g.animTime) });
    for (const w of g.wolves) if (w.hp > 0) drawables.push({ y: w.y, f: () => drawWolf(w, g.animTime) });
    drawables.push({ y: g.player.y, f: () => drawPlayer(g.player, g.animTime) });
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.f();
    drawParticles(g);
    ctx.restore();
    // Night darkness + firelight glow.
    if (sky.night > 0) {
      ctx.fillStyle = `rgba(4,8,24,${0.55 * sky.night})`;
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      for (const f of g.bench.fires) glowAt(f.x - cam.x, f.y - cam.y, 210, 0.55);
      for (const t of g.bench.torches) glowAt(t.x - cam.x, t.y - cam.y, 105, 0.4);
      glowAt(g.player.x - cam.x, g.player.y - cam.y, 120, 0.22);
      ctx.globalCompositeOperation = 'source-over';
    }
    if (g.weather === 'rain') drawRain(g);
  }
  function glowAt(x, y, r, a) {
    const grad = ctx.createRadialGradient(x, y, 8, x, y, r);
    grad.addColorStop(0, `rgba(255,170,60,${a})`);
    grad.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
  }
  function drawTree(t, anim) {
    const sway = Math.sin(anim * 0.8 + t.sway) * 2;
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(t.x - 4, t.y - 6, 8, 16);
    ctx.fillStyle = '#2f6b2a';
    ctx.beginPath();
    ctx.moveTo(t.x - t.size * 0.7 + sway, t.y - 4);
    ctx.lineTo(t.x + sway, t.y - t.size * 1.6);
    ctx.lineTo(t.x + t.size * 0.7 + sway, t.y - 4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3a8a34';
    ctx.beginPath();
    ctx.moveTo(t.x - t.size * 0.5 + sway, t.y - t.size * 0.7);
    ctx.lineTo(t.x + sway, t.y - t.size * 1.9);
    ctx.lineTo(t.x + t.size * 0.5 + sway, t.y - t.size * 0.7);
    ctx.closePath(); ctx.fill();
    if (t.hp < t.maxHp) drawHpBar(t.x, t.y - t.size * 2 - 8, t.hp / t.maxHp);
  }
  function drawRock(r) {
    ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.rot);
    ctx.fillStyle = '#8d9299';
    ctx.beginPath();
    ctx.moveTo(-r.size, 4); ctx.lineTo(-r.size * 0.6, -r.size * 0.7);
    ctx.lineTo(r.size * 0.5, -r.size * 0.8); ctx.lineTo(r.size, 2);
    ctx.lineTo(r.size * 0.4, r.size * 0.5); ctx.lineTo(-r.size * 0.5, r.size * 0.5);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a9adb3';
    ctx.beginPath();
    ctx.moveTo(-r.size * 0.6, -r.size * 0.7); ctx.lineTo(r.size * 0.5, -r.size * 0.8);
    ctx.lineTo(r.size * 0.2, -r.size * 0.2); ctx.lineTo(-r.size * 0.3, -r.size * 0.1);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    if (r.hp < r.maxHp) drawHpBar(r.x, r.y - r.size - 10, r.hp / r.maxHp);
  }
  function drawBush(b) {
    ctx.fillStyle = '#2e7d32';
    ctx.beginPath(); ctx.arc(b.x, b.y, b.size, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#43a047';
    ctx.beginPath(); ctx.arc(b.x - 6, b.y - 5, b.size * 0.55, 0, 6.29); ctx.fill();
    if (b.berries > 0) {
      ctx.fillStyle = '#e53935';
      ctx.beginPath(); ctx.arc(b.x - 8, b.y - 2, 4, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.arc(b.x + 7, b.y + 3, 4, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.arc(b.x + 2, b.y - 9, 4, 0, 6.29); ctx.fill();
    }
  }
  function drawMothdeer(c, anim) {
    const bob = Math.sin(anim * 2 + c.t) * 2;
    ctx.fillStyle = '#c9a06a';
    ctx.beginPath(); ctx.ellipse(c.x, c.y + bob, 16, 10, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(c.x + 14, c.y - 8 + bob, 7, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#8d6e3f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(c.x + 12, c.y - 14 + bob); ctx.lineTo(c.x + 8, c.y - 22 + bob); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(c.x + 16, c.y - 14 + bob); ctx.lineTo(c.x + 20, c.y - 22 + bob); ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(c.x + 16, c.y - 10 + bob, 2.5, 0, 6.29); ctx.fill();
  }
  function drawFence(f) {
    ctx.fillStyle = '#7a5230';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(f.x + i * 16 - 6, f.y + 10);
      ctx.lineTo(f.x + i * 16, f.y - 16);
      ctx.lineTo(f.x + i * 16 + 6, f.y + 10);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillRect(f.x - 26, f.y - 2, 52, 5);
    if (f.hp < f.maxHp) drawHpBar(f.x, f.y - 26, f.hp / f.maxHp);
  }
  function drawCampfire(f, anim) {
    ctx.fillStyle = '#8d9299';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.28;
      ctx.beginPath(); ctx.arc(f.x + Math.cos(a) * 20, f.y + Math.sin(a) * 8, 5, 0, 6.29); ctx.fill();
    }
    ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(f.x - 12, f.y + 4); ctx.lineTo(f.x + 12, f.y - 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(f.x + 12, f.y + 4); ctx.lineTo(f.x - 12, f.y - 2); ctx.stroke();
    const fl = 1 + Math.sin(anim * 9 + f.x) * 0.18;
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.moveTo(f.x - 12, f.y);
    ctx.quadraticCurveTo(f.x - 6, f.y - 34 * fl, f.x, f.y - 40 * fl);
    ctx.quadraticCurveTo(f.x + 6, f.y - 34 * fl, f.x + 12, f.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.moveTo(f.x - 6, f.y);
    ctx.quadraticCurveTo(f.x - 3, f.y - 20 * fl, f.x, f.y - 24 * fl);
    ctx.quadraticCurveTo(f.x + 3, f.y - 20 * fl, f.x + 6, f.y);
    ctx.closePath(); ctx.fill();
  }
  function drawTorch(t, anim) {
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(t.x - 3, t.y - 18, 6, 26);
    const fl = 1 + Math.sin(anim * 11 + t.y) * 0.2;
    ctx.fillStyle = '#ff9a2a';
    ctx.beginPath(); ctx.arc(t.x, t.y - 22, 8 * fl, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath(); ctx.arc(t.x, t.y - 22, 4 * fl, 0, 6.29); ctx.fill();
  }
  function drawWolf(w, anim) {
    const run = Math.sin(anim * 10 + w.phase) * 3;
    ctx.fillStyle = w.flash > 0 ? '#ffffff' : '#3a3f4a';
    ctx.beginPath(); ctx.ellipse(w.x, w.y, 22, 13, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(w.x + 20, w.y - 8, 10, 0, 6.29); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w.x + 14, w.y - 14); ctx.lineTo(w.x + 16, w.y - 26); ctx.lineTo(w.x + 22, w.y - 15);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w.x + 24, w.y - 14); ctx.lineTo(w.x + 27, w.y - 25); ctx.lineTo(w.x + 31, w.y - 14);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff3b30';
    ctx.beginPath(); ctx.arc(w.x + 23, w.y - 9, 2.5, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#3a3f4a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(w.x - 12, w.y + 10); ctx.lineTo(w.x - 16, w.y + 20 + run); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w.x + 10, w.y + 10); ctx.lineTo(w.x + 14, w.y + 20 - run); ctx.stroke();
    if (w.hp < w.maxHp) drawHpBar(w.x, w.y - 34, w.hp / w.maxHp);
  }
  function drawPlayer(p, anim) {
    const bob = p.moving ? Math.abs(Math.sin(p.walkCycle)) * 3 : Math.sin(anim * 2) * 1.5;
    const px = p.x, py = p.y - bob;
    ctx.save();
    if (p.hurtFlash > 0) ctx.globalAlpha = 0.6 + 0.4 * Math.sin(p.hurtFlash * 30);
    // Shadow + cloak.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 12, 16, 5, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#2e6b4f';
    ctx.beginPath();
    ctx.moveTo(px - 14, py + 12); ctx.lineTo(px, py - 16); ctx.lineTo(px + 14, py + 12);
    ctx.closePath(); ctx.fill();
    // Hood + face.
    ctx.fillStyle = '#245741';
    ctx.beginPath(); ctx.arc(px, py - 12, 10, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#f2c79b';
    ctx.beginPath(); ctx.arc(px + p.face * 3, py - 11, 6.5, 0, 6.29); ctx.fill();
    // Axe in hand when owned; swing arc while swinging.
    if (p.hasAxe) {
      const ang = p.swing > 0 ? -1.2 + (0.28 - p.swing) * 9 : -0.5;
      ctx.save(); ctx.translate(px + p.face * 12, py - 2); ctx.rotate(ang * p.face);
      ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -18); ctx.stroke();
      ctx.fillStyle = '#b9bec6';
      ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(10, -14); ctx.lineTo(0, -10); ctx.closePath(); ctx.fill();
      ctx.restore();
    } else if (p.swing > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(px + p.face * 20, py - 4, 18, -1.2, 1.2); ctx.stroke();
    }
    ctx.restore();
  }
  function drawHpBar(x, y, frac) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 16, y, 32, 5);
    ctx.fillStyle = frac > 0.5 ? '#7ed957' : frac > 0.25 ? '#ffb02e' : '#ff3b30';
    ctx.fillRect(x - 15, y + 1, 30 * clampNumber(frac, 0, 1), 3);
  }
  function drawParticles(g) {
    for (const pt of g.particles) {
      if (pt.kind === 'text') {
        ctx.font = 'bold 17px system-ui, sans-serif';
        ctx.fillStyle = pt.color;
        ctx.fillText(pt.text, pt.x, pt.y);
      } else if (pt.kind === 'ember') {
        ctx.fillStyle = `rgba(255,${140 + Math.floor(pt.life * 60)},40,${clampNumber(pt.life, 0, 1)})`;
        ctx.fillRect(pt.x, pt.y, 3, 3);
      } else if (pt.kind === 'spark') {
        ctx.fillStyle = '#ffe27a';
        ctx.fillRect(pt.x, pt.y, 3, 3);
      } else if (pt.kind === 'leaf') {
        ctx.fillStyle = 'rgba(120,180,90,0.8)';
        ctx.fillRect(pt.x, pt.y, 4, 2);
      }
    }
  }
  function drawRain(g) {
    ctx.strokeStyle = 'rgba(180,200,255,0.4)'; ctx.lineWidth = 2;
    for (let i = 0; i < 60; i++) {
      const x = (i * 211 + g.animTime * 420) % (W + 40) - 20;
      const y = (i * 137 + g.animTime * 700) % (H + 40) - 20;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 16); ctx.stroke();
    }
  }

  function drawHud(g) {
    const p = g.player;
    ctx.font = 'bold 20px system-ui, sans-serif';
    // Top-left: day + clock + weather.
    ctx.fillStyle = 'rgba(10,20,12,0.72)';
    roundRect(14, 12, 250, 64, 10); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(`Day ${g.day} of 7`, 28, 38);
    ctx.fillStyle = '#ffffff';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(`${formatClock(g.timeOfDay)}  ${g.timeOfDay < 0.5 ? '☀ Day' : '☾ Night'}${g.weather === 'rain' ? '  🌧 Rain' : ''}`, 28, 62);
    // Health + hunger bars.
    ctx.fillStyle = 'rgba(10,20,12,0.72)';
    roundRect(14, 86, 250, 56, 10); ctx.fill();
    bar(28, 98, 222, 14, p.hp / p.maxHp, '#ff4d4d', '❤ ' + Math.ceil(p.hp));
    bar(28, 120, 222, 14, p.hunger / p.maxHunger, '#ff9f2e', '🍖 ' + Math.ceil(p.hunger));
    // Inventory chips, top-right.
    const chips = [`🪵 ${p.wood}`, `🪨 ${p.stone}`, `🫐 ${p.berries}`, `🔥 ${p.shards}`];
    ctx.font = 'bold 18px system-ui, sans-serif';
    let cx = W - 14;
    for (const c of chips) {
      const wdt = ctx.measureText(c).width + 22;
      cx -= wdt + 8;
      ctx.fillStyle = 'rgba(10,20,12,0.72)';
      roundRect(cx, 12, wdt, 34, 9); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(c, cx + 11, 36);
    }
    // Craft bar, bottom.
    const bw = 620, bx = (W - bw) / 2, by = H - 68;
    ctx.fillStyle = 'rgba(10,20,12,0.78)';
    roundRect(bx, by, bw, 56, 10); ctx.fill();
    ctx.font = '15px system-ui, sans-serif';
    FIVE_CRAFT_RECIPES.forEach((r, i) => {
      const x = bx + 12 + i * 152;
      const afford = r.id === 'axe' ? !p.hasAxe && p.wood >= r.wood && p.stone >= r.stone
        : p.wood >= r.wood && p.stone >= r.stone;
      const sel = g.bench.selected === r.id;
      ctx.fillStyle = sel ? 'rgba(255,217,74,0.25)' : 'rgba(255,255,255,0.06)';
      roundRect(x, by + 7, 142, 42, 7); ctx.fill();
      ctx.fillStyle = afford ? '#ffffff' : '#9aa5a0';
      ctx.fillText(`[${r.key}] ${r.name}`, x + 8, by + 24);
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillStyle = afford ? '#cfe3c8' : '#7d8a82';
      ctx.fillText(r.id === 'axe' && p.hasAxe ? 'OWNED ✓' : `${r.wood}🪵 ${r.stone}🪨`, x + 8, by + 41);
      ctx.font = '15px system-ui, sans-serif';
    });
    // Objective banner.
    if (g.banner > 0) {
      ctx.globalAlpha = clampNumber(g.banner, 0, 1);
      ctx.fillStyle = 'rgba(10,20,12,0.8)';
      roundRect(W / 2 - 330, 92, 660, 44, 10); ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 19px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(g.bannerText, W / 2, 121);
      ctx.textAlign = 'left';
      ctx.globalAlpha = 1;
    }
    // Off-screen wolf warnings.
    for (const w of g.wolves) {
      if (w.hp <= 0) continue;
      const sx = w.x - g.cam.x, sy = w.y - g.cam.y;
      if (sx < -20 || sx > W + 20 || sy < -20 || sy > H + 20) {
        const ex = clampNumber(sx, 30, W - 30), ey = clampNumber(sy, 30, H - 30);
        ctx.fillStyle = '#ff3b30';
        ctx.beginPath();
        ctx.moveTo(ex, ey - 12); ctx.lineTo(ex + 10, ey + 8); ctx.lineTo(ex - 10, ey + 8);
        ctx.closePath(); ctx.fill();
        ctx.font = 'bold 15px system-ui, sans-serif';
        ctx.fillText('!', ex - 3, ey + 6);
      }
    }
    if (p.hurtFlash > 0) {
      ctx.fillStyle = `rgba(255,30,30,${p.hurtFlash * 0.35})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
  function bar(x, y, w, h, frac, color, label) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w * clampNumber(frac, 0, 1), h);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText(label, x + 5, y + h - 3);
    ctx.font = '16px system-ui, sans-serif';
  }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawTitle(g) {
    ctx.fillStyle = 'rgba(8,16,10,0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 72px Georgia, serif';
    ctx.fillText('EMBERFALL VALE', W / 2, 190);
    ctx.fillStyle = '#ffffff';
    ctx.font = '26px Georgia, serif';
    ctx.fillText('Seven nights. Three resources. One fire.', W / 2, 238);
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillStyle = '#d8ead2';
    ctx.fillText('Gather wood, stone and berries by day. Build a campfire before dark.', W / 2, 300);
    ctx.fillText('Gloomwolves rise at night — firelight is your only wall.', W / 2, 330);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('WASD move  •  Click gather / attack  •  1–4 craft  •  Q eat berry', W / 2, 400);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(g.blink ? '▶  Click or press Enter to begin' : 'Click or press Enter to begin', W / 2, 470);
    ctx.textAlign = 'left';
  }
  function drawEnd(g) {
    const won = g.phase === 'win';
    ctx.fillStyle = won ? 'rgba(20,40,16,0.72)' : 'rgba(16,6,6,0.72)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = won ? '#ffe9a8' : '#ff8a7a';
    ctx.font = 'bold 54px Georgia, serif';
    ctx.fillText(won ? 'DAWN OF DAY 8 — YOU LIVED' : 'THE VALE CLAIMS ANOTHER FORAGER', W / 2, 220);
    ctx.fillStyle = '#ffffff';
    ctx.font = '24px system-ui, sans-serif';
    ctx.fillText(`Days survived: ${g.stats.days}    Ember shards: ${g.stats.shards}    Gathered: ${g.stats.gathered}`, W / 2, 290);
    ctx.fillText(`Campfires built: ${g.stats.fires}    Wolves slain: ${g.stats.kills}`, W / 2, 330);
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('Press R to try again', W / 2, 410);
    ctx.textAlign = 'left';
  }

  return {
    draw(g) {
      ctx.save();
      const shakeX = g.shake > 0 ? (Math.random() - 0.5) * g.shake * 14 : 0;
      const shakeY = g.shake > 0 ? (Math.random() - 0.5) * g.shake * 14 : 0;
      ctx.translate(shakeX, shakeY);
      drawWorld(g, g.cam);
      if (g.phase === 'play' || g.phase === 'pause') drawHud(g);
      if (g.phase === 'title') drawTitle(g);
      if (g.phase === 'over' || g.phase === 'win') drawEnd(g);
      if (g.phase === 'pause') {
        ctx.fillStyle = 'rgba(8,16,10,0.6)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 44px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSED — press P to resume', W / 2, H / 2);
        ctx.textAlign = 'left';
      }
      ctx.restore();
    },
  };
}
