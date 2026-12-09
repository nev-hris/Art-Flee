/* =====================================================================
   CONFIG — every number and level map you might want to tweak lives here.
   Change something, save, and the browser reloads with the new value.
   ===================================================================== */
import * as THREE from 'three';
import type { ArtInfo, LevelDef, Zone } from './types';

/* ---------------------------------------------------------------------
   GAME FEEL
   --------------------------------------------------------------------- */
export const DEBUG = true;            // C = free orbit camera, T = test "getting caught", N = skip level
export const CELL = 2;                // size of one map square in world units (= 2 metres)
export const WALL_H = 4.0;            // tall gallery walls
export const LOW_WALL_H = 0.75;       // "cutaway" walls nearest the camera, so you can see inside
export const PLAYER_SPEED = 3.4;      // raccoon walking speed
export const SPRINT_SPEED = 5.6;      // speed while holding Shift / the RUN button
export const RACCOON_HEIGHT = 1.35;   // how tall your Blender raccoon is in the game (metres)
export const SHIBA_HEIGHT = 1.05;     // how tall the Shiba guards are
export const GREY_DOG_HEIGHT = 1.1;   // how tall the grey puppy guards are
export const PLAYER_RADIUS = 0.4;     // raccoon collision size
export const TURN_SPEED = 12;         // how fast the raccoon turns to face its direction
export const SWAP_TIME = 1.2;         // seconds you must hold E to swap a painting
export const SWAP_DISTANCE = 1.15;    // how close you must be to a painting
export const PAINTING_Y = 2.0;        // height of the middle of each painting
export const MAX_PAINTING_LIGHTS = 4; // spotlights for decorative paintings (paintings to steal always get one)

// Camera: two framings, and the player can zoom between them
// (mouse wheel, − / + keys, or the zoom button). Offsets are relative to the raccoon.
export const CAMERA_CLOSE = { offset: new THREE.Vector3(0, 3.4, 7.2), look: new THREE.Vector3(0, 1.3, -2.2), fov: 38 };  // low & cosy
export const CAMERA_FAR   = { offset: new THREE.Vector3(0, 9.0, 8.5), look: new THREE.Vector3(0, 1.0, -1.0), fov: 45 };  // high, for planning
export const CAMERA_START_ZOOM = 0;   // 0 = close, 1 = far

/* ---------------------------------------------------------------------
   ENEMIES
   --------------------------------------------------------------------- */
export const ROOMBA = { speed: 1.5, radius: 0.42 };
export const GUARD = {
  speed: 1.6,            // patrol walking speed
  chaseSpeed: 2.9,       // a bit slower than the raccoon, so you can get away
  viewDistance: 5.5,     // how far the flashlight reaches
  viewAngle: 0.42,       // half the width of the flashlight cone (radians, about 24°)
  sweep: 0.45,           // how far the flashlight swings left/right while patrolling
  alertTime: 0.5,        // the "!" pause before the chase
  chaseTime: 5,          // longest a chase can last
  giveUpTime: 1.5,       // gives up after losing sight of you for this long
  catchDistance: 0.8,
  radius: 0.45,
};

/* ---------------------------------------------------------------------
   KEYCARDS, DOORS AND ROOM STYLES
   --------------------------------------------------------------------- */
// Keycard / door colors. In the level map, lowercase = keycard, UPPERCASE = door.
export const KEY_COLORS = {
  g: { name: 'green',  hex: 0x3cc26b, css: '#3cc26b' },
  b: { name: 'blue',   hex: 0x3d7bf2, css: '#3d7bf2' },
  r: { name: 'red',    hex: 0xe5484d, css: '#e5484d' },
  y: { name: 'yellow', hex: 0xf2c230, css: '#f2c230' },
};
export type KeyLetter = keyof typeof KEY_COLORS;

// Room styles. Each level can paint its floor squares with these letters (see LEVELS).
export const ZONES: Record<string, Zone> = {
  r: { wall: 'crimson', floor: 'wood' },    // red gallery
  t: { wall: 'teal',    floor: 'wood' },    // teal gallery
  m: { wall: 'cream',   floor: 'honey' },   // bright lobby
};

/* ---------------------------------------------------------------------
   ARTWORK — public-domain classics
   The game first tries public/art/<key>.jpg (your own copy, if you add one),
   then the Wikimedia Commons image, and shows a hand-drawn (code-drawn)
   version until/unless one of those loads.
   "stick" is the caption under your stick-figure decoy.
   --------------------------------------------------------------------- */
export const ART = {
  mona: {
    title: 'Mona Lisa', artist: 'Leonardo da Vinci', aspect: 0.67, stick: 'MONA LISA (better)',
    url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ec/Mona_Lisa%2C_by_Leonardo_da_Vinci%2C_from_C2RMF_retouched.jpg/500px-Mona_Lisa%2C_by_Leonardo_da_Vinci%2C_from_C2RMF_retouched.jpg',
  },
  starry: {
    title: 'The Starry Night', artist: 'Vincent van Gogh', aspect: 1.26, stick: 'stars :)',
    url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ea/Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg/500px-Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg',
  },
  pearl: {
    title: 'Girl with a Pearl Earring', artist: 'Johannes Vermeer', aspect: 0.85, stick: 'girl w/ ball',
    url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0f/1665_Girl_with_a_Pearl_Earring.jpg/500px-1665_Girl_with_a_Pearl_Earring.jpg',
  },
  wave: {
    title: 'The Great Wave off Kanagawa', artist: 'Hokusai', aspect: 1.48, stick: 'big water',
    url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Tsunami_by_hokusai_19th_century.jpg/500px-Tsunami_by_hokusai_19th_century.jpg',
  },
} satisfies Record<string, ArtInfo>;
export type ArtKey = keyof typeof ART;

/* =====================================================================
   LEVELS — drawn as text maps. Each character is one 2×2 m square:
     #  wall                 .  floor              S  raccoon start
     P  painting to steal (on a wall, faces the floor next to it)
     p  decorative painting (just for looks)
     X  exit door (opens when all art is swapped)
     C  checkpoint pad
     V  sculpture on a pedestal   H  bench   I  column   *  floor vase
     L  standing lamp   A  armchair   D  cabinet
     g b r y   keycards      G B R Y   matching locked doors
     O  roomba (bounces around diagonally)

   Dog guards are listed under "guards": each one walks a loop through
   the [column, row] squares in its route (column 0 is the left edge, row 0
   the top). "dog" picks the guard: 'shiba', 'greyDog' or 'tanDog'.
   "intro" is a hint shown for the first few seconds, and
   "vault: true" turns the exit into the golden ESCAPE doors.

   "zones" is an optional second map that picks the room style of each
   floor square (letters from ZONES above). Walls copy the style of the
   floor they face, so a wall can be red on one side and green on the other.
   ===================================================================== */
export const LEVELS: LevelDef[] = [
  {
    name: "The Tutorial Wing",
    tutorial: true,
    art: ["mona"],
    map: [
      '##p#p###p##P##p####',
      '#I...I#...........#',
      '#.S...#..H....H...#',
      '#.....#...........#',
      '#..g..G...V.C.V...X',
      '#.....#...........#',
      '#*...*#*.........*#',
      '###################',
    ],
    zones: [
      'mmmmmmmrrrrrrrrrrrr',
      'mmmmmmmrrrrrrrrrrrr',
      'mmmmmmmrrrrrrrrrrrr',
      'mmmmmmmrrrrrrrrrrrr',
      'mmmmmmrrrrrrrrrrrrr',
      'mmmmmmmrrrrrrrrrrrr',
      'mmmmmmmrrrrrrrrrrrr',
      'mmmmmmmrrrrrrrrrrrr',
    ],
  },
  {
    name: "Hall of Hoovers",
    intro: "Roombas bounce around the halls. If one bonks you, it's back to the last checkpoint!",
    art: ["starry", "pearl"],
    map: [
      '##p##P####p####P##p##',
      '#...................#',
      '#..H.....V.C.V...H..#',
      '#...................X',
      '##########G##########',
      '#...................#',
      '#.S.......O.......g.#',
      '#...................#',
      '#####################',
    ],
    zones: [
      'rrrrrrrrrrrrrrrrrrrrr',
      'rrrrrrrrrrrrrrrrrrrrr',
      'rrrrrrrrrrrrrrrrrrrrr',
      'rrrrrrrrrrrrrrrrrrrrr',
      'rrrrrrrrrrrrrrrrrrrrr',
      'mmmmttttttttttttttttt',
      'mmmmttttttttttttttttt',
      'mmmmttttttttttttttttt',
      'mmmmttttttttttttttttt',
    ],
  },
  {
    name: "The Shiba Shift",
    intro: "A Shiba guard is on patrol. Stay out of his flashlight. Statues block his view!",
    art: ["wave", "mona", "starry"],
    map: [
      '####P###p#####P#p##P###',
      '#..........#..........#',
      '#..V....V..#...H...H..#',
      '#..........#..........#',
      '#....g.....G.C........#',
      '#..........#....O.....#',
      '#..V....V..#..........X',
      '#S.........#..........#',
      '#######################',
    ],
    zones: [
      'rrrrrrrrrrrtttttttttttt',
      'rrrrrrrrrrrtttttttttttt',
      'rrrrrrrrrrrtttttttttttt',
      'rrrrrrrrrrrtttttttttttt',
      'rrrrrrrrrrrtttttttttttt',
      'rrrrrrrrrrrtttttttttttt',
      'rrrrrrrrrrrtttttttttttt',
      'rrrrrrrrrrrtttttttttttt',
      'rrrrrrrrrrrtttttttttttt',
    ],
    guards: [                   // each guard walks between these [column, row] squares, in a loop
      { route: [[2, 3], [9, 3], [9, 5], [2, 5]], dog: 'shiba' },
    ],
  },
  {
    name: "Red Tape, Blue Tape",
    intro: "Two guards, two keycards. Blue opens the first door, red the second.",
    art: ["pearl", "wave", "mona"],
    map: [
      '##p#P#p###p#P#p###p#P#p##',
      '#.......#.......#C......#',
      '#.......#.......#.......#',
      '#..V....#...V...#...H...#',
      '#.......#.......#.......#',
      '#...b...B...r...R...O...#',
      '#....V..#.......#.......#',
      '#.......#...V...#...H...#',
      '#.......#.......#.......X',
      '#.S....C#.......#.......#',
      '#########################',
    ],
    zones: [
      'mmmmmmmmmrrrrrrrrtttttttt',
      'mmmmmmmmmrrrrrrrrtttttttt',
      'mmmmmmmmmrrrrrrrrtttttttt',
      'mmmmmmmmmrrrrrrrrtttttttt',
      'mmmmmmmmmrrrrrrrrtttttttt',
      'mmmmmmmmmrrrrrrrrtttttttt',
      'mmmmmmmmmrrrrrrrrtttttttt',
      'mmmmmmmmmrrrrrrrrtttttttt',
      'mmmmmmmmmrrrrrrrrtttttttt',
      'mmmmmmmmmrrrrrrrrtttttttt',
      'mmmmmmmmmrrrrrrrrtttttttt',
    ],
    guards: [                   // each guard walks between these [column, row] squares, in a loop
      { route: [[2, 2], [6, 2], [6, 7], [2, 7]], dog: 'greyDog' },
      { route: [[10, 2], [14, 2], [14, 8], [10, 8]], dog: 'tanDog' },
    ],
  },
  {
    name: "The Grand Vault",
    vault: true,                 // golden ESCAPE doors
    intro: "The Grand Vault! Find all three keycards and swap every painting to open the golden doors.",
    art: ["mona", "starry", "pearl", "wave"],
    map: [
      '##########P##X##P##########',
      '#########.........#########',
      '#########....O....#########',
      '#########.V.....V.#########',
      '#########..C......#########',
      '##p#P#p######Y######p#P#p##',
      '#.......#I.......I#.......#',
      '#.......#.........#.......#',
      '#.V...V.#....b....#..V....#',
      '#...r...B.........R...y...#',
      '#...O...#.........#....V..#',
      '#......C#.........#.......#',
      '#.V...V.#..H...H..#.......#',
      '#.......#....S....#...C...#',
      '###########################',
    ],
    zones: [
      'rrrrrrrrrttttttttttrrrrrrrr',
      'rrrrrrrrrttttttttttrrrrrrrr',
      'rrrrrrrrrttttttttttrrrrrrrr',
      'rrrrrrrrrttttttttttrrrrrrrr',
      'rrrrrrrrrttttttttttrrrrrrrr',
      'rrrrrrrrrmmmmmmmmmmrrrrrrrr',
      'rrrrrrrrrmmmmmmmmmmrrrrrrrr',
      'rrrrrrrrrmmmmmmmmmmrrrrrrrr',
      'rrrrrrrrrmmmmmmmmmmrrrrrrrr',
      'rrrrrrrrrmmmmmmmmmmrrrrrrrr',
      'rrrrrrrrrmmmmmmmmmmrrrrrrrr',
      'rrrrrrrrrmmmmmmmmmmrrrrrrrr',
      'rrrrrrrrrmmmmmmmmmmrrrrrrrr',
      'rrrrrrrrrmmmmmmmmmmrrrrrrrr',
      'rrrrrrrrrmmmmmmmmmmrrrrrrrr',
    ],
    guards: [                   // each guard walks between these [column, row] squares, in a loop
      { route: [[10, 7], [16, 7], [16, 10], [10, 10]], dog: 'shiba' },
      { route: [[20, 7], [24, 7], [24, 11], [20, 11]], dog: 'tanDog' },
    ],
  },
];
