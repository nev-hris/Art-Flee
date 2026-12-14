/* =====================================================================
   UI — menus, HUD, toasts, hints, the swap ring and the newspaper ending
   (the HTML for all of these is in index.html, the styles in style.css)
   ===================================================================== */
import * as THREE from 'three';
import { ART, KEY_COLORS, LEVELS, type ArtKey, type KeyLetter } from './config';
import { doodles, loadDoodles } from './art';
import { cameraMode, zoom } from './camera';
import { drawClassic, drawStickFigure, drawWallpaper } from './drawings';
import { actionBtn } from './input';
import { P } from './player';
import { save } from './save';
import { camera, isTouch } from './scene';
import { Music } from './sound';
import { game } from './state';
import type { Painting } from './types';
import { $, asset, clamp, formatTime } from './utils';

const hudEl = $('hud'), hintEl = $('hint'), toastEl = $('toast');
export const fadeEl = $('fade');
const swapPromptEl = $('swap-prompt'), swapRingEl = $('swap-ring');
$('swap-label').textContent = isTouch ? 'Hold SWAP' : 'Hold E';

// Show one full-screen menu (by its id in index.html) and hide the others. null hides them all.
export function showScreen(id: string | null) {
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('hidden', s.id !== id));
}
export function setHud(on: boolean) {
  hudEl.classList.toggle('hidden', !on);
  $('touch-controls').classList.toggle('hidden', !(on && isTouch));
}

// A short message that pops up and fades away
let toastTimer: ReturnType<typeof setTimeout> | undefined;
export function toast(text: string) {
  toastEl.textContent = text;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

// Fill in the HUD at the start of a level
export function buildHud() {
  const level = game.level;
  $('level-name').textContent = `Level ${level.index + 1} · ${level.def.name}`;
  $('progress').innerHTML = LEVELS.map((_, i) =>
    `<div class="dot ${i === level.index ? 'current' : i < save.unlocked - 1 ? 'done' : ''}" title="Level ${i + 1}"></div>`).join('');
  const colors = [...new Set(level.doors.map(d => d.color))];
  $('keycards').innerHTML = colors.map(c => `<div class="card" data-color="${c}" style="--c:${KEY_COLORS[c as KeyLetter].css}"></div>`).join('');
  $('keycards').classList.toggle('hidden', colors.length === 0);
}

// Update the HUD every frame
export function updateHud() {
  const level = game.level;
  $('art-count').textContent = `${level.stolen} / ${level.total}`;
  document.querySelectorAll<HTMLElement>('#keycards .card').forEach(el => el.classList.toggle('have', level.keys.has(el.dataset.color!)));
  const hint = level.def.tutorial ? tutorialHint() : (level.def.intro && level.time < 8 ? level.def.intro : '');
  if (hint !== level.lastHint) { hintEl.innerHTML = hint; level.lastHint = hint; }
  actionBtn.classList.toggle('ready', !!P.swapTarget);
  // The camera button: film camera icon in the cinematic view, magnifier with − / + in close / far
  const mode = cameraMode();
  document.querySelectorAll<HTMLElement>('.zoom-btn').forEach(b => { if (b.dataset.mode !== mode) b.dataset.mode = mode; });
  $('zoom-sign').textContent = zoom.target < 0.5 ? '-' : '+';
}

// The tutorial level explains one thing at a time
function tutorialHint() {
  const level = game.level;
  if (!level.keys.has('g')) {
    return isTouch ? 'Drag the joystick to sneak around (hold <b>RUN</b> to run). Grab the <b>green keycard</b>!'
                   : 'Move with <b>WASD</b> / <b>arrow keys</b> (hold <b>Shift</b> to run). <b>Scroll</b> to change the camera. Grab the <b>green keycard</b>!';
  }
  if (level.doors.some(d => !d.open)) return 'Keycards open doors of the same color. Walk up to the <b>green door</b>.';
  if (level.stolen < level.total) {
    return isTouch ? 'Find the painting with the <b>gold sparkle</b> and <b>hold SWAP</b> to replace it with your… masterpiece.'
                   : 'Find the painting with the <b>gold sparkle</b> and <b>hold E</b> to replace it with your… masterpiece.';
  }
  return 'Glowing pads are <b>checkpoints</b>. Now run for the <b>EXIT</b>!';
}

// The "Hold E" ring that floats above the raccoon next to a painting
const ringLength = 138.2;
const promptPoint = new THREE.Vector3();
export function updateSwapPrompt(painting: Painting | null) {
  if (!painting || game.state !== 'playing') { swapPromptEl.classList.add('hidden'); return; }
  swapPromptEl.classList.remove('hidden');
  promptPoint.copy(game.raccoon.root.position); promptPoint.y += 1.7;
  promptPoint.project(camera);
  swapPromptEl.style.left = `${(promptPoint.x * 0.5 + 0.5) * window.innerWidth}px`;
  swapPromptEl.style.top = `${(-promptPoint.y * 0.5 + 0.5) * window.innerHeight}px`;
  swapRingEl.style.strokeDashoffset = String(ringLength * (1 - clamp(painting.progress, 0, 1)));
}

export function buildLevelSelect() {
  $('level-grid').innerHTML = LEVELS.map((lv, i) => {
    const locked = i + 1 > save.unlocked;
    const soon = !lv.map;
    const best = save.best[i] ? `Best ${formatTime(save.best[i])}` : '';
    const label = locked ? 'Locked' : soon ? 'Coming soon' : (best || lv.name);
    return `<button class="level-btn" data-action="start" data-level="${i}" ${locked || soon ? 'disabled' : ''}>
              <b>${i + 1}</b><span>${label}</span></button>`;
  }).join('');
}

// The newspaper "photo" of the suspect: the raccoon model drawn in solid black, made once.
const SILHOUETTE_TURN = -Math.PI / 4;  // which way the raccoon faces in the photo (3/4 view, brush and tail showing)
let silhouetteUrl: string | null = null;
function makeRaccoonSilhouette() {
  if (silhouetteUrl) return silhouetteUrl;
  const w = 600, h = 600;
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  r.setSize(w, h, false);
  const photo = new THREE.Scene();
  photo.overrideMaterial = new THREE.MeshBasicMaterial({ color: 0x111111 });   // everything pure black
  const suspect = game.raccoon.root.clone(true);
  suspect.visible = true;
  suspect.position.set(0, 0, 0);
  suspect.rotation.set(0, SILHOUETTE_TURN, 0);       // side-on, sneaking to the right
  photo.add(suspect);
  // fit the camera around the raccoon
  const box = new THREE.Box3().setFromObject(suspect);
  const size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
  const half = Math.max(size.x, size.y) * 0.52;
  const cam = new THREE.OrthographicCamera(-half, half, half, -half, 0.1, 100);
  cam.position.set(mid.x, mid.y, mid.z + 20);
  cam.lookAt(mid);
  r.render(photo, cam);
  silhouetteUrl = r.domElement.toDataURL();
  r.dispose();
  r.forceContextLoss();
  return silhouetteUrl;
}

// The ending: a spinning newspaper with your doodles pinned to it
export async function showVictory() {
  await loadDoodles(Object.keys(ART) as ArtKey[]);   // usually already here from playing the levels
  game.state = 'victory';
  setHud(false);
  updateSwapPrompt(null);
  $('news-date').textContent = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  // pin up one decoy per painting: your doodle, or a stick figure if the doodle file is missing
  const slots = [[3, 4, -7], [27, 3, 5], [52, 5, -4], [76, 3, 8]];   // [left %, top %, tilt degrees]
  $('pinboard').innerHTML = (Object.keys(ART) as ArtKey[]).map((key, i) => {
    const [l, t, r] = slots[i % slots.length];
    const url = doodles[key] ? doodles[key].url : drawStickFigure(1000 + i * 77, ART[key].stick).toDataURL();
    return `<div class="pin" style="left:${l}%;top:${t}%;transform:rotate(${r}deg)"><img src="${url}" alt=""></div>`;
  }).join('');
  ($('raccoon-sil') as HTMLImageElement).src = makeRaccoonSilhouette();
  showScreen('victory');
  Music.jingle('victory', 'menu');
}

/* ---------------------------------------------------------------------
   MAIN MENU BACKDROP — the teal gallery wallpaper with a few paintings
   hung on it. Every painting is the real artwork, except the Night Watch,
   which shows your doodle.
   --------------------------------------------------------------------- */
// (sizes use min(…vh, …vw) so the paintings never crowd the logo on wider screens)
const MENU_ART: { key: ArtKey; doodle?: boolean; place: string }[] = [
  // left of the logo
  { key: 'starry', place: 'left: 3%; top: 6%; height: min(30vh, 13.8vw); rotate: -2deg' },
  { key: 'scream', place: 'left: 22.5%; top: 10%; height: min(22vh, 10.1vw); rotate: 2.5deg' },
  { key: 'mona', place: 'left: 20%; top: 40%; height: min(34vh, 15.6vw); rotate: 1.5deg' },
  { key: 'wave', place: 'left: 3%; top: 50%; height: min(22vh, 10.1vw); rotate: 2deg' },
  // right of the logo
  { key: 'venus', place: 'right: 3%; top: 6%; height: min(20vh, 9.2vw); rotate: 1.5deg' },
  { key: 'pearl', place: 'right: 20%; top: 8%; height: min(28vh, 12.9vw); rotate: -2deg' },
  { key: 'nightwatch', doodle: true, place: 'right: 13%; top: 43%; height: min(28vh, 12.9vw); rotate: -1deg' },
  { key: 'sunflowers', place: 'right: 3%; top: 40%; height: min(22vh, 10.1vw); rotate: 2deg' },
];

export function buildMenuBackdrop() {
  const wallpaper = drawWallpaper('#24605a', '#2f716a', '#1a4a45', false);
  $('menu-bg').style.backgroundImage = `url(${wallpaper.toDataURL()})`;
  $('menu-art').innerHTML = MENU_ART.map(({ key, doodle, place }) => {
    const src = doodle ? asset(`assets/doodles/${key}.png`) : ART[key].url;
    return `<div class="menu-painting" style="${place}; aspect-ratio: ${ART[key].aspect}"><img src="${src}" alt="${ART[key].title}"></div>`;
  }).join('');
  // If a real painting can't load (no internet), show the game's hand-drawn version instead
  $('menu-art').querySelectorAll('img').forEach((img, i) => {
    const { key } = MENU_ART[i];
    img.addEventListener('error', () => { img.src = drawClassic(key, 256, Math.round(256 / ART[key].aspect)).toDataURL(); }, { once: true });
  });
}
