/* =====================================================================
   SCULPTURES — the little exhibits on marble pedestals ('V' in the maps).
   Four kinds, each a cute take on a famous kind of museum piece:
     0  a chibi Greek hero bust with curls and a golden laurel wreath
     1  a chubby Greek amphora with painted patterns
     2  a tiny Fabergé egg on a velvet cushion
     3  "Stairway to Victory": a little Winged Victory on top of a staircase
   Each one stands on a veined marble pedestal (level.ts picks which marble).
   ===================================================================== */
import * as THREE from 'three';
import { mergeStatic } from './batching';
import { canvasTexture } from './drawings';
import { M, part, rbox, std } from './materials';

export const SCULPTURE_KINDS = 4;

// A few extra materials just for the exhibits
const marbleShade = std(0xc9bba6, { roughness: 0.5 });      // slightly darker marble for the carved details
const enamel = std(0xf08aa6, { roughness: 0.25 });          // shiny pink enamel on the egg
const pearl = std(0xfff6ea, { roughness: 0.2 });
const jewelBlue = std(0x5a8ff0, { roughness: 0.15, emissive: 0x0a1a4a });

// ---- Pedestal stones: base colour, darker mottling, vein colour ----
const STONES = {
  green: { base: '#2f5a48', mottle: '#1d3d30', vein: 'rgba(210,230,215,.55)' },   // verde antico
  cream: { base: '#ebe0cc', mottle: '#d6c8ae', vein: 'rgba(120,110,100,.45)' },   // classic veined marble
  black: { base: '#26221f', mottle: '#141210', vein: 'rgba(215,175,90,.65)' },    // black marble with gold veins
  rosso: { base: '#7a2f2a', mottle: '#58201c', vein: 'rgba(240,215,195,.5)' },    // red marble
};
type StoneName = keyof typeof STONES;
const STONE_NAMES = Object.keys(STONES) as StoneName[];
export const STONE_KINDS = STONE_NAMES.length;

// Paint a piece of marble on a canvas. With `panel`, add a sunken panel with a gold frame
// (used for the sides of the pedestal; every side of a box gets the whole picture).
function drawMarble(stone: StoneName, panel: boolean) {
  const size = 256, { base, mottle, vein } = STONES[stone];
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d')!;
  let seed = stone.length * 31 + (panel ? 7 : 3);
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  x.fillStyle = base; x.fillRect(0, 0, size, size);
  for (let i = 0; i < 14; i++) {                                   // soft cloudy patches
    x.fillStyle = mottle; x.globalAlpha = 0.25;
    x.beginPath(); x.ellipse(rnd() * size, rnd() * size, 20 + rnd() * 60, 10 + rnd() * 40, rnd() * 3, 0, Math.PI * 2); x.fill();
  }
  x.globalAlpha = 1;
  x.strokeStyle = vein; x.lineCap = 'round';
  for (let i = 0; i < 7; i++) {                                    // wandering veins, a few thick and many thin
    x.lineWidth = i < 2 ? 2.5 : 1;
    let px = rnd() * size, py = rnd() * size, a = rnd() * Math.PI * 2;
    x.beginPath(); x.moveTo(px, py);
    for (let k = 0; k < 18; k++) { a += (rnd() - 0.5) * 0.9; px += Math.cos(a) * 14; py += Math.sin(a) * 14; x.lineTo(px, py); }
    x.stroke();
  }
  if (panel) {
    const m = size * 0.16;
    x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(m, m, size - m * 2, size - m * 2);   // sunken panel
    x.strokeStyle = '#d2a94e'; x.lineWidth = 5; x.strokeRect(m, m, size - m * 2, size - m * 2);
    x.strokeStyle = 'rgba(255,230,160,.6)'; x.lineWidth = 1.5; x.strokeRect(m + 7, m + 7, size - m * 2 - 14, size - m * 2 - 14);
  }
  return c;
}
const stoneMats: Partial<Record<string, THREE.MeshStandardMaterial>> = {};
function stoneMat(stone: StoneName, panel: boolean) {
  const key = stone + (panel ? '-panel' : '');
  return stoneMats[key] ||= std(0xffffff, { map: canvasTexture(drawMarble(stone, panel)), roughness: 0.35 });
}

// kind: which exhibit (0 – 3), stoneIndex: which marble the pedestal is made of (0 – 3).
// Each combination is built once, its parts joined into a few meshes (see batching.ts),
// and then copied for every pedestal that uses it.
const built = new Map<string, THREE.Group>();
export function buildSculpture(kind: number, stoneIndex: number) {
  const key = kind + '-' + (stoneIndex % STONE_KINDS);
  let template = built.get(key);
  if (!template) {
    template = makeSculpture(kind, stoneIndex);
    mergeStatic(template);
    template.traverse(o => { if (o instanceof THREE.Mesh) o.geometry.userData.shared = true; });   // kept between levels
    built.set(key, template);
  }
  return template.clone();
}

function makeSculpture(kind: number, stoneIndex: number) {
  const g = new THREE.Group();
  // The pedestal: base, body with gold-framed panels, gold trim bands and a top slab
  const stone = STONE_NAMES[stoneIndex % STONE_KINDS];
  part(rbox(0.86, 0.12, 0.86, 0.05), stoneMat(stone, false), 0, 0.06, 0, g);
  part(rbox(0.72, 0.84, 0.72, 0.06), stoneMat(stone, true), 0, 0.54, 0, g);
  part(rbox(0.78, 0.04, 0.78, 0.02), M.gold, 0, 0.14, 0, g);
  part(rbox(0.78, 0.04, 0.78, 0.02), M.gold, 0, 0.94, 0, g);
  part(rbox(0.86, 0.12, 0.86, 0.05), stoneMat(stone, false), 0, 1.0, 0, g);

  if (kind === 0) addBust(g);
  else if (kind === 1) addVase(g);
  else if (kind === 2) addEgg(g);
  else addVictory(g);
  return g;
}

// ---- "Stairway to Victory": a chubby little Winged Victory on a ship's prow, up a staircase ----
// (like the real one at the top of the big staircase in the Louvre, but she kept her head)
function addVictory(g: THREE.Group) {
  const v = new THREE.Group();
  v.position.y = 1.06;
  g.add(v);
  // Three marble steps going up towards the back
  for (let i = 0; i < 3; i++) {
    part(rbox(0.66 - i * 0.12, 0.07, 0.62 - i * 0.16, 0.02), M.marble, 0, 0.035 + i * 0.07, -i * 0.08, v);
  }
  // Ship's prow on the top step: a block with a pointed front
  part(rbox(0.24, 0.07, 0.22, 0.03), marbleShade, 0, 0.245, -0.16, v);
  part(rbox(0.16, 0.07, 0.16, 0.03), marbleShade, 0, 0.245, -0.05, v).rotation.y = Math.PI / 4;

  // The figure, leaning forward into the wind
  const fig = new THREE.Group();
  fig.position.set(0, 0.28, -0.15);
  fig.rotation.x = 0.12;
  v.add(fig);
  const dress = [[0.12, 0], [0.13, 0.03], [0.1, 0.12], [0.075, 0.2], [0.065, 0.24], [0, 0.24]].map(([r, y]) => new THREE.Vector2(r, y));
  part(new THREE.LatheGeometry(dress, 24), M.marble, 0, 0, 0, fig);
  part(new THREE.SphereGeometry(0.07, 14, 10), M.marble, 0, 0.06, -0.07, fig).scale.set(1.2, 0.7, 0.9);   // drapery blowing back
  part(new THREE.SphereGeometry(0.085, 16, 12), M.marble, 0, 0.27, 0, fig).scale.set(1, 0.9, 0.85);    // chest
  part(new THREE.SphereGeometry(0.02, 10, 8), M.gold, 0.045, 0.31, 0.065, fig);                      // little gold brooch

  // Round head with a bun and a sleepy smile (same face style as the bust)
  const head = new THREE.Group();
  head.position.set(0, 0.42, 0.01);
  fig.add(head);
  part(new THREE.SphereGeometry(0.09, 18, 14), M.marble, 0, 0, 0, head);
  part(new THREE.SphereGeometry(0.045, 12, 10), M.marble, 0, 0.06, -0.06, head);                      // hair bun
  for (let i = 0; i < 7; i++) {                                                                      // wavy hair line
    const a = -1.3 + (i / 6) * 2.6;
    part(new THREE.SphereGeometry(0.03, 10, 8), M.marble, Math.sin(a) * 0.08, 0.04, Math.cos(a) * 0.05 - 0.01, head);
  }
  for (const x of [-0.035, 0.035]) part(new THREE.TorusGeometry(0.015, 0.005, 6, 10, Math.PI), marbleShade, x, -0.005, 0.085, head);
  part(new THREE.TorusGeometry(0.012, 0.004, 6, 10, Math.PI), marbleShade, 0, -0.035, 0.083, head).rotation.z = Math.PI;

  // Big wings swept up and back: each one a fan of long soft feathers
  for (const side of [-1, 1]) {
    const wing = new THREE.Group();
    wing.position.set(side * 0.05, 0.3, -0.06);
    wing.rotation.set(0, side * 1.0, side * -0.3);                  // turned outwards, so you see them from the front
    fig.add(wing);
    for (let i = 0; i < 5; i++) {
      const len = 0.34 - i * 0.045, tilt = 0.3 + i * 0.3;            // each feather leans further back
      const feather = part(new THREE.SphereGeometry(1, 14, 10), M.marble,
        0, Math.cos(tilt) * len * 0.5, -Math.sin(tilt) * len * 0.5, wing);
      feather.scale.set(0.025, len * 0.5, 0.05);
      feather.rotation.x = -tilt;
    }
  }
}

// ---- Chibi Greek hero bust: big round head, curls, laurel wreath, happy closed eyes ----
function addBust(g: THREE.Group) {
  const b = new THREE.Group();
  b.position.y = 1.06;
  g.add(b);

  // Round little plinth and chubby shoulders with a toga
  part(new THREE.CylinderGeometry(0.13, 0.16, 0.08, 24), M.marble, 0, 0.04, 0, b);
  part(rbox(0.42, 0.2, 0.24, 0.1), M.marble, 0, 0.17, 0, b);
  const toga = part(rbox(0.09, 0.26, 0.03, 0.015), M.marble, 0.05, 0.18, 0.115, b);   // toga sash over one shoulder
  toga.rotation.z = -0.7;
  part(new THREE.SphereGeometry(0.03, 10, 8), M.gold, 0.12, 0.25, 0.13, b);          // little gold brooch
  part(new THREE.CylinderGeometry(0.07, 0.08, 0.1, 12), M.marble, 0, 0.3, 0, b);                         // neck

  // The big round head (a little wider than tall, like a toy)
  const head = new THREE.Group();
  head.position.y = 0.5;
  b.add(head);
  part(new THREE.SphereGeometry(0.2, 24, 18), M.marble, 0, 0, 0, head).scale.set(1.05, 0.98, 1);

  // Curls: a ring of little balls around the top and back of the head, plus a few on top
  for (let i = 0; i < 11; i++) {
    const a = -Math.PI * 0.95 + (i / 10) * Math.PI * 1.9;            // around the head, leaving the face clear
    part(new THREE.SphereGeometry(0.065, 12, 10), M.marble, Math.sin(a) * 0.17, 0.09, -Math.cos(a) * 0.17, head);
  }
  for (const [x, z] of [[0, 0], [-0.08, -0.05], [0.08, -0.05], [0, -0.1], [-0.05, 0.06], [0.05, 0.06]]) {
    part(new THREE.SphereGeometry(0.065, 12, 10), M.marble, x, 0.17, z, head);
  }

  // Golden laurel wreath: little leaves around the head, pointing back to a bow
  for (let i = 0; i < 14; i++) {
    const side = i < 7 ? -1 : 1;
    const a = side * (0.35 + (i % 7) * 0.36);                        // from the forehead round to the back
    const leaf = part(new THREE.SphereGeometry(0.04, 10, 8), M.gold, Math.sin(a) * 0.205, 0.07, Math.cos(a) * 0.205, head);
    leaf.scale.set(0.55, 0.45, 1.3);
    leaf.rotation.set(0, a + side * 0.6, side * 0.4);
  }

  // Face: happy closed eyes (little upside-down arcs), button nose, small smile
  for (const x of [-0.075, 0.075]) {
    part(new THREE.TorusGeometry(0.03, 0.009, 6, 12, Math.PI), marbleShade, x, -0.01, 0.19, head);
  }
  part(new THREE.SphereGeometry(0.025, 10, 8), M.marble, 0, -0.05, 0.2, head);                          // nose
  const smile = part(new THREE.TorusGeometry(0.025, 0.007, 6, 12, Math.PI), marbleShade, 0, -0.1, 0.185, head);
  smile.rotation.z = Math.PI;
  for (const x of [-0.1, 0.1]) part(new THREE.SphereGeometry(0.035, 10, 8), M.marble, x, -0.07, 0.165, head).scale.z = 0.5;   // round cheeks
}

// ---- Chubby Greek amphora: painted black-figure patterns and two little handles ----
// Its outline: how wide the vase is (radius) every 5 cm going up, smoothed into a curve
const VASE_H = 0.6;
const VASE_R = [0.115, 0.1, 0.13, 0.18, 0.21, 0.215, 0.205, 0.175, 0.13, 0.09, 0.075, 0.08, 0.1];
let vaseGeo: THREE.LatheGeometry | null = null;
let vaseMat: THREE.MeshStandardMaterial | null = null;

function addVase(g: THREE.Group) {
  if (!vaseGeo) {
    // Sample the outline at 40 evenly spaced heights, so the painting lines up with the height
    const heights = VASE_R.map((_, i) => (i / (VASE_R.length - 1)) * VASE_H);
    const curve = new THREE.CubicInterpolant(heights, VASE_R, 1, new Array(1));
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 40; i++) {
      const y = (i / 40) * VASE_H;
      pts.push(new THREE.Vector2(curve.evaluate(y)[0], y));
    }
    pts.push(new THREE.Vector2(0, VASE_H));                             // close the top
    vaseGeo = new THREE.LatheGeometry(pts, 40);
    vaseGeo.userData.shared = true;
    vaseMat = new THREE.MeshStandardMaterial({ map: canvasTexture(drawVasePattern()), roughness: 0.45 });
  }
  const v = new THREE.Group();
  v.position.y = 1.06;
  g.add(v);
  part(vaseGeo, vaseMat!, 0, 0, 0, v);
  part(new THREE.TorusGeometry(0.1, 0.014, 8, 28), M.black, 0, VASE_H, 0, v).rotation.x = Math.PI / 2;   // rolled lip

  // Two loop handles from the shoulder up to the neck
  for (const side of [-1, 1]) {
    const handle = part(new THREE.TorusGeometry(0.075, 0.016, 8, 16, Math.PI), M.black, side * 0.09, 0.46, 0, v);
    handle.rotation.z = -side * Math.PI / 2;
  }
}

// The vase painting. The bottom of the canvas is the bottom of the vase, and it wraps around.
function drawVasePattern() {
  const w = 512, h = 256;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d')!;
  const BLACK = '#1d1410', CLAY = '#d9773f', CREAM = '#f3dcb4';
  const band = (from: number, to: number, col: string) => { x.fillStyle = col; x.fillRect(0, h * (1 - to), w, h * (to - from)); };
  const Y = (f: number) => h * (1 - f);                      // 0 = bottom of the vase, 1 = top

  x.fillStyle = CLAY; x.fillRect(0, 0, w, h);
  band(0, 0.08, BLACK);                                         // black foot

  // Black rays pointing up from the foot
  x.fillStyle = BLACK;
  for (let i = 0; i < 16; i++) {
    const cx = (i + 0.5) * (w / 16);
    x.beginPath(); x.moveTo(cx - w / 40, Y(0.08)); x.lineTo(cx, Y(0.24)); x.lineTo(cx + w / 40, Y(0.08)); x.fill();
  }

  // Belly: a black olive vine with little leaves and cream berries
  x.strokeStyle = BLACK; x.lineWidth = 4; x.lineCap = 'round';
  x.beginPath();
  for (let px = 0; px <= w; px += 4) {
    const py = Y(0.45) + Math.sin(px / w * Math.PI * 12) * h * 0.05;
    if (px) x.lineTo(px, py); else x.moveTo(px, py);
  }
  x.stroke();
  for (let i = 0; i < 24; i++) {
    const px = (i + 0.25) * (w / 24);
    const py = Y(0.45) + Math.sin(px / w * Math.PI * 12) * h * 0.05;
    const up = i % 2 ? 1 : -1;
    x.fillStyle = BLACK;
    x.beginPath(); x.ellipse(px, py + up * h * 0.045, 5, 11, up * 0.6, 0, Math.PI * 2); x.fill();
    x.fillStyle = CREAM;
    x.beginPath(); x.arc(px + 10, py - up * h * 0.04, 3.5, 0, Math.PI * 2); x.fill();
  }
  band(0.32, 0.335, BLACK);                                     // thin lines above and below the vine
  band(0.565, 0.58, BLACK);

  // Greek key (meander) on a black band around the shoulder
  band(0.62, 0.73, BLACK);
  x.strokeStyle = CREAM; x.lineWidth = 3; x.lineCap = 'square';
  const top = Y(0.715), bot = Y(0.635), step = w / 20, u = (top - bot) / 4;
  for (let i = 0; i < 20; i++) {
    const sx = i * step + 2;
    x.beginPath();
    x.moveTo(sx, bot); x.lineTo(sx, top); x.lineTo(sx + step * 0.75, top);       // up and over
    x.lineTo(sx + step * 0.75, top - u * 3); x.lineTo(sx + step * 0.3, top - u * 3);
    x.lineTo(sx + step * 0.3, top - u * 1.5); x.lineTo(sx + step * 0.5, top - u * 1.5);
    x.moveTo(sx, bot); x.lineTo(sx + step, bot);                                    // the base line
    x.stroke();
  }

  // Rounded black "tongues" hanging from the neck
  x.fillStyle = BLACK;
  for (let i = 0; i < 20; i++) {
    const cx = (i + 0.5) * step;
    x.beginPath(); x.ellipse(cx, Y(0.8), step * 0.36, h * 0.06, 0, 0, Math.PI * 2); x.fill();
  }

  // Black neck with a row of cream dots
  band(0.82, 1, BLACK);
  x.fillStyle = CREAM;
  for (let i = 0; i < 24; i++) { x.beginPath(); x.arc((i + 0.5) * (w / 24), Y(0.9), 3, 0, Math.PI * 2); x.fill(); }
  return c;
}

// ---- Tiny Fabergé egg: pink enamel, gold bands, jewels and a crown, on a little stand ----
function addEgg(g: THREE.Group) {
  // Teal velvet cushion with gold tassels on the corners
  part(rbox(0.44, 0.1, 0.44, 0.05), M.teal, 0, 1.11, 0, g);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    part(new THREE.SphereGeometry(0.03, 8, 6), M.gold, x * 0.21, 1.1, z * 0.21, g);
  }

  // Gold stand: a little cup on three round feet
  part(new THREE.CylinderGeometry(0.09, 0.12, 0.05, 20), M.gold, 0, 1.19, 0, g);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    part(new THREE.SphereGeometry(0.035, 10, 8), M.gold, Math.sin(a) * 0.1, 1.17, Math.cos(a) * 0.1, g);
  }
  part(new THREE.CylinderGeometry(0.04, 0.03, 0.06, 12), M.gold, 0, 1.24, 0, g);

  // The egg itself. Everything on it lives in `egg`, which is stretched to an egg shape.
  const egg = new THREE.Group();
  egg.position.y = 1.44;
  egg.scale.set(1, 1.3, 1);
  g.add(egg);
  part(new THREE.SphereGeometry(0.15, 28, 20), enamel, 0, 0, 0, egg);

  // Gold bands: one around the middle, four from top to bottom
  part(new THREE.TorusGeometry(0.152, 0.012, 8, 32), M.gold, 0, 0, 0, egg).rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i++) {
    const band = part(new THREE.TorusGeometry(0.152, 0.007, 6, 32), M.gold, 0, 0, 0, egg);
    band.rotation.y = (i / 4) * Math.PI;
  }

  // Jewels around the middle band, pink and blue in turn
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const jewel = part(new THREE.SphereGeometry(0.022, 10, 8), i % 2 ? jewelBlue : pearl, Math.sin(a) * 0.155, 0, Math.cos(a) * 0.155, egg);
    jewel.scale.y = 1 / 1.3;                                          // keep the jewels round on the stretched egg
  }

  // Little gold crown on top with a blue jewel
  part(new THREE.CylinderGeometry(0.045, 0.035, 0.035, 16), M.gold, 0, 1.64, 0, g);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    part(new THREE.SphereGeometry(0.014, 8, 6), M.gold, Math.sin(a) * 0.042, 1.665, Math.cos(a) * 0.042, g);
  }
  part(new THREE.SphereGeometry(0.025, 12, 10), jewelBlue, 0, 1.68, 0, g);
}
