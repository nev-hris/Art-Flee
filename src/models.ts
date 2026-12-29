/* =====================================================================
   3D MODELS — loaded from public/assets/models/
   If a model can't load, every prop falls back to simple shapes.
   ===================================================================== */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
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
  flashlight: 'assets/models/flashlight.glb',        // held in the guards' mouths (made in Blender)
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
  flashlight: { rotateY: Math.PI, width: 0.4 },   // width = its length here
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

// Load the given models (each one only once, however often it's asked for).
// Every level asks for just the models it uses (see loading.ts).
const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);   // the models are compressed (much smaller downloads)
const loading: Partial<Record<ModelName, Promise<void>>> = {};
export function loadModels(names: ModelName[]) {
  return Promise.all(names.map(name => loading[name] ||= loadOne(name)));
}
async function loadOne(name: ModelName) {
  const url = MODEL_FILES[name];
  try {
    const gltf = await loader.loadAsync(asset(url));
    gltf.scene.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return;
      o.castShadow = true; o.receiveShadow = true;
      o.geometry.userData.shared = true;           // don't throw away between levels
      if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
    });
    if (name === 'bench') splitPillows(gltf.scene);
    const fix = MODEL_FIX[name];
    models[name] = fix ? fixModel(gltf.scene, fix) : gltf.scene;
  } catch (e) { console.warn('Could not load', url, e); }
}

// The sofa is one mesh painted from a palette texture. Its pillows are the parts that use
// the teal side of the texture (u > 0.2), so copy those triangles into their own mesh
// named 'pillows'. level.ts then gives each sofa a different pillow colour.
function splitPillows(scene: THREE.Object3D) {
  let mesh: THREE.Mesh | null = null;
  scene.traverse(o => { if (o instanceof THREE.Mesh) mesh = o; });
  if (!mesh) return;
  const sofa = mesh as THREE.Mesh;
  const geo = sofa.geometry, uv = geo.attributes.uv, index = geo.index;
  const count = index ? index.count : geo.attributes.position.count;
  const corner = (i: number) => (index ? index.getX(i) : i);
  const sofaTris: number[] = [], pillowTris: number[] = [];
  for (let i = 0; i < count; i += 3) {                     // one triangle at a time
    const ids = [corner(i), corner(i + 1), corner(i + 2)];
    const isPillow = ids.every(id => uv.getX(id) > 0.2);
    (isPillow ? pillowTris : sofaTris).push(...ids);
  }
  // Two meshes that share the same vertices, each drawing only its own triangles
  const pick = (ids: number[]) => {
    const g = new THREE.BufferGeometry();
    for (const [key, attr] of Object.entries(geo.attributes)) g.setAttribute(key, attr);
    g.setIndex(ids);
    g.userData.shared = true;
    return g;
  };
  sofa.geometry = pick(sofaTris);
  const pillows = new THREE.Mesh(pick(pillowTris), sofa.material);
  pillows.name = 'pillows';
  pillows.castShadow = pillows.receiveShadow = true;
  pillows.position.copy(sofa.position); pillows.quaternion.copy(sofa.quaternion); pillows.scale.copy(sofa.scale);
  sofa.parent!.add(pillows);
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
