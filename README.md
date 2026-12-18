# Rogueslop • The Undercrypt

A first-person, turn-based dungeon crawler built with Three.js. The architecture is 3D, with pixel-art enemies, a spellcasting gauntlet, a rune sword and a synth soundtrack. All game assets are served locally.

## Run locally

Use Node 22 or newer. Run `npm ci`, then `npm run dev` and open [the local game](http://127.0.0.1:5173/). Use a browser with WebGL 2 and hardware acceleration.

`npm test` runs the game simulations. `npm run build` produces a static site in `dist/` and a self-contained `dist/Rogueslop.html`. Open that file directly in a browser for offline play, or serve the directory over HTTP or HTTPS. Save data stays local to the browser and origin.

## Survive the crypt

Follow either side passage to the north vault, grab the golden key, then walk onto the round portal in the entry hall. On floor five, defeat the Last Iris. Explore for treasure and level up to choose permanent bonuses for the current run.

| Input | Action |
| --- | --- |
| W A S D | Move forward, strafe left, retreat, strafe right |
| Q / E or left / right arrows | Turn without spending a turn |
| Space or 1 | Strike up to two tiles ahead |
| 2 | Void Bolt, 3 MP |
| 3 | Frost Nova, 5 MP, freezes nearby enemies for three enemy phases |
| 4 or H | Restore up to 16 HP |
| G | Spend 30 gold for Goldstorm, dealing 24 damage to nearby foes |
| R or period | Wait and recover 3 MP |
| I / M / L | Inventory, map, adventure log |
| ? / Esc | Instructions, settings, or close a panel |

Walk into an adjacent enemy to attack. Click or tap a monster to strike it or cast a bolt at range. Tap empty ground to advance. Swipe to move or turn, or use the touch controls. Walk onto a treasure tile to collect it.

Each valid action gives enemies a turn. Open panels and turns in place cost nothing. The game saves in the current browser after every action. Death ends a run. Starting over replaces the saved run.

## Source

- [Game rules, generation and progression](src/game.js)
- [World geometry and materials](src/dungeon.js)
- [Renderer and combat effects](src/view.js)
- [Procedural art](src/art.js) and [original asset prompts](ART.md)
- [Interface](src/main.js), [map](src/map.js) and [audio](src/audio.js)
- [Simulation tests](test/game.test.js)

The fonts are Jacquard 12, Pixelify Sans and VT323 under the SIL Open Font License. The font licenses are in [assets/fonts](assets/fonts/). Three.js is MIT licensed. The build includes its license.
