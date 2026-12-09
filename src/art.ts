/* =====================================================================
   ART PIECES — the real paintings and your hand-drawn decoys
   ===================================================================== */
import * as THREE from 'three';
import { ART, type ArtKey } from './config';
import { asset } from './utils';

export const textureLoader = new THREE.TextureLoader();
textureLoader.setCrossOrigin('anonymous');

// Your own hand-drawn decoys: public/assets/doodles/<key>.png (e.g. mona.png).
// The game uses them instead of the generated stick figure.
export const doodles: Partial<Record<ArtKey, { texture: THREE.Texture; url: string }>> = {};
export function loadDoodles() {
  for (const key of Object.keys(ART) as ArtKey[]) {
    const url = asset(`assets/doodles/${key}.png`);
    textureLoader.load(url, (tex) => { tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; doodles[key] = { texture: tex, url }; }, undefined, () => {});
  }
}

// Try to load the real painting image; call onReady(texture) if it works.
const artCache: Partial<Record<ArtKey, THREE.Texture>> = {};
export function loadRealArt(key: ArtKey, onReady: (tex: THREE.Texture) => void) {
  const cached = artCache[key];
  if (cached) { onReady(cached); return; }
  const sources = [
    asset(`art/${key}.jpg`),    // your own copy in public/art/, if you add one
    ART[key].url,               // the Wikimedia Commons image
  ];
  const tryNext = (i: number) => {
    if (i >= sources.length) return;            // keep the code-drawn version
    textureLoader.load(sources[i], (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      artCache[key] = tex;
      onReady(tex);
    }, undefined, () => tryNext(i + 1));
  };
  tryNext(0);
}
