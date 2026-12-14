/* =====================================================================
   ART PIECES — the real paintings and your hand-drawn decoys
   ===================================================================== */
import * as THREE from 'three';
import { ART, type ArtKey } from './config';
import { asset } from './utils';

export const textureLoader = new THREE.TextureLoader();
textureLoader.setCrossOrigin('anonymous');
const imageLoader = new THREE.ImageLoader();

// Your own hand-drawn decoys: public/assets/doodles/<key>.png (e.g. mona.png).
// The game uses them instead of the generated stick figure.
export const doodles: Partial<Record<ArtKey, { texture: THREE.Texture; url: string }>> = {};
// Load the doodles for these paintings (each one only once). Resolves when they're ready.
const doodleLoading: Partial<Record<ArtKey, Promise<void>>> = {};
export function loadDoodles(keys: ArtKey[]) {
  return Promise.all(keys.map(key => doodleLoading[key] ||= new Promise<void>(done => {
    const url = asset(`assets/doodles/${key}.png`);
    imageLoader.load(url, (img) => {
      // Put the doodle on cream paper, so any unpainted (see-through) edges don't show up black
      const c = document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      const x = c.getContext('2d')!;
      x.fillStyle = '#f3ead8'; x.fillRect(0, 0, c.width, c.height);
      x.drawImage(img, 0, 0);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      doodles[key] = { texture: tex, url };
      done();
    }, undefined, () => done());          // missing doodle: the game draws a stick figure instead
  })));
}

// Load the real painting image from Wikimedia Commons; call onReady(texture) when it's ready.
// Until then (or if it can't load) the painting keeps its code-drawn version.
const artCache: Partial<Record<ArtKey, THREE.Texture>> = {};
export function loadRealArt(key: ArtKey, onReady: (tex: THREE.Texture) => void) {
  const cached = artCache[key];
  if (cached) { onReady(cached); return; }
  textureLoader.load(ART[key].url, (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    artCache[key] = tex;
    onReady(tex);
  }, undefined, () => {});
}
