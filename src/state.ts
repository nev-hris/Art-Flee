/* =====================================================================
   SHARED GAME STATE — the few values that many files need to read and change.
   Every file imports this same `game` object, so a change made in one file
   is seen by all the others.
   ===================================================================== */
import type { GameState, Level, Raccoon } from './types';

export const game = {
  state: 'loading' as GameState,
  time: 0,                               // seconds since the page opened
  // The level you're playing. buildLevel() fills it in before anything uses it.
  level: null as unknown as Level,
  // The raccoon. player.ts builds a simple-shapes one at startup; main.ts swaps in your model.
  raccoon: null as unknown as Raccoon,
  debugOrbit: false,                     // debug free camera (press C)
};
