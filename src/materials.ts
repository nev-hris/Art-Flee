/* =====================================================================
   MATERIALS — colors and textures shared by everything in the museum,
   plus two little helpers for building objects out of shapes.
   ===================================================================== */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTexture, drawGlow, drawHerringbone, drawWallpaper } from './drawings';

// Two quick ways to make a material: matte (Lambert) or "standard" (can be shiny/metal)
export const mat = (color: THREE.ColorRepresentation, extra: THREE.MeshLambertMaterialParameters = {}) =>
  new THREE.MeshLambertMaterial({ color, ...extra });
export const std = (color: THREE.ColorRepresentation, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...extra });

export const M = {
  // raccoon fallback & small props
  fur: mat(0x8d93a0), furDark: mat(0x34363f), furLight: mat(0xebe6dc),
  black: mat(0x15161a), white: mat(0xffffff),
  canvas: mat(0xeadfc4), ribbon: mat(0xc23b3b),
  // museum palette: warm wood, gold, cream marble, crimson velvet, teal
  gold: std(0xe0b44c, { metalness: 0.6, roughness: 0.35 }),
  goldDark: std(0xa87a2c, { metalness: 0.6, roughness: 0.45 }),
  wood: std(0x7a4529, { roughness: 0.6 }),
  woodLight: std(0x93583a, { roughness: 0.6 }),
  woodDark: std(0x4e2a1a, { roughness: 0.65 }),
  wallCore: std(0x3a241a, { roughness: 0.9 }),
  wallCap: std(0x4e2a1a, { roughness: 0.7 }),
  marble: std(0xf1e9dc, { roughness: 0.45 }),
  column: std(0xd2bc98, { roughness: 0.6 }),        // warm beige stone for the columns
  columnTrim: std(0xc4ab84, { roughness: 0.6 }),    // a touch darker for their base and top
  terracotta: std(0xc8703f, { roughness: 0.6 }),
  teal: std(0x2e7a72, { roughness: 0.5 }),
  velvet: std(0x9a2232, { roughness: 0.85 }),
  outside: new THREE.MeshBasicMaterial({ color: 0x1a1d29 }),   // night-time street outside the museum
};

// Sofa pillow colours: deep tan, mustard, chocolate brown and the original teal
export const PILLOW_COLORS = [0x8f7552, 0x9c7420, 0x4a2e1d, 0x2e7069].map(c => std(c, { roughness: 0.85 }));

// Textures made once and shared
const TEX = {
  wood: canvasTexture(drawHerringbone(['#a8683e', '#9c5f37', '#b47246', '#a26239', '#b87a4c'], '#5a321d'), true),
  honey: canvasTexture(drawHerringbone(['#c48f55', '#b9844b', '#cc9a60', '#bf8a50', '#d0a066'], '#7d5530'), true),
  glow: canvasTexture(drawGlow()),
};
export const WALLPAPER = {
  crimson: std(0xffffff, { map: canvasTexture(drawWallpaper('#7c1f2d', '#8f2a39', '#5f1520')), roughness: 0.9 }),
  teal:    std(0xffffff, { map: canvasTexture(drawWallpaper('#24605a', '#2f716a', '#1a4a45')), roughness: 0.9 }),
  cream:   std(0xffffff, { map: canvasTexture(drawWallpaper('#dcc9a3', '#d0b98d', '#bca070')), roughness: 0.9 }),
};
export const floorMats = {
  wood: std(0xffffff, { map: TEX.wood, roughness: 0.55 }),
  honey: std(0xffffff, { map: TEX.honey, roughness: 0.55 }),
};
// The cream shade of the wall lamps (shared, so the lighting can brighten them all at once)
export const lampShadeMat = new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffc77a, emissiveIntensity: 0.6, roughness: 0.6 });
export const glowMat = new THREE.MeshBasicMaterial({ map: TEX.glow, color: 0xffb46a, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });

// Rounded boxes give everything the chunky, soft "toy" look. Same sizes share one geometry.
const geoCache: Record<string, RoundedBoxGeometry> = {};
export function rbox(w: number, h: number, d: number, radius = 0.05, segments = 3) {
  const key = [w, h, d, radius, segments].join('|');
  if (!geoCache[key]) {
    geoCache[key] = new RoundedBoxGeometry(w, h, d, segments, Math.min(radius, w / 2, h / 2, d / 2) - 0.001);
    geoCache[key].userData.shared = true;     // "shared" = don't delete it when a level is cleared
  }
  return geoCache[key];
}

// Helper: make a mesh, position it, add it to a parent
export function part<G extends THREE.BufferGeometry, Mat extends THREE.Material>(
  geometry: G, material: Mat, x = 0, y = 0, z = 0, parent: THREE.Object3D | null = null,
) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
