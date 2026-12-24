/* =====================================================================
   THREE.JS SETUP — renderer, scene, camera, lights
   ===================================================================== */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { PHONE_RESOLUTION } from "./config";

// Phones and tablets get touch controls and slightly cheaper shadows
export const isTouch =
  matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
if (isTouch) document.body.classList.add("touch");

// Some browsers can't show 3D (e.g. it's turned off).
// Then the menu buttons can't work, so show a message instead of them.
function createRenderer() {
  try {
    return new THREE.WebGLRenderer({ antialias: true });
  } catch (err) {
    document.querySelector("#menu .menu-buttons")!.classList.add("hidden");
    document.getElementById("no-3d")!.classList.remove("hidden");
    throw err; // stop here: the game can't run without 3D
  }
}

export const renderer = createRenderer();
renderer.setPixelRatio(
  Math.min(window.devicePixelRatio, isTouch ? PHONE_RESOLUTION : 2),
); // phones draw fewer pixels (smoother)
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.getElementById("game")!.appendChild(renderer.domElement);

const BG = 0x1c1210;
export const scene = new THREE.Scene();
scene.background = new THREE.Color(BG);
scene.fog = new THREE.Fog(BG, 30, 70);

// Soft reflections for the gold frames
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;

export const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  150,
);
camera.position.set(0, 20, 20);

// Museum lights. Their strengths and colours are set by LIGHTING in config.ts (see lighting.ts)
export const hemiLight = new THREE.HemisphereLight(0xfff0dc, 0x5a3a2a, 1.7);
scene.add(hemiLight);
// A warm light that floats above the raccoon, so he stays easy to see in the dim rooms
export const playerLight = new THREE.PointLight(0xffc98a, 0, 7, 1.4);
scene.add(playerLight);
export const sun = new THREE.DirectionalLight(0xffeedd, 1.5); // a soft "skylight" that casts the shadows
sun.castShadow = true;
sun.shadow.mapSize.set(isTouch ? 1024 : 2048, isTouch ? 1024 : 2048);
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.03;
sun.shadow.radius = 4;
scene.add(sun, sun.target);

// Debug free camera (press C)
export const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enabled = false;
orbit.enableDamping = true;

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Everything in the current level goes in here, so it can be cleared in one go
export const levelGroup = new THREE.Group();
