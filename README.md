# Super Cid Campeador

A retro 8-bit side-scrolling platformer that runs in the browser, starring **El Cid Campeador** (Rodrigo Díaz de Vivar). It is inspired by classic NES platformers, but all characters, art, levels and music are original.

Exiled from Castile, the Cid rides out to win back his honour. Run, jump and ride Babieca across three lands to Valencia.

**▶ Play online: https://rggentil.github.io/supercidcampeabross-opus5_5/**

## Features

- **Three levels:** Vivar (fields of Castile by day), Alcocer (a castle at dusk) and Tévar (pine woods at night). Tévar ends in a boss fight against Count Berenguer of Barcelona.
- **Foes:** boars, crows, archers, spike traps and pits.
- **Royal chests:** red blocks with the golden castle of Castile. Hit them from below to get:
  - gold coins (maravedís). 100 coins give an extra life.
  - a **shield**: survive one hit and break stone bricks.
  - the sword **Tizona**: swing at enemies.
  - a golden horseshoe: ride the white horse **Babieca**. You go faster and knock aside any foe you touch.
- A checkpoint halfway through each level, a timer, score pop-ups and a high score saved in the browser.
- Keyboard and touch controls. On-screen buttons appear on phones and tablets.
- **No external assets.** Every sprite, tile and background is drawn in code, and all sound effects and music are synthesised with the WebAudio API.

## How to play

The game is plain HTML and JavaScript, with no build step and no dependencies.

To play, open `index.html` in a modern browser (Chrome, Edge, Firefox or Safari).

Some browsers limit pages opened from `file://`. If that happens, serve the folder locally. This command starts a small web server on port 8000:

```bash
python -m http.server 8000
```

Then open http://localhost:8000 in your browser.

## Controls

| Action                 | Keyboard                  | Touch      |
|------------------------|---------------------------|------------|
| Move                   | Arrow keys or A / D       | ◀ ▶        |
| Jump (hold for higher) | Space, Z, ↑ or W          | A          |
| Run / swing Tizona     | X, Shift or J             | B          |
| Pause                  | P or Esc                  | Pause button |
| Sound on/off           | M                         | Sound button |

## Project structure

```
index.html      Page layout, styles and on-screen controls
js/audio.js     Sound effects and music (WebAudio)
js/sprites.js   Pixel art, tiles and parallax backgrounds drawn in code
js/levels.js    Level builder and the three level layouts
js/game.js      Game state, input, physics, enemies and rules
js/render.js    Drawing, HUD, screens, main loop and page controls
```

To change a level, edit `js/levels.js`. Each level is built with small helper calls such as `ground()`, `row()`, `stairs()` and `e()` (enemy), on a grid 14 tiles high.

## Development cost

The estimated cost to build this game with AI assistance (Claude Code) is around **$8**.
