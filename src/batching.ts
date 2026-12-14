/* =====================================================================
   BATCHING — joins many small pieces that never move into a few big ones.
   Phones slow down when they get lots of separate "draw this" requests
   per frame, so every piece sharing a material becomes one mesh.
   Nothing looks different: the pieces just travel to the graphics chip together.
   ===================================================================== */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Merge every mesh inside `root` that uses the same material into one mesh.
// Anything inside a group listed in `keep` is left alone (things that move or change).
export function mergeStatic(root: THREE.Object3D, keep: Set<THREE.Object3D> = new Set()) {
  root.updateMatrixWorld(true);
  const toRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const batches = new Map<string, { material: THREE.Material; shadow: boolean; meshes: THREE.Mesh[] }>();

  const visit = (o: THREE.Object3D) => {
    if (keep.has(o)) return;
    if (o instanceof THREE.Mesh && !(o instanceof THREE.SkinnedMesh) && !Array.isArray(o.material) && o.visible) {
      const key = o.material.uuid + (o.castShadow ? '|s' : '');
      const b = batches.get(key) || batches.set(key, { material: o.material, shadow: o.castShadow, meshes: [] }).get(key)!;
      b.meshes.push(o);
    }
    o.children.forEach(visit);
  };
  root.children.forEach(visit);

  for (const { material, shadow, meshes } of batches.values()) {
    if (meshes.length < 2) continue;
    const geos = meshes.map(m => {
      const g = m.geometry.clone();
      for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
      if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);   // every piece needs an index list to be joined
      return g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(toRoot, m.matrixWorld));
    });
    // Pieces must all have the same kinds of data to be joined; skip a batch that doesn't
    const names = Object.keys(geos[0].attributes).sort().join();
    if (geos.some(g => Object.keys(g.attributes).sort().join() !== names)) { geos.forEach(g => g.dispose()); continue; }
    const merged = mergeGeometries(geos);
    geos.forEach(g => g.dispose());
    if (!merged) continue;
    const big = new THREE.Mesh(merged, material);
    big.castShadow = shadow;
    big.receiveShadow = true;
    root.add(big);
    for (const m of meshes) {
      m.removeFromParent();
      if (!m.geometry.userData.shared) m.geometry.dispose();
    }
  }
}
