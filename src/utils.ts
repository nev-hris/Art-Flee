/* =====================================================================
   SMALL HELPERS used all over the game
   ===================================================================== */

// Keep a number between a and b
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

// Smooth start and stop (0 → 1), used for camera swoops and doors
export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// The shortest turn from angle a to angle b (in radians, between -π and π)
export function angleDiff(a: number, b: number) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// Distance between two points, ignoring height
export function flatDist(a: { x: number; z: number }, b: { x: number; z: number }) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

// Find an element in index.html by its id
export const $ = (id: string) => document.getElementById(id) as HTMLElement;

// "green" -> "Green"
export const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

// 75 seconds -> "1:15"
export const formatTime = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

// Path to a file in the public/ folder. Works on your computer and on GitHub Pages,
// where the game lives in a sub-folder (/Art-Flee/).
export const asset = (path: string) => import.meta.env.BASE_URL + path;
