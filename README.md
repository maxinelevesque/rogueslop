# Rogueslop • The Undercrypt

A first-person, turn-based dungeon crawler built with Three.js. The architecture is 3D, with pixel-art enemies, a spellcasting gauntlet, a rune sword and a synth soundtrack. All game assets are served locally.

## Run locally

Use Node 22 or newer. Run `npm ci`, then `npm run dev` and open [the local game](http://127.0.0.1:5173/). Use a browser with WebGL 2 and hardware acceleration.

`npm test` runs the game simulations. `npm run build` produces a static site in `dist/` and a self-contained `dist/Rogueslop.html`. Open that file directly in a browser for offline play, or serve the directory over HTTP or HTTPS. Save data stays local to the browser and origin.

## Private hosting on macOS

The live copy uses a per-user LaunchAgent and a private Tailscale Serve HTTPS route. It needs the Mac awake, the hosting user logged in and Tailscale connected. Run `tailscale serve status` for the address. The game uses port 10443.

After rebuilding, run `sh hosting/install.sh` from the project root to update the dedicated copy in `~/Library/Application Support/Rogueslop`. The server listens on loopback port 17383 and serves an allowlist of production files. A code change to the server itself also needs `launchctl kickstart -k gui/$(id -u)/net.rogueslop.undercrypt`. Ordinary game updates require only a browser refresh.

For a new installation, add the private route once with `tailscale serve --bg --https=10443 http://127.0.0.1:17383` after checking that the port is free. To remove only this route, use `tailscale serve --https=10443 off`. To disable and unload the local host, use `launchctl disable gui/$(id -u)/net.rogueslop.undercrypt` and `launchctl bootout gui/$(id -u)/net.rogueslop.undercrypt`.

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

Explore the side wings to find the Cinder Forge for extra sword damage, the Forbidden Archive for stronger magic, and a Moonwell to heal and refill mana. Search the Gilded Hoard, Bone Chapel, Bat Roost, and Amethyst Grotto for supplies. Orange diamonds on the map mark one-use blood runes. They deal 4 damage to you or 12 to a monster. You can lure pursuers onto them.

The floor title fades after arrival and the message feed clears after a pause. Tap the map for your location or go to Settings → Adventure log for earlier messages. Toggle “Fade titles and messages” in Settings to keep them on screen.

Each valid action gives enemies a turn. Open panels and turns in place cost nothing. The game saves in the current browser after every action. Death ends a run. Starting over replaces the saved run.

## Source

- [Game rules and progression](src/game.js) and [floor generation](src/generate.js)
- [World geometry and materials](src/dungeon.js)
- [Renderer and combat effects](src/view.js)
- [Procedural art](src/art.js), [room textures](src/rooms.js) and [original asset prompts](ART.md)
- [Interface](src/main.js), [map](src/map.js) and [audio](src/audio.js)
- [Simulation tests](test/game.test.js)

The fonts are Jacquard 12, Pixelify Sans and VT323 under the SIL Open Font License. The font licenses are in [assets/fonts](assets/fonts/). Three.js is MIT licensed. The build includes its license.
