// Crafting and building: campfires, torches, the stone axe, thorn fences.
import { FIVE_CRAFT_RECIPES } from './sim.js';

export function makeCraftBench() {
  return { fires: [], torches: [], fences: [], selected: 'fire' };
}

export function recipeById(id) {
  return FIVE_CRAFT_RECIPES.find((r) => r.id === id) || null;
}

export function canAffordRecipe(player, recipe) {
  return player.wood >= recipe.wood && player.stone >= recipe.stone;
}

export function payRecipe(player, recipe) {
  player.wood -= recipe.wood;
  player.stone -= recipe.stone;
}

export function placeStructure(bench, player, id, x, y) {
  const recipe = recipeById(id);
  if (!recipe || !canAffordRecipe(player, recipe)) return null;
  if (id === 'axe') {
    if (player.hasAxe) return null;
    payRecipe(player, recipe);
    player.hasAxe = true;
    return { built: 'axe' };
  }
  payRecipe(player, recipe);
  if (id === 'fire') {
    const s = { x, y, lit: true, hp: 999 };
    bench.fires.push(s);
    return { built: 'fire', at: s };
  }
  if (id === 'torch') {
    const s = { x, y, lit: true, hp: 999 };
    bench.torches.push(s);
    return { built: 'torch', at: s };
  }
  const s = { x, y, hp: 30, maxHp: 30 };
  bench.fences.push(s);
  return { built: 'fence', at: s };
}

export function nearestFireGlow(bench, x, y) {
  let best = 0;
  for (const f of bench.fires) {
    const d = Math.hypot(f.x - x, f.y - y);
    if (d < 200) best = Math.max(best, 1 - d / 200);
  }
  for (const t of bench.torches) {
    const d = Math.hypot(t.x - x, t.y - y);
    if (d < 95) best = Math.max(best, (1 - d / 95) * 0.7);
  }
  return best;
}
