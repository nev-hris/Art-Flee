/* =====================================================================
   LEVEL BUILDING — turns a text map from config.ts into a 3D museum
   ===================================================================== */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  ART, CELL, KEY_COLORS, LEVELS, LOW_WALL_H, MAX_PAINTING_LIGHTS, PAINTING_Y, ROOMBA, WALL_H, ZONES,
  type ArtKey, type KeyLetter,
} from './config';
import { loadRealArt } from './art';
import { canvasTexture, drawClassic, drawExitSign, drawFiller, drawPlaque } from './drawings';
import { buildGuard, DOG_ORDER } from './guards';
import { M, WALLPAPER, floorMats, glowMat, part, rbox, std } from './materials';
import { placeModel } from './models';
import { levelGroup, scene, sun } from './scene';
import { game } from './state';
import type { DogKind, Door, Guard, Level, Painting, Zone } from './types';

scene.add(levelGroup);

// Shapes used many times, made once
const tallWallGeo = new THREE.BoxGeometry(CELL, WALL_H, CELL);
const paperGeo = new THREE.PlaneGeometry(CELL, WALL_H);
const glowGeo = new THREE.PlaneGeometry(1, 1);
[tallWallGeo, paperGeo, glowGeo].forEach(g => { g.userData.shared = true; });

// Is this map letter a keycard (g b r y)?
const isKeyLetter = (ch: string): ch is KeyLetter => ch in KEY_COLORS;

// Remove the old level (and free the memory its shapes used)
function clearLevel() {
  levelGroup.traverse(o => {
    if (o instanceof THREE.Mesh && !o.geometry.userData.shared) o.geometry.dispose();
  });
  levelGroup.clear();
}

export function buildLevel(index: number) {
  clearLevel();
  const def = LEVELS[index];
  const rows = def.map;
  const W = rows[0].length, H = rows.length;
  const level: Level = game.level = {
    index, def, W, H,
    walls: [],         // collision boxes { minX, maxX, minZ, maxZ, solid }
    tallWalls: [], lowWalls: [], doors: [], keycards: [], paintings: [], checkpoints: [], exit: null,
    guards: [], roombas: [], doorAt: {}, safeUntil: 0,
    keys: new Set(), stolen: 0, total: 0, time: 0, lights: 0,
    start: new THREE.Vector3(), checkpoint: new THREE.Vector3(),
    center: new THREE.Vector3((W - 1) * CELL / 2, 0, (H - 1) * CELL / 2),
    respawning: false, lastHint: '',
    blocked: () => true,   // filled in just below
    isTallWall: () => false,
  };

  const charAt = (c: number, r: number) => (rows[r] && rows[r][c]) || '#';
  const isWallCh = (ch: string) => ch === '#' || ch === 'P' || ch === 'p';
  const isSolid = (ch: string) => isWallCh(ch) || ch === 'X';
  const zoneAt = (c: number, r: number): Zone => ZONES[(def.zones && def.zones[r] && def.zones[r][c]) || 'r'] || ZONES.r;
  const cellPos = (c: number, r: number) => new THREE.Vector3(c * CELL, 0, r * CELL);
  const boxFor = (p: THREE.Vector3, hx: number, hz = hx) => ({ minX: p.x - hx, maxX: p.x + hx, minZ: p.z - hz, maxZ: p.z + hz, solid: true });
  const DIRS = [[0, 1], [0, -1], [1, 0], [-1, 0]];   // south, north, east, west

  // Can a guard walk through this square? (used for their path finding)
  level.blocked = (c, r) => {
    if (c < 0 || r < 0 || c >= W || r >= H) return true;
    const ch = rows[r][c];
    if (isWallCh(ch) || ch === 'X' || 'VHI*LAD'.includes(ch)) return true;
    const door = level.doorAt[c + ',' + r];
    return !!(door && !door.open);
  };

  // ---- Which walls are tall and which are low "cutaway" walls? ----
  // A wall is low if the square above it (north) is floor, or if it continues
  // a low wall. This opens up the walls facing the camera, like a dollhouse.
  const tall: boolean[][] = rows.map(() => []);
  for (let r = 0; r < H; r++) {
    for (let c = 0; c < W; c++) {
      const ch = rows[r][c];
      if (!isWallCh(ch)) continue;
      const north = charAt(c, r - 1);
      let low = r === H - 1 || (r > 0 && !isWallCh(north)) || (r > 0 && isWallCh(north) && tall[r - 1][c] === false);
      if (ch === 'P' || ch === 'p') low = false;
      tall[r][c] = !low;
    }
  }
  level.isTallWall = (c, r) => !!(tall[r] && tall[r][c]);

  // ---- Floor ----
  // Dark "outside" ground so you never see an empty void
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(W * CELL + 80, H * CELL + 80), M.outside);
  outside.rotation.x = -Math.PI / 2;
  outside.position.set(level.center.x, -0.05, level.center.z);
  levelGroup.add(outside);

  // All floor squares of one kind get merged into one big mesh (much faster to draw)
  const floorParts: Record<'wood' | 'honey', THREE.BufferGeometry[]> = { wood: [], honey: [] };
  for (let r = 0; r < H; r++) {
    for (let c = 0; c < W; c++) {
      if (isWallCh(rows[r][c])) continue;
      const p = cellPos(c, r);
      const type = zoneAt(c, r).floor;
      const g = new THREE.PlaneGeometry(CELL, CELL);
      g.rotateX(-Math.PI / 2);
      g.translate(p.x, 0, p.z);
      floorParts[type].push(g);
    }
  }
  for (const [type, geos] of Object.entries(floorParts) as ['wood' | 'honey', THREE.BufferGeometry[]][]) {
    if (!geos.length) continue;
    const floor = new THREE.Mesh(mergeGeometries(geos), floorMats[type]);
    floor.receiveShadow = true;
    levelGroup.add(floor);
  }

  // ---- Walls, paintings and props ----
  let artIndex = 0, decorIndex = 0;
  const solidParts: THREE.BufferGeometry[] = [];   // walls hidden inside other walls get merged into one mesh
  for (let r = 0; r < H; r++) {
    for (let c = 0; c < W; c++) {
      const ch = rows[r][c];
      const p = cellPos(c, r);

      if (isWallCh(ch)) {
        if (tall[r][c]) addTallWall(p, c, r, ch);
        else addLowWall(p);
        level.walls.push(boxFor(p, CELL / 2));
      }
      else if (ch === 'S') { level.start.copy(p); }
      else if (ch === 'C') { addCheckpoint(p); }
      else if (ch === 'V') { addSculpture(p, c + r); }
      else if (ch === 'H') { addBench(p); }
      else if (ch === 'I') { addColumn(p); }
      else if (ch === '*') { addPlant(p, c + r); }
      else if (ch === 'L') { addLamp(p); }
      else if (ch === 'A') { addArmchair(p); }
      else if (ch === 'D') { addCabinet(p); }
      else if (ch === 'O') { addRoomba(p); }
      else if (ch === 'X') { addDoor(p, c, r, 'exit'); }
      else if (isKeyLetter(ch)) { addKeycard(p, ch); }
      else if (isKeyLetter(ch.toLowerCase())) { addDoor(p, c, r, ch.toLowerCase()); }
    }
  }
  level.total = level.paintings.length;
  level.checkpoint.copy(level.start);
  for (const g of def.guards || []) addGuard(g.route, g.dog);

  if (solidParts.length) {
    const solid = new THREE.Mesh(mergeGeometries(solidParts), M.wallCap);
    solid.castShadow = solid.receiveShadow = true;
    levelGroup.add(solid);
  }

  // Point the "sun" at the level and size its shadow area to fit
  const size = Math.max(W, H) * CELL / 2 + 3;
  sun.position.set(level.center.x + 6, 18, level.center.z + 12);
  sun.target.position.copy(level.center);
  Object.assign(sun.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 60 });
  sun.shadow.camera.updateProjectionMatrix();

  // ---------------------------------------------------------------
  // Helpers that place each kind of object
  // ---------------------------------------------------------------

  function addLowWall(p: THREE.Vector3) {
    // Low "cutaway" wall: wood block with a chunky rounded cap and a gold rail.
    // Its own group, so the cinematic camera can fade it out when it's in the way.
    const group = new THREE.Group();
    levelGroup.add(group);
    part(rbox(CELL, LOW_WALL_H - 0.08, CELL - 0.06, 0.04), M.wood, p.x, (LOW_WALL_H - 0.08) / 2, p.z, group);
    part(rbox(CELL + 0.04, 0.16, CELL + 0.04, 0.07), M.woodDark, p.x, LOW_WALL_H - 0.04, p.z, group);
    part(rbox(CELL, 0.06, 0.16, 0.03), M.gold, p.x, LOW_WALL_H + 0.06, p.z, group);
    level.lowWalls.push({ group, pos: p.clone(), alpha: 1, mats: null });
  }

  function addTallWall(p: THREE.Vector3, c: number, r: number, ch: string) {
    // Walls completely surrounded by other walls are never seen up close: merge them
    if (!DIRS.some(([dx, dz]) => !isSolid(charAt(c + dx, r + dz)))) {
      solidParts.push(tallWallGeo.clone().translate(p.x, WALL_H / 2, p.z));
      return;
    }
    // Every tall wall gets its own group so it can fade out when it hides the raccoon
    const group = new THREE.Group();
    levelGroup.add(group);
    const core = new THREE.Mesh(tallWallGeo, M.wallCore);
    core.position.set(p.x, WALL_H / 2, p.z);
    core.castShadow = core.receiveShadow = true;
    group.add(core);
    part(rbox(CELL + 0.1, 0.22, CELL + 0.1, 0.09), M.wallCap, p.x, WALL_H + 0.02, p.z, group);   // rounded top
    level.tallWalls.push({ group, pos: p.clone(), alpha: 1, mats: null });

    // Decorate every side that faces a floor square
    let paintingPlaced = false;
    for (const [dx, dz] of DIRS) {
      const nc = c + dx, nr = r + dz;
      if (isSolid(charAt(nc, nr))) continue;
      const zone = zoneAt(nc, nr);
      const face = new THREE.Group();
      face.position.set(p.x + dx * CELL / 2, 0, p.z + dz * CELL / 2);
      face.rotation.y = Math.atan2(dx, dz);    // local +Z now points into the room
      group.add(face);
      addFacade(face, zone);

      if ((ch === 'P' || ch === 'p') && !paintingPlaced) {
        paintingPlaced = true;
        if (ch === 'P') addPainting(face, dx, dz, p, def.art[artIndex++] || 'mona', true);
        else addPainting(face, dx, dz, p, null, false, decorIndex++);
      } else if ((c * 3 + r * 5 + dx + dz) % 2 === 0) {
        addSconce(face);
      }
    }
  }

  // The visible "skin" of a wall: wallpaper, chunky wood panelling and a rounded crown moulding
  function addFacade(face: THREE.Group, zone: Zone) {
    const paper = new THREE.Mesh(paperGeo, WALLPAPER[zone.wall] || WALLPAPER.crimson);
    paper.position.set(0, WALL_H / 2, 0.005);
    paper.receiveShadow = true;
    face.add(paper);
    part(rbox(CELL, 1.0, 0.12, 0.04), M.wood, 0, 0.5, 0.06, face);                         // wainscot
    part(rbox(0.78, 0.62, 0.06, 0.04), M.woodLight, -0.47, 0.5, 0.13, face);                 // raised panels
    part(rbox(0.78, 0.62, 0.06, 0.04), M.woodLight, 0.47, 0.5, 0.13, face);
    part(rbox(CELL, 0.1, 0.2, 0.045), M.woodDark, 0, 1.03, 0.08, face);                     // chair rail
    part(rbox(CELL, 0.26, 0.22, 0.09), M.woodDark, 0, WALL_H - 0.13, 0.08, face);           // crown moulding
    part(rbox(CELL, 0.05, 0.24, 0.02), M.gold, 0, WALL_H - 0.29, 0.08, face);               // gold trim
  }

  // Wall lamp: little gold mount, cream shade and a warm glow on the wallpaper
  function addSconce(face: THREE.Group) {
    const y = 2.7;
    part(rbox(0.16, 0.26, 0.06, 0.03), M.gold, 0, y - 0.1, 0.03, face);
    part(new THREE.CylinderGeometry(0.025, 0.025, 0.18, 8), M.gold, 0, y, 0.12, face).rotation.x = Math.PI / 2;
    part(new THREE.CylinderGeometry(0.09, 0.16, 0.22, 16), new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffc77a, emissiveIntensity: 0.6, roughness: 0.6 }), 0, y + 0.08, 0.2, face);
    const glow = new THREE.Mesh(glowGeo, glowMat);
    glow.scale.set(2.0, 2.0, 1);
    glow.position.set(0, y + 0.1, 0.03);
    face.add(glow);
  }

  function addPainting(face: THREE.Group, dx: number, dz: number, wallPos: THREE.Vector3, key: ArtKey | null, isTarget: boolean, decorSeed = 0) {
    // Size: steal-able paintings are a bit bigger than the decorative ones
    const aspect = key ? ART[key].aspect : [0.78, 1.3, 1.0][decorSeed % 3];
    let h = isTarget ? 1.45 : 1.15, w = h * aspect;
    if (w > 1.6) { w = 1.6; h = w / aspect; }

    const group = new THREE.Group();
    group.position.set(0, PAINTING_Y, 0.02);
    face.add(group);

    // Chunky gold frame: rounded outer frame, darker inner lip, then the canvas
    part(rbox(w + 0.36, h + 0.36, 0.14, 0.07, 4), M.gold, 0, 0, 0.07, group);
    part(rbox(w + 0.12, h + 0.12, 0.16, 0.04), M.goldDark, 0, 0, 0.08, group);
    const art = key ? drawClassic(key, 256, Math.round(256 / aspect)) : drawFiller(decorSeed + level.index * 10, 256, Math.round(256 / aspect));
    // The canvas ignores the room's lighting, so every painting (and doodle) shows its true colours.
    // Lit like the walls, pale paintings like Venus or Sunrise washed out to almost white.
    const canvasMat = new THREE.MeshBasicMaterial({ map: canvasTexture(art), toneMapped: false });
    const canvasMesh = part(new THREE.PlaneGeometry(w, h), canvasMat, 0, 0, 0.165, group);

    // Plaque on the wall to the right, like a real museum
    const plaqueTex = canvasTexture(key ? drawPlaque(ART[key].title, ART[key].artist) : drawPlaque(['Untitled', 'Still Life', 'Portrait of a Duke', 'Afternoon'][decorSeed % 4], 'Unknown artist'));
    part(rbox(0.34, 0.23, 0.03, 0.015), M.goldDark, w / 2 + 0.48, -h / 2 + 0.1, 0.015, group);
    const plaque = part(new THREE.PlaneGeometry(0.3, 0.19), new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.6 }), w / 2 + 0.48, -h / 2 + 0.1, 0.032, group);
    plaque.castShadow = false;

    // Rounded picture lamp above the frame
    const lampLen = Math.min(w * 0.7, 0.9);
    part(new THREE.CapsuleGeometry(0.05, lampLen, 4, 10), M.gold, 0, h / 2 + 0.34, 0.24, group).rotation.z = Math.PI / 2;
    part(new THREE.CylinderGeometry(0.02, 0.02, 0.26, 6), M.gold, 0, h / 2 + 0.28, 0.12, group).rotation.x = Math.PI / 2;

    // Light it: real spotlight for the first few paintings, a soft glow for the rest
    if (isTarget || level.lights < MAX_PAINTING_LIGHTS) {
      if (!isTarget) level.lights++;
      const spot = new THREE.SpotLight(0xffd8a0, isTarget ? 34 : 20, 7, 0.6, 0.7, 1.6);
      spot.position.set(0, h / 2 + 0.6, 1.1);
      spot.target.position.set(0, -0.1, 0);
      group.add(spot, spot.target);
    } else {
      const glow = new THREE.Mesh(glowGeo, glowMat);
      glow.scale.set(w + 1.2, h + 1.2, 1);
      glow.position.set(0, 0.2, 0.02);
      group.add(glow);
    }

    // Velvet rope in front (decorative — a tiny raccoon just ducks under it)
    const ropeZ = 1.15;
    for (const sx of [-0.85, 0.85]) {
      part(new THREE.CylinderGeometry(0.05, 0.06, 0.8, 12), M.gold, sx, 0.42, ropeZ, face);       // brass post
      part(new THREE.SphereGeometry(0.09, 14, 10), M.gold, sx, 0.86, ropeZ, face);                // round knob
      part(new THREE.CylinderGeometry(0.17, 0.2, 0.07, 18), M.gold, sx, 0.035, ropeZ, face);     // base
    }
    // the rope hangs between the two knobs and sags gently in the middle
    const sag = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.85, 0.8, 0), new THREE.Vector3(0, 0.38, 0), new THREE.Vector3(0.85, 0.8, 0));
    part(new THREE.TubeGeometry(sag, 24, 0.045, 10), M.velvet, 0, 0, ropeZ, face);

    if (!isTarget || !key) return;

    // Floating gold sparkle marks the paintings you can steal
    const marker = part(new THREE.OctahedronGeometry(0.13), new THREE.MeshStandardMaterial({ color: 0xffe066, emissive: 0xffb800, emissiveIntensity: 1.2, metalness: 0.4, roughness: 0.3 }), 0, h / 2 + 0.6, 0.3, group);
    marker.castShadow = false;

    const painting: Painting = {
      key, group, canvasMesh, marker, swapped: false, progress: 0, punch: 0,
      front: new THREE.Vector3(wallPos.x + dx * (CELL / 2 + 0.55), 0, wallPos.z + dz * (CELL / 2 + 0.55)),
      faceYaw: Math.atan2(-dx, -dz),
    };
    level.paintings.push(painting);

    loadRealArt(key, (tex) => {
      if (painting.swapped) return;
      canvasMat.map = tex;
      canvasMat.needsUpdate = true;
    });
  }

  function addKeycard(p: THREE.Vector3, letter: KeyLetter) {
    const color = KEY_COLORS[letter];
    const card = new THREE.Group();
    card.position.set(p.x, 0.6, p.z);
    levelGroup.add(card);
    part(rbox(0.46, 0.32, 0.07, 0.05), std(color.hex, { roughness: 0.4 }), 0, 0, 0, card);
    part(rbox(0.46, 0.07, 0.08, 0.03), M.furDark, 0, 0.07, 0, card);
    part(rbox(0.12, 0.09, 0.08, 0.025), M.gold, -0.12, -0.06, 0, card);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.42, 24),
      new THREE.MeshBasicMaterial({ color: color.hex, transparent: true, opacity: 0.6 }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(p.x, 0.02, p.z);
    levelGroup.add(ring);
    level.keycards.push({ color: letter, card, ring, taken: false, collectT: 0 });
  }

  function addDoor(p: THREE.Vector3, c: number, r: number, color: string) {
    // If there are walls left & right, the door blocks a north–south passage
    const spanX = isSolid(charAt(c - 1, r)) && isSolid(charAt(c + 1, r));
    const isExit = color === 'exit';
    const isVault = isExit && !!def.vault && spanX;
    const hex = isExit ? 0x2f9e5b : KEY_COLORS[color as KeyLetter].hex;
    const DOOR_H = isVault ? WALL_H - 0.4 : 2.6;
    const sx = spanX ? CELL : 0.3, sz = spanX ? 0.3 : CELL;

    const mesh = new THREE.Group();
    mesh.position.set(p.x, DOOR_H / 2, p.z);
    levelGroup.add(mesh);
    let halves: THREE.Group[] | null = null;
    if (isVault) {
      // Giant golden vault doors: two halves that slide apart
      halves = [-1, 1].map(side => {
        const half = new THREE.Group();
        half.position.x = side * CELL / 4;
        mesh.add(half);
        part(rbox(CELL / 2, DOOR_H, 0.35, 0.08), M.gold, 0, 0, 0, half);
        part(new THREE.TorusGeometry(0.28, 0.05, 8, 20), M.goldDark, -side * 0.18, 0, 0.2, half);   // wheel
        for (let i = 0; i < 3; i++) part(new THREE.BoxGeometry(0.56, 0.05, 0.05), M.goldDark, -side * 0.18, 0, 0.2, half).rotation.z = i * Math.PI / 3;
        for (let i = 0; i < 4; i++) part(new THREE.SphereGeometry(0.05, 6, 5), M.goldDark, side * 0.3, -DOOR_H / 2 + 0.5 + i * (DOOR_H - 1) / 3, 0.19, half);   // rivets
        return half;
      });
    } else {
      part(rbox(sx, DOOR_H, sz, 0.1), std(hex, { roughness: 0.45, metalness: 0.15 }), 0, 0, 0, mesh);
      // glowing keycard stripe across the middle of the door
      part(rbox(spanX ? CELL * 0.8 : 0.36, 0.14, spanX ? 0.36 : CELL * 0.8, 0.06),
        new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 1.5 }), 0, 0.3, 0, mesh);
      // Wooden lintel with a gold trim over the doorway
      part(rbox(spanX ? CELL + 0.1 : 0.55, 0.32, spanX ? 0.55 : CELL + 0.1, 0.1), M.woodDark, p.x, DOOR_H + 0.16, p.z, levelGroup);
      part(rbox(spanX ? CELL + 0.1 : 0.58, 0.05, spanX ? 0.58 : CELL + 0.1, 0.02), M.gold, p.x, DOOR_H + 0.33, p.z, levelGroup);
    }

    const box = boxFor(p, CELL / 2);
    level.walls.push(box);
    const door: Door = { color, mesh, halves, box, open: false, openT: 0, deniedAt: -99, pos: p.clone() };
    if (!isExit) level.doorAt[c + ',' + r] = door;

    if (isVault) {
      // Golden ESCAPE sign above the vault doors
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.5), new THREE.MeshBasicMaterial({ map: canvasTexture(drawExitSign(true)) }));
      sign.position.set(p.x, WALL_H - 0.2, p.z + CELL / 2 + 0.03);
      levelGroup.add(sign);
      level.exit = door;
    } else if (isExit) {
      // Green EXIT sign hanging above the doorway, facing the camera
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.52), new THREE.MeshBasicMaterial({ map: canvasTexture(drawExitSign(false)) }));
      sign.position.set(p.x - 0.4, DOOR_H + 0.5, p.z + CELL / 2 + 0.02);
      levelGroup.add(sign);
      level.exit = door;
    } else {
      level.doors.push(door);
    }
  }

  function addRoomba(p: THREE.Vector3) {
    const root = new THREE.Group();
    root.position.copy(p);
    levelGroup.add(root);
    const body = new THREE.Group();
    root.add(body);
    if (!placeModel('roomba', 0, 0, 0, 0, body)) {
      part(new THREE.CylinderGeometry(0.42, 0.42, 0.18, 20), std(0x2e2c29, { roughness: 0.5 }), 0, 0.11, 0, body);
      part(new THREE.TorusGeometry(0.3, 0.02, 6, 24), new THREE.MeshStandardMaterial({ color: 0x3fb6ff, emissive: 0x3fb6ff, emissiveIntensity: 1.5 }), 0, 0.21, 0, body).rotation.x = Math.PI / 2;
    }
    const v = ROOMBA.speed / Math.SQRT2;                      // moves diagonally
    const n = level.roombas.length;
    level.roombas.push({ root, body, vx: n % 2 ? -v : v, vz: v, yaw: 0, phase: n });
  }

  function addGuard(route: [number, number][], kind?: DogKind) {
    const points = route.map(([c, r]) => cellPos(c, r));
    const parts = buildGuard(kind || DOG_ORDER[level.guards.length % DOG_ORDER.length]);
    const yaw = Math.atan2(points[1].x - points[0].x, points[1].z - points[0].z);
    const g: Guard = {
      ...parts,
      route: points, wp: 1, state: 'patrol', timer: 0, yaw, lookYaw: yaw,
      path: [], goalKey: '', repath: 0, lastSeen: -99, step: 0, blend: 0,
      phase: level.guards.length * 1.7, home: { pos: points[0].clone(), yaw },
    };
    g.root.position.copy(points[0]);
    g.root.rotation.y = yaw;
    levelGroup.add(g.root);
    level.guards.push(g);
  }

  function addCheckpoint(p: THREE.Vector3) {
    const padMat = std(0x1f6f6a, { emissive: 0x0c3a38, roughness: 0.4 });
    const pad = part(new THREE.CylinderGeometry(0.7, 0.7, 0.05, 28), padMat, p.x, 0.03, p.z, levelGroup);
    part(new THREE.TorusGeometry(0.7, 0.04, 6, 32), M.gold, p.x, 0.05, p.z, levelGroup).rotation.x = Math.PI / 2;
    level.checkpoints.push({ pos: p.clone(), pad, padMat, active: false });
  }

  // Cream marble pedestal with one of three cute exhibits on top
  function addSculpture(p: THREE.Vector3, n: number) {
    const g = new THREE.Group();
    g.position.copy(p);
    levelGroup.add(g);
    part(rbox(0.72, 0.95, 0.72, 0.08), M.marble, 0, 0.475, 0, g);
    part(rbox(0.86, 0.12, 0.86, 0.05), M.marble, 0, 1.0, 0, g);
    part(rbox(0.86, 0.12, 0.86, 0.05), M.marble, 0, 0.06, 0, g);
    const kind = n % 3;
    if (kind === 0) {             // marble bust
      part(rbox(0.5, 0.22, 0.3, 0.1), M.marble, 0, 1.17, 0, g);
      part(new THREE.CylinderGeometry(0.07, 0.08, 0.12, 12), M.marble, 0, 1.32, 0, g);
      part(new THREE.SphereGeometry(0.17, 20, 16), M.marble, 0, 1.5, 0, g);
      part(new THREE.SphereGeometry(0.035, 10, 8), M.marble, 0, 1.49, 0.17, g);                  // nose
      part(new THREE.SphereGeometry(0.1, 14, 10), M.marble, 0, 1.64, -0.08, g);                  // hair bun
    } else if (kind === 1) {      // greek vase (smooth lathe shape)
      const pts = [[0, 0], [0.1, 0], [0.13, 0.05], [0.2, 0.2], [0.21, 0.32], [0.15, 0.45], [0.09, 0.52], [0.11, 0.58], [0, 0.58]]
        .map(([x, y]) => new THREE.Vector2(x, y));
      part(new THREE.LatheGeometry(pts, 24), M.terracotta, 0, 1.06, 0, g);
      part(new THREE.TorusGeometry(0.205, 0.02, 8, 24), M.woodDark, 0, 1.36, 0, g).rotation.x = Math.PI / 2;
    } else {                      // golden egg on a teal cushion
      part(rbox(0.42, 0.1, 0.42, 0.05), M.teal, 0, 1.11, 0, g);
      part(new THREE.SphereGeometry(0.17, 20, 16), M.gold, 0, 1.36, 0, g).scale.set(1, 1.3, 1);
      part(new THREE.TorusGeometry(0.155, 0.02, 8, 24), M.teal, 0, 1.36, 0, g).rotation.x = Math.PI / 2;
    }
    level.walls.push(boxFor(p, 0.4));
  }

  // Velvet museum bench (KayKit sofa, recoloured)
  function addBench(p: THREE.Vector3) {
    if (!placeModel('bench', p.x, 0, p.z, 0, null, 0.6)) {
      part(rbox(1.7, 0.42, 0.8, 0.15), M.velvet, p.x, 0.25, p.z, levelGroup);
      part(rbox(1.7, 0.5, 0.25, 0.12), M.velvet, p.x, 0.6, p.z - 0.3, levelGroup);
    }
    level.walls.push(boxFor(p, 0.9, 0.5));
  }

  // Chunky cream column with rounded base and top
  function addColumn(p: THREE.Vector3) {
    part(rbox(0.8, 0.3, 0.8, 0.08), M.marble, p.x, 0.15, p.z, levelGroup);
    part(new THREE.CylinderGeometry(0.26, 0.3, WALL_H - 0.6, 24), M.marble, p.x, WALL_H / 2, p.z, levelGroup);
    part(rbox(0.8, 0.3, 0.8, 0.08), M.marble, p.x, WALL_H - 0.15, p.z, levelGroup);
    level.walls.push(boxFor(p, 0.4));
  }

  // Potted plant (KayKit cactus)
  function addPlant(p: THREE.Vector3, n: number) {
    if (!placeModel(n % 2 ? 'plantSmall' : 'plant', p.x, 0, p.z, n, null, n % 2 ? 1.4 : 1.1)) {
      part(new THREE.CylinderGeometry(0.28, 0.2, 0.4, 16), M.terracotta, p.x, 0.2, p.z, levelGroup);
      part(new THREE.SphereGeometry(0.3, 16, 12), std(0x6fae55), p.x, 0.6, p.z, levelGroup);
    }
    level.walls.push(boxFor(p, 0.35));
  }

  function addLamp(p: THREE.Vector3) {
    if (!placeModel('lamp', p.x, 0, p.z, 0, null, 0.9)) {
      part(new THREE.CylinderGeometry(0.04, 0.04, 2, 8), M.gold, p.x, 1, p.z, levelGroup);
      part(new THREE.CylinderGeometry(0.2, 0.35, 0.4, 16), std(0xfff1d6, { emissive: 0xffc77a, emissiveIntensity: 0.5 }), p.x, 2.1, p.z, levelGroup);
    }
    level.walls.push(boxFor(p, 0.3));
  }

  function addArmchair(p: THREE.Vector3) {
    if (!placeModel('armchair', p.x, 0, p.z, 0, null, 0.8)) part(rbox(1.2, 0.8, 1.0, 0.2), M.teal, p.x, 0.4, p.z, levelGroup);
    level.walls.push(boxFor(p, 0.7, 0.6));
  }

  function addCabinet(p: THREE.Vector3) {
    if (!placeModel('cabinet', p.x, 0, p.z, 0, null, 0.85)) part(rbox(1.7, 1.2, 0.8, 0.08), M.wood, p.x, 0.6, p.z, levelGroup);
    level.walls.push(boxFor(p, 0.9, 0.45));
  }
}
