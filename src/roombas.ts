/* =====================================================================
   ROOMBAS — drive diagonally and bounce off anything they hit.
   Touching one sends you back to the last checkpoint.
   (They are built in level.ts, from the "O" squares on the map.)
   ===================================================================== */
import { CELL, PLAYER_RADIUS, ROOMBA } from './config';
import { resolveCollisions } from './collision';
import { caught } from './gameplay';
import { game } from './state';
import { angleDiff, clamp, flatDist } from './utils';

export function updateRoombas(dt: number) {
  const level = game.level, time = game.time;
  const player = game.raccoon.root.position;
  const canCatch = !level.respawning && time > level.safeUntil;
  const maxX = (level.W - 1) * CELL, maxZ = (level.H - 1) * CELL;
  for (const rb of level.roombas) {
    const pos = rb.root.position;
    pos.x += rb.vx * dt;
    pos.z += rb.vz * dt;
    const bx = pos.x, bz = pos.z;
    resolveCollisions(pos, ROOMBA.radius);
    const pushX = pos.x - bx, pushZ = pos.z - bz;           // a wall pushed us back: bounce
    if (Math.abs(pushX) > 1e-5) rb.vx = Math.sign(pushX) * Math.abs(rb.vx);
    if (Math.abs(pushZ) > 1e-5) rb.vz = Math.sign(pushZ) * Math.abs(rb.vz);
    if (pos.x < 0 || pos.x > maxX) { rb.vx = pos.x < 0 ? Math.abs(rb.vx) : -Math.abs(rb.vx); pos.x = clamp(pos.x, 0, maxX); }
    if (pos.z < 0 || pos.z > maxZ) { rb.vz = pos.z < 0 ? Math.abs(rb.vz) : -Math.abs(rb.vz); pos.z = clamp(pos.z, 0, maxZ); }

    rb.yaw += angleDiff(rb.yaw, Math.atan2(rb.vx, rb.vz)) * Math.min(1, dt * 6);
    rb.root.rotation.y = rb.yaw;
    rb.body.position.y = Math.abs(Math.sin(time * 9 + rb.phase)) * 0.025;   // bumpy little ride
    rb.led.visible = Math.sin(time * 6 + rb.phase) > 0;

    if (canCatch && flatDist(pos, player) < ROOMBA.radius + PLAYER_RADIUS - 0.1) caught('Bonked by a Roomba!', 'bonk');
  }
}
