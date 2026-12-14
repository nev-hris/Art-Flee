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
export const PHONE_RESOLUTION = 1.5;  // how sharp phones and tablets draw the 3D view (1 = screen pixels, 2 = sharpest but slowest)

/* ---------------------------------------------------------------------
   LIGHTING — the moody museum look: a dim, warm room where the wall
   lamps and picture lights do most of the lighting.
   --------------------------------------------------------------------- */
export const LIGHTING = {
  ambient: 0.42,           // soft light from everywhere (lower = darker room)
  ambientSky: 0xffd9b0,    // ...its warm colour from above
  ambientGround: 0x2e1c14, // ...and the darker colour bouncing up from the floor
  sun: 0.4,                // the overhead light that casts the shadows
  exposure: 1.0,           // overall brightness of the final picture
  paintingSpot: 1.8,       // painting spotlights (× their normal strength)
  lampShade: 1.6,          // how bright the wall-lamp shades glow
  wallGlow: 0.8,           // warm glow on the wallpaper around lamps & paintings (0 – 1)
  playerLight: 6,          // soft warm light on the raccoon, from the camera's side, so you never lose him (0 = off)
  floorTint: 0xc9ae96,     // multiplies the floor colour (0xffffff = unchanged, darker = darker floor)
  vignette: 0.65,          // dark edges around the screen (0 = off, 1 = very dark)
};

// Camera: two framings, and the player can zoom between them
// (mouse wheel, − / + keys, or the zoom button). Offsets are relative to the raccoon.
export const CAMERA_CLOSE = { offset: new THREE.Vector3(0, 3.4, 7.2), look: new THREE.Vector3(0, 1.3, -2.2), fov: 38 };  // low & cosy
export const CAMERA_FAR   = { offset: new THREE.Vector3(0, 9.0, 8.5), look: new THREE.Vector3(0, 1.0, -1.0), fov: 45 };  // high, for planning
// Cinematic: low, just behind and beside the raccoon, looking up at the walls and paintings.
// It sits on the raccoon's right (offset x = 1.6) and slides over to the left when a wall is in the way.
export const CAMERA_CINEMATIC = { offset: new THREE.Vector3(1.6, 1.3, 4.2), look: new THREE.Vector3(-0.2, 1.6, -1.2), fov: 48 };
export const CAMERA_START_MODE = 'cinematic';   // the camera a new player starts with: 'cinematic', 'close' or 'far'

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
   The game loads each image from Wikimedia Commons ("url") and shows a
   hand-drawn (code-drawn) version until/unless it loads.
   "stick" is the caption under your stick-figure decoy.
   Every painting is used in exactly one level, so nothing repeats.
   --------------------------------------------------------------------- */
export const ART = {
  mona: {
    title: 'Mona Lisa', artist: 'Leonardo da Vinci', aspect: 0.67, stick: 'MONA LISA (better)',
    url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ec/Mona_Lisa%2C_by_Leonardo_da_Vinci%2C_from_C2RMF_retouched.jpg/500px-Mona_Lisa%2C_by_Leonardo_da_Vinci%2C_from_C2RMF_retouched.jpg',
  },
  starry: {
    title: 'The Starry Night', artist: 'Vincent van Gogh', aspect: 1.26, stick: 'stars :)',
    url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/de/Vincent_van_Gogh_Starry_Night.jpg/500px-Vincent_van_Gogh_Starry_Night.jpg',
  },
  pearl: {
    title: 'Girl with a Pearl Earring', artist: 'Johannes Vermeer', aspect: 0.85, stick: 'girl w/ ball',
    url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0f/1665_Girl_with_a_Pearl_Earring.jpg/500px-1665_Girl_with_a_Pearl_Earring.jpg',
  },
  wave: {
    title: 'The Great Wave off Kanagawa', artist: 'Hokusai', aspect: 1.48, stick: 'big water',
    url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Tsunami_by_hokusai_19th_century.jpg/500px-Tsunami_by_hokusai_19th_century.jpg',
  },
  scream: {
    title: 'The Scream', artist: 'Edvard Munch', aspect: 0.81, stick: 'AAAAAA',
    url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c5/Edvard_Munch%2C_1893%2C_The_Scream%2C_oil%2C_tempera_and_pastel_on_cardboard%2C_91_x_73_cm%2C_National_Gallery_of_Norway.jpg/500px-Edvard_Munch%2C_1893%2C_The_Scream%2C_oil%2C_tempera_and_pastel_on_cardboard%2C_91_x_73_cm%2C_National_Gallery_of_Norway.jpg',
  },
  sunflowers: {
    title: 'Sunflowers', artist: 'Vincent van Gogh', aspect: 0.79, stick: 'flowr pot',
    url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/46/Vincent_Willem_van_Gogh_127.jpg/500px-Vincent_Willem_van_Gogh_127.jpg',
  },
  kiss: {
    title: 'The Kiss', artist: 'Gustav Klimt', aspect: 1.0, stick: 'hug (gold)',
    url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/40/The_Kiss_-_Gustav_Klimt_-_Google_Cultural_Institute.jpg/500px-The_Kiss_-_Gustav_Klimt_-_Google_Cultural_Institute.jpg',
  },
  milkmaid: {
    title: 'The Milkmaid', artist: 'Johannes Vermeer', aspect: 0.89, stick: 'lady + milk',
    url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6e/Johannes_Vermeer_-_Het_melkmeisje_-_Google_Art_Project.png/500px-Johannes_Vermeer_-_Het_melkmeisje_-_Google_Art_Project.png',
  },
  wanderer: {
    title: 'Wanderer above the Sea of Fog', artist: 'Caspar David Friedrich', aspect: 0.78, stick: 'man on rock',
    url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/af/Caspar_David_Friedrich_-_Wanderer_above_the_Sea_of_Fog.jpeg/500px-Caspar_David_Friedrich_-_Wanderer_above_the_Sea_of_Fog.jpeg',
  },
  venus: {
    title: 'The Birth of Venus', artist: 'Sandro Botticelli', aspect: 1.59, stick: 'shell lady',
    url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0b/Sandro_Botticelli_-_La_nascita_di_Venere_-_Google_Art_Project_-_edited.jpg/500px-Sandro_Botticelli_-_La_nascita_di_Venere_-_Google_Art_Project_-_edited.jpg',
  },
  sunrise: {
    title: 'Impression, Sunrise', artist: 'Claude Monet', aspect: 1.29, stick: 'orange dot',
    url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/59/Monet_-_Impression%2C_Sunrise.jpg/500px-Monet_-_Impression%2C_Sunrise.jpg',
  },
  jatte: {
    title: 'A Sunday on La Grande Jatte', artist: 'Georges Seurat', aspect: 1.5, stick: 'park (dots)',
    url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7d/A_Sunday_on_La_Grande_Jatte%2C_Georges_Seurat%2C_1884.jpg/500px-A_Sunday_on_La_Grande_Jatte%2C_Georges_Seurat%2C_1884.jpg',
  },
  nightwatch: {
    title: 'The Night Watch', artist: 'Rembrandt', aspect: 1.23, stick: 'guys w/ sticks',
    url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3a/La_ronda_de_noche%2C_por_Rembrandt_van_Rijn.jpg/500px-La_ronda_de_noche%2C_por_Rembrandt_van_Rijn.jpg',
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
      '#I.................I#',
      '#..H.....V.C.V...H..#',
      '#...................X',
      '##########G##########',
      '#I.................I#',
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
    art: ["wave", "scream", "sunflowers"],
    map: [
      '####P###p#####P#p##P###',
      '#I........I#I........I#',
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
    art: ["kiss", "milkmaid", "wanderer"],
    map: [
      '##p#P#p###p#P#p###p#P#p##',
      '#I.....I#I.....I#C.....I#',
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
    art: ["venus", "sunrise", "jatte", "nightwatch"],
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
