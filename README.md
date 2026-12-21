# Rogueslop • The Undercrypt

A turn-based 3D dungeon crawler built with Three.js. Follow an animated hero in third person or switch to the first-person gauntlet and rune sword. Descend five floors, steal the Heart of the Iris and fight your way back to daylight. Encounters, magic items and secret rooms change between expeditions. All game assets are served locally.

## Run locally

Use Node 22 or newer. Run `npm ci`, then `npm run dev` and open [the local game](http://127.0.0.1:5173/). Use a browser with WebGL 2 and hardware acceleration.

`npm test` runs the game simulations. `npm run build` produces a static site in `dist/` and a self-contained `dist/Rogueslop.html`. Open that file directly in a browser for offline play, or serve the directory over HTTP or HTTPS. Save data stays local to the browser and origin.

For branch names, commits, checks and pull requests, see [Contributing](CONTRIBUTING.md). Run `npm run check` and then `npm run test:browser` with Chrome installed. GitHub Actions checks PRs and pushes to `main` without deploying.

## Private hosting on macOS

The live copy uses a per-user LaunchAgent and a private Tailscale Serve HTTPS route. It needs the Mac awake, the hosting user logged in and Tailscale connected. Run `tailscale serve status` for the address. The game uses port 10443.

After rebuilding, run `sh hosting/install.sh` from the project root to update the dedicated copy in `~/Library/Application Support/Rogueslop`. The server listens on loopback port 17383 and serves an allowlist of production files. A code change to the server itself also needs `launchctl kickstart -k gui/$(id -u)/net.rogueslop.undercrypt`. Ordinary game updates require only a browser refresh.

For a new installation, add the private route once with `tailscale serve --bg --https=10443 http://127.0.0.1:17383` after checking that the port is free. To remove only this route, use `tailscale serve --https=10443 off`. To disable and unload the local host, use `launchctl disable gui/$(id -u)/net.rogueslop.undercrypt` and `launchctl bootout gui/$(id -u)/net.rogueslop.undercrypt`.

## Heroes and saves

Select **New game** to name a hero, choose a class and pick one of six cloak colors. Rotate the model with the arrows. The default name is Ash. Each class has the same actions and a different starting build.

| Hero | HP | Mana | Blade | Void Bolt |
| --- | ---: | ---: | ---: | ---: |
| Knight | 30 | 12 | 6 | 9 |
| Arcanist | 24 | 18 | 4 | 12 |
| Reaver | 34 | 8 | 8 | 7 |

**Continue** resumes the last active hero. **Saved games** lets you switch among three slots. Each action saves automatically. In the dungeon, use **Settings → Save & return to title** to change heroes. Runs are local to this browser on this device. The tailnet host serves the game files and receives no saves. Clearing site data erases progress.

The previous single save appears in slot one with the original stats, map and items intact. Older heroes receive the starter kit and credit for levels already earned. Starting a new hero fills an empty slot first. Replacing a slot requires confirmation and only takes effect when you enter the crypt. Death or victory ends that hero’s run.

**Saved games → Hall of heroes** keeps the ten highest scores on this device. Score includes remaining gold, 12 points per kill, 150 per floor reached, 1,000 for the Heart and 2,500 for escaping. A later expedition can find the last fallen hero’s pack near where they died.

## Gear and talents

Tap the portrait or press **I**. A number marks new loot and **!** indicates unspent talent points. Start with a class heirloom and two rings in your pack. Tap either ring to see stat changes just below its name. On a wide touchscreen, scroll through item details while keeping your place in the pack. A green number shows a gain and a red number shows a loss, including any set bonuses you would gain or break. Tap the figure to rotate it.

Equip a weapon, helm, body piece, pair of boots, amulet and up to two rings. Choose **Wear on left hand** to fill the second ring slot. Both rings count toward sets and hunger. Found rings may grant regeneration, sustenance, searching, stealth, true sight or protection against strength drain. Gear changes are free. Max health and mana increases give you room to heal or recharge. Removing the item caps your current pool at the new maximum. The **Stats** tab explains all attributes.

| Set | Two pieces | Four pieces, in addition |
| --- | --- | --- |
| Emberguard | +10% critical chance | +2 melee and +1 HP per kill |
| Moonveil | +1 MP per kill | +2 magic and an extra freeze turn |
| Briarheart | +5 maximum HP | +10% armor and +2 retaliation |

Common gear has one main attribute. Enchanted, rare and mythic pieces roll one, two or three additional attributes. Deeper floors improve the odds. Forge a piece twice from its details screen for 20 and then 40 gold. Lock favorites to guard against sale. Only unlocked spares can be sold, and sales require confirmation.

The first monster straight ahead drops armor. Look for a helm in the entry chest, weapons in forges, amulets in archives and boots in bat roosts. Elite guards in the Gilded Hoard drop at least rare gear, rising to mythic on floors four and five. Ironclad guards resist melee, Hexproof guards resist spells and Hollow guards drain mana.

Weapons and armor can also roll a different base within a set. Daggers get 6 bonus damage when thrown. Maces ignore Ironclad resistance and spears reach three tiles. Longswords, two-handed swords and staves trade melee for magic or raw damage. Armor ranges from leather to plate. Drop unlocked spares on an empty tile or throw a spare weapon, then retrieve it near the impact.

Each level grants a relic choice and a talent point. Train **Duelist** for critical hits, **Mystic** for damage against frozen targets, **Warden** for armor or **Alchemist** for stronger potions. Rank three unlocks a mastery bonus. Training lasts for the run. Try a Moonveil set with Mystic, then follow Frost Nova with a bolt against a frozen foe.

**Supplies** holds healing potions, Moon Ether to refill mana, Cinder Bombs to hit nearby foes for 12 damage and Aegis Salt to absorb 8 damage. Valid uses cost a turn. You can also wait or spend 30 gold on Goldstorm here.

## Food, noise and discoveries

Every paid turn uses one food, including waiting. A worn ring adds 25% and each bound item adds another 50%. You start with 100 food and one ration. Each vault key comes with another ration. Check bat roosts and moonwells for extra meals. At 50 food or less, eat from **Inventory → Supplies** for 70 food. The **Eat** shortcut appears at 35. At 15 you lose 2 melee damage. At zero you lose 1 HP per turn, even through a ward. Descending leaves your food unchanged.

Tap the **magnifier** or press **X** for Field actions. The default pickup mode collects keys, purses, ordinary chests and room rewards as you walk. Switch **Pickup** to **Always ask** to leave even these untouched. The choice is saved per hero.

Step onto a vial, scroll, wand, ration or sealed item. **Take** spends a turn and wakes enemies within six walking steps, even around corners. You can walk away and return later. The map remembers explored passages, with food in green and unusual finds in pink. Spending too long on one floor draws distant sleepers into the hunt.

- The pouch holds eight finds. Each run shuffles 12 vial colors, 12 scroll designs and eight wand materials separately. One discovery identifies all copies of the same label for that run.
- Use **Field actions → Identify** before picking up a find or identify it later in **Supplies**. A lens costs no turn. Start with two and find more in archives and caches. You can give an unknown label a tentative name for free. Drinking, reading, throwing or zapping reveals its actual effect.
- A wand holds two to five charges. Identify it to see how many remain in each copy. The current wand crumbles when empty. **Swap** in Supplies exchanges one find for one underfoot in a single noisy turn, preserving the remaining charges.
- Aim by facing a foe. Shoot arrows or zap wands within seven tiles. Throw vials or spare weapons within five. The nearest visible foe ahead is targeted. A missed opportunity costs no ammunition or turn. Throwing a healing vial will heal the monster.
- You can drop a find on an empty tile and recover it later. An identified **Slumber** scroll has a choice. Read it to freeze nearby enemies for four turns or lay it underfoot to block melee. Lifting a laid ward destroys it.
- Sealed coffers contain rare or better gear. A **?** marks an untested piece. It has a one-in-three chance to bind when equipped. Inspect it with a lens first or take the risk. A **!** marks a curse. A moonwell, Release scroll or 30 gold in the item panel lets you remove a bound item.

| Enemy | First floor | What to watch for |
| --- | ---: | --- |
| Gilt Jackal | 1 | Steals up to 12 gold on a hit and runs. Shoot it to get your coins back. |
| Glass Adder | 1 | A bite poisons you for four turns. A blood potion or moonwell cures it. |
| Rust Maw | 2 | Strips up to 15 percentage points of armor. A forge, moonwell, Release scroll or descent repairs it. |
| Ash Seer | 3 | Marks your tile for a heavy attack. Step away or freeze the caster before it fires. |

**Field actions → Bestiary** records the 28 species as you encounter them. A sleeping den can be skirted quietly. A nymph flees with a supply you can recover. An ant or rattlesnake can sap melee power until restoration, a wraith drains progress toward the next level, and a phantom vanishes at range. Step sideways when a dragon marks its line of fire. A vampire recovers health by hitting you.

Older saves retain their current floor, gear, discovered identities and remaining supplies. Newly generated floors use the expanded tables. For a save from before the return journey, missing earlier floors are reconstructed from the seed without replenishing ordinary loot.

## Survive the crypt

Follow either side passage to the north vault, grab the golden key, then walk onto the round portal in the entry hall. On floor five, defeat the Last Iris to take its Heart and three rations. Return to the portal on each floor to climb back up. Opened paths, cleared rooms and loot left behind persist. The Heart wakes survivors, opens shortcuts and draws new sentries as you approach the surface. Escape through the first portal to win.

Use **Search** near drafts, uneven stone or suspicious chests. It costs one turn and can open a cache or shortcut, expose a mimic or reveal traps. Hidden hazards include poison darts, snares, sleeping gas, teleporters and trapdoors. A trapdoor can send you down without the key or the normal healing on descent. Light oil for 30 turns of visibility in dark chambers.

| Input | Action |
| --- | --- |
| V | Switch between third and first person |
| W A S D | Move forward, strafe left, retreat, strafe right |
| Q / E or left / right arrows | Turn without spending a turn |
| Space or 1 | Strike two tiles ahead, or three with a spear |
| X / C | Open Field actions / search |
| B / O | Shoot an arrow / light the lantern |
| 2 | Void Bolt, 3 MP |
| 3 | Frost Nova, 5 MP, freezes nearby enemies for three enemy phases |
| 4 or H | Restore up to 16 HP plus potion bonuses and cure poison |
| F | Eat a ration |
| Comma | Take the find underfoot |
| G | Spend 30 gold for Goldstorm, dealing 24 damage to nearby foes |
| R or period | Wait and recover 3 MP |
| I / M / L | Inventory, map, adventure log |
| ? / Esc | Instructions, settings, or close a panel |

On a phone, the left pad moves and turns. The two curved arrows turn you. On the right, the top row casts Frost Nova and Void Bolt. The bottom row holds potions and the sword. Tap the portrait for inventory, resting and Goldstorm, the minimap for your explored map, or the gear for sound, camera, motion and saves.

**Settings → Interface size** offers Compact, Auto and Large. Auto enlarges the controls, status bars and inventory when you unfold a phone or use a large touch screen. The choice is saved in this browser and applies to every hero.

The third-person camera moves closer and looks down in tight corners. Turn or take a step into open space to pull the view back. Turn off **Motion effects** for instant turns and steps.

Walk into an adjacent enemy to attack. Click or tap a monster to strike it or cast a bolt at range. Tap empty ground to advance. Swipe to move or turn, or use the touch controls. Tap the magnifier beside the map for search, the lantern, archery, wands and pickup preferences.

Explore the side wings to find the Cinder Forge for extra sword damage, the Forbidden Archive for stronger magic, and a Moonwell to heal and refill mana. Search the Gilded Hoard, Bone Chapel, Bat Roost, and Amethyst Grotto for supplies. Orange diamonds mark revealed traps. Blood runes deal 4 damage to you or 12 to a monster. You can lure pursuers onto them.

The floor title fades after arrival and the message feed clears after a pause. Tap the map for your location or go to Settings → Adventure log for earlier messages. Toggle “Fade titles and messages” in Settings to keep them on screen.

Each valid action gives enemies a turn. Opening panels, turning in place and changing the camera cost nothing.

## Source

- [Game rules and progression](src/game.js), [survival and discoveries](src/survival.js) and [floor generation](src/generate.js)
- [Item catalog](src/catalog.js), [projectiles](src/projectiles.js), [bestiary](src/bestiary.js) and [the return journey](src/expedition.js)
- [World geometry and materials](src/dungeon.js)
- [Renderer](src/view.js), [camera and movement](src/camera.js), [hero models](src/hero.js), [architectural details](src/ornaments.js) and [combat effects](src/sorcery.js)
- [Classes, appearance and save slots](src/saves.js)
- [Equipment rules and talents](src/equipment.js), [inventory](src/inventory.js) and [item sprites](src/item-art.js)
- [Procedural art](src/art.js), [room textures](src/rooms.js) and [original asset prompts](ART.md)
- [Interface](src/main.js), [map](src/map.js) and [audio](src/audio.js)
- [Simulation tests](test/game.test.js)

The fonts are Jacquard 12, Pixelify Sans and VT323 under the SIL Open Font License. The font licenses are in [assets/fonts](assets/fonts/). Three.js is MIT licensed. The build includes its license.
