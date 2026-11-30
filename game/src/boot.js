const GAME = 'Emberfall Vale: 7 nights, 1 fire';
import { FIVE_CRAFT_RECIPES } from './sim.js';
import { makeEmberfallGame } from './main.js';
import { applyShotScene } from './shots.js';

const canvas = document.getElementById('game');
document.title = GAME + ' — ' + FIVE_CRAFT_RECIPES.length + ' crafts, 7 nights';
const game = makeEmberfallGame(canvas);
window.__emberfall = game;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  const hint = document.getElementById('hint');
  if (hint) hint.style.display = 'none';
  applyShotScene(game, shot);
}
