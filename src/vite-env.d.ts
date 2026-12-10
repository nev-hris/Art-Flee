/// <reference types="vite/client" />

// Tells TypeScript which values from .env the game uses (see .env.example).
// Vite only lets variables that start with VITE_ into the game's code.
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
}
