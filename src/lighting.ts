/* =====================================================================
   LIGHTING — applies the LIGHTING settings from config.ts to the museum.
   ===================================================================== */
import * as THREE from 'three';
import { LIGHTING } from './config';
import { floorMats, glowMat, lampShadeMat } from './materials';
import { camera, hemiLight, playerLight, renderer, sun } from './scene';

hemiLight.intensity = LIGHTING.ambient;
hemiLight.color.set(LIGHTING.ambientSky);
hemiLight.groundColor.set(LIGHTING.ambientGround);
sun.intensity = LIGHTING.sun;
renderer.toneMappingExposure = LIGHTING.exposure;
lampShadeMat.emissiveIntensity = LIGHTING.lampShade;
glowMat.opacity = LIGHTING.wallGlow;
playerLight.intensity = LIGHTING.playerLight;
floorMats.wood.color.set(LIGHTING.floorTint);
floorMats.honey.color.set(LIGHTING.floorTint);
document.documentElement.style.setProperty('--vignette', String(LIGHTING.vignette));

// Painting spotlights: level.ts gives each one its normal strength, this scales it
export function setPaintingSpot(spot: THREE.SpotLight) {
  spot.intensity = spot.userData.baseIntensity * LIGHTING.paintingSpot;
}

// The raccoon's light sits between him and the camera, a little above his head,
// like a photographer's soft fill light: it lights the side of him you see, evenly.
const toCamera = new THREE.Vector3();
export function updatePlayerLight(pos: THREE.Vector3) {
  toCamera.subVectors(camera.position, pos).setY(0).normalize();
  playerLight.position.set(pos.x + toCamera.x * 2.2, pos.y + 1.6, pos.z + toCamera.z * 2.2);
}
