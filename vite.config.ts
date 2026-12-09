import { defineConfig } from 'vite';

export default defineConfig({
  // The game is served from https://nev-hris.github.io/Art-Flee/,
  // so every file path starts with /Art-Flee/ after building.
  // If you rename the GitHub repo, change this to match the new name.
  base: '/Art-Flee/',
  build: {
    // Three.js on its own is ~700 kB, so don't warn about a big bundle
    chunkSizeWarningLimit: 1000,
  },
});
