# Art & Flee

A cozy 3D stealth game where a tiny raccoon burglar sneaks through a museum, swaps priceless paintings for terrible doodles and escapes before the guard dogs notice.

**Play it:** https://nev-hris.github.io/Art-Flee/

![Art & Flee screenshot](docs/art-and-flee.png)

## Features

- **5 levels**: from a gentle tutorial wing to the Grand Vault with its golden escape doors
- **Swap the art**: hold to scribble a replacement over the classic paintings
- **Guard dogs** patrol with flashlights in their mouths, yip when they spot you, chase you and sniff around when they lose you
- **Roombas** that bounce around the halls and bonk you back to the last checkpoint
- **Keycards and doors**: green, blue, red and yellow
- **Run** when it's safe
- **Three camera views**: a low **cinematic** camera (the default), plus **close** and **far** views for planning. You pick one the first time you play and can switch any time
- **A newspaper ending** with the headline "Local museum robbed by artist with zero talent"
- **Music and sound effects**, with separate volume sliders in Options
- **Online leaderboard**: submit your fastest time for each level and see the top 10 (Supabase)
- **Saves automatically** in your browser (localStorage): unlocked levels, volume and your camera view
- **Desktop and mobile**: keyboard and mouse, or a touch joystick in landscape

## How to play

| Action          | Desktop                                      | Mobile (landscape)         |
| --------------- | -------------------------------------------- | -------------------------- |
| Move            | WASD / arrow keys, or click the floor        | Joystick                   |
| Run             | Hold **Shift**                               | Hold **RUN**               |
| Swap a painting | Hold **E** next to it                        | Hold **SWAP**              |
| Change camera   | Camera button, mouse wheel, or **−** / **+** | Camera button next to SWAP |
| Pause           | **Esc** or **P**                             | Pause button               |

Paintings you can steal have a gold sparkle. Stay out of the flashlights: statues, benches and walls block the dogs' view.

## Built with

- [Three.js](https://threejs.org) 0.170 (installed with npm)
- [Vite](https://vite.dev) 8.4
- [TypeScript](https://www.typescriptlang.org) 7.0
- [Supabase](https://supabase.com) for the online leaderboard (with [supabase-js](https://github.com/supabase/supabase-js))
- HTML, CSS, Blender, Adobe Creative Suite
- GitHub Actions + GitHub Pages for deployment

## Run it locally

You need [Node.js](https://nodejs.org) 22.12 or newer (the LTS version is fine).

```bash
npm install      # once: downloads Three.js, Vite and TypeScript into node_modules/
npm run dev      # starts the game at http://localhost:5173/Art-Flee/ and reloads when you save
```

Other commands:

```bash
npm run build    # checks the TypeScript, then builds the finished game into dist/
npm run preview  # plays the built dist/ version, exactly like it will be on GitHub Pages
```

Every push to `main` builds the game and publishes it to GitHub Pages automatically (see `.github/workflows/deploy.yml`).

## Leaderboard

Times are stored in a Supabase Postgres table and read and written straight from the browser with Supabase's publishable key. Row Level Security only allows reading and adding times, the browser can only fill in the name, level and time, and the table rejects names over 12 characters, unknown levels and times faster than a level allows. If Supabase can't be reached, the game plays as normal and the leaderboard shows a short message.

To connect your own Supabase project, run [`supabase/leaderboard.sql`](supabase/leaderboard.sql) in the SQL Editor and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env` (see `.env.example`), or as repository secrets for the deploy workflow.

## Project structure

```
index.html            ← the page: menus, HUD and buttons (HTML only)
src/
├── main.ts           ← start here: loading and the main loop
├── config.ts         ← ALL the settings and the level maps (the file to edit!)
├── style.css         ← all the styles
├── scene.ts          ← renderer, camera, lights
├── materials.ts      ← colors, textures and shape helpers
├── level.ts          ← builds the 3D museum from a level map
├── player.ts         ← the raccoon: building, moving, animating
├── guards.ts         ← dog guards: flashlights, chasing, path finding
├── roombas.ts        ← roombas
├── gameplay.ts       ← keycards, doors, swapping paintings, checkpoints, exit
├── game.ts           ← starting levels, pausing, menu buttons
├── camera.ts         ← camera follow, the 3 camera views, intro swoop
├── input.ts          ← keyboard, mouse, touch joystick and buttons
├── ui.ts             ← HUD, hints, level select, newspaper ending
├── sound.ts          ← sound effects and music
├── art.ts            ← painting images and your doodles
├── drawings.ts       ← everything drawn with code on a canvas
├── models.ts         ← loads the 3D models
├── collision.ts      ← walls stop you
├── save.ts           ← save data (localStorage)
├── state.ts          ← game state shared by all files
├── utils.ts          ← small helpers
├── types.ts          ← TypeScript types
├── vite-env.d.ts     ← tells TypeScript about the .env values
└── leaderboard/      ← the online leaderboard
    ├── api.ts        ← talks to Supabase (the only file that does)
    ├── screens.ts    ← "submit your time" box and the top-10 screen
    └── messages.ts   ← all the leaderboard text, in one place
public/assets/        ← files copied as they are into the build
├── models/           ← 3D models (raccoon, dogs, furniture, roomba, police hat)
├── doodles/          ← the hand-drawn decoy paintings
├── audio/sfx/        ← sound effects
├── audio/music/      ← music and jingles
├── fonts/            ← Anton font + its license
└── ui/logo.png       ← game logo
docs/                 ← screenshot for this README
supabase/
└── leaderboard.sql   ← creates the leaderboard table (paste into the Supabase SQL Editor)
.github/workflows/    ← deploys to GitHub Pages (reads the Supabase keys from repo secrets)
.env.example          ← copy to .env and add your Supabase keys
vite.config.ts        ← Vite settings (base: '/Art-Flee/')
```

Levels are drawn as text maps in the `LEVELS` list in `src/config.ts`, so you can make new ones by typing them out.

## Credits

- **Furniture**: [KayKit Furniture Bits](https://kaylousberg.com) by Kay Lousberg
- **Paintings**: public domain, via Wikimedia Commons
- **Audio**: [Pixabay](https://pixabay.com), [Kenney](https://kenney.nl) and [plinkfx](https://github.com/maximilianfeix/plinkfx)
- **Font**: [Anton](https://fonts.google.com/specimen/Anton) (SIL Open Font License)
