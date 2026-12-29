/* =====================================================================
   GUARDS — dog guards with flashlights: building, seeing, chasing
   ===================================================================== */
import * as THREE from 'three';
import { CELL, GREY_DOG_HEIGHT, GUARD, SHIBA_HEIGHT } from './config';
import { textureLoader } from './art';
import { lineOfSight, resolveCollisions } from './collision';
import { canvasTexture, drawIcon } from './drawings';
import { caught } from './gameplay';
import { M, mat, part } from './materials';
import { models, placeModel, type ModelName } from './models';
import { Sound } from './sound';
import { game } from './state';
import type { DogKind, Guard, GuardState } from './types';
import { angleDiff, asset, flatDist } from './utils';

// "!" and "?" bubbles above the guards (each one drawn once, then reused)
const iconCache: Record<string, THREE.Texture> = {};
function iconTexture(text: string, bg: string) {
  if (iconCache[text]) return iconCache[text];
  return (iconCache[text] = canvasTexture(drawIcon(text, bg)));
}

// The dog models have no skeleton, so their legs are bent in the vertex shader instead.
// These numbers (measured on the 1 m tall models) say where the hips, legs and tail are.
interface DogInfo {
  model: ModelName; height: number; hipY: number; blend: number; frontZ: number; backZ: number;
  tailZ: number; tailY: number; swing: number; texture?: string;
  mouth: [number, number];   // where the flashlight goes: [metres below the tip of the nose, metres back from it]
}
const DOGS: Record<DogKind, DogInfo> = {
  shiba:   { model: 'shiba',   height: SHIBA_HEIGHT,    hipY: 0.28, blend: 0.16, frontZ: 0.25, backZ: -0.12, tailZ: -0.42, tailY: 0.25, swing: 0.55, mouth: [0.06, 0] },
  greyDog: { model: 'greyDog', height: GREY_DOG_HEIGHT, hipY: 0.30, blend: 0.16, frontZ: 0.12, backZ: -0.33, tailZ: -0.37, tailY: 0.33, swing: 0.55, mouth: [0.13, 0.1] },
  // same puppy model, light tan fur
  tanDog:  { model: 'greyDog', height: GREY_DOG_HEIGHT, hipY: 0.30, blend: 0.16, frontZ: 0.12, backZ: -0.33, tailZ: -0.37, tailY: 0.33, swing: 0.55, mouth: [0.13, 0.1], texture: asset('assets/models/tan_dog.jpg') },
};
export const DOG_ORDER: DogKind[] = ['shiba', 'greyDog', 'tanDog'];   // used when a guard doesn't say which dog it is

// Extra fur textures (the tan puppy)
const dogTextures: Record<string, THREE.Texture> = {};
let dogTexturesLoading: Promise<unknown> | null = null;
export function loadDogTextures() {
  return dogTexturesLoading ||= Promise.all(Object.values(DOGS).filter(d => d.texture).map(d => textureLoader.loadAsync(d.texture!).then(tex => {
    tex.flipY = false;                       // same convention as textures inside .glb files
    tex.colorSpace = THREE.SRGBColorSpace;
    dogTextures[d.texture!] = tex;
  }).catch(() => {})));
}

// Copy a material and teach it to swing the legs (diagonal pairs) and wag the tail
function makeWalkingMaterial(base: THREE.Material, dog: DogInfo, uniforms: Guard['walk']) {
  const f = (n: number) => n.toFixed(3);
  const m = base.clone();
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uPhase; uniform float uAmount; uniform float uWag;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        {
          // legs: everything below the hips swings forwards and backwards
          float legW = smoothstep(${f(dog.hipY)}, ${f(dog.hipY - dog.blend)}, position.y);
          float front = position.z > ${f((dog.frontZ + dog.backZ) / 2)} ? 1.0 : -1.0;
          float side = position.x > 0.0 ? 1.0 : -1.0;
          float ang = sin(uPhase + (side * front > 0.0 ? 0.0 : 3.14159)) * ${f(dog.swing)} * uAmount * legW;
          vec3 hip = vec3(0.0, ${f(dog.hipY)}, front > 0.0 ? ${f(dog.frontZ)} : ${f(dog.backZ)});
          vec3 q = transformed - hip;
          transformed = hip + vec3(q.x, q.y * cos(ang) - q.z * sin(ang), q.y * sin(ang) + q.z * cos(ang));
          // tail: wags side to side
          float tailW = smoothstep(${f(dog.tailZ)}, ${f(dog.tailZ - 0.08)}, position.z) * step(${f(dog.tailY)}, position.y);
          float wa = uWag * tailW;
          vec3 base = vec3(0.0, position.y, ${f(dog.tailZ)});
          vec3 t = transformed - base;
          transformed = base + vec3(t.x * cos(wa) + t.z * sin(wa), t.y, -t.x * sin(wa) + t.z * cos(wa));
        }`);
  };
  m.customProgramCacheKey = () => 'walking-' + dog.model;
  return m;
}

// Find the top of the head, the head width and the tip of the nose on a dog model
const dogShapes: Record<string, { headTop: THREE.Vector3; headWidth: number; nose: THREE.Vector3 }> = {};
function measureDog(name: ModelName) {
  if (dogShapes[name]) return dogShapes[name];
  const pts: THREE.Vector3[] = [];
  const v = new THREE.Vector3();
  const model = models[name]!;
  model.updateMatrixWorld(true);
  model.traverse(o => {
    if (!(o instanceof THREE.Mesh)) return;
    const pos = o.geometry.attributes.position;
    for (let i = 0; i < pos.count; i += 3) pts.push(v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).clone());
  });
  const top = pts.filter(p => p.y > 0.8 && p.z > -0.1);      // the head is at the front (+Z); skip the tail
  const head = pts.filter(p => p.y > 0.6 && p.z > -0.1);
  const muzzle = pts.filter(p => p.y > 0.45 && p.y < 0.75);
  const avg = (list: THREE.Vector3[], k: 'x' | 'z') => list.reduce((a, p) => a + p[k], 0) / list.length;
  const nose = muzzle.reduce((a, p) => (p.z > a.z ? p : a), muzzle[0]);
  dogShapes[name] = {
    headTop: new THREE.Vector3(avg(top, 'x'), 0.84, avg(top, 'z')),
    headWidth: Math.max(...head.map(p => p.x)) - Math.min(...head.map(p => p.x)),
    nose,
  };
  return dogShapes[name];
}

// A dog guard (Shiba or puppy) in a police hat, holding a flashlight in its mouth.
// (If the model can't load, it falls back to a dog made of simple shapes.)
export function buildGuard(kind: DogKind = 'shiba') {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const legs: THREE.Mesh[] = [];
  let torchAt: THREE.Vector3;
  const walk = { uPhase: { value: 0 }, uAmount: { value: 0 }, uWag: { value: 0 } };
  let dogInfo = DOGS[kind] || DOGS.shiba;
  // a dog whose model file is missing becomes a Shiba
  if (!models[dogInfo.model]) dogInfo = DOGS.shiba;

  const template = models[dogInfo.model];
  if (template) {
    const H = dogInfo.height;
    const dog = template.clone();
    dog.scale.setScalar(H);
    const fur = dogInfo.texture && dogTextures[dogInfo.texture];
    dog.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return;
      o.material = makeWalkingMaterial(o.material, dogInfo, walk);
      if (fur) o.material.map = fur;          // other fur colour
    });
    body.add(dog);
    const shape = measureDog(dogInfo.model);
    const hatScale = (shape.headWidth * H * 0.75) / 0.62;   // the hat model is 0.62 m wide
    placeModel('policeHat', shape.headTop.x * H, shape.headTop.y * H, shape.headTop.z * H, 0, body, hatScale);
    torchAt = shape.nose.clone().multiplyScalar(H);
    torchAt.y -= dogInfo.mouth[0];
    torchAt.z -= dogInfo.mouth[1];
  } else {
    const orange = mat(0xd9894a), cream = mat(0xf3e6d0), navy = mat(0x2a3f73);
    part(new THREE.SphereGeometry(0.4, 10, 8), orange, 0, 0.5, -0.1, body).scale.set(0.9, 0.85, 1.3);
    part(new THREE.SphereGeometry(0.33, 10, 8), orange, 0, 0.85, 0.35, body);
    part(new THREE.SphereGeometry(0.17, 8, 6), cream, 0, 0.75, 0.6, body).scale.set(1.3, 0.8, 1);
    part(new THREE.SphereGeometry(0.05, 6, 5), M.black, 0, 0.8, 0.75, body);
    for (const s of [-1, 1]) {
      part(new THREE.ConeGeometry(0.1, 0.2, 5), orange, s * 0.18, 1.15, 0.33, body);
      part(new THREE.SphereGeometry(0.04, 6, 5), M.black, s * 0.12, 0.92, 0.63, body);
    }
    part(new THREE.CylinderGeometry(0.26, 0.24, 0.14, 12), navy, 0, 1.15, 0.33, body);
    for (const [lx, lz] of [[-0.18, 0.25], [0.18, 0.25], [-0.18, -0.35], [0.18, -0.35]]) {
      const leg = part(new THREE.CylinderGeometry(0.08, 0.09, 0.28, 8), orange, lx, 0.14, lz, root);
      leg.userData.base = leg.position.clone();
      legs.push(leg);
    }
    torchAt = new THREE.Vector3(0, 0.7, 0.78);
  }

  // Flashlight held in the mouth
  const torch = new THREE.Group();
  torch.position.copy(torchAt);
  body.add(torch);
  if (!placeModel('flashlight', 0, -0.06, 0.1, 0, torch)) {   // simple shapes if the model can't load
    part(new THREE.CylinderGeometry(0.045, 0.06, 0.28, 8), mat(0x50565e), 0, 0, 0.08, torch).rotation.x = Math.PI / 2;
    part(new THREE.CylinderGeometry(0.062, 0.062, 0.02, 10), new THREE.MeshStandardMaterial({ color: 0xfff1b0, emissive: 0xffe08a, emissiveIntensity: 2 }), 0, 0, 0.23, torch).rotation.x = Math.PI / 2;
  }

  // The flashlight beam: a see-through fan on the floor that shows exactly how far he can see.
  // It lives on `look`, which turns separately from the body so the beam can sweep.
  const look = new THREE.Group();
  root.add(look);
  const coneGeo = new THREE.CircleGeometry(GUARD.viewDistance, 24, -Math.PI / 2 - GUARD.viewAngle, GUARD.viewAngle * 2);
  coneGeo.rotateX(-Math.PI / 2);
  const coneMat = new THREE.MeshBasicMaterial({ color: 0xffe39a, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending });
  const cone = new THREE.Mesh(coneGeo, coneMat);
  cone.position.y = 0.04;
  look.add(cone);

  const icon = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTexture('!', '#e0352b'), depthTest: false }));
  icon.position.y = (DOGS[kind] || DOGS.shiba).height + 0.75;
  icon.visible = false;
  icon.renderOrder = 10;
  root.add(icon);

  return { root, body, legs, walk, look, coneMat, icon, iconPop: 0 };
}

// ---- Path finding: shortest route through open squares (breadth-first search) ----
const cellOf = (v: THREE.Vector3) => ({ c: Math.round(v.x / CELL), r: Math.round(v.z / CELL) });
// The nearest square a guard can stand in: normally the one you're in, but when that
// square holds a statue (you're hugging it), the open square on your side of it.
function openCellOf(v: THREE.Vector3) {
  const level = game.level, here = cellOf(v);
  if (!level.blocked(here.c, here.r)) return here;
  let best = here, bestDist = Infinity;
  for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const c = here.c + dc, r = here.r + dr;
    const d = Math.hypot(v.x - c * CELL, v.z - r * CELL);
    if (!level.blocked(c, r) && d < bestDist) { best = { c, r }; bestDist = d; }
  }
  return best;
}
function findPath(from: { c: number; r: number }, to: { c: number; r: number }) {
  const level = game.level;
  if (from.c === to.c && from.r === to.r) return [];
  const W = level.W, key = (c: number, r: number) => r * W + c;
  const startKey = key(from.c, from.r), goalKey = key(to.c, to.r);
  const prev = new Map([[startKey, -1]]);
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift()!;
    if (cur.c === to.c && cur.r === to.r) break;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c = cur.c + dc, r = cur.r + dr, k = key(c, r);
      if (prev.has(k) || (level.blocked(c, r) && k !== goalKey)) continue;
      prev.set(k, key(cur.c, cur.r));
      queue.push({ c, r });
    }
  }
  if (!prev.has(goalKey)) return [];
  const path: THREE.Vector3[] = [];
  for (let k = goalKey; k !== startKey; k = prev.get(k)!) path.unshift(new THREE.Vector3((k % W) * CELL, 0, Math.floor(k / W) * CELL));
  return path;
}

// Can this guard see the target? (in the flashlight cone, and nothing in between)
function canSee(g: Guard, target: THREE.Vector3) {
  const pos = g.root.position;
  const dx = target.x - pos.x, dz = target.z - pos.z, d = Math.hypot(dx, dz);
  if (d < 1.0) return lineOfSight(pos, target);      // bumped right into him
  if (d > GUARD.viewDistance) return false;
  if (Math.abs(angleDiff(g.lookYaw, Math.atan2(dx, dz))) > GUARD.viewAngle) return false;
  return lineOfSight(pos, target);
}

function showIcon(g: Guard, text: string, bg: string) {
  g.icon.material.map = iconTexture(text, bg);
  g.icon.visible = true;
  g.iconPop = 1;
}

function setGuardState(g: Guard, s: GuardState) {
  g.state = s;
  if (s === 'alert') { g.timer = GUARD.alertTime; showIcon(g, '!', '#e0352b'); Sound.play('bark'); }
  if (s === 'chase') { g.timer = GUARD.chaseTime; g.lastSeen = game.time; }
  if (s === 'search') { g.timer = 1.4; showIcon(g, '?', '#e0a020'); Sound.play('huh'); }
  if (s === 'patrol' || s === 'return') g.icon.visible = false;
  const angry = s === 'alert' || s === 'chase';
  g.coneMat.color.setHex(angry ? 0xff4a3a : s === 'search' ? 0xffb040 : 0xffe39a);
}

// Walk towards a goal, following a path around walls
function moveGuard(g: Guard, goal: THREE.Vector3, speed: number, dt: number) {
  const pos = g.root.position;
  const goalCell = openCellOf(goal), goalKey = goalCell.c + ',' + goalCell.r;
  g.repath -= dt;
  if (goalKey !== g.goalKey || g.repath <= 0) {
    g.path = findPath(openCellOf(pos), goalCell);
    if (!game.level.blocked(cellOf(goal).c, cellOf(goal).r)) g.path.pop();   // walk to the exact goal for the last bit (unless it's beside a statue: go around first)
    g.goalKey = goalKey;
    g.repath = 0.5;
  }
  while (g.path.length && flatDist(pos, g.path[0]) < 0.3) g.path.shift();
  const target = g.path.length ? g.path[0] : goal;
  const dx = target.x - pos.x, dz = target.z - pos.z, d = Math.hypot(dx, dz);
  if (d < 0.05) return;
  const step = Math.min(d, speed * dt);
  pos.x += (dx / d) * step;
  pos.z += (dz / d) * step;
  resolveCollisions(pos, GUARD.radius);
  g.yaw += angleDiff(g.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 8);
}

export function updateGuards(dt: number) {
  const level = game.level, time = game.time;
  const player = game.raccoon.root.position;
  const canCatch = !level.respawning && time > level.safeUntil;
  for (const g of level.guards) {
    const pos = g.root.position;
    const sees = canCatch && canSee(g, player);
    let goal: THREE.Vector3 | null = null, speed = 0;

    if (g.state === 'patrol' || g.state === 'return') {
      goal = g.route[g.wp];
      speed = GUARD.speed;
      if (flatDist(pos, goal) < 0.25) {                 // reached a waypoint: on to the next
        g.state = 'patrol';
        g.wp = (g.wp + 1) % g.route.length;
        goal = g.route[g.wp];
      }
      if (sees) setGuardState(g, 'alert');
    } else if (g.state === 'alert') {                   // "!" — freeze and stare
      g.timer -= dt;
      g.yaw += angleDiff(g.yaw, Math.atan2(player.x - pos.x, player.z - pos.z)) * Math.min(1, dt * 10);
      if (g.timer <= 0) setGuardState(g, 'chase');
    } else if (g.state === 'chase') {
      goal = player;
      speed = GUARD.chaseSpeed;
      g.timer -= dt;
      if (sees) g.lastSeen = time;
      if (canCatch && flatDist(pos, player) < GUARD.catchDistance) { caught('A Shiba guard caught you!'); return; }
      if (time - g.lastSeen > GUARD.giveUpTime || g.timer <= 0) setGuardState(g, 'search');
    } else if (g.state === 'search') {                  // "?" — look around, then go back
      g.timer -= dt;
      if (sees) setGuardState(g, 'alert');
      else if (g.timer <= 0) setGuardState(g, 'return');
    }

    if (goal) moveGuard(g, goal, speed, dt);

    // Where the flashlight points
    if (g.state === 'patrol' || g.state === 'return') g.lookYaw = g.yaw + Math.sin(time * 1.3 + g.phase) * GUARD.sweep;
    else if (g.state === 'search') g.lookYaw = g.yaw + Math.sin(time * 3.5) * 0.9;
    else g.lookYaw = g.yaw;
    g.root.rotation.y = g.yaw;
    g.look.rotation.y = g.lookYaw - g.yaw;
    animateGuard(g, dt, goal ? speed : 0);
  }
}

// Dog trot, startled hop and the popping "!" bubble
function animateGuard(g: Guard, dt: number, speed: number) {
  const time = game.time;
  g.blend += ((speed > 0 ? 1 : 0) - g.blend) * Math.min(1, dt * 8);
  if (speed > 0) g.step += dt * (5 + speed * 2.5);
  const ph = g.step, b = g.blend;
  g.body.position.y = Math.abs(Math.sin(ph)) * 0.06 * b;
  g.body.rotation.z = Math.sin(ph) * 0.1 * b;
  g.body.rotation.x = Math.sin(ph * 2) * 0.05 * b;    // little rocking trot
  if (g.state === 'alert') g.body.position.y = Math.sin((1 - g.timer / GUARD.alertTime) * Math.PI) * 0.25;
  // legs & tail (bent in the shader)
  g.walk.uPhase.value = ph;
  g.walk.uAmount.value = b;
  g.walk.uWag.value = Math.sin(time * (g.state === 'chase' ? 22 : 12)) * (0.25 + b * 0.25);
  const offsets = [0, Math.PI, Math.PI, 0];
  g.legs.forEach((leg, i) => {
    const a = ph + offsets[i];
    leg.position.y = leg.userData.base.y + Math.max(0, Math.sin(a)) * 0.08 * b;
    leg.position.z = leg.userData.base.z + Math.cos(a) * 0.08 * b;
  });
  if (g.icon.visible) {
    g.iconPop = Math.max(0, g.iconPop - dt * 4);
    const s = 0.6 + Math.sin(g.iconPop * Math.PI) * 0.4 + (g.state === 'chase' ? Math.sin(time * 10) * 0.05 : 0);
    g.icon.scale.set(s, s, 1);
  }
}

// Send every guard back to the start of its route
export function resetGuards() {
  for (const g of game.level.guards) {
    g.root.position.copy(g.home.pos);
    g.yaw = g.home.yaw;
    g.wp = 1;
    g.path = [];
    g.goalKey = '';
    setGuardState(g, 'patrol');
  }
}
