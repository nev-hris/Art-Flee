/* =====================================================================
   INPUT — keyboard, click-to-move, mouse wheel, touch joystick and buttons
   ===================================================================== */
import * as THREE from 'three';
import { DEBUG } from './config';
import { toggleZoom, zoomBy } from './camera';
import { pauseGame, resumeGame } from './game';
import { completeLevel, sendToCheckpoint } from './gameplay';
import { closeLeaderboard, isLeaderboardOpen } from './leaderboard/screens';
import { P } from './player';
import { camera, orbit, renderer, scene } from './scene';
import { Music, Sound } from './sound';
import { game } from './state';
import { showScreen, toast } from './ui';
import { $ } from './utils';

// Which keys are held right now
export const input = { up: false, down: false, left: false, right: false, action: false, sprint: false };
type InputName = keyof typeof input;
const KEYMAP: Record<string, InputName> = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  KeyE: 'action', Space: 'action', ShiftLeft: 'sprint', ShiftRight: 'sprint',
};

// The on-screen SWAP and RUN buttons (phones)
export const touch = { action: false, sprint: false };

window.addEventListener('keydown', (e) => {
  // Typing your name for the leaderboard: let every key through to the text box
  if (e.target instanceof HTMLInputElement && e.target.type === 'text') return;
  // Esc closes the leaderboard first
  if (e.code === 'Escape' && isLeaderboardOpen()) { closeLeaderboard(); return; }
  if (KEYMAP[e.code]) { input[KEYMAP[e.code]] = true; e.preventDefault(); }
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (game.state === 'playing') pauseGame();
    else if (game.state === 'paused') {
      if (!$('options').classList.contains('hidden')) { showScreen('pause'); Music.duck(true); }   // close Options first
      else resumeGame();
    }
    else if (game.state === 'menu') showScreen('menu');
  }
  if (DEBUG && e.code === 'KeyC' && game.state === 'playing') {
    game.debugOrbit = !game.debugOrbit;
    orbit.enabled = game.debugOrbit;
    orbit.target.copy(game.raccoon.root.position);
    toast(game.debugOrbit ? 'Debug camera ON (drag to orbit)' : 'Debug camera OFF');
  }
  if (DEBUG && e.code === 'KeyT' && game.state === 'playing') sendToCheckpoint();
  if (DEBUG && e.code === 'KeyN' && game.state === 'playing') completeLevel(true);   // skip the level (can't go on the leaderboard)
  if (e.code === 'Minus' || e.code === 'NumpadSubtract') zoomBy(0.25);    // zoom out
  if (e.code === 'Equal' || e.code === 'NumpadAdd') zoomBy(-0.25);        // zoom in
});
window.addEventListener('keyup', (e) => { if (KEYMAP[e.code]) input[KEYMAP[e.code]] = false; });
window.addEventListener('blur', () => { for (const k in input) input[k as InputName] = false; });

// ---- Click-to-move (mouse only) ----
const raycaster = new THREE.Raycaster();
const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
// the yellow ring that shows where you clicked
export const clickMarker = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.3, 24),
  new THREE.MeshBasicMaterial({ color: 0xf0e33a, transparent: true, opacity: 0 }));
clickMarker.rotation.x = -Math.PI / 2;
scene.add(clickMarker);

renderer.domElement.addEventListener('pointerdown', (e) => {
  if (game.state !== 'playing' || game.debugOrbit || e.pointerType !== 'mouse' || e.button !== 0) return;
  const ndc = new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const hit = new THREE.Vector3();
  if (raycaster.ray.intersectPlane(floorPlane, hit)) {
    P.moveTarget = hit;
    P.stuckTime = 0;
    clickMarker.position.set(hit.x, 0.03, hit.z);
    clickMarker.material.opacity = 1;
    clickMarker.scale.setScalar(1.6);
  }
});

// ---- Mouse wheel zoom ----
renderer.domElement.addEventListener('wheel', (e) => {
  if (game.state !== 'playing' || game.debugOrbit) return;
  e.preventDefault();
  zoomBy(Math.sign(e.deltaY) * 0.15);
}, { passive: false });

// ---- Virtual joystick ----
const joyEl = $('joystick');
const stickEl = $('stick');
export const joy = { x: 0, y: 0, id: null as number | null, cx: 0, cy: 0 };
function moveJoy(e: PointerEvent) {
  const max = joyEl.clientWidth * 0.35;
  let dx = e.clientX - joy.cx, dy = e.clientY - joy.cy;
  const d = Math.hypot(dx, dy);
  if (d > max) { dx *= max / d; dy *= max / d; }
  stickEl.style.transform = `translate(${dx}px, ${dy}px)`;
  joy.x = dx / max; joy.y = dy / max;
  if (Math.hypot(joy.x, joy.y) < 0.15) joy.x = joy.y = 0;   // small dead zone
}
function releaseJoy() { joy.id = null; joy.x = joy.y = 0; stickEl.style.transform = ''; }
joyEl.addEventListener('pointerdown', (e) => {
  joy.id = e.pointerId;
  joyEl.setPointerCapture(e.pointerId);
  const r = joyEl.getBoundingClientRect();
  joy.cx = r.left + r.width / 2; joy.cy = r.top + r.height / 2;
  moveJoy(e);
});
joyEl.addEventListener('pointermove', (e) => { if (e.pointerId === joy.id) moveJoy(e); });
joyEl.addEventListener('pointerup', releaseJoy);
joyEl.addEventListener('pointercancel', releaseJoy);

// ---- Swap button (hold) ----
export const actionBtn = $('action-btn');
actionBtn.addEventListener('pointerdown', (e) => { touch.action = true; actionBtn.setPointerCapture(e.pointerId); });
actionBtn.addEventListener('pointerup', () => { touch.action = false; });
actionBtn.addEventListener('pointercancel', () => { touch.action = false; });

// ---- Run button (hold to sprint) ----
const runBtn = $('run-btn');
runBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); touch.sprint = true; runBtn.classList.add('on'); runBtn.setPointerCapture(e.pointerId); });
for (const ev of ['pointerup', 'pointercancel']) runBtn.addEventListener(ev, () => { touch.sprint = false; runBtn.classList.remove('on'); });

// ---- Zoom button (tap to switch between close-up and far view) ----
$('zoom-touch').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  Sound.init(); Sound.play('click');
  toggleZoom();
});
