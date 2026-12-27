# ขอทาน Simulator

Single-file HTML game. Play `index.html` (v14.4).

- `src/` holds the v14 sources. `node src/build.js` rebuilds the game from `src/orig-v13.9.3.html` (the data it reuses) plus `game.js`, `cine.js`, `chars.js`, `tune.js`, `style.css` and `body.html`, and writes `src/beggar-v14.4.html`.
- `tests/` holds the jsdom checks (`node tests/sim.js index.html 70`).

The game is satire. Every character, place and event in it is fiction.
