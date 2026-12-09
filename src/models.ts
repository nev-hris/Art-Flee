/* =====================================================================
   3D MODELS — loaded from public/assets/models/
   If a model can't load, every prop falls back to simple shapes.
   ===================================================================== */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { levelGroup } from './scene';
import { asset } from './utils';

const MODEL_FILES = {
  bench:      'assets/models/kk_couch_pillows.glb',  // KayKit Furniture Bits (recoloured crimson velvet)
  plant:      'assets/models/kk_cactus_medium_A.glb',// KayKit
  plantSmall: 'assets/models/kk_cactus_small_A.glb', // KayKit
  lamp:       'assets/models/kk_lamp_standing.glb',  // KayKit
  armchair:   'assets/models/kk_armchair.glb',       // KayKit (teal)
  cabinet:    'assets/models/kk_cabinet_medium_decorated.glb', // KayKit
  roomba:     'assets/models/roomba.glb',            // low poly vacuum cleaner
  policeHat:  'assets/models/police_hat.glb',        // police hat for the Shiba guards
  raccoon:    'assets/models/raccoon.glb',           // the main character (made in Blender)
  shiba:      'assets/models/shiba.glb',             // Shiba guard (1 m tall, faces forward)
  greyDog:    'assets/models/grey_dog.glb',          // grey puppy guard (1 m tall, faces forward)
};
export type ModelName = keyof typeof MODEL_FILES;

// Some downloaded models face sideways or come in odd sizes. This turns them to
// face forward (+Z), scales them to a set width and stands them on the ground.
const MODEL_FIX: Partial<Record<ModelName, { rotateY: number; width: number }>> = {
  roomba:    { rotateY: -Math.PI / 2, width: 0.85 },
  policeHat: { rotateY: -Math.PI / 2, width: 0.62 },
};
function fixModel(model: THREE.Object3D, fix: { rotateY: number; width: number }) {
  model.rotation.y = fix.rotateY || 0;
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  model.scale.setScalar(fix.width / Math.max(size.x, size.z));
  box.setFromObject(model);
  const center = box.getCenter(new THREE.Vector3());
  model.position.set(-center.x, -box.min.y, -center.z);
  const wrapper = new THREE.Group();
  wrapper.add(model);
  return wrapper;
}

// The loaded models, by name (a name is missing if its file couldn't load)
export const models: Partial<Record<ModelName, THREE.Object3D>> = {};

export async function loadModels() {
  const loader = new GLTFLoader();
  await Promise.all(Object.entries(MODEL_FILES).map(async ([name, url]) => {
    try {
      const gltf = await loader.loadAsync(asset(url));
      gltf.scene.traverse(o => {
        if (!(o instanceof THREE.Mesh)) return;
        o.castShadow = true; o.receiveShadow = true;
        o.geometry.userData.shared = true;           // don't throw away between levels
        if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
      });
      const fix = MODEL_FIX[name as ModelName];
      models[name as ModelName] = fix ? fixModel(gltf.scene, fix) : gltf.scene;
    } catch (e) { console.warn('Could not load', url, e); }
  }));
}

// Put a copy of a loaded model in the scene. Returns null if it isn't loaded.
export function placeModel(name: ModelName, x: number, y: number, z: number, rotY = 0, parent: THREE.Object3D | null = null, scale = 1) {
  const template = models[name];
  if (!template) return null;
  const m = template.clone();
  m.position.set(x, y, z);
  m.rotation.y = rotY;
  m.scale.setScalar(scale);
  (parent || levelGroup).add(m);
  return m;
}
