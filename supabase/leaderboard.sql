-- =====================================================================
-- ART & FLEE — fastest-time leaderboard

-- It only creates and changes the NEW table "art_flee_times".
-- It lives in the shared "leaderboards" Supabase project; Nimbus's
-- "scores" table and its policies are not touched.
-- =====================================================================


-- 1) THE TABLE ----------------------------------------------------------
-- One row = one finished run of one level.
create table if not exists public.art_flee_times (
  id         bigint generated always as identity primary key,  -- filled in by the database
  name       text        not null,                             -- the player's name
  level      smallint    not null,                             -- level number, 1 to 5
  time_ms    integer     not null,                             -- finish time in milliseconds
  created_at timestamptz not null default now()                -- when it was submitted
);


-- 2) CHECKS — the database refuses any row that breaks these rules ---------
-- (Each check is dropped and added again, so running this file twice
--  also updates a check you've edited.)

-- Name: 1–12 characters, no spaces at the start or end, no control
-- characters (invisible characters like newlines and tabs).
alter table public.art_flee_times drop constraint if exists art_flee_times_name_check;
alter table public.art_flee_times add  constraint art_flee_times_name_check check (
  char_length(name) between 1 and 12
  and name = btrim(name)
  and name !~ '[[:cntrl:]]'
);

-- Level: only the game's real levels (1 to 5).
alter table public.art_flee_times drop constraint if exists art_flee_times_level_check;
alter table public.art_flee_times add  constraint art_flee_times_level_check check (
  level between 1 and 5
);

-- Time: not faster than humanly possible, and at most 1 hour.
-- The minimums are about 2/3 of the fastest possible run: the shortest route
-- through every keycard and painting to the exit at full sprint (5.6 m/s),
-- plus 1.2 s per painting swap:
--   Level 1 ≈ 8 s, Level 2 ≈ 19 s, Level 3 ≈ 15 s, Level 4 ≈ 19 s, Level 5 ≈ 28 s.
-- If you change a level's map, check its number here too.
alter table public.art_flee_times drop constraint if exists art_flee_times_time_check;
alter table public.art_flee_times add  constraint art_flee_times_time_check check (
  time_ms <= 3600000                      -- 1 hour
  and time_ms >= case level
    when 1 then  5000                     -- 5 s
    when 2 then 12000                     -- 12 s
    when 3 then 10000                     -- 10 s
    when 4 then 12000                     -- 12 s
    when 5 then 20000                     -- 20 s
  end
);


-- 3) A FASTER "TOP 10" ---------------------------------------------------
-- An index is like a sorted list the database keeps on the side, so
-- "fastest 10 times for level 3" is quick even with lots of rows.
create index if not exists art_flee_times_level_time_idx
  on public.art_flee_times (level, time_ms);


-- 4) ROW LEVEL SECURITY — who may do what ---------------------------------
-- With RLS on, NOTHING is allowed unless a policy below allows it.
alter table public.art_flee_times enable row level security;

-- Anyone (logged in or not) can read the leaderboard.
drop policy if exists "Anyone can read times" on public.art_flee_times;
create policy "Anyone can read times"
  on public.art_flee_times for select
  to anon, authenticated
  using (true);

-- Anyone can add a time (the checks above still have to pass).
drop policy if exists "Anyone can add a time" on public.art_flee_times;
create policy "Anyone can add a time"
  on public.art_flee_times for insert
  to anon, authenticated
  with check (true);

-- There are no update or delete policies, so nobody can edit or delete
-- times from the browser. (You still can, in the Supabase Table Editor.)


-- 5) COLUMN GRANTS — which columns the browser may fill in ------------------
-- "anon" is the role used by your publishable key; "authenticated" is a
-- logged-in user (the game has no logins, but this keeps them the same).
-- First take every permission away, then give back only what's needed.
revoke all on table public.art_flee_times from anon, authenticated;
-- (the counter that makes the ids isn't needed by the browser either)
revoke all on sequence public.art_flee_times_id_seq from anon, authenticated;

-- Reading: all columns.
grant select on table public.art_flee_times to anon, authenticated;

-- Adding: only name, level and time_ms. The database fills in id and
-- created_at itself, so nobody can fake them.
grant insert (name, level, time_ms) on table public.art_flee_times to anon, authenticated;
