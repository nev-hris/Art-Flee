/* =====================================================================
   THE RACCOON — building it, moving it and animating it with code
   ===================================================================== */
import * as THREE from 'three';
import { PLAYER_RADIUS, PLAYER_SPEED, RACCOON_HEIGHT, SPRINT_SPEED, TURN_SPEED } from './config';
import { intro } from './camera';
import { resolveCollisions } from './collision';
import { input, joy, touch } from './input';
import { M, part } from './materials';
import { scene } from './scene';
import { Sound, type SoundHandle } from './sound';
import { game } from './state';
import type { Painting, Raccoon } from './types';
import { angleDiff, clamp, flatDist } from './utils';

// A raccoon made from simple shapes, used until your Blender model has loaded
function buildRaccoon(): Raccoon {
  const root = new THREE.Group();       // moves around the level & turns
  const body = new THREE.Group();       // bounces & wobbles
  root.add(body);

  const torso = part(new THREE.SphereGeometry(0.34, 10, 8), M.fur, 0, 0.4, 0, body);
  torso.scale.set(1, 0.85, 1.15);
  part(new THREE.SphereGeometry(0.26, 10, 8), M.furLight, 0, 0.35, 0.12, body).scale.set(0.9, 0.8, 1);

  const head = new THREE.Group();
  head.position.set(0, 0.72, 0.26);
  body.add(head);
  part(new THREE.SphereGeometry(0.27, 10, 8), M.fur, 0, 0, 0, head).scale.set(1.1, 0.95, 1);
  part(new THREE.SphereGeometry(0.12, 8, 6), M.furLight, -0.17, -0.06, 0.12, head);
  part(new THREE.SphereGeometry(0.12, 8, 6), M.furLight, 0.17, -0.06, 0.12, head);
  part(new THREE.SphereGeometry(0.2, 10, 6), M.furDark, 0, 0.03, 0.12, head).scale.set(1.45, 0.5, 0.9);   // bandit mask
  for (const s of [-1, 1]) {
    part(new THREE.SphereGeometry(0.055, 8, 6), M.white, s * 0.1, 0.05, 0.27, head);
    part(new THREE.SphereGeometry(0.03, 6, 5), M.black, s * 0.1, 0.05, 0.315, head);
    const ear = part(new THREE.ConeGeometry(0.09, 0.17, 5), M.fur, s * 0.17, 0.22, -0.02, head);
    ear.rotation.z = -s * 0.35;
    const inner = part(new THREE.ConeGeometry(0.05, 0.1, 5), M.furDark, s * 0.165, 0.2, 0.02, head);
    inner.rotation.z = -s * 0.35;
  }
  part(new THREE.SphereGeometry(0.11, 8, 6), M.furLight, 0, -0.07, 0.26, head).scale.set(1, 0.8, 1.3);
  part(new THREE.SphereGeometry(0.045, 6, 5), M.black, 0, -0.04, 0.4, head);

  // Feet live on the root so they stay on the ground while the body bounces
  const feet: THREE.Mesh[] = [];
  const footSpots = [[-0.16, 0.18], [0.16, 0.18], [-0.16, -0.16], [0.16, -0.16]];
  for (const [fx, fz] of footSpots) {
    const foot = part(new THREE.SphereGeometry(0.09, 8, 6), M.furDark, fx, 0.07, fz, root);
    foot.scale.set(1, 0.7, 1.3);
    foot.userData.base = foot.position.clone();
    feet.push(foot);
  }

  // Tail: a chain of nested pivots, so bending each one curls the whole tail
  const tailBase = new THREE.Group();
  tailBase.position.set(0, 0.4, -0.36);
  tailBase.rotation.x = 0.5;
  body.add(tailBase);
  const tailPivots: THREE.Group[] = [];
  let parent = tailBase;
  for (let i = 0; i < 6; i++) {
    const pivot = new THREE.Group();
    pivot.position.z = i === 0 ? 0 : -0.13;
    pivot.rotation.x = 0.1;
    parent.add(pivot);
    const seg = part(new THREE.SphereGeometry(0.12 - i * 0.008, 8, 6), i % 2 ? M.furDark : M.fur, 0, 0, -0.07, pivot);
    seg.scale.set(1, 1, 1.3);
    tailPivots.push(pivot);
    parent = pivot;
  }

  // Stolen paintings get strapped on here
  const loot = new THREE.Group();
  loot.position.set(0, 0.66, -0.1);
  body.add(loot);

  return { root, body, head, feet, tailPivots, loot };
}

// Your Blender raccoon. Its parts (shoe_L, hand_R, head…) are moved onto "pivots"
// placed where they should swing from (hips, wrists, neck), so code can animate them.
function buildRaccoonFromModel(template: THREE.Object3D): Raccoon {
  const root = new THREE.Group();
  const body = new THREE.Group();       // bounces & wobbles
  root.add(body);
  const model = template.clone();
  const box = new THREE.Box3().setFromObject(model);
  const s = RACCOON_HEIGHT / (box.max.y - box.min.y);
  const soles = new THREE.Box3().setFromObject(model, true).min.y;   // exact lowest point (the quick box above is a bit too big, which left him floating)
  model.scale.setScalar(s);
  model.position.set(-(box.min.x + box.max.x) / 2 * s, -soles * s, -(box.min.z + box.max.z) / 2 * s);
  body.add(model);
  root.updateMatrixWorld(true);

  // The eye texture's blue shine is painted very dark, and Blender shows it brighter than the
  // game would. Reading the texture the same way Blender does brings the lighter blue back.
  const irises = model.getObjectByName('irises');
  if (irises instanceof THREE.Mesh && irises.material.map) {
    irises.material.map.colorSpace = THREE.NoColorSpace;
    irises.material.map.needsUpdate = true;
  }

  const parts = (names: string[]) => names.map(n => model.getObjectByName(n)).filter((o): o is THREE.Object3D => !!o);
  const boxOf = (list: THREE.Object3D[]) => { const b = new THREE.Box3(); list.forEach(o => b.expandByObject(o)); return b; };
  const makePivot = (names: string[], at: 'top' | 'bottom') => {
    const list = parts(names);
    if (!list.length) return null;
    const b = boxOf(list);
    const pivot = new THREE.Group();
    pivot.position.set((b.min.x + b.max.x) / 2, at === 'top' ? b.max.y : b.min.y, (b.min.z + b.max.z) / 2);
    body.add(pivot);
    pivot.updateMatrixWorld(true);
    list.forEach(o => pivot.attach(o));      // attach() keeps each part exactly where it was
    return pivot;
  };

  const hands = [makePivot(['hand_L'], 'top'), makePivot(['hand_R'], 'top')];
  // the paintbrush goes with whichever hand is holding it
  const brush = parts(['handle', 'bristles']);
  let brushHand = -1;
  if (brush.length && hands[0] && hands[1]) {
    const bx = boxOf(brush).getCenter(new THREE.Vector3()).x;
    brushHand = Math.abs(hands[0].position.x - bx) < Math.abs(hands[1].position.x - bx) ? 0 : 1;
    brush.forEach(o => hands[brushHand]!.attach(o));
  }
  // Arms: if your model has separate sleeves called "arm_L" / "arm_R", each one gets a pivot
  // at the shoulder and its hand rides along on it, so the whole arm can swing and lift.
  // A pivot at the top of a limb (shoulder / hip): the middle of its top few centimetres.
  // "names[0]" is the limb itself; anything else listed (socks, shoes) rides along with it.
  const makeJoint = (names: string[]) => {
    const arm = model.getObjectByName(names[0]);
    if (!arm) return null;
    const pts: THREE.Vector3[] = [];
    arm.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return;
      const pos = o.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) pts.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld));
    });
    if (!pts.length) return null;
    const topY = Math.max(...pts.map(v => v.y));
    const band = pts.filter(v => v.y > topY - 0.08 * s);
    const shoulder = band.reduce((sum, v) => sum.add(v), new THREE.Vector3()).divideScalar(band.length);
    shoulder.y = topY;
    const pivot = new THREE.Group();
    pivot.position.copy(shoulder);
    body.add(pivot);
    pivot.updateMatrixWorld(true);
    parts(names).forEach(o => pivot.attach(o));
    return pivot;
  };
  // Legs: from the hip if your model has separate "leg_L" / "leg_R", otherwise just the socks & shoes
  const legs = [
    makeJoint(['leg_L', 'sock_L', 'shoe_L']) || makePivot(['sock_L', 'shoe_L'], 'top'),
    makeJoint(['leg_R', 'sock_R', 'shoe_R']) || makePivot(['sock_R', 'shoe_R'], 'top'),
  ];
  const hasHips = !!model.getObjectByName('leg_L');
  const arms = [makeJoint(['arm_L']), makeJoint(['arm_R'])];
  arms.forEach((arm, i) => { const hand = hands[i]; if (arm && hand) arm.attach(hand); });
  // The arm holding the brush lifts up while drawing (just the hand, if there's no separate arm)
  const brushArm = brushHand >= 0 ? (arms[brushHand] || hands[brushHand]) : null;
  const head = makePivot(['head', 'eyes', 'irises', 'eyebrows', 'nose', 'mouth middle line', 'smile'], 'bottom') || new THREE.Group();
  // tail: pivot at the end that touches the body (the front end, +Z)
  const tailParts = parts(['tail']);
  const tailPivots: THREE.Group[] = [];
  if (tailParts.length) {
    const b = boxOf(tailParts);
    const pivot = new THREE.Group();
    pivot.position.set((b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, b.max.z);
    body.add(pivot);
    pivot.updateMatrixWorld(true);
    tailParts.forEach(o => pivot.attach(o));
    tailPivots.push(pivot);
  }

  // Stolen paintings poke out of the top of the sack
  const loot = new THREE.Group();
  const sack = parts(['sack']);
  if (sack.length) { const b = boxOf(sack); loot.position.set((b.min.x + b.max.x) / 2, b.max.y - 0.05, (b.min.z + b.max.z) / 2); }
  else loot.position.set(0, RACCOON_HEIGHT * 0.5, -0.25);
  body.add(loot);

  return { root, body, head, legs, legSwing: hasHips ? 0.4 : 0.55, hands, arms, brushArm, feet: [], tailPivots, loot, isModel: true };
}

// Simple shapes until your model has loaded
game.raccoon = buildRaccoon();
game.raccoon.root.scale.setScalar(1.25);
scene.add(game.raccoon.root);

// Swap the simple-shapes raccoon for your Blender model
export function useRaccoonModel(template: THREE.Object3D) {
  scene.remove(game.raccoon.root);
  game.raccoon = buildRaccoonFromModel(template);
  scene.add(game.raccoon.root);
}

// Everything about the player that changes while playing
export const P = {
  vel: new THREE.Vector3(), yaw: Math.PI, yawVel: 0,
  walk: 0, blend: 0, tailBend: 0, squash: 0, stepIdx: 0,
  armRaise: 0,                                  // 0 = brush arm down, 1 = raised up to the painting
  swapping: false, moveTarget: null as THREE.Vector3 | null, stuckTime: 0,
  swapTarget: null as Painting | null,          // the painting you're standing next to
  scribbleTimer: 0,
  scribbleSound: null as SoundHandle | null,    // the looping scribble sound while you draw
};

// Put the raccoon back at the start of the level
export function resetPlayer() {
  const raccoon = game.raccoon;
  raccoon.root.visible = true;
  raccoon.root.position.copy(game.level.start);
  P.vel.set(0, 0, 0);
  P.yaw = Math.PI;               // face "up" the screen
  raccoon.root.rotation.y = P.yaw;
  P.moveTarget = null;
  P.swapping = false;
  P.swapTarget = null;
  raccoon.loot.clear();
}

// A rolled-up painting that pops onto the raccoon's back after each swap
export function addLootRoll() {
  const raccoon = game.raccoon;
  const n = raccoon.loot.children.length;
  const roll = new THREE.Group();
  const tube = part(new THREE.CylinderGeometry(0.06, 0.06, 0.55, 8), M.canvas, 0, 0, 0, roll);
  tube.rotation.z = Math.PI / 2;
  const band = part(new THREE.CylinderGeometry(0.066, 0.066, 0.06, 8), M.ribbon, 0, 0, 0, roll);
  band.rotation.z = Math.PI / 2;
  if (raccoon.isModel) {
    // small rolls poking out of the sack (kept low so they don't reach his head)
    roll.userData.size = 0.5;
    roll.position.set((n % 2 ? 1 : -1) * Math.ceil(n / 2) * 0.05, -0.02, 0);
    roll.rotation.set(0, 0, Math.PI / 2 + (n % 2 ? -0.3 : 0.3));
  } else {
    roll.position.set(0, n * 0.1, -n * 0.03);
    roll.rotation.y = (n % 2 ? -1 : 1) * 0.5;
  }
  roll.scale.setScalar(0.01);
  roll.userData.pop = 0;
  raccoon.loot.add(roll);
}

export function updatePlayer(dt: number) {
  const pos = game.raccoon.root.position;

  // ---- 1. Which way does the player want to go? ----
  let ix = 0, iz = 0;
  if (input.left) ix -= 1;
  if (input.right) ix += 1;
  if (input.up) iz -= 1;
  if (input.down) iz += 1;
  ix += joy.x; iz += joy.y;

  if (ix || iz) {
    P.moveTarget = null;                 // keyboard/joystick cancels click-to-move
  } else if (P.moveTarget) {
    const dx = P.moveTarget.x - pos.x, dz = P.moveTarget.z - pos.z, d = Math.hypot(dx, dz);
    if (d < 0.15) P.moveTarget = null;
    else { ix = dx / d; iz = dz / d; }
  }
  const len = Math.hypot(ix, iz);
  if (len > 1) { ix /= len; iz /= len; }
  if (P.swapping || intro.t < 0.5) { ix = 0; iz = 0; }   // busy drawing / camera still swooping in

  // ---- 2. Smoothly speed up / slow down, then move ----
  const k = Math.min(1, dt * 12);
  const topSpeed = (input.sprint || touch.sprint) ? SPRINT_SPEED : PLAYER_SPEED;
  P.vel.x += (ix * topSpeed - P.vel.x) * k;
  P.vel.z += (iz * topSpeed - P.vel.z) * k;
  const before = pos.clone();
  pos.x += P.vel.x * dt;
  pos.z += P.vel.z * dt;
  resolveCollisions(pos, PLAYER_RADIUS);

  // Give up on click-to-move if we're stuck against a wall
  if (P.moveTarget) {
    if (flatDist(before, pos) < PLAYER_SPEED * dt * 0.2) P.stuckTime += dt; else P.stuckTime = 0;
    if (P.stuckTime > 0.3) P.moveTarget = null;
  }

  // ---- 3. Turn to face the movement direction ----
  const speed = Math.hypot(P.vel.x, P.vel.z);
  let targetYaw = P.yaw;
  if (speed > 0.2) targetYaw = Math.atan2(P.vel.x, P.vel.z);
  if (P.swapping && P.swapTarget) targetYaw = P.swapTarget.faceYaw;
  const turn = angleDiff(P.yaw, targetYaw) * Math.min(1, dt * TURN_SPEED);
  P.yaw += turn;
  P.yawVel = turn / Math.max(dt, 1e-4);
  game.raccoon.root.rotation.y = P.yaw;

  animateRaccoon(dt, speed);
}

// How far the brush arm swings up while drawing (radians; about 2.3 = pointing forward and up)
const ARM_LIFT = 2.3;        // whole arm, swinging from the shoulder (when the model has arm_L / arm_R)
const ARM_LIFT_HAND = 1.3;   // just the hand, bending at the wrist (model without a separate arm)

// All the wobbly code animation lives here
function animateRaccoon(dt: number, speed: number) {
  const r = game.raccoon, time = game.time;
  const moving = speed > 0.3;
  P.blend += ((moving ? 1 : 0) - P.blend) * Math.min(1, dt * 10);
  if (moving) P.walk += dt * (6 + speed * 2.2);
  const ph = P.walk, b = P.blend;

  // Footstep sound each time the body hits the bottom of a bounce
  const stepIdx = Math.floor(ph / Math.PI);
  if (moving && stepIdx !== P.stepIdx) Sound.play('step');
  P.stepIdx = stepIdx;

  // Body: bounce up/down, wobble side to side, lean forward (breathing is at the bottom)
  r.body.position.y = Math.abs(Math.sin(ph)) * (r.isModel ? 0.05 : 0.07) * b;
  r.body.rotation.z = Math.sin(ph) * 0.09 * b;
  r.body.rotation.x = 0.08 * b;
  r.head.rotation.x = Math.sin(ph * 2) * 0.05 * b;

  // Drawing a decoy: frantic little scribble wiggle
  if (P.swapping) {
    r.body.rotation.z = Math.sin(time * 40) * 0.05;
    r.head.rotation.x = 0.15 + Math.sin(time * 33) * 0.05;
  }

  // Your model: legs swing from the hips, arms (or just hands) swing the opposite way
  if (r.legs && r.hands) {
    r.legs.forEach((leg, i) => { if (leg) leg.rotation.x = Math.sin(ph + i * Math.PI) * (r.legSwing ?? 0.55) * b; });
    r.hands.forEach((hand, i) => {
      if (!hand) return;
      const swing = -Math.sin(ph + i * Math.PI) * b;
      const arm = r.arms?.[i];
      if (arm) { arm.rotation.x = swing * 0.45; hand.rotation.x = swing * 0.15; }
      else hand.rotation.x = swing * 0.5;
      if (P.swapping) hand.rotation.x += Math.sin(time * 30 + i) * 0.4;   // wrist wiggle while drawing
    });
  }

  // Brush arm: lifts up towards the painting while drawing, then drops back down
  P.armRaise += ((P.swapping ? 1 : 0) - P.armRaise) * Math.min(1, dt * 12);
  if (r.brushArm) {
    const up = P.armRaise;
    const lift = r.arms?.includes(r.brushArm) ? ARM_LIFT : ARM_LIFT_HAND;
    r.brushArm.rotation.x = r.brushArm.rotation.x * (1 - up) - lift * up + Math.sin(time * 30) * 0.18 * up;   // up + scribble
    r.brushArm.rotation.z = Math.cos(time * 23) * 0.15 * up;                                                  // side to side
  }

  // Feet: diagonal pairs step together (front-left with back-right)
  const offsets = [0, Math.PI, Math.PI, 0];
  r.feet.forEach((foot, i) => {
    const base = foot.userData.base, a = ph + offsets[i];
    foot.position.y = base.y + Math.max(0, Math.sin(a)) * 0.09 * b;
    foot.position.z = base.z + Math.cos(a) * 0.08 * b;
  });

  // Tail: lags behind when turning, plus a lazy wag
  const tailTarget = clamp(-P.yawVel * 0.12, -0.7, 0.7);
  P.tailBend += (tailTarget - P.tailBend) * Math.min(1, dt * 5);
  r.tailPivots.forEach((pivot, i) => {
    pivot.rotation.y = P.tailBend * (0.5 + i * 0.12) + Math.sin(time * 3 - i * 0.6) * 0.07 * (1 + b * 1.5);
  });

  // Squash & stretch (after swapping a painting), plus slow breathing while he stands still.
  // Both stretch him from the floor up, so his feet stay planted.
  P.squash = Math.max(0, P.squash - dt * 3);
  const s = Math.sin(P.squash * Math.PI) * P.squash;
  const breath = Math.sin(time * 2.2) * 0.012 * (1 - b);
  const wide = 1 + s * 0.18 - breath * 0.5;
  r.body.scale.set(wide, 1 - s * 0.22 + breath, wide);
}
