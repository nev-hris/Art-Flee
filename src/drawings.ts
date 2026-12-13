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

// ---- "Filler" art for the decorative paintings: landscapes, still lifes, portraits ----
export function drawFiller(seed: number, w: number, h: number) {
  const c = makeCanvas(w, h), x = c.getContext('2d')!, rnd = seeded(seed * 97 + 13);
  const ell = (cx: number, cy: number, rx: number, ry: number, col: string) => {
    x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.fill();
  };
  const type = seed % 3;
  if (type === 0) {            // landscape
    const skies = [['#f4c98a', '#e88a5a'], ['#a9c8e0', '#e8e0c0'], ['#d8b0c0', '#f0d8a0']];
    const [s1, s2] = skies[Math.floor(rnd() * skies.length)];
    const g = x.createLinearGradient(0, 0, 0, h * .7); g.addColorStop(0, s1); g.addColorStop(1, s2);
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    ell(w * (.2 + rnd() * .6), h * .25, w * .07, w * .07, '#fff3c8');
    const greens = ['#6f8a4a', '#4f6b3a', '#3a5230'];
    greens.forEach((col, i) => {
      x.fillStyle = col; x.beginPath(); x.moveTo(0, h);
      for (let px = 0; px <= w; px += w / 8) x.lineTo(px, h * (.5 + i * .12) + Math.sin(px / w * 6 + rnd() * 6) * h * .05);
      x.lineTo(w, h); x.fill();
    });
    const tx = w * (.15 + rnd() * .7);
    x.fillStyle = '#3b2a1a'; x.fillRect(tx - w * .015, h * .55, w * .03, h * .2);
    ell(tx, h * .5, w * .1, h * .1, '#2f4a2a');
  } else if (type === 1) {     // still life
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#3e3a24'); g.addColorStop(1, '#1d1a10');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#6b4325'; x.fillRect(0, h * .65, w, h * .35);
    x.fillStyle = '#e8e2d0'; x.beginPath(); x.moveTo(w * .62, h * .66); x.quadraticCurveTo(w * .58, h * .4, w * .7, h * .3);
    x.lineTo(w * .78, h * .3); x.quadraticCurveTo(w * .86, h * .45, w * .82, h * .66); x.fill();
    const fruit = ['#e07a2a', '#c8322a', '#8ea83a', '#e8c040'];
    for (let i = 0; i < 5; i++) ell(w * (.2 + i * .08 + rnd() * .03), h * (.62 - (i % 2) * .05), w * .06, w * .06, fruit[Math.floor(rnd() * fruit.length)]);
    ell(w * .35, h * .67, w * .22, h * .04, '#a89a80');
  } else {                     // portrait
    x.fillStyle = ['#2a2320', '#1f2a2a', '#2a1f28'][Math.floor(rnd() * 3)]; x.fillRect(0, 0, w, h);
    x.fillStyle = ['#3a2a4a', '#5a2a2a', '#2a3a5a'][Math.floor(rnd() * 3)];
    x.beginPath(); x.moveTo(w * .1, h); x.quadraticCurveTo(w * .5, h * .5, w * .9, h); x.fill();
    ell(w * .5, h * .4, w * .17, h * .17, '#d8b48a');
    x.fillStyle = ['#1a1a1a', '#6a3a1a', '#8a2a2a'][Math.floor(rnd() * 3)];
    x.beginPath(); x.ellipse(w * .5, h * .27, w * .24, h * .07, 0, 0, Math.PI * 2); x.fill();
    x.fillRect(w * .36, h * .14, w * .28, h * .12);
    ell(w * .44, h * .4, w * .015, h * .01, '#2a1a10'); ell(w * .56, h * .4, w * .015, h * .01, '#2a1a10');
  }
  x.fillStyle = 'rgba(120,80,20,0.14)'; x.fillRect(0, 0, w, h);   // old varnish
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
