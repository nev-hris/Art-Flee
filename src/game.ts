/* =====================================================================
   GAME FLOW — starting levels, pausing, menus and the menu buttons
   ===================================================================== */
import { LEVELS } from './config';
import { cameraMode, setCameraMode, startIntro, toggleZoom, type CameraMode } from './camera';
import { sendToCheckpoint } from './gameplay';
import { buildLevel } from './level';
import { isLevelReady, loadLevel, preloadLevel } from './loading';
import { resetPlayer } from './player';
import { save, writeSave } from './save';
import { orbit } from './scene';
import { Music, Sound } from './sound';
import { game } from './state';
import { buildHud, buildLevelSelect, setHud, showScreen, updateSwapPrompt } from './ui';
import { closeLeaderboard, openLeaderboard } from './leaderboard/screens';
import { $ } from './utils';

let starting = false;
export async function startLevel(index: number) {
  if (starting) return;                       // ignore double taps while a level is loading
  starting = true;
  if (!isLevelReady(index)) showScreen('level-loading');   // only shows if the files aren't here yet
  await loadLevel(index);
  starting = false;
  buildLevel(index);
  resetPlayer();
  buildHud();
  // Camera: start on an overview of the whole level, then swoop to the raccoon
  startIntro(game.level.center);
  game.debugOrbit = false; orbit.enabled = false;
  game.state = 'playing';
  showScreen(null);
  setHud(true);
  Music.play('level');
  Music.duck(false);
  preloadLevel(index + 1);                    // get the next level ready while this one is played
}

// The first time you play, ask which camera you like (the game waits behind a small card)
export function askCamera() {
  game.state = 'paused';
  save.cameraPicked = true;            // only ever ask once
  writeSave();
  highlightCameraChoice();
  showScreen('camera-pick');
}
function highlightCameraChoice() {
  document.querySelectorAll<HTMLElement>('[data-action="pick-camera"]').forEach(b =>
    b.classList.toggle('red', b.dataset.mode !== cameraMode()));
}

export function pauseGame() { game.state = 'paused'; showScreen('pause'); updateSwapPrompt(null); Music.duck(true); }
export function resumeGame() { game.state = 'playing'; showScreen(null); Music.duck(false); }

function goToMenu() {
  game.state = 'menu';
  setHud(false);
  updateSwapPrompt(null);
  showScreen('menu');
  Music.play('menu');
  Music.duck(false);
}

// Every button with data-action="..." in index.html is handled here
let optionsFrom = 'menu';   // which screen opened Options
document.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-action]');
  if (!btn || btn.disabled) return;
  btn.blur();                     // so Space/E don't re-press the button
  Sound.init();
  Sound.play('click');
  const action = btn.dataset.action;
  switch (action) {
    case 'play': {
      // play the furthest unlocked level that exists
      let i = 0;
      for (let j = 0; j < save.unlocked; j++) if (LEVELS[j] && LEVELS[j].map) i = j;
      startLevel(i);
      break;
    }
    case 'levels': buildLevelSelect(); showScreen('level-select'); break;
    case 'options':
      // Options opens from the main menu or the pause menu; Back returns to the same place
      optionsFrom = game.state === 'paused' ? 'pause' : 'menu';
      $('reset-btn').classList.toggle('hidden', game.state === 'paused');   // no progress reset mid-level
      showScreen('options');
      Music.duck(false);                         // full volume, so you can hear the slider change
      break;
    case 'options-back':
      showScreen(optionsFrom);
      if (optionsFrom === 'pause') Music.duck(true);
      break;
    case 'back': showScreen('menu'); break;
    case 'leaderboard':
      // from "Heist complete!" or the newspaper: open on the level you just played
      openLeaderboard(game.state === 'menu' ? undefined : game.level.index + 1);
      break;
    case 'leaderboard-back': closeLeaderboard(); break;
    case 'start': startLevel(Number(btn.dataset.level)); break;
    case 'pause': pauseGame(); break;
    case 'zoom': toggleZoom(); break;
    case 'pick-camera':                  // try a camera from the "Pick your camera" card
      setCameraMode(btn.dataset.mode as CameraMode);
      highlightCameraChoice();
      break;
    case 'camera-done': resumeGame(); break;
    case 'resume': resumeGame(); break;
    case 'checkpoint': resumeGame(); sendToCheckpoint(); break;
    case 'restart': startLevel(game.level.index); break;
    case 'next': startLevel(game.level.index + 1); break;
    case 'menu': goToMenu(); break;
    case 'reset-progress':
      save.unlocked = 1; save.best = {}; save.drawings = []; writeSave();
      btn.textContent = 'Progress reset';
      break;
  }
});

// Volume sliders (music and sound effects are separate)
function setupSlider(id: string, key: 'music' | 'sfx', onChange: (v: number) => void) {
  const el = $(id) as HTMLInputElement, label = $(id + '-value');
  el.value = String(save[key]);
  label.textContent = `${Math.round(save[key] * 100)}%`;
  el.addEventListener('input', () => {
    const v = Number(el.value);
    Sound.init();
    save[key] = v;
    onChange(v);
    label.textContent = `${Math.round(v * 100)}%`;
    writeSave();
  });
}
setupSlider('music-volume', 'music', v => Sound.setMusicVolume(v));
setupSlider('sfx-volume', 'sfx', v => Sound.setSfxVolume(v));
$('sfx-volume').addEventListener('change', () => Sound.play('scribble'));   // a little preview
