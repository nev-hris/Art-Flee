/* =====================================================================
   CANVAS DRAWINGS — paintings, stick figures, wallpaper, floors
   Everything here is drawn with code on a 2D <canvas>, then used as a
   texture on the 3D objects.
   ===================================================================== */
import * as THREE from 'three';

export function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

// Tiny random number generator that gives the same numbers for the same seed
export function seeded(seed: number) {
  let s = Math.floor(seed) % 2147483647; if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

// Turn a canvas into a texture for a 3D material
export function canvasTexture(canvas: HTMLCanvasElement, repeat = false) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// ---- Simple painted versions of the classics, used until the real image loads ----
export function drawClassic(key: string, w: number, h: number) {
  const c = makeCanvas(w, h), x = c.getContext('2d')!;
  const ell = (cx: number, cy: number, rx: number, ry: number, rot: number, col: string) => {
    x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2); x.fill();
  };
  const rnd = seeded(7);

  if (key === 'mona') {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#9aa77a'); g.addColorStop(0.45, '#6f6b45'); g.addColorStop(1, '#33291b');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    ell(w * .12, h * .45, w * .25, h * .05, 0, '#5d6640'); ell(w * .9, h * .4, w * .22, h * .05, 0, '#5d6640');
    x.fillStyle = '#2a2116'; x.beginPath(); x.moveTo(w * .08, h); x.quadraticCurveTo(w * .14, h * .5, w * .5, h * .45);
    x.quadraticCurveTo(w * .86, h * .5, w * .92, h); x.fill();
    ell(w * .5, h * .3, w * .21, h * .2, 0, '#1d160d');
    x.fillStyle = '#c99a62'; x.beginPath(); x.moveTo(w * .4, h * .42); x.lineTo(w * .6, h * .42); x.lineTo(w * .66, h * .56); x.lineTo(w * .34, h * .56); x.fill();
    ell(w * .5, h * .29, w * .13, h * .135, 0, '#d6ae74');
    ell(w * .45, h * .27, w * .022, h * .008, 0, '#3b2a18'); ell(w * .55, h * .27, w * .022, h * .008, 0, '#3b2a18');
    x.strokeStyle = '#7a4a2a'; x.lineWidth = Math.max(1, w * .008);
    x.beginPath(); x.arc(w * .5, h * .31, w * .04, 0.3, Math.PI - 0.3); x.stroke();
    ell(w * .5, h * .8, w * .17, h * .045, -0.15, '#d6ae74');
  } else if (key === 'starry') {
    x.fillStyle = '#1c3a86'; x.fillRect(0, 0, w, h);
    x.lineCap = 'round'; x.lineWidth = w * .012;
    for (let i = 0; i < 60; i++) {
      x.strokeStyle = ['#4f7fd1', '#8fb6ec', '#2c55a8', '#c9dcf5'][i % 4];
      const a = rnd() * 6;
      x.beginPath(); x.arc(rnd() * w, rnd() * h * .65, w * (.03 + rnd() * .08), a, a + 2.5); x.stroke();
    }
    for (let i = 0; i < 9; i++) {
      const sx = rnd() * w, sy = rnd() * h * .55, r = w * (.02 + rnd() * .025);
      const g = x.createRadialGradient(sx, sy, 0, sx, sy, r * 2.5);
      g.addColorStop(0, '#fff6a8'); g.addColorStop(.4, '#f2d23c'); g.addColorStop(1, 'rgba(242,210,60,0)');
      x.fillStyle = g; x.beginPath(); x.arc(sx, sy, r * 2.5, 0, 7); x.fill();
    }
    ell(w * .85, h * .15, w * .06, w * .06, 0, '#f7c531');
    x.fillStyle = '#24346b'; x.beginPath(); x.moveTo(0, h * .72); x.quadraticCurveTo(w * .5, h * .6, w, h * .7); x.lineTo(w, h); x.lineTo(0, h); x.fill();
    for (let i = 0; i < 8; i++) {
      const hx = w * (.35 + i * .07), hy = h * (.76 + rnd() * .06);
      x.fillStyle = '#1b2552'; x.fillRect(hx, hy, w * .05, h * .06);
      x.fillStyle = '#f2d23c'; x.fillRect(hx + w * .015, hy + h * .02, w * .015, h * .015);
    }
    x.fillStyle = '#14251a'; x.beginPath(); x.moveTo(w * .1, h);
    x.bezierCurveTo(w * .02, h * .6, w * .14, h * .3, w * .17, h * .05);
    x.bezierCurveTo(w * .22, h * .35, w * .3, h * .65, w * .26, h); x.fill();
  } else if (key === 'pearl') {
    x.fillStyle = '#0f0f0f'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#8a6a32'; x.beginPath(); x.moveTo(w * .15, h); x.quadraticCurveTo(w * .3, h * .72, w * .55, h * .74);
    x.quadraticCurveTo(w * .8, h * .76, w * .88, h); x.fill();
    ell(w * .53, h * .52, w * .23, h * .23, 0, '#e2c39b');
    x.fillStyle = '#e8c35a'; x.beginPath(); x.moveTo(w * .6, h * .25); x.quadraticCurveTo(w * .85, h * .3, w * .74, h * .66); x.lineTo(w * .64, h * .5); x.fill();
    ell(w * .45, h * .33, w * .27, h * .16, -0.4, '#2f5fb3');
    x.fillStyle = '#f3efe6'; x.beginPath(); x.moveTo(w * .35, h * .8); x.lineTo(w * .62, h * .76); x.lineTo(w * .55, h * .87); x.fill();
    ell(w * .47, h * .5, w * .03, h * .015, 0, '#3a2a1a'); ell(w * .62, h * .5, w * .03, h * .015, 0, '#3a2a1a');
    ell(w * .56, h * .64, w * .035, h * .013, 0, '#b0453c');
    ell(w * .36, h * .64, w * .035, w * .035, 0, '#dfe3e8'); ell(w * .35, h * .63, w * .01, w * .01, 0, '#ffffff');
  } else if (key === 'wave') {
    x.fillStyle = '#ece0c4'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#4c5f80'; x.beginPath(); x.moveTo(w * .55, h * .8); x.lineTo(w * .68, h * .6); x.lineTo(w * .81, h * .8); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.moveTo(w * .64, h * .66); x.lineTo(w * .68, h * .6); x.lineTo(w * .72, h * .66); x.fill();
    x.fillStyle = '#1f3c73'; x.beginPath(); x.moveTo(0, h); x.lineTo(0, h * .55);
    x.bezierCurveTo(w * .05, h * .15, w * .35, h * .05, w * .5, h * .25);
    x.bezierCurveTo(w * .38, h * .2, w * .3, h * .35, w * .38, h * .45);
    x.bezierCurveTo(w * .45, h * .6, w * .6, h * .75, w * .75, h * .82);
    x.lineTo(w, h * .8); x.lineTo(w, h); x.fill();
    for (let i = 0; i < 14; i++) { const t = i / 13; ell(w * (.08 + t * .42), h * (.42 - Math.sin(t * Math.PI) * .26), w * .022, w * .022, 0, '#ffffff'); }
    ell(w * .3, h * .72, w * .13, h * .025, -0.4, '#d8c79e');
    ell(w * .62, h * .9, w * .13, h * .025, 0.2, '#d8c79e');
  } else {
    // Any other painting: soft "old oil paint" blur, shown only until the real image loads
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#b59a6a'); g.addColorStop(0.55, '#7d6440'); g.addColorStop(1, '#3d2e1c');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) ell(rnd() * w, rnd() * h, w * (.08 + rnd() * .15), h * (.05 + rnd() * .1), rnd() * 3, `rgba(${200 + rnd() * 50 | 0},${170 + rnd() * 50 | 0},${110 + rnd() * 50 | 0},0.25)`);
  }
  return c;
}

// ---- Decorative paintings: little old-master style landscapes and still lifes ----
// Even seeds are landscapes, odd seeds are still lifes. Each comes in five compositions
// with their own colours, and the random numbers move the details around.
export function drawFiller(seed: number, w: number, h: number) {
  const c = makeCanvas(w, h), x = c.getContext('2d')!, rnd = seeded(seed * 97 + 13);
  for (let i = 0; i < 6; i++) rnd();             // stir the random numbers, so close seeds look different
  const composition = Math.floor(seed / 2) % 5;

  // ---- little painting helpers ----
  const ell = (cx: number, cy: number, rx: number, ry: number, col: string | CanvasGradient, rot = 0) => {
    x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2); x.fill();
  };
  const vgrad = (y0: number, y1: number, stops: string[]) => {
    const g = x.createLinearGradient(0, y0, 0, y1);
    stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
    return g;
  };
  // A round thing lit from the top left: light spot, darker edge, little shine
  const ball = (cx: number, cy: number, r: number, light: string, dark: string, shine = true) => {
    const g = x.createRadialGradient(cx - r * .35, cy - r * .35, r * .1, cx, cy, r);
    g.addColorStop(0, light); g.addColorStop(1, dark);
    ell(cx, cy, r, r, g);
    if (shine) ell(cx - r * .38, cy - r * .4, r * .18, r * .12, 'rgba(255,255,240,.6)', -0.6);
  };
  const sky = (top: string, bottom: string, until = .65) => { x.fillStyle = vgrad(0, h * until, [top, bottom]); x.fillRect(0, 0, w, h); };
  const glow = (gx: number, gy: number, r: number, col: string) => {
    const g = x.createRadialGradient(gx, gy, 0, gx, gy, r);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  };
  const clouds = (n: number, col: string, top = .05, spread = .25) => {
    for (let i = 0; i < n; i++) {
      const cx = rnd() * w, cy = h * (top + rnd() * spread);
      for (let k = 0; k < 5; k++) ell(cx + (k - 2) * w * .05, cy + Math.sin(k) * h * .01, w * .07, h * .035, col);
    }
  };
  // A wavy band of land from `base` (0 = top, 1 = bottom) down to the bottom of the picture
  const hill = (base: number, wave: number, top: string, bottom: string, waves = 4) => {
    const phase = rnd() * 6;
    x.fillStyle = vgrad(h * (base - wave), h, [top, bottom]);
    x.beginPath(); x.moveTo(0, h);
    for (let px = 0; px <= w; px += w / 24) x.lineTo(px, h * base + Math.sin(px / w * waves + phase) * h * wave);
    x.lineTo(w, h); x.fill();
  };
  const roundTree = (tx: number, ty: number, r: number, light: string, dark: string) => {
    x.fillStyle = '#4a3423'; x.fillRect(tx - r * .12, ty, r * .24, r * 1.1);
    ball(tx, ty, r, light, dark, false);
  };
  const cypress = (tx: number, ty: number, tall: number, col: string) => {
    x.fillStyle = col; x.beginPath(); x.ellipse(tx, ty - tall / 2, tall * .13, tall / 2, 0, 0, Math.PI * 2); x.fill();
  };
  const house = (hx: number, hy: number, s: number, wall: string, roof: string, lit = false) => {
    x.fillStyle = wall; x.fillRect(hx, hy, s, s * .6);
    x.fillStyle = roof; x.beginPath(); x.moveTo(hx - s * .12, hy); x.lineTo(hx + s / 2, hy - s * .45); x.lineTo(hx + s * 1.12, hy); x.fill();
    if (lit) { x.fillStyle = '#ffd56a'; x.fillRect(hx + s * .2, hy + s * .2, s * .2, s * .18); x.fillRect(hx + s * .6, hy + s * .2, s * .2, s * .18); }
  };
  const table = (top: number, light: string, dark: string) => { x.fillStyle = vgrad(h * top, h, [light, dark]); x.fillRect(0, h * top, w, h * (1 - top)); };
  const room = (light: string, dark: string) => {
    const g = x.createRadialGradient(w * .3, h * .25, 0, w * .3, h * .25, Math.max(w, h));
    g.addColorStop(0, light); g.addColorStop(1, dark);
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  };
  const shine = (sx: number, sy: number, len: number) => ell(sx, sy, w * .012, len, 'rgba(255,255,255,.45)');

  if (seed % 2 === 0) {
    // ================= LANDSCAPES =================
    if (composition === 0) {
      // Rolling summer hills with a winding river
      sky('#7fa6cf', '#f3dcae'); glow(w * (.2 + rnd() * .6), h * .3, w * .4, 'rgba(255,240,200,.7)');
      clouds(4, 'rgba(255,250,240,.35)');
      hill(.47, .06, '#9aa3c2', '#b4b6c4'); hill(.58, .04, '#8fae5c', '#6a8a45');
      x.fillStyle = 'rgba(170,205,225,.9)'; x.beginPath(); x.moveTo(w * .45, h * .6);
      x.bezierCurveTo(w * .6, h * .7, w * .2, h * .8, w * .35, h); x.lineTo(w * .65, h);
      x.bezierCurveTo(w * .45, h * .82, w * .75, h * .7, w * .5, h * .6); x.fill();
      hill(.8, .03, '#5f7f3c', '#3f5a2a');
      for (let i = 0; i < 3; i++) roundTree(w * (.12 + rnd() * .76), h * (.62 + rnd() * .12), w * (.06 + rnd() * .04), '#86a956', '#2f4a26');
      house(w * (.62 + rnd() * .15), h * .63, w * .08, '#efe2c6', '#b5523a');
    } else if (composition === 1) {
      // Calm sea at sunset with a cliff, a lighthouse and a little sailboat
      sky('#5d6fa3', '#f6b37a', .55); glow(w * .5, h * .52, w * .6, 'rgba(255,200,130,.7)');
      clouds(3, 'rgba(255,215,190,.35)', .1, .2);
      x.fillStyle = vgrad(h * .55, h, ['#e89a6a', '#3f5f86', '#24395a']); x.fillRect(0, h * .55, w, h * .45);   // sea
      ell(w * .5, h * .55, w * .09, w * .09, '#ffe4a8');                                                          // setting sun
      x.fillStyle = 'rgba(255,220,160,.6)';
      for (let i = 0; i < 6; i++) x.fillRect(w * (.44 + rnd() * .06), h * (.58 + i * .05), w * (.04 + rnd() * .06), h * .008);   // sun sparkles
      const left = rnd() < .5;                                                                                      // cliff on the left or right
      x.fillStyle = vgrad(h * .35, h, ['#8a7a5a', '#3e3a2a']); x.beginPath();
      const cx = left ? 0 : w, dir = left ? 1 : -1;
      x.moveTo(cx, h * .4); x.quadraticCurveTo(cx + dir * w * .3, h * .42, cx + dir * w * .32, h * .7); x.lineTo(cx + dir * w * .4, h); x.lineTo(cx, h); x.fill();
      x.fillStyle = '#6f8a4a'; x.beginPath(); x.ellipse(cx + dir * w * .12, h * .41, w * .18, h * .03, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#f2ece0'; x.fillRect(cx + dir * w * .14 - w * .025, h * .26, w * .05, h * .15);              // lighthouse
      x.fillStyle = '#c0453a'; x.fillRect(cx + dir * w * .14 - w * .025, h * .3, w * .05, h * .025);
      ell(cx + dir * w * .14, h * .25, w * .03, h * .02, '#ffd56a');
      const bx = left ? w * .72 : w * .28;                                                                          // sailboat
      x.fillStyle = '#3a2a1e'; x.beginPath(); x.moveTo(bx - w * .06, h * .66); x.lineTo(bx + w * .06, h * .66); x.lineTo(bx + w * .04, h * .69); x.lineTo(bx - w * .04, h * .69); x.fill();
      x.fillStyle = '#f6efe0'; x.beginPath(); x.moveTo(bx, h * .52); x.lineTo(bx, h * .65); x.lineTo(bx + w * .06, h * .65); x.fill();
    } else if (composition === 2) {
      // Mountain lake with snowy peaks, reflections and tall cypress trees
      sky('#a8c4de', '#eef1ec', .5); clouds(2, 'rgba(255,255,255,.4)', .05, .15);
      const peaks = (base: number, col: string) => {
        const n = 3 + Math.floor(rnd() * 2), tops: [number, number][] = [];
        x.fillStyle = col; x.beginPath(); x.moveTo(0, h);
        for (let i = 0; i <= n; i++) {
          const px = (i / n) * w, top = h * (base - .15 - rnd() * .12);
          x.lineTo(px - w / n / 2, h * base); x.lineTo(px, top);
          tops.push([px, top]);
        }
        x.lineTo(w, h * base); x.lineTo(w, h); x.fill();
        x.fillStyle = '#f7f7f2';                                     // snowy tips
        for (const [px, top] of tops) {
          x.beginPath(); x.moveTo(px - w * .05, top + h * .06); x.lineTo(px, top); x.lineTo(px + w * .05, top + h * .06);
          x.lineTo(px + w * .02, top + h * .045); x.lineTo(px, top + h * .065); x.lineTo(px - w * .02, top + h * .045); x.fill();
        }
      };
      peaks(.5, '#7d8fae');
      x.fillStyle = vgrad(h * .5, h * .75, ['#9fb8cf', '#5f7f9a']); x.fillRect(0, h * .5, w, h * .25);              // lake
      x.fillStyle = 'rgba(255,255,255,.35)';
      for (let i = 0; i < 8; i++) x.fillRect(rnd() * w, h * (.53 + rnd() * .2), w * (.05 + rnd() * .1), h * .005);
      hill(.74, .025, '#7a9a4e', '#4a6532', 3);
      for (let i = 0; i < 4; i++) cypress(w * (.08 + i * .26 + rnd() * .06), h * (.8 + rnd() * .04), h * (.25 + rnd() * .12), i % 2 ? '#2f4a2a' : '#3b5a30');
    } else if (composition === 3) {
      // Moonlit village: deep blue night, stars, a big moon and warm windows
      sky('#14213f', '#40507c', .7);
      for (let i = 0; i < 40; i++) ell(rnd() * w, rnd() * h * .5, 1 + rnd() * 1.3, 1 + rnd() * 1.3, 'rgba(255,245,210,.8)');
      const mx = w * (.2 + rnd() * .6);
      glow(mx, h * .2, w * .35, 'rgba(220,220,180,.35)'); ell(mx, h * .2, w * .08, w * .08, '#f6efcf');
      hill(.6, .05, '#2c3b55', '#1a2438'); hill(.72, .04, '#25402f', '#14241a');
      for (let i = 0; i < 4; i++) house(w * (.08 + i * .22 + rnd() * .04), h * (.66 + rnd() * .05), w * (.1 + rnd() * .04), '#5a5468', '#2e2638', true);
      cypress(w * (.05 + rnd() * .9), h * .8, h * .3, '#101c14');
    } else {
      // Golden autumn field with haystacks and orange trees
      sky('#e9b779', '#f6e2b0', .5); glow(w * .25, h * .25, w * .5, 'rgba(255,230,170,.6)');
      clouds(3, 'rgba(255,240,215,.4)', .08, .15);
      hill(.5, .03, '#b58a5a', '#9a7a52'); hill(.6, .03, '#d6aa4a', '#b5862f');
      for (let i = 0; i < 3; i++) {                                                                               // haystacks
        const sx = w * (.15 + i * .3 + rnd() * .08), sy = h * (.72 + i % 2 * .06), r = w * (.07 + rnd() * .03);
        x.fillStyle = vgrad(sy - r * 1.3, sy, ['#f0c868', '#a8762a']);
        x.beginPath(); x.moveTo(sx - r, sy); x.quadraticCurveTo(sx - r, sy - r * 1.1, sx, sy - r * 1.4); x.quadraticCurveTo(sx + r, sy - r * 1.1, sx + r, sy); x.fill();
        ell(sx + r * .6, sy, r * .9, r * .12, 'rgba(90,60,20,.35)');                                              // shadow
      }
      for (let i = 0; i < 3; i++) roundTree(w * (.1 + rnd() * .8), h * (.5 + rnd() * .04), w * (.05 + rnd() * .03), '#f0a040', '#a8481c');
    }
  } else {
    // ================= STILL LIFES =================
    if (composition === 0) {
      // Jug and fruit on a white tablecloth, warm brown room
      room('#5b4a2e', '#17110a'); table(.62, '#6e4428', '#3f2516');
      x.fillStyle = vgrad(h * .6, h, ['#f1eadb', '#c9bca2']);
      x.beginPath(); x.moveTo(w * .05, h * .63); x.lineTo(w * .7, h * .62);
      x.quadraticCurveTo(w * .66, h * .8, w * .72, h * .98); x.lineTo(w * .1, h); x.quadraticCurveTo(w * .02, h * .8, w * .05, h * .63); x.fill();
      const jx = w * .72;
      const jug = x.createLinearGradient(jx - w * .12, 0, jx + w * .12, 0); jug.addColorStop(0, '#e7eef5'); jug.addColorStop(1, '#6f86a8');
      x.fillStyle = jug; x.beginPath(); x.moveTo(jx - w * .06, h * .2); x.lineTo(jx + w * .06, h * .2);
      x.quadraticCurveTo(jx + w * .03, h * .3, jx + w * .13, h * .45); x.quadraticCurveTo(jx + w * .14, h * .62, jx + w * .09, h * .64);
      x.lineTo(jx - w * .09, h * .64); x.quadraticCurveTo(jx - w * .14, h * .62, jx - w * .13, h * .45); x.quadraticCurveTo(jx - w * .03, h * .3, jx - w * .06, h * .2); x.fill();
      shine(jx - w * .06, h * .45, h * .08);
      const fruit: [string, string][] = [['#ffb070', '#c45a1a'], ['#ff7a6a', '#8e1d18'], ['#e2ec8a', '#7a8e2a'], ['#ffe27a', '#c08a1a']];
      for (let i = 0; i < 5; i++) { const [l, d] = fruit[Math.floor(rnd() * 4)]; ball(w * (.14 + i * .1 + rnd() * .03), h * (.64 - (i % 2) * .04), w * (.065 + rnd() * .02), l, d); }
    } else if (composition === 1) {
      // Dutch flower bouquet in a dark vase, deep green room
      room('#3d4a34', '#0e130c'); table(.72, '#5a3a24', '#2a1a10');
      const vx = w * (.42 + rnd() * .16);
      x.fillStyle = vgrad(h * .5, h * .74, ['#3a3f4a', '#16181e']);
      x.beginPath(); x.moveTo(vx - w * .07, h * .5); x.lineTo(vx + w * .07, h * .5); x.quadraticCurveTo(vx + w * .16, h * .64, vx + w * .08, h * .74);
      x.lineTo(vx - w * .08, h * .74); x.quadraticCurveTo(vx - w * .16, h * .64, vx - w * .07, h * .5); x.fill();
      shine(vx - w * .07, h * .62, h * .05);
      for (let i = 0; i < 9; i++) ell(vx + (rnd() - .5) * w * .5, h * (.3 + rnd() * .2), w * .05, w * .022, '#3f6a32', rnd() * 3);   // leaves
      const blooms: [string, string][] = [['#ffd2dc', '#c8506e'], ['#fff3d6', '#d0a45a'], ['#ffb58a', '#c4582a'], ['#e6d6ff', '#7a5ab0'], ['#ff8a8a', '#a0202a']];
      for (let i = 0; i < 11; i++) {
        const a = rnd() * Math.PI, r = w * (.05 + rnd() * .2);
        const [l, d] = blooms[Math.floor(rnd() * blooms.length)];
        ball(vx + Math.cos(a) * r * 1.2, h * .42 - Math.sin(a) * r, w * (.04 + rnd() * .03), l, d, false);
      }
      ell(vx + w * .25, h * .74, w * .03, w * .015, '#e8a0b0', .3);                                               // a fallen petal
    } else if (composition === 2) {
      // Teapot, cup and lemons, cool blue-grey room
      room('#5e6a78', '#161b22'); table(.66, '#a58a6a', '#5e4a36');
      const tx = w * .38, ty = h * .5;
      ball(tx, ty, w * .17, '#f4f1ea', '#9aa2ae', true);                                                              // teapot body
      ell(tx, ty - w * .16, w * .07, w * .03, '#d8d6d0'); ell(tx, ty - w * .19, w * .025, w * .02, '#c9b24a');      // lid & knob
      x.strokeStyle = '#c9c6c0'; x.lineWidth = w * .03;
      x.beginPath(); x.arc(tx - w * .19, ty, w * .07, Math.PI * .5, Math.PI * 1.5); x.stroke();                     // handle
      x.fillStyle = '#e8e5de'; x.beginPath(); x.moveTo(tx + w * .14, ty + h * .02); x.lineTo(tx + w * .28, ty - h * .1); x.lineTo(tx + w * .26, ty - h * .12); x.lineTo(tx + w * .12, ty - h * .03); x.fill();   // spout
      x.strokeStyle = '#3d6fb0'; x.lineWidth = 2;                                                                    // blue painted band
      x.beginPath(); x.ellipse(tx, ty + w * .03, w * .165, w * .04, 0, 0, Math.PI); x.stroke();
      const cx2 = w * .75;                                                                                           // cup and saucer
      ell(cx2, h * .7, w * .12, h * .025, '#e4e1da');
      x.fillStyle = vgrad(h * .6, h * .69, ['#f4f1ea', '#b5b9c2']); x.beginPath(); x.moveTo(cx2 - w * .08, h * .6); x.lineTo(cx2 + w * .08, h * .6); x.quadraticCurveTo(cx2 + w * .07, h * .69, cx2, h * .69); x.quadraticCurveTo(cx2 - w * .07, h * .69, cx2 - w * .08, h * .6); x.fill();
      ell(cx2, h * .6, w * .08, h * .014, '#8a5a2e');
      for (let i = 0; i < 3; i++) { const lx = w * (.18 + i * .14 + rnd() * .03); x.save(); x.translate(lx, h * .76); x.scale(1.3, 1); ball(0, 0, w * .045, '#fff3a0', '#c9a21a'); x.restore(); }
    } else if (composition === 3) {
      // Bread, cheese and a wine bottle, deep red room
      room('#5a2a2a', '#160a0a'); table(.64, '#7a5a3a', '#3a2616');
      const bx = w * .78;                                                                                             // bottle
      x.fillStyle = vgrad(h * .2, h * .66, ['#2f4a2e', '#0f1a10']);
      x.fillRect(bx - w * .015, h * .16, w * .03, h * .14);
      x.beginPath(); x.moveTo(bx - w * .015, h * .3); x.quadraticCurveTo(bx - w * .07, h * .33, bx - w * .07, h * .4); x.lineTo(bx - w * .07, h * .66); x.lineTo(bx + w * .07, h * .66); x.lineTo(bx + w * .07, h * .4); x.quadraticCurveTo(bx + w * .07, h * .33, bx + w * .015, h * .3); x.fill();
      x.fillStyle = '#e8dcc0'; x.fillRect(bx - w * .06, h * .46, w * .12, h * .09);                                    // label
      shine(bx - w * .045, h * .42, h * .05);
      x.save(); x.translate(w * .4, h * .62); x.rotate(-.05);                                                         // round loaf
      x.fillStyle = vgrad(-h * .14, 0, ['#e0a85a', '#8a5222']); x.beginPath(); x.ellipse(0, 0, w * .22, h * .13, 0, Math.PI, 0); x.fill();
      x.strokeStyle = '#f3d6a0'; x.lineWidth = 2;
      for (let i = -1; i <= 1; i++) { x.beginPath(); x.moveTo(i * w * .08 - w * .03, -h * .09); x.lineTo(i * w * .08 + w * .03, -h * .03); x.stroke(); }
      x.restore();
      x.fillStyle = '#f2cf5a'; x.beginPath(); x.moveTo(w * .12, h * .78); x.lineTo(w * .36, h * .78); x.lineTo(w * .12, h * .68); x.fill();   // cheese wedge
      x.fillStyle = '#d8ac2a'; x.fillRect(w * .12, h * .78, w * .24, h * .03);
      for (let i = 0; i < 3; i++) ell(w * (.17 + i * .05), h * (.75 + (i % 2) * .015), w * .01, w * .008, '#d8ac2a');
      for (let i = 0; i < 6; i++) ball(w * (.55 + (i % 3) * .04), h * (.74 + Math.floor(i / 3) * .035), w * .022, '#9a7ad0', '#3a1a5a');   // grapes
    } else {
      // Pumpkins, pears and a copper pot, warm olive room
      room('#5e5a32', '#14120a'); table(.66, '#6a4628', '#33200f');
      const px2 = w * .72;                                                                                            // copper pot
      x.fillStyle = (() => { const g = x.createLinearGradient(px2 - w * .15, 0, px2 + w * .15, 0); g.addColorStop(0, '#f0a46a'); g.addColorStop(.5, '#b8602e'); g.addColorStop(1, '#5a2a12'); return g; })();
      x.beginPath(); x.moveTo(px2 - w * .15, h * .42); x.lineTo(px2 + w * .15, h * .42); x.quadraticCurveTo(px2 + w * .16, h * .66, px2, h * .67); x.quadraticCurveTo(px2 - w * .16, h * .66, px2 - w * .15, h * .42); x.fill();
      ell(px2, h * .42, w * .15, h * .025, '#3a1a0a'); shine(px2 - w * .09, h * .52, h * .06);
      for (let i = 0; i < 2; i++) {                                                                                   // pumpkins: a few round lobes each
        const cx3 = w * (.22 + i * .2), cy3 = h * (.7 + i * .04), r = w * (.1 - i * .02);
        for (const k of [-1, 1, 0]) ball(cx3 + k * r * .45, cy3, r * (k ? .7 : .8), '#ffb24a', '#b4500e', false);
        x.fillStyle = '#4a5a22'; x.fillRect(cx3 - r * .06, cy3 - r * .95, r * .12, r * .25);
      }
      for (let i = 0; i < 2; i++) {                                                                                   // pears
        const qx = w * (.5 + i * .09 + rnd() * .02), qy = h * .78;
        ball(qx, qy, w * .045, '#e8e07a', '#8a8a22'); ball(qx, qy - w * .055, w * .028, '#e8e07a', '#8a8a22', false);
      }
    }
  }

  // Painterly finish: little brush strokes, warm old varnish and darker corners
  for (let i = 0; i < 260; i++) {
    x.strokeStyle = rnd() < .5 ? 'rgba(255,245,220,.06)' : 'rgba(40,25,10,.07)';
    x.lineWidth = 1 + rnd() * 2;
    const sx = rnd() * w, sy = rnd() * h, a = rnd() * Math.PI;
    x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + Math.cos(a) * 8, sy + Math.sin(a) * 8); x.stroke();
  }
  x.fillStyle = 'rgba(140,95,30,0.12)'; x.fillRect(0, 0, w, h);
  const vig = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .35, w / 2, h / 2, Math.max(w, h) * .75);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(20,10,0,.45)');
  x.fillStyle = vig; x.fillRect(0, 0, w, h);
  return c;
}

// ---- Your "masterpiece": a jagged crayon stick figure on paper ----
export function drawStickFigure(seed: number, caption: string, w = 256, h = 320) {
  const c = makeCanvas(w, h), x = c.getContext('2d')!, rnd = seeded(seed);
  const u = Math.min(w, h) / 256;       // scale so it works on any canvas size
  const jit = (a: number) => (rnd() - 0.5) * a * u;
  const pen = (col: string, width: number) => { x.strokeStyle = col; x.lineWidth = width * u; x.lineCap = 'round'; x.lineJoin = 'round'; };
  // a wobbly line made of n little pieces
  const line = (x1: number, y1: number, x2: number, y2: number, n = 4, j = 10) => {
    x.beginPath();
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const px = x1 + (x2 - x1) * t + jit(i && i < n ? j : 3);
      const py = y1 + (y2 - y1) * t + jit(i && i < n ? j : 3);
      if (i) x.lineTo(px, py); else x.moveTo(px, py);
    }
    x.stroke();
  };
  // a lumpy circle
  const blob = (cx: number, cy: number, r: number, n = 10, j = 0.2) => {
    x.beginPath();
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2, rr = r * (1 + (rnd() - 0.5) * j * 2);
      const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
      if (i) x.lineTo(px, py); else x.moveTo(px, py);
    }
    x.stroke();
  };

  x.fillStyle = '#fbf7ea'; x.fillRect(0, 0, w, h);
  pen('rgba(150,100,40,.25)', 6); blob(w * (.2 + rnd() * .6), h * (.12 + rnd() * .15), 24 * u, 14, 0.05);   // coffee stain
  pen('#f2b705', 5); const sx = w * .82, sy = h * .15; blob(sx, sy, 16 * u, 8, 0.2);                           // sun
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + jit(0.01); line(sx + Math.cos(a) * 24 * u, sy + Math.sin(a) * 24 * u, sx + Math.cos(a) * 36 * u, sy + Math.sin(a) * 36 * u, 1, 2); }
  pen('#2f9e44', 5); line(10 * u, h * .84, w - 10 * u, h * .84, 8, 8);                                         // ground
  const col = ['#1b1b1b', '#d12b2b', '#2456c9', '#1f8a3a', '#7a2bbf', '#e07b00'][Math.floor(rnd() * 6)];
  pen(col, 6);
  const cx = w * .5 + jit(30), headY = h * .3, r = Math.min(w, h) * .12;
  blob(cx, headY, r, 10, 0.18);
  x.fillStyle = col;
  x.beginPath(); x.arc(cx - r * .35 + jit(4), headY - r * .2, 3.5 * u, 0, 7); x.fill();
  x.beginPath(); x.arc(cx + r * .35 + jit(4), headY - r * .2, 3.5 * u, 0, 7); x.fill();
  x.beginPath(); x.arc(cx + jit(4), headY + r * .1, r * .45, 0.3 + jit(0.3), Math.PI - 0.3 + jit(0.3)); x.stroke();
  const neckY = headY + r, hipY = h * .62, footY = h * .82;
  line(cx, neckY, cx + jit(14), hipY, 4, 10);
  line(cx + jit(6), neckY + (hipY - neckY) * .3, cx - r * 2 + jit(20), neckY + jit(60), 3, 10);
  line(cx + jit(6), neckY + (hipY - neckY) * .3, cx + r * 2 + jit(20), neckY + jit(60), 3, 10);
  line(cx, hipY, cx - r * 1.3 + jit(15), footY, 3, 8);
  line(cx, hipY, cx + r * 1.3 + jit(15), footY, 3, 8);
  x.fillStyle = '#333';
  x.font = `bold ${Math.round(20 * u)}px "Comic Sans MS", "Chalkboard SE", cursive`;
  x.save(); x.translate(w / 2, h * .95); x.rotate((rnd() - 0.5) * 0.12); x.textAlign = 'center'; x.fillText(caption, 0, 0); x.restore();
  return c;
}

// ---- Damask wallpaper (one 2 m × 4 m wall face) ----
// shade = darken towards the top (on in the game; off for the menu, where the pattern repeats)
export function drawWallpaper(base: string, light: string, dark: string, shade = true) {
  const w = 256, h = 512, c = makeCanvas(w, h), x = c.getContext('2d')!;
  x.fillStyle = base; x.fillRect(0, 0, w, h);
  const motif = (cx: number, cy: number, s: number) => {
    x.fillStyle = light;
    for (let i = 0; i < 4; i++) {                 // four petals
      x.save(); x.translate(cx, cy); x.rotate(i * Math.PI / 2);
      x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(s * .5, -s * .3, s * .35, -s * 1.1, 0, -s * 1.2);
      x.bezierCurveTo(-s * .35, -s * 1.1, -s * .5, -s * .3, 0, 0); x.fill(); x.restore();
    }
    x.fillStyle = dark; x.beginPath(); x.arc(cx, cy, s * .28, 0, 7); x.fill();
  };
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 3; col++) {
      const off = row % 2 ? w / 4 : 0;
      motif(col * w / 2 + off, row * h / 8 + h / 16, 20);
    }
  }
  // soft darkening towards the top makes the walls feel taller
  if (shade) {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,.18)'); g.addColorStop(.5, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  }
  return c;
}

// ---- Herringbone wood floor (one 2 m × 2 m tile, repeats seamlessly) ----
export function drawHerringbone(tones: string[], gap: string) {
  const S = 512, c = makeCanvas(S, S), x = c.getContext('2d')!, rnd = seeded(3);
  const w = 32, L = 128;                     // plank width & length (pattern repeats every 256 px)
  x.fillStyle = gap; x.fillRect(0, 0, S, S);
  const plank = (px: number, py: number, pw: number, ph: number) => {
    x.fillStyle = tones[Math.floor(rnd() * tones.length)];
    x.fillRect(px + 1, py + 1, pw - 2, ph - 2);
    x.fillStyle = 'rgba(255,220,170,.06)'; x.fillRect(px + 1, py + 1, pw - 2, 3);
  };
  for (let band = -6; band <= 6; band++) {
    for (let k = -24; k <= 24; k++) {
      const ox = band * L + k * w, oy = -band * L + k * w;
      plank(ox, oy, L, w);          // horizontal plank
      plank(ox, oy + w, w, L);      // vertical plank
    }
  }
  return c;
}

// ---- Soft round glow (for lamps) ----
export function drawGlow() {
  const c = makeCanvas(128, 128), x = c.getContext('2d')!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return c;
}

// ---- Little white info plaque next to each painting ----
export function drawPlaque(title: string, artist: string) {
  const c = makeCanvas(160, 100), x = c.getContext('2d')!;
  x.fillStyle = '#f6f1e4'; x.fillRect(0, 0, 160, 100);
  x.strokeStyle = '#b8ad94'; x.lineWidth = 4; x.strokeRect(2, 2, 156, 96);
  x.fillStyle = '#2a1f18'; x.font = 'bold 15px Georgia, serif'; x.textAlign = 'center';
  x.fillText(title.length > 18 ? title.slice(0, 17) + '…' : title, 80, 40);
  x.font = 'italic 12px Georgia, serif'; x.fillText(artist, 80, 62);
  x.fillStyle = '#b8ad94'; x.fillRect(30, 76, 100, 3);
  return c;
}

// ---- Sign above an exit: green EXIT, or the golden vault's ESCAPE ----
export function drawExitSign(vault: boolean) {
  if (vault) {
    const sc = makeCanvas(256, 80), x = sc.getContext('2d')!;
    x.fillStyle = '#1a120c'; x.fillRect(0, 0, 256, 80);
    x.strokeStyle = '#d4a640'; x.lineWidth = 6; x.strokeRect(3, 3, 250, 74);
    x.fillStyle = '#f0d070'; x.font = '50px GameFont, sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ESCAPE', 128, 44);
    return sc;
  }
  const sc = makeCanvas(256, 96), x = sc.getContext('2d')!;
  x.fillStyle = '#2f9e5b'; x.fillRect(0, 0, 256, 96);
  x.fillStyle = '#fff'; x.font = '64px GameFont, sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('EXIT', 128, 52);
  return sc;
}

// ---- Round "!" / "?" bubble above the guards ----
export function drawIcon(text: string, bg: string) {
  const c = makeCanvas(128, 128), x = c.getContext('2d')!;
  x.fillStyle = bg; x.beginPath(); x.arc(64, 64, 54, 0, Math.PI * 2); x.fill();
  x.lineWidth = 8; x.strokeStyle = '#fff'; x.stroke();
  x.fillStyle = '#fff'; x.font = '84px GameFont, sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 64, 70);
  return c;
}
