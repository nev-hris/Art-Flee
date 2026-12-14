/* =====================================================================
   GAMEPLAY — keycards, doors, swapping paintings, checkpoints, the exit,
   getting caught, and the little animations of things in the level
   ===================================================================== */
import * as THREE from 'three';
import { ART, CELL, KEY_COLORS, LEVELS, SWAP_DISTANCE, SWAP_TIME, type KeyLetter } from './config';
import { doodles } from './art';
import { cine } from './camera';
import { canvasTexture, drawStickFigure } from './drawings';
import { resetGuards } from './guards';
import { clickMarker, input, touch } from './input';
import { P, addLootRoll } from './player';
import { save, writeSave } from './save';
import { camera } from './scene';
import { Music, Sound } from './sound';
import { game } from './state';
import type { Painting, TallWall } from './types';
import { $, cap, ease, flatDist, formatTime } from './utils';
import { fadeEl, setHud, showScreen, showVictory, toast, updateSwapPrompt } from './ui';
import { showSubmitBox } from './leaderboard/screens';

export function updateInteractions(dt: number) {
  const level = game.level, time = game.time;
  const pos = game.raccoon.root.position;

  // ---- Keycards ----
  for (const k of level.keycards) {
    if (!k.taken && flatDist(pos, k.card.position) < 0.8) {
      k.taken = true;
      level.keys.add(k.color);
      Sound.play('pickup');
      toast(`Got the ${KEY_COLORS[k.color as KeyLetter].name} keycard!`);
    }
  }

  // ---- Locked doors ----
  for (const d of level.doors) {
    if (d.open || flatDist(pos, d.pos) > 1.7) continue;
    const colorName = KEY_COLORS[d.color as KeyLetter].name;
    if (level.keys.has(d.color)) {
      d.open = true;
      d.box.solid = false;
      Sound.play('door');
      toast(`${cap(colorName)} door unlocked`);
    } else if (time - d.deniedAt > 2.5) {
      d.deniedAt = time;
      Sound.play('denied');
      toast(`Locked! Find the ${colorName} keycard.`);
    }
  }

  // ---- Paintings: hold E / SWAP nearby to draw a decoy ----
  let near: Painting | null = null;
  for (const p of level.paintings) {
    if (!p.swapped && flatDist(pos, p.front) < SWAP_DISTANCE) { near = p; break; }
  }
  const holding = input.action || touch.action;
  P.swapping = !!(near && holding);
  P.swapTarget = near;
  for (const p of level.paintings) {
    if (p === near && holding) {
      p.progress += dt / SWAP_TIME;
      // scribble sound: the file loops while you draw (the backup beeps repeat instead)
      P.scribbleTimer -= dt;
      if (!P.scribbleSound && P.scribbleTimer <= 0) {
        P.scribbleSound = Sound.play('scribble', { loop: true });
        P.scribbleTimer = 0.1;
      }
      if (p.progress >= 1) completeSwap(p);
    } else {
      p.progress = Math.max(0, p.progress - dt * 2);
    }
  }
  updateSwapPrompt(near);

  // ---- Checkpoints ----
  for (const c of level.checkpoints) {
    if (!c.active && flatDist(pos, c.pos) < 0.8) {
      level.checkpoints.forEach(o => { o.active = false; o.padMat.color.setHex(0x1f6f6a); o.padMat.emissive.setHex(0x0c3a38); });
      c.active = true;
      c.padMat.color.setHex(0x4fe3c1);
      c.padMat.emissive.setHex(0x1f8a70);
      level.checkpoint.copy(c.pos);
      Sound.play('checkpoint');
      toast('Checkpoint saved!');
    }
  }

  // ---- Exit ----
  const exit = level.exit;
  if (exit && !exit.open && level.stolen >= level.total) {
    exit.open = true;
    exit.box.solid = false;
    Sound.play('exitOpen');
    toast('The EXIT is open — flee!');
  }
  if (exit && exit.open && flatDist(pos, exit.pos) < 1.0) completeLevel();
}

// Replace a painting with your "masterpiece"
function completeSwap(p: Painting) {
  const level = game.level;
  p.swapped = true;
  p.punch = 1;
  p.marker.visible = false;
  const seed = Math.floor(Math.random() * 1e9);
  const art = ART[p.key];
  const doodle = doodles[p.key];
  p.canvasMesh.material.map = doodle ? doodle.texture
    : canvasTexture(drawStickFigure(seed, art.stick, 256, Math.round(256 / art.aspect)));
  p.canvasMesh.material.needsUpdate = true;
  level.stolen++;
  addLootRoll();
  P.squash = 1;
  Sound.play('swapDone');
  toast(`Swapped "${art.title}"! (${level.stolen}/${level.total})`);
  // Remember the drawing for the newspaper at the end
  save.drawings = save.drawings.filter(d => d.key !== p.key);
  save.drawings.push({ key: p.key, seed, caption: art.stick });
  writeSave();
}

export function caught(message: string, sound = 'caught') {
  const level = game.level;
  if (level.respawning || game.time < level.safeUntil) return;
  P.swapping = false;
  sendToCheckpoint(message, sound);
}

// Fade out, put the raccoon back on the last checkpoint and reset the guards
export function sendToCheckpoint(message = 'Back to the checkpoint…', sound = 'caught') {
  const level = game.level;
  if (level.respawning) return;
  level.respawning = true;
  Sound.play(sound);
  if (message) toast(message);
  fadeEl.classList.add('on');
  setTimeout(() => {
    game.raccoon.root.position.copy(level.checkpoint);
    P.vel.set(0, 0, 0);
    P.moveTarget = null;
    level.paintings.forEach(p => { p.progress = 0; });
    resetGuards();
    level.safeUntil = game.time + 2;          // a moment to get your bearings
    fadeEl.classList.remove('on');
    level.respawning = false;
  }, 450);
}

// skipped = true when the debug N key skipped the level (no leaderboard for that)
export function completeLevel(skipped = false) {
  const level = game.level;
  game.state = 'complete';
  const t = level.time;
  const best = save.best[level.index];
  if (!best || t < best) save.best[level.index] = t;
  save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length, level.index + 2));
  writeSave();

  $('complete-stats').textContent = `Time ${formatTime(t)} · Art swapped ${level.stolen}/${level.total}`;
  const next = LEVELS[level.index + 1];
  const nextBtn = $('next-btn') as HTMLButtonElement;
  const last = level.index === LEVELS.length - 1;
  // Offer to submit the time (level 1–5, in milliseconds). After the last level it goes in the newspaper.
  showSubmitBox($(last ? 'victory-submit' : 'complete-submit'), level.index + 1, Math.round(t * 1000), skipped);
  if (last) { Music.stop(0.6); setTimeout(showVictory, 900); return; }
  Music.jingle('win', 'menu');           // short tune, then the calm menu theme
  nextBtn.disabled = !next || !next.map;
  nextBtn.textContent = next && next.map ? 'Next level' : `Level ${level.index + 2} coming soon`;
  updateSwapPrompt(null);
  setTimeout(() => { if (game.state === 'complete') { showScreen('level-complete'); setHud(false); } }, 900);
}

// Shared animations for keycards, doors, paintings, loot and the click marker
export function updateLevelAnims(dt: number) {
  const level = game.level, time = game.time;
  if (!level) return;
  for (const k of level.keycards) {
    if (!k.taken) {
      k.card.rotation.y += dt * 2;
      k.card.position.y = 0.6 + Math.sin(time * 3) * 0.08;
    } else if (k.collectT < 1) {
      k.collectT = Math.min(1, k.collectT + dt * 3);
      k.card.position.y = 0.6 + k.collectT * 1.2;
      k.card.scale.setScalar(1 - k.collectT);
      k.ring.material.opacity = 0.6 * (1 - k.collectT);
    }
  }
  for (const d of [...level.doors, level.exit]) {
    if (!d || !d.open || d.openT >= 1) continue;
    if (d.openT === 0 && d.leaves) {
      // swing the doors away from the raccoon, like pushing them open
      d.swing = d.mesh.worldToLocal(game.raccoon.root.position.clone()).z > 0 ? 1 : -1;
    }
    d.openT = Math.min(1, d.openT + dt * 1.4);
    if (d.leaves) {                                  // panelled doors swing open on their hinges
      const a = ease(d.openT) * Math.PI / 2 * d.swing;
      d.leaves[0].rotation.y = a;
      d.leaves[1].rotation.y = -a;
    } else if (d.halves) {                                  // vault doors slide apart
      d.halves[0].position.x = -CELL / 4 - ease(d.openT) * CELL / 2;
      d.halves[1].position.x = CELL / 4 + ease(d.openT) * CELL / 2;
    } else {
      d.mesh.position.y = 1.3 - ease(d.openT) * 2.62;   // slides down into the floor
    }
  }
  for (const c of level.checkpoints) {
    const s = c.active ? 1 + Math.sin(time * 4) * 0.06 : 1;
    c.pad.scale.set(s, 1, s);
  }
  for (const p of level.paintings) {
    if (p.marker.visible) {
      p.marker.rotation.y += dt * 2;
      p.marker.position.y = p.marker.userData.baseY ?? (p.marker.userData.baseY = p.marker.position.y);
      p.marker.position.y += Math.sin(time * 3) * 0.06;
    }
    if (p.punch > 0) {
      p.punch = Math.max(0, p.punch - dt * 2.5);
      p.group.scale.setScalar(1 + Math.sin(p.punch * Math.PI * 3) * 0.12 * p.punch);
    }
  }
  for (const roll of game.raccoon.loot.children) {
    if (roll.userData.pop < 1) {
      roll.userData.pop = Math.min(1, roll.userData.pop + dt * 4);
      const t = roll.userData.pop;
      roll.scale.setScalar((roll.userData.size || 1) * Math.max(0.01, 1 + Math.sin(t * Math.PI) * 0.4 * (1 - t) - (1 - t)));
    }
  }
  if (clickMarker.material.opacity > 0) {
    clickMarker.material.opacity = Math.max(0, clickMarker.material.opacity - dt * 2);
    clickMarker.scale.setScalar(Math.max(0.6, clickMarker.scale.x - dt * 2));
  }
}

// ---- Fade out tall walls that stand between the camera and the raccoon ----
function setWallAlpha(w: TallWall, a: number) {
  if (!w.mats) {
    // First time this wall fades: give it its own copies of its materials
    const mats: THREE.Material[] = (w.mats = []);
    w.group.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return;
      const copy = (m: THREE.Material) => { const c = m.clone(); c.userData.baseOpacity = m.opacity; mats.push(c); return c; };
      o.material = Array.isArray(o.material) ? o.material.map(copy) : copy(o.material);
    });
  }
  for (const m of w.mats) {
    m.transparent = a < 0.999 || m.blending === THREE.AdditiveBlending;
    m.opacity = m.userData.baseOpacity * a;
    m.depthWrite = a > 0.999 && m.blending !== THREE.AdditiveBlending;
  }
}
export function updateWallFade(dt: number) {
  const level = game.level;
  if (!level) return;
  const p = game.raccoon.root.position;
  const s = game.state;
  const playing = (s === 'playing' || s === 'paused' || s === 'complete') && !game.debugOrbit;
  // The line of sight from the camera to the raccoon (seen from above)
  const cx = camera.position.x, cz = camera.position.z;
  const sx = p.x - cx, sz = p.z - cz, len2 = sx * sx + sz * sz || 1;
  const inTheWay = (w: TallWall) => {
    if (!playing || w.pos.z - p.z <= 0.6) return false;   // only walls in front of the raccoon (closer to the camera)
    const t = ((w.pos.x - cx) * sx + (w.pos.z - cz) * sz) / len2;
    if (t <= -0.3 || t >= 1) return false;
    const qx = cx + sx * t, qz = cz + sz * t;            // closest point on the line of sight
    return Math.hypot(w.pos.x - qx, w.pos.z - qz) < CELL * 0.95;
  };
  // Tall walls always fade. The low cutaway walls only get in the way of the low cinematic camera.
  const lowCamera = cine.now > 0.5;
  for (const w of level.tallWalls) fadeWall(w, inTheWay(w), dt);
  for (const w of level.lowWalls) fadeWall(w, lowCamera && inTheWay(w), dt);
}
function fadeWall(w: TallWall, hides: boolean, dt: number) {
  const target = hides ? 0.15 : 1;
  if (Math.abs(w.alpha - target) < 0.001) return;
  w.alpha += (target - w.alpha) * Math.min(1, dt * 8);
  if (Math.abs(w.alpha - target) < 0.01) w.alpha = target;
  setWallAlpha(w, w.alpha);
}
