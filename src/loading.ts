/* =====================================================================
   LOADING — each level downloads only what it uses.
   The game starts as soon as Level 1 is ready; while you play a level,
   the next one quietly loads in the background, so it starts instantly.
   ===================================================================== */
import { loadDoodles } from './art';
import { LEVELS } from './config';
import { loadDogTextures } from './guards';
import { loadModels, type ModelName } from './models';

// Which models each map letter needs
const MODELS_FOR: Record<string, ModelName[]> = {
  H: ['bench'], '*': ['plant', 'plantSmall'], L: ['lamp'], A: ['armchair'], D: ['cabinet'], O: ['roomba'],
};

// Everything a level needs: the raccoon, its furniture, its dogs and its doodles
function needsOf(index: number) {
  const def = LEVELS[index];
  const names = new Set<ModelName>(['raccoon']);
  for (const row of def.map) for (const ch of row) for (const m of MODELS_FOR[ch] || []) names.add(m);
  const hasGuards = !!def.guards?.length;
  if (hasGuards) ['shiba', 'greyDog', 'policeHat', 'flashlight'].forEach(m => names.add(m as ModelName));
  return { models: [...names], doodles: def.art, hasGuards };
}

const ready = new Set<number>();          // levels whose files have all arrived
const loading: Record<number, Promise<void>> = {};

// Load a level's files (once). Resolves when they're all here.
export function loadLevel(index: number) {
  if (!LEVELS[index]) return Promise.resolve();
  return loading[index] ||= (async () => {
    const need = needsOf(index);
    await Promise.all([
      loadModels(need.models),
      loadDoodles(need.doodles),
      need.hasGuards ? loadDogTextures() : null,
    ]);
    ready.add(index);
  })();
}

export const isLevelReady = (index: number) => ready.has(index);

// Start loading a level in the background, without waiting for it
export function preloadLevel(index: number) { loadLevel(index).catch(() => {}); }
