/* =====================================================================
   SAVE DATA — unlocked levels, volumes, best times and your stick drawings.
   Kept in the browser's localStorage, so it survives a page reload.
   ===================================================================== */
const SAVE_KEY = 'art-and-flee-save';

interface SaveData {
  unlocked: number;                      // how many levels you can play
  music: number;                         // 0 – 1
  sfx: number;                           // 0 – 1
  best: Record<number, number>;          // level index -> best time in seconds
  drawings: { key: string; seed: number; caption: string }[];
  camera?: 'cinematic' | 'close' | 'far'; // the camera view you picked last
  cameraPicked?: boolean;                // already saw the "pick your camera" message
  volume?: number;                       // older saves had one volume
}

export const save: SaveData = { unlocked: 1, music: 0.6, sfx: 0.8, best: {}, drawings: [] };
try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY) as string) || {}); } catch { /* no storage, that's fine */ }
if (save.volume !== undefined) { save.sfx = save.volume; delete save.volume; }   // older saves had one volume

export function writeSave() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* ignore */ }
}
