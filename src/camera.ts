/* =====================================================================
   CAMERA — follows the raccoon, switches between the cinematic, close and
   far views, and swoops in at the start of a level.
   ===================================================================== */
import * as THREE from 'three';
import { CAMERA_CINEMATIC, CAMERA_CLOSE, CAMERA_FAR, CAMERA_START_MODE, CELL } from './config';
import { save, writeSave } from './save';
import { camera, orbit } from './scene';
import { game } from './state';
import { toast } from './ui';
import { clamp, ease } from './utils';

const camLook = new THREE.Vector3();          // the point the camera looks at
const tmpPos = new THREE.Vector3(), tmpLook = new THREE.Vector3();
const camOffset = new THREE.Vector3(), camLookAhead = new THREE.Vector3();

/* ---------------------------------------------------------------------
   THE THREE CAMERA VIEWS
   cinematic = low and dramatic, close = low & cosy from above, far = high, for planning.
   Two numbers blend between them, so every switch is a smooth glide:
     zoom: 0 = close, 1 = far
     cine: 0 = use the close/far view, 1 = cinematic
   --------------------------------------------------------------------- */
export type CameraMode = 'cinematic' | 'close' | 'far';
const startMode: CameraMode = save.camera ?? CAMERA_START_MODE;

export const zoom = {
  target: startMode === 'far' ? 1 : 0,   // where the player wants the zoom
  now: startMode === 'far' ? 1 : 0,      // where it is right now (eases towards target)
};
export const cine = {
  target: startMode === 'cinematic' ? 1 : 0,
  now: startMode === 'cinematic' ? 1 : 0,
};

const MODE_NAMES: Record<CameraMode, string> = { cinematic: 'Cinematic camera', close: 'Close camera', far: 'Far camera' };

export function cameraMode(): CameraMode {
  if (cine.target > 0.5) return 'cinematic';
  return zoom.target < 0.5 ? 'close' : 'far';
}

// Switch to a view and remember it for next time
export function setCameraMode(mode: CameraMode, announce = false) {
  cine.target = mode === 'cinematic' ? 1 : 0;
  if (mode === 'close') zoom.target = 0;
  if (mode === 'far') zoom.target = 1;
  save.camera = mode;
  writeSave();
  if (announce) toast(MODE_NAMES[mode]);
}

// The zoom button: cinematic → close → far → cinematic …
export function toggleZoom() {
  const next: Record<CameraMode, CameraMode> = { cinematic: 'close', close: 'far', far: 'cinematic' };
  setCameraMode(next[cameraMode()], true);
}

// Mouse wheel and − / + keys: zoom in past "close" to reach cinematic, zoom out to leave it
export function zoomBy(amount: number) {
  if (cine.target > 0.5) {
    if (amount > 0) setCameraMode('close', true);
    return;
  }
  if (amount < 0 && zoom.target <= 0) { setCameraMode('cinematic', true); return; }
  zoom.target = clamp(zoom.target + amount, 0, 1);
  save.camera = cameraMode();
  writeSave();
}

// The swoop from an overview of the level down to the raccoon (t goes 0 → 1)
export const intro = { t: 1, duration: 2.2, fromPos: new THREE.Vector3(), fromLook: new THREE.Vector3() };
export function startIntro(center: THREE.Vector3) {
  intro.fromPos.set(center.x, 20, center.z + 17);
  intro.fromLook.copy(center);
  camera.position.copy(intro.fromPos);
  intro.t = 0;
}

// The cinematic camera sits on the raccoon's right (1) or left (-1).
// It stays on its side until a wall gets in the way, then slides over at the same height.
let cineSide = 1;
let cineSideNow = 1;
const cineOffset = new THREE.Vector3(), cineLook = new THREE.Vector3();

// Tall walls and closed doors block the low camera (the low cutaway walls just fade out)
function blocksCamera(x: number, z: number) {
  const level = game.level;
  const c = Math.round(x / CELL), r = Math.round(z / CELL);
  if (level.isTallWall(c, r)) return true;
  const exit = level.exit;
  const isExit = exit && Math.round(exit.pos.x / CELL) === c && Math.round(exit.pos.z / CELL) === r;
  const door = isExit ? exit : level.doorAt[c + ',' + r];
  return !!(door && !door.open);
}
// Is there a wall on this side, right next to the raccoon or between it and the camera?
function sideBlocked(p: THREE.Vector3, side: number) {
  const o = CAMERA_CINEMATIC.offset;
  return [0.5, 1].some(t => blocksCamera(p.x + o.x * side * t, p.z)) ||
         [0.4, 0.7, 1].some(t => blocksCamera(p.x + o.x * side * t, p.z + o.z * t));
}

export function updateCamera(dt: number) {
  if (game.debugOrbit) { orbit.update(); return; }
  const p = game.raccoon.root.position;

  // Pick the cinematic side: only switch when this side is blocked and the other one isn't
  if (sideBlocked(p, cineSide) && !sideBlocked(p, -cineSide)) cineSide = -cineSide;
  cineSideNow += (cineSide - cineSideNow) * Math.min(1, dt * 1.5);   // a slow, smooth slide
  cineOffset.copy(CAMERA_CINEMATIC.offset); cineOffset.x *= cineSideNow;
  cineLook.copy(CAMERA_CINEMATIC.look); cineLook.x *= cineSideNow;

  // ---- 1. Blend the three views ----
  // (cinematic always stays low, even next to walls: harder, but that's the challenge!)
  zoom.now += (zoom.target - zoom.now) * Math.min(1, dt * 6);
  cine.now += (cine.target - cine.now) * Math.min(1, dt * 4);
  camOffset.lerpVectors(CAMERA_CLOSE.offset, CAMERA_FAR.offset, zoom.now);
  camLookAhead.lerpVectors(CAMERA_CLOSE.look, CAMERA_FAR.look, zoom.now);
  let fov = CAMERA_CLOSE.fov + (CAMERA_FAR.fov - CAMERA_CLOSE.fov) * zoom.now;
  camOffset.lerp(cineOffset, cine.now);
  camLookAhead.lerp(cineLook, cine.now);
  fov += (CAMERA_CINEMATIC.fov - fov) * cine.now;
  if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }

  tmpPos.copy(p).add(camOffset);
  tmpLook.copy(p).add(camLookAhead);

  // ---- 2. Move the camera ----
  if (intro.t < 1) {
    // Smooth swoop from the overview shot down to the raccoon
    intro.t = Math.min(1, intro.t + dt / intro.duration);
    const e = ease(intro.t);
    camera.position.lerpVectors(intro.fromPos, tmpPos, e);
    camLook.lerpVectors(intro.fromLook, tmpLook, e);
  } else {
    const k = 1 - Math.exp(-dt * 5);
    camera.position.lerp(tmpPos, k);
    camLook.lerp(tmpLook, k);
  }
  camera.lookAt(camLook);
}
