/* =====================================================================
   CAMERA — follows the raccoon, zooms, swoops in at the start of a level
   and slowly pans around the museum behind the main menu.
   ===================================================================== */
import * as THREE from 'three';
import { CAMERA_CLOSE, CAMERA_FAR, CAMERA_START_ZOOM, CELL } from './config';
import { camera, orbit } from './scene';
import { game } from './state';
import { clamp, ease } from './utils';

const camLook = new THREE.Vector3();          // the point the camera looks at
const tmpPos = new THREE.Vector3(), tmpLook = new THREE.Vector3();
const camOffset = new THREE.Vector3(), camLookAhead = new THREE.Vector3();

// Zoom: 0 = close, 1 = far
export const zoom = {
  target: CAMERA_START_ZOOM,   // where the player wants the zoom
  now: CAMERA_START_ZOOM,      // where it is right now (eases towards target)
};
export function zoomBy(amount: number) { zoom.target = clamp(zoom.target + amount, 0, 1); }
export function toggleZoom() { zoom.target = zoom.target < 0.5 ? 1 : 0; }

// The swoop from an overview of the level down to the raccoon (t goes 0 → 1)
export const intro = { t: 1, duration: 2.2, fromPos: new THREE.Vector3(), fromLook: new THREE.Vector3() };
export function startIntro(center: THREE.Vector3) {
  intro.fromPos.set(center.x, 20, center.z + 17);
  intro.fromLook.copy(center);
  camera.position.copy(intro.fromPos);
  intro.t = 0;
}

export function updateCamera(dt: number) {
  if (game.debugOrbit) { orbit.update(); return; }
  // Blend between the close and far framings
  zoom.now += (zoom.target - zoom.now) * Math.min(1, dt * 6);
  camOffset.lerpVectors(CAMERA_CLOSE.offset, CAMERA_FAR.offset, zoom.now);
  camLookAhead.lerpVectors(CAMERA_CLOSE.look, CAMERA_FAR.look, zoom.now);
  const fov = CAMERA_CLOSE.fov + (CAMERA_FAR.fov - CAMERA_CLOSE.fov) * zoom.now;
  if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }

  const p = game.raccoon.root.position;
  tmpPos.copy(p).add(camOffset);
  tmpLook.copy(p).add(camLookAhead);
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

// Menu backdrop: a slow pan along the gallery, like a security camera
let menuAngle = 0;
export function updateMenuCamera(dt: number) {
  if (!game.level) return;
  menuAngle += dt * 0.15;
  if (camera.fov !== 45) { camera.fov = 45; camera.updateProjectionMatrix(); }
  const c = game.level.center, span = game.level.W * CELL * 0.3;
  camera.position.set(c.x + Math.sin(menuAngle) * span, 11, c.z + 12);
  camLook.set(c.x + Math.sin(menuAngle) * span * 0.8, 1.5, c.z - 2);
  camera.lookAt(camLook);
}
