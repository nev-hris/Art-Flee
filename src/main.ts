/* =====================================================================
   ART & FLEE — start here!
   This file loads everything, then runs the main loop ~60 times a second.
   The other files in src/ each handle one part of the game:
     config.ts    settings and level maps (the one to edit!)
     scene.ts     renderer, camera, lights        materials.ts  colors & textures
     lighting.ts  the museum's moody lighting
     level.ts     builds the museum from a map    player.ts     the raccoon
     guards.ts    dog guards                      roombas.ts    roombas
     gameplay.ts  keycards, doors, swaps, exit    game.ts       menus & starting levels
     camera.ts    camera movement                 input.ts      keyboard, mouse, touch
     ui.ts        HUD, menus, newspaper ending    sound.ts      sound effects & music
     drawings.ts  everything drawn on a canvas    art.ts        painting images & doodles
     models.ts    loads the 3D models             collision.ts  walls stop you
     loading.ts   each level loads only what it uses
   ===================================================================== */
import * as THREE from 'three';
// (the order of these first imports decides what gets set up first)
import './sound';
import './scene';
import './materials';
import './player';
import { intro, updateCamera } from './camera';
import { updateGuards } from './guards';
import { updateInteractions, updateLevelAnims, updateWallFade } from './gameplay';
import { LEVELS } from './config';
import { buildLevel } from './level';
import { updatePlayerLight } from './lighting';
import { models } from './models';
import { loadLevel, preloadLevel } from './loading';
import { P, resetPlayer, updatePlayer, useRaccoonModel } from './player';
import { updateRoombas } from './roombas';
import { renderer, scene, camera } from './scene';
import { Music, Sound } from './sound';
import { askCamera } from './game';
import { save } from './save';
import { game } from './state';
import { buildMenuBackdrop, showVictory, updateHud } from './ui';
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
    if (!save.cameraPicked && intro.t >= 1) askCamera();   // first level ever: "Pick your camera"
  } else if (game.state === 'paused') {
    updateHud();                          // keeps the camera button icon right
    updateCamera(dt);                     // so the "Pick your camera" card can show each view
  } else if (game.state === 'complete') {
    // little victory hop
    game.raccoon.body.position.y = Math.abs(Math.sin(game.time * 8)) * 0.3;
    game.raccoon.root.rotation.y += dt * 5;
    updateCamera(dt);
  }

  if (game.state !== 'playing') game.raccoon.root.visible = true;   // never leave him mid-blink on a menu

  // stop the scribble sound as soon as you stop drawing
  if (P.scribbleSound && !(game.state === 'playing' && P.swapping)) { Sound.stop(P.scribbleSound); P.scribbleSound = null; }

  // The menus sit on the wallpaper backdrop, so the 3D museum only draws outside them
  const inMenu = game.state === 'menu' || game.state === 'loading';
  menuBg.classList.toggle('hidden', !inMenu);
  if (inMenu) return;

  updateLevelAnims(dt);
  updateWallFade(dt);
  updatePlayerLight(game.raccoon.root.position);
  renderer.render(scene, camera);
}

/* ---------------------------------------------------------------------
   LOADING — load the 3D models, build Level 1 so it's ready, and go!
   --------------------------------------------------------------------- */
const menuBg = $('menu-bg');
buildMenuBackdrop();
const playBtn = $('play-btn') as HTMLButtonElement;
playBtn.disabled = true;
$('loading-note').textContent = 'Unlocking the museum…';
loop();
// Only Level 1's files are needed to open the menu (see loading.ts)
Promise.all([loadLevel(0), document.fonts.load('40px GameFont').catch(() => {})]).then(() => {
  if (models.raccoon) useRaccoonModel(models.raccoon);   // swap the simple-shapes raccoon for your model
  buildLevel(0);
  resetPlayer();
  $('game').classList.add('ready');             // fade the museum in
  if (game.state === 'loading') game.state = 'menu';
  playBtn.disabled = false;
  $('loading-note').textContent = '';
  if (location.hash === '#victory') showVictory();   // preview the ending: open the game with #victory at the end of the address
  preloadLevel(Math.min(save.unlocked, LEVELS.length) - 1);   // the level "Play" will start, in the background
});
