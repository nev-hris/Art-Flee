/* =====================================================================
   COLLISIONS — keeps the raccoon, guards and roombas out of the walls
   ===================================================================== */
import * as THREE from 'three';
import { game } from './state';
import { clamp, flatDist } from './utils';

// Push a circle (the raccoon, a guard, a roomba) out of any wall boxes it overlaps
export function resolveCollisions(pos: THREE.Vector3, radius: number) {
  for (let pass = 0; pass < 2; pass++) {
    for (const b of game.level.walls) {
      if (!b.solid) continue;
      const cx = clamp(pos.x, b.minX, b.maxX), cz = clamp(pos.z, b.minZ, b.maxZ);
      const dx = pos.x - cx, dz = pos.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= radius * radius) continue;
      if (d2 > 1e-8) {
        const d = Math.sqrt(d2);
        pos.x += (dx / d) * (radius - d);
        pos.z += (dz / d) * (radius - d);
      } else {
        // centre is inside the box: push out the shortest way
        const opts: [number, 'x' | 'z', number][] = [
          [pos.x - b.minX, 'x', b.minX - radius], [b.maxX - pos.x, 'x', b.maxX + radius],
          [pos.z - b.minZ, 'z', b.minZ - radius], [b.maxZ - pos.z, 'z', b.maxZ + radius]];
        opts.sort((a, c) => a[0] - c[0]);
        pos[opts[0][1]] = opts[0][2];
      }
    }
  }
}

// Is there a clear line between two points? (walls, closed doors and props block it, ropes don't)
export function lineOfSight(a: THREE.Vector3, b: THREE.Vector3) {
  const steps = Math.ceil(flatDist(a, b) / 0.25);
  for (let i = 1; i < steps; i++) {
    const t = i / steps, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
    for (const w of game.level.walls) {
      if (w.solid && !w.seeThrough && x > w.minX && x < w.maxX && z > w.minZ && z < w.maxZ) return false;
    }
  }
  return true;
}
