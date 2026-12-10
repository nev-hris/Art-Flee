/* =====================================================================
   LEADERBOARD API — talks to Supabase (the online database).
   This is the only file that knows about Supabase. The game never waits
   for it: if anything goes wrong, these functions throw a LeaderboardError
   and the leaderboard screen shows a friendly message instead.
   ===================================================================== */
import type { SupabaseClient } from '@supabase/supabase-js';

const TABLE = 'art_flee_times';   // made by supabase/leaderboard.sql
const TIMEOUT_MS = 8000;          // give up on a request after 8 seconds
const TOP_COUNT = 10;             // how many times the leaderboard shows

// The keys come from the .env file (on your computer) or from the
// repository secrets (on GitHub). Vite puts them into the code when it builds.
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

// One row of the leaderboard
export interface TimeRow {
  name: string;
  time_ms: number;
  created_at: string;
}

// What went wrong, so the screen can pick the right message (see messages.ts)
export type ProblemKind = 'notConfigured' | 'offline' | 'timeout' | 'rejected' | 'failed';
export class LeaderboardError extends Error {
  constructor(public kind: ProblemKind, detail = '') {
    super(`${kind}${detail ? ': ' + detail : ''}`);
  }
}

// Are the keys filled in? (No keys = no online leaderboard, the game still works.)
export const isConfigured = () => !!SUPABASE_URL && !!SUPABASE_KEY;

// Make the Supabase client the first time it's needed.
// import() loads the Supabase code only then, so it never slows down the game's start.
let client: Promise<SupabaseClient> | null = null;
function getClient() {
  if (!isConfigured()) throw new LeaderboardError('notConfigured');
  client ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(SUPABASE_URL!, SUPABASE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },   // no logins in this game
    }));
  return client;
}

// What Supabase sends back: the rows (data) or what went wrong (error)
type SupabaseError = { message?: string; code?: string };
type Answer<T> = PromiseLike<{ data: T | null; error: SupabaseError | null }>;

// Turn a Supabase error into one of our ProblemKinds
function toProblem(error: SupabaseError) {
  const msg = error.message ?? '';
  if (!navigator.onLine) return new LeaderboardError('offline', msg);
  if (msg.startsWith('TimeoutError') || msg.startsWith('AbortError')) return new LeaderboardError('timeout', msg);
  // 23514 = a database check failed (name, level or time not allowed), 22001 = text too long
  if (error.code === '23514' || error.code === '22001') return new LeaderboardError('rejected', msg);
  return new LeaderboardError('failed', msg);
}

// Run one request, and make sure it never takes longer than TIMEOUT_MS
async function run<T>(request: (db: SupabaseClient, signal: AbortSignal) => Answer<T>) {
  if (!isConfigured()) throw new LeaderboardError('notConfigured');
  if (!navigator.onLine) throw new LeaderboardError('offline');
  const signal = AbortSignal.timeout(TIMEOUT_MS);   // cancels the request when time is up
  try {
    const db = await getClient();
    const { data, error } = await request(db, signal);
    if (error) throw toProblem(error);
    return data;
  } catch (err) {
    if (err instanceof LeaderboardError) throw err;
    throw toProblem(err as Error);                  // e.g. the timeout cancelled it
  }
}

// The 10 fastest times for one level (level 1 to 5), fastest first
export async function getTopTimes(level: number): Promise<TimeRow[]> {
  const rows = await run<TimeRow[]>((db, signal) => db
    .from(TABLE)
    .select('name, time_ms, created_at')
    .eq('level', level)
    .order('time_ms', { ascending: true })
    .order('created_at', { ascending: true })      // same time? whoever was first wins
    .limit(TOP_COUNT)
    .retry(false)                                  // if Supabase is down, say so now instead of retrying for 7 s
    .abortSignal(signal));
  return rows ?? [];
}

// Add a time. Only name, level and time_ms are sent: the database fills in the rest.
export async function submitTime(name: string, level: number, timeMs: number): Promise<void> {
  await run<null>((db, signal) => db
    .from(TABLE)
    .insert({ name, level, time_ms: timeMs })
    .abortSignal(signal));
}
