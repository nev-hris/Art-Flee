/* =====================================================================
   TYPES — the "shape" of the main objects in the game.
   TypeScript uses these to warn you about typos and missing values.
   They don't do anything when the game runs.
   ===================================================================== */
import type * as THREE from 'three';
import type { ArtKey } from './config';

// ---- Settings (config.ts) ----
export interface ArtInfo {
  title: string;
  artist: string;
  aspect: number;      // width ÷ height of the painting
  stick: string;       // caption under your stick-figure decoy
  url: string;         // public-domain image on Wikimedia Commons
}

export type WallStyle = 'crimson' | 'teal' | 'cream';
export type FloorStyle = 'wood' | 'honey';
export interface Zone { wall: WallStyle; floor: FloorStyle }

export type DogKind = 'shiba' | 'greyDog' | 'tanDog';

export interface LevelDef {
  name: string;
  tutorial?: boolean;
  intro?: string;
  vault?: boolean;
  art: ArtKey[];
  map: string[];
  zones?: string[];
  guards?: { route: [number, number][]; dog?: DogKind }[];
}

// ---- The raccoon ----
export interface Raccoon {
  root: THREE.Group;            // moves around the level & turns
  body: THREE.Group;            // bounces & wobbles
  head: THREE.Object3D;
  feet: THREE.Mesh[];           // only the simple-shapes raccoon has separate feet
  tailPivots: THREE.Group[];
  loot: THREE.Group;            // stolen paintings get strapped on here
  legs?: (THREE.Group | null)[];  // only the Blender model has legs & hands
  legSwing?: number;            // how far the legs swing (less when they swing from the hip)
  hands?: (THREE.Group | null)[];
  arms?: (THREE.Group | null)[];  // only if the model has separate arm_L / arm_R sleeves
  brushArm?: THREE.Group | null;  // the arm (or hand) holding the paintbrush; it lifts up while drawing
  isModel?: boolean;
}

// ---- Things inside a level ----
export interface WallBox { minX: number; maxX: number; minZ: number; maxZ: number; solid: boolean; seeThrough?: boolean }   // seeThrough: blocks walking, not a guard's view

// A wall that can fade out when it hides the raccoon (tall walls, and the low cutaway walls)
export interface TallWall {
  group: THREE.Group;
  pos: THREE.Vector3;
  alpha: number;                     // 1 = solid, lower = faded out
  mats: THREE.Material[] | null;     // its own material copies, made the first time it fades
}

export interface Door {
  color: string;                     // keycard letter, or 'exit'
  mesh: THREE.Group;
  halves: THREE.Group[] | null;      // only the golden vault doors have two halves
  leaves: THREE.Group[] | null;      // the two panelled doors that swing open (all the other doors)
  swing: 1 | -1;                     // which way the doors swing (away from the raccoon)
  box: WallBox;
  open: boolean;
  openT: number;                     // 0 → 1 while the door opens
  deniedAt: number;
  pos: THREE.Vector3;
}

export interface Keycard {
  color: string;
  card: THREE.Group;
  ring: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  taken: boolean;
  collectT: number;
}

export interface Painting {
  key: ArtKey;
  group: THREE.Group;
  canvasMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  marker: THREE.Mesh;
  swapped: boolean;
  progress: number;                  // 0 → 1 while you hold E
  punch: number;                     // little "pop" animation after a swap
  front: THREE.Vector3;              // where the raccoon stands to swap it
  faceYaw: number;                   // which way the raccoon faces while drawing
}

export interface Checkpoint {
  pos: THREE.Vector3;
  pad: THREE.Mesh;
  padMat: THREE.MeshStandardMaterial;
  active: boolean;
}

export interface Roomba {
  root: THREE.Group;
  body: THREE.Group;
  vx: number; vz: number;            // velocity
  yaw: number;
  phase: number;
}

export type GuardState = 'patrol' | 'alert' | 'chase' | 'search' | 'return';

export interface Guard {
  root: THREE.Group;
  body: THREE.Group;
  legs: THREE.Mesh[];                // only the simple-shapes dog has separate legs
  walk: { uPhase: { value: number }; uAmount: { value: number }; uWag: { value: number } };
  look: THREE.Group;                 // turns the flashlight separately from the body
  coneMat: THREE.MeshBasicMaterial;
  icon: THREE.Sprite;                // the "!" / "?" bubble
  iconPop: number;
  route: THREE.Vector3[];
  wp: number;                        // which route point it walks to next
  state: GuardState;
  timer: number;
  yaw: number;
  lookYaw: number;
  path: THREE.Vector3[];
  goalKey: string;
  repath: number;
  lastSeen: number;
  step: number;
  blend: number;
  phase: number;
  home: { pos: THREE.Vector3; yaw: number };
}

// Everything about the level you're playing
export interface Level {
  index: number;
  def: LevelDef;
  W: number; H: number;              // map size in squares
  walls: WallBox[];                  // collision boxes
  tallWalls: TallWall[];
  lowWalls: TallWall[];               // the low "cutaway" walls (fade in the cinematic camera)
  doors: Door[];
  keycards: Keycard[];
  paintings: Painting[];
  checkpoints: Checkpoint[];
  exit: Door | null;
  guards: Guard[];
  roombas: Roomba[];
  doorAt: Record<string, Door>;      // "column,row" -> door
  safeUntil: number;
  keys: Set<string>;
  stolen: number;
  total: number;
  time: number;
  lights: number;
  start: THREE.Vector3;
  checkpoint: THREE.Vector3;
  center: THREE.Vector3;
  respawning: boolean;
  lastHint: string;
  blocked: (c: number, r: number) => boolean;
  isTallWall: (c: number, r: number) => boolean;   // used by the cinematic camera
}

export type GameState = 'loading' | 'menu' | 'playing' | 'paused' | 'complete' | 'victory';
