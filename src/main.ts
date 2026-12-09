/* =====================================================================
   ART & FLEE — start here!
   This file loads everything, then runs the main loop ~60 times a second.
   The other files in src/ each handle one part of the game:
     config.ts    settings and level maps (the one to edit!)
     scene.ts     renderer, camera, lights        materials.ts  colors & textures
     level.ts     builds the museum from a map    player.ts     the raccoon
     guards.ts    dog guards                      roombas.ts    roombas
     gameplay.ts  keycards, doors, swaps, exit    game.ts       menus & starting levels
     camera.ts    camera movement                 input.ts      keyboard, mouse, touch
     ui.ts        HUD, menus, newspaper ending    sound.ts      sound effects & music
     drawings.ts  everything drawn on a canvas    art.ts        painting images & doodles
     models.ts    loads the 3D models             collision.ts  walls stop you
   ===================================================================== */
import * as THREE from 'three';
// (the order of these first imports decides what gets set up first)
import './sound';
import './scene';
import './materials';
import './player';
import { loadDoodles } from './art';
import { updateCamera, updateMenuCamera } from './camera';
import { updateGuards, loadDogTextures } from './guards';
import { updateInteractions, updateLevelAnims, updateWallFade } from './gameplay';
import { buildLevel } from './level';
import { models, loadModels } from './models';
import { P, resetPlayer, updatePlayer, useRaccoonModel } from './player';
import { updateRoombas } from './roombas';
import { renderer, scene, camera } from './scene';
import { Music, Sound } from './sound';
import { game } from './state';
import { showVictory, updateHud } from './ui';
import { $ } from './utils';
import './game';   // menu buttons and volume sliders

/* ---------------------------------------------------------------------
   MAIN LOOP
   --------------------------------------------------------------------- */
const clock = new THREE.Clock();
const portraitQuery = matchMedia('(orientation: portrait) and (pointer: coarse)');

function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05);   // never more than 1/20 s, so a hiccup can't teleport anything
  game.time += dt;
  const level = game.level;

  if (game.state === 'playing' && !portraitQuery.matches) {
    level.time += dt;
    updatePlayer(dt);
    updateInteractions(dt);
    if (game.state === 'playing') { updateRoombas(dt); updateGuards(dt); }
    Music.setChase(level.guards.some(g => g.state === 'alert' || g.state === 'chase'));   // faster music
    game.raccoon.root.visible = game.time > level.safeUntil || Math.floor(game.time * 12) % 2 === 0;   // blink after being caught
    updateHud();
    updateCamera(dt);
  } else if (game.state === 'complete') {
    // little victory hop
    game.raccoon.body.position.y = Math.abs(Math.sin(game.time * 8)) * 0.3;
    game.raccoon.root.rotation.y += dt * 5;
    updateCamera(dt);
  } else if (game.state === 'menu' || game.state === 'loading') {
    updateMenuCamera(dt);
  }

  // stop the scribble sound as soon as you stop drawing
  if (P.scribbleSound && !(game.state === 'playing' && P.swapping)) { Sound.stop(P.scribbleSound); P.scribbleSound = null; }

  updateLevelAnims(dt);
  updateWallFade(dt);
  renderer.render(scene, camera);
}

/* ---------------------------------------------------------------------
   LOADING — load the 3D models, build Level 1 as the menu backdrop, and go!
   --------------------------------------------------------------------- */
const playBtn = $('play-btn') as HTMLButtonElement;
playBtn.disabled = true;
$('loading-note').textContent = 'Unlocking the museum…';
loop();
loadDoodles();
Promise.all([loadModels(), loadDogTextures(), document.fonts.load('40px GameFont').catch(() => {})]).then(() => {
  if (models.raccoon) useRaccoonModel(models.raccoon);   // swap the simple-shapes raccoon for your model
  buildLevel(0);
  resetPlayer();
  $('game').classList.add('ready');             // fade the museum in
  if (game.state === 'loading') game.state = 'menu';
  playBtn.disabled = false;
  $('loading-note').textContent = '';
  if (location.hash === '#victory') showVictory();   // preview the ending: open the game with #victory at the end of the address
});
