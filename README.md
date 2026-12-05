# Art & Flee

A cozy 3D stealth game where a tiny raccoon burglar sneaks through a museum, swaps priceless paintings for terrible doodles and escapes before the guard dogs notice.

**Play it:** https://nev-hris.github.io/Art-and-Flee/

![Art & Flee screenshot](docs/art-and-flee.png)

## Features

- **5 levels**: from a gentle tutorial wing to the Grand Vault with its golden escape doors
- **Swap the art**: hold to scribble a replacement over the classic paintings
- **Guard dogs** patrol with flashlights in their mouths, yip when they spot you, chase you and sniff around when they lose you
- **Roombas** that bounce around the halls and bonk you back to the last checkpoint
- **Keycards and doors**: green, blue, red and yellow
- **Run** when it's safe, and **zoom** the camera in or out
- **A newspaper ending** with the headline "Local museum robbed by artist with zero talent"
- **Music and sound effects**, with separate volume sliders in Options (also in the pause menu)
- **Saves automatically** in your browser (localStorage): unlocked levels and volume
- **Desktop and mobile**: keyboard and mouse, or a touch joystick in landscape

## How to play

| Action          | Desktop                               | Mobile (landscape)       |
| --------------- | ------------------------------------- | ------------------------ |
| Move            | WASD / arrow keys, or click the floor | Joystick                 |
| Run             | Hold **Shift**                        | Hold **RUN**             |
| Swap a painting | Hold **E** next to it                 | Hold **SWAP**            |
| Zoom            | Mouse wheel, or **−** / **+**         | Zoom button next to SWAP |
| Pause           | **Esc** or **P**                      | Pause button             |

Paintings you can steal have a gold sparkle. Stay out of the flashlights: statues, benches and walls block the dogs' view.

## Built with

Three.js 0.170, HTML, CSS, JavaScript, Blender, Adobe Creative Suite

## Run it locally

The game has to run through a local web server, or the 3D models won't load. Three.js loads from the internet, so you need a connection too.

1. Install the **Live Server** extension in VS Code.
2. Right-click `index.html` and choose **Open with Live Server**.

## Project structure

```
index.html            ← the whole game: HTML, CSS and JavaScript, in numbered sections
assets/
├── models/           ← 3D models (raccoon, dogs, furniture, roomba, police hat)
├── doodles/          ← the hand-drawn decoy paintings
├── audio/sfx/        ← sound effects
├── audio/music/      ← music and jingles
├── fonts/            ← Anton font + its license
└── ui/logo.png       ← game logo
```

Levels are drawn as text maps in the `LEVELS` list near the top of `index.html`, so you can make new ones by typing them out.

## Credits

- **Furniture**: [KayKit Furniture Bits](https://kaylousberg.com) by Kay Lousberg
- **Paintings**: public domain, via Wikimedia Commons
- **Audio**: [Pixabay](https://pixabay.com), [Kenney](https://kenney.nl) and [plinkfx](https://github.com/maximilianfeix/plinkfx)
- **Font**: [Anton](https://fonts.google.com/specimen/Anton) (SIL Open Font License)
