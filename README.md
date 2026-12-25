# Rogueslop • The Five Roads

A turn-based 3D dungeon crawler built with Three.js. Follow an animated hero in third person or switch to the first-person gauntlet and rune sword. Walk through five towns, descend 69 floors across five dungeons and bring the Amulet of Daybreak back to the surface. Encounters, magic items and secret rooms change between expeditions. All game assets are served locally.

## Run locally

Use Node 22 or newer. Run `npm ci`, then `npm run dev` and open [the local game](http://127.0.0.1:5173/). Use a browser with WebGL 2 and hardware acceleration.

`npm test` runs the game simulations. `npm run build` produces a static site in `dist/` and a self-contained `dist/Rogueslop.html`. Open that file directly in a browser for offline play, or serve the directory over HTTP or HTTPS. Save data stays local to the browser and origin.

For branch names, commits, checks and pull requests, see [Contributing](CONTRIBUTING.md). Run `npm run check` and then `npm run test:browser` with Chrome installed. GitHub Actions checks PRs and pushes to `main` without deploying.

For a longer balance check, run `npm run balance`. It plays all five classes on seeds 7, 41 and 109 in sequence. Use `npm run balance -- 41` for a single seed. Each JSON line records the outcome, depth, turns, attacks, damage taken, generated gear, food pressure and supplies used. The simulator knows the map, seeks the key or relic and spends heavily on healing. Use these runs to spot changes in difficulty. They cannot predict a new player’s chance of winning.

## Couch Mode

Open the game on the computer driving the TV, connect a controller to **that computer**, then press and release a button to wake the controller. The first press shows the controls without taking an action. Use the tailnet HTTPS address or localhost in a browser that provides a standard Gamepad mapping. Play on the TV directly to avoid a screen-mirroring round trip. Saves stay in the browser that runs the game. If the browser blocks audio, click the page once before switching to the controller.

**Settings → Couch mode → Auto** enlarges the interface on big screens when you use the controller. **On** keeps TV sizing with a keyboard or mouse. **Off** keeps your normal interface size with a controller. Press a key or click to return to ordinary controls.

| Xbox / PlayStation | Action |
| --- | --- |
| Left stick or D-pad | Walk, strafe or move the menu highlight |
| Right stick | Turn left or right, scroll menus up or down |
| LB RB / L1 R1 | Turn, cycle through menu controls, or pick a wilderness action |
| A / × | Strike, interact or confirm |
| B / ○ | Field actions, town guide, back or return to camp |
| X / □ | Take or inspect a find, activate a seal or search. In town, open the journal |
| Y / △ | Inventory |
| LT RT / L2 R2 | Frost Nova and Void Bolt, or switch inventory tabs |
| Left / right stick click | Drink a potion / change camera |
| View / Create | Dungeon map or overworld |
| Menu / Options | Settings |

Select a name, item note or expedition code to open the on-screen keyboard. Use X / □ to delete, Y / △ to finish or B / ○ to cancel. Hold a direction to keep walking. Release the stick or D-pad when a menu opens, then move again. Attacks, purchases, spells and camera turns take one press each.

## Private hosting on macOS

The live copy uses a per-user LaunchAgent and a private Tailscale Serve HTTPS route. It needs the Mac awake, the hosting user logged in and Tailscale connected. Run `tailscale serve status` for the address. The game uses port 10443.

After rebuilding, run `sh hosting/install.sh` from the project root to update the dedicated copy in `~/Library/Application Support/Rogueslop`. The server listens on loopback port 17383 and serves an allowlist of production files. A code change to the server itself also needs `launchctl kickstart -k gui/$(id -u)/net.rogueslop.undercrypt`. Ordinary game updates require only a browser refresh.

For a new installation, add the private route once with `tailscale serve --bg --https=10443 http://127.0.0.1:17383` after checking that the port is free. To remove only this route, use `tailscale serve --https=10443 off`. To disable and unload the local host, use `launchctl disable gui/$(id -u)/net.rogueslop.undercrypt` and `launchctl bootout gui/$(id -u)/net.rogueslop.undercrypt`.

## The Five Roads

You arrive in Briarwick with 30 gold, two rations and a full stomach. Use the movement pad or WASD to explore the streets. Tap a nameplate to walk to a resident, step into them or face them and press Space. **Town guide** has shortcuts to the same people, the lift and the illustrated overworld. The north gate leads underground. The south gate opens the road map. Choose any unlocked town to travel there.

| Town | Dungeon | Floors | Relic | Guardian |
| --- | --- | ---: | --- | --- |
| Briarwick | The Undercrypt | 5 | Iris Pendant | The Last Iris |
| Emberport | The Brass Furnace | 8 | Emberheart Seal | The Kiln King |
| Rimehaven | The Drowned Choir | 12 | Tidal Lens | The Snow Cantor |
| Rosefall | The Glass Ossuary | 18 | Thorn Diadem | The Mirror Widow |
| Starhollow | The Starless Vault | 26 | Amulet of Daybreak | The Eclipse Wyrm |

Each market stocks food, potions, oil, lenses, arrows, one local specialty and a rare commission available once per town. Bed and supper cost 12 gold and restore HP, mana and food while curing poison and chill. The innkeeper and a local resident each offer a side quest. Check **Quests** or press **J** for the room, floor or task. Even discoveries made before accepting count. Bring a lost item to its owner for 60 gold and two lenses. Finish the innkeeper’s job for 40 gold and four permanent HP.

Open **Conversation** at the market, inn or local office. Each resident remembers your first answer. Ask for six gold or earn local renown. At three renown, prices drop 15%. At five, they drop 25%. Each road also offers a one-time encounter. You can always pass.

In Briarwick, ask Pip about **The sixth bell**. Use two different glowing seals in the Undercrypt and return to choose between hanging a public warning bell and binding it to your shield. A public project decorates the square and gives two rations and two renown. The shield gives five ward on each new floor. Every town has its own version of this choice. You keep the starshards either way.

Use **Field actions → Return to town** or **T** as often as you like between fights. Escape nearby awake foes, marks and snares before calling the lift. The lift remembers each landing, including your position, so you can restock or go back for a missed quest. Town visits and travel cost no food or turns. The street position and the underground position are saved separately.

## Seals and guardians

Step onto a glowing seal and tap the action prompt or press **U**. Each seal gives one starshard on first use. Opening a menu or turning in place leaves the hazard clock still. Red tiles warn of a guardian’s next attack. Move off them before spending another turn on a strike. At half health each guardian changes its attack pattern. You can still steal a relic and escape without killing its guardian.

| Dungeon | What to watch for | What the seal does |
| --- | --- | --- |
| Undercrypt | Disturbed graves raise Bone Knights. | Ring the bell to quiet the room and gain six ward. |
| Brass Furnace | Grates erupt every third turn. | Vent the room and scorch nearby enemies. |
| Drowned Choir | The tide changes every three turns. Floodwater chills you. | Drain the water and freeze nearby enemies. |
| Glass Ossuary | Red shards create a hostile reflection. | Shatter the glass to gain true sight and dispel doubles. |
| Starless Vault | Rifts drain mana. Arch destinations shift every four turns. | Step through a fold to the room named on the prompt. |

## Heroes and saves

Select **New game** to name a hero, choose a class and pick one of six cloak colors. Rotate the model with the arrows. The default name is Ash. Each class has the same actions and a different starting build.

| Hero | HP | Mana | Blade | Void Bolt |
| --- | ---: | ---: | ---: | ---: |
| Knight | 30 | 12 | 6 | 9 |
| Arcanist | 24 | 18 | 4 | 12 |
| Reaver | 34 | 8 | 8 | 7 |
| Ranger | 28 | 11 | 7 | 8 |
| Oracle | 26 | 16 | 5 | 10 |

Reavers recover 2 HP on melee kills in addition to any healing from equipment. Rangers start with 16 arrows and make two more on each first descent to a lower floor. Their bow bonus starts at +4 and grows by two damage every three levels. Oracles have true sight and regain one mana per kill.

**Continue** resumes the last active hero. **Saved games** lets you switch among three slots. Each action saves automatically. In the dungeon, use **Settings → Save & return to title** to change heroes. Runs are local to this browser on this device. The tailnet host serves the game files and receives no saves. Clearing site data erases progress.

Unfinished five-floor runs join the first region in place. The previous single save appears in slot one with the original stats, map and items intact. Older heroes receive the starter kit and credit for levels already earned. Starting a new hero fills an empty slot first. Replacing a slot requires confirmation and only takes effect when you start the new journey. Death or victory ends that hero’s run.

**Saved games → Hall of heroes** keeps the top ten scores and all victories on this device. Earn 12 points per kill, 150 per new depth reached, 250 per quest turned in and 1,000 per relic delivered, plus unspent gold. After returning all five relics, you may finish side quests or retire. Retirement adds 5,000 points and the value of gear and provisions. A later expedition can find the last fallen hero’s pack near where they died.

## Gear and talents

Tap the portrait or press **I**. A number marks new loot and **!** indicates unspent talent points. Start with a class heirloom and two rings in your pack. Tap either ring to see stat changes just below its name. On a wide touchscreen, scroll through item details while keeping your place in the pack. A green number shows a gain and a red number shows a loss, including any set bonuses you would gain or break. Tap the figure to rotate it.

Equip a weapon, helm, body piece, pair of boots, amulet and up to two rings. Choose **Wear on left hand** to fill the second ring slot. Both rings count toward sets and hunger. Found rings may grant regeneration, sustenance, searching, stealth, true sight or protection against strength drain. Gear changes are free. Max health and mana increases give you room to heal or recharge. Removing the item caps your current pool at the new maximum. The **Stats** tab explains all attributes.

| Set | Two pieces | Four pieces, in addition |
| --- | --- | --- |
| Emberguard | +10% critical chance | +2 melee and +1 HP per kill |
| Moonveil | +1 MP per kill | +2 magic and an extra freeze turn |
| Briarheart | +5 maximum HP | +10% armor and +2 retaliation |

Common gear has one main attribute. Enchanted, rare and mythic pieces roll one, two or three additional attributes. Deeper floors improve the odds. Forge a piece twice from its details screen for 20 and then 40 gold. Lock favorites to guard against sale. Only unlocked spares can be sold, and sales require confirmation.

The first slime in Briarwick guarantees armor. Ordinary enemies without food have a 4% equipment roll. Look for a chance at a helm in entry chests, weapons in forges, amulets in archives and boots in bat roosts. Elite guards have a 45% chance at rare or better gear, rising to mythic at the highest encounter tiers. Ironclad guards resist melee, Hexproof guards resist spells and Hollow guards drain mana.

Weapons and armor can also roll a different base within a set. Daggers get 6 bonus damage when thrown. Maces ignore Ironclad resistance and spears reach three tiles. Longswords, two-handed swords and staves trade melee for magic or raw damage. Armor ranges from leather to plate. Drop unlocked spares on an empty tile or throw a spare weapon, then retrieve it near the impact.

Choose one gift each level (+1 melee, +1 magic and mana, or +5 max HP with a heal) and gain a talent point. The first forge and archive used per dungeon give permanent stat increases. Train **Duelist** for critical hits, **Mystic** for damage against frozen targets, **Warden** for armor or **Alchemist** for stronger potions. At rank three, choose one of two permanent paths for that talent. For example, Warden can grant nine more HP or eight more points of armor. Training lasts for the run. Try a Moonveil set with Mystic, then follow Frost Nova with a bolt against a frozen foe.

Visit the merchant’s **Workshop** to brew potions, craft supplies or make a regional artifact for three starshards and 12 gold. Only one artifact can be active. Switch between owned artifacts for free. Under **Blood bargains**, you can accept one permanent oath per run. Read its cost before confirming. The Hollow Star grants four magic but consumes half an extra food every turn.

**Supplies** holds healing potions, Moon Ether to refill mana, Cinder Bombs to hit nearby foes for 12 damage and Aegis Salt to absorb 8 damage. Valid uses cost a turn. You can also wait or spend 30 gold on Goldstorm here.

## Food, noise and discoveries

A dungeon turn, including waiting, costs 0.9 food on average. Each worn ring adds 0.15 and each bound item another 0.5. Bats, emus, orcs and griffins reliably drop a ration. Step onto it and choose **Take**. Each key includes a ration and markets sell them for 8 gold. Check bat roosts, caches and moonwells for extra meals. At 50 food or less, eat from **Inventory → Supplies** for 70 food. The **Eat** shortcut appears at 35. At 15 you lose 2 melee damage. At zero you lose 1 HP per turn, even through a ward. Descending leaves your food unchanged.

Tap the **magnifier** or press **X** for Field actions. The default pickup mode collects keys, purses, ordinary chests and room rewards as you walk. Switch **Pickup** to **Always ask** to leave even these untouched. The choice is saved per hero.

Step onto a vial, scroll, wand, ration or sealed item. **Take** spends a turn and wakes enemies within six walking steps, even around corners. You can walk away and return later. The map remembers explored passages, with food in green and unusual finds in pink. Spending too long on one floor draws distant sleepers into the hunt.

- The pouch holds eight finds. Each run shuffles 12 vial colors, 12 scroll designs and eight wand materials separately. One discovery identifies all copies of the same label for that run.
- Use **Field actions → Identify** before picking up a find or identify it later in **Supplies**. A lens costs no turn. Start with two and find more in archives and caches. You can give an unknown label a tentative name for free. Drinking, reading, throwing or zapping reveals its actual effect.
- A wand holds two to five charges. Identify it to see how many remain in each copy. The current wand crumbles when empty. **Swap** in Supplies exchanges one find for one underfoot in a single noisy turn, preserving the remaining charges.
- Aim by facing a foe. Shoot arrows or zap wands within seven tiles. Throw vials or spare weapons within five. The nearest visible foe ahead is targeted. A missed opportunity costs no ammunition or turn. Throwing a healing vial will heal the monster.
- You can drop a find on an empty tile and recover it later. An identified **Slumber** scroll has a choice. Read it to freeze nearby enemies for four turns or lay it underfoot to block melee. Lifting a laid ward destroys it.
- Sealed coffers contain rare or better gear. A **?** marks an untested piece. It has a one-in-three chance to bind when equipped. Inspect it with a lens first or take the risk. A **!** marks a curse. A moonwell, Release scroll or 30 gold in the item panel lets you remove a bound item.

| Enemy | First Undercrypt floor | What to watch for |
| --- | ---: | --- |
| Gilt Jackal | 1 | Steals up to 12 gold on a hit and runs. Shoot it to get your coins back. |
| Glass Adder | 1 | A bite poisons you for four turns. A blood potion or moonwell cures it. |
| Rust Maw | 2 | Strips up to 15 percentage points of armor. A forge, moonwell, Release scroll or descent repairs it. |
| Ash Seer | 3 | Marks your tile for a heavy attack. Step away or freeze the caster before it fires. |

**Field actions → Bestiary** records the 28 species as you encounter them. A sleeping den can be skirted quietly. A nymph flees with a supply you can recover. An ant or rattlesnake can sap melee power until restoration, a wraith drains progress toward the next level, and a phantom vanishes at range. Step sideways when a dragon marks its line of fire. A vampire recovers health by hitting you.

Older saves retain their current floor, gear, discovered identities and remaining supplies. Newly generated floors use the expanded tables. For a save from before the return journey, missing earlier floors are reconstructed from the seed without replenishing ordinary loot.

## Survive the return journey

Follow either side passage to the north vault, grab the golden key, then walk onto the round portal in the entry hall. On the deepest floor, fight or evade the guardian. Step onto the relic and choose **Take**. The relic has its own space outside the pouch. Taking it seals the lift and gives you three rations. Climb back up through each entry portal. Surviving monsters wake up, shortcuts open and new sentries join the hunt. Even-numbered landings on the way back supply another ration. Carry the relic through the first portal to secure it and unlock the next road. The fifth homecoming unlocks retirement.

Use **Search** near drafts, uneven stone or suspicious chests. It costs one turn and can open a cache or shortcut, expose a mimic or reveal traps. Hidden hazards include poison darts, snares, sleeping gas, teleporters and trapdoors. A trapdoor can send you down without the key or the normal healing on descent. Light oil for 30 turns of visibility in dark chambers.

| Input | Action |
| --- | --- |
| V | Switch between third and first person |
| W A S D | Move forward, strafe left, retreat, strafe right |
| Q / E or left / right arrows | Turn without spending a turn |
| Space or 1 | Strike two tiles ahead, or three with a spear |
| X / C | Open Field actions / search |
| U | Activate the seal underfoot |
| T / J | Call the lift / open the quest journal |
| Space / M in town | Interact / open the overworld |
| B / O | Shoot an arrow / light the lantern |
| 2 | Void Bolt, 3 MP |
| 3 | Frost Nova, 5 MP, deals 56% of magic damage and freezes for two enemy phases. Guardians thaw after one. Thawed foes resist freezing for two phases |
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

Dusk, night, dawn and day advance every 40 dungeon turns or walking steps in town. A stay at the inn advances two phases. Town weather ranges from fireflies to falling stars. **Settings → Motion effects** controls drifting particles. **Dungeon music** is off by default. Turn it on to hear each region’s theme change with nightfall, combat, guardian fights and the return journey.

The floor title fades after arrival and the message feed clears after a pause. Tap the map for your location or go to Settings → Adventure log for earlier messages. Toggle “Fade titles and messages” in Settings to keep them on screen.

Each valid action gives enemies a turn. Opening panels, turning in place and changing the camera cost nothing.

## The Alchemy of Disaster

Open **Field actions → Alchemy**. Kick a barrel to spill oil or a blast cap to release venom. Pour a flask onto dry ground, step back and aim Spark up to four tiles ahead. Casks and gas explode onto neighbouring tiles, including yours. Throwing Venom leaves a cloud and Nectar creates water. Fire melts ice and boils water. Lightning conducts across an entire connected pool. Frost makes a slippery crossing for six turns.

Kick an adjacent creature forward, or exchange places for four mana. Heavy monsters can break thin shale into persistent sinkholes. Lure enemies into a marked attack and the survivors can turn on the attacker. The map remembers changed ground. Turning and browsing menus are free.

## The Treasury of Bad Decisions

Find a legendary piece in sealed coffers or visit **Shop → Forbidden lots**. Each merchant sells one choice per run for two shards and 18 gold. Inspect it with a lens. Even a convincing fake can be cursed. Choose two permanent stones in **Gear → Gem sockets** to unlock a combination. Curses grow stronger and hungrier after 40 worn turns. A weapon earns a name at 20 kills.

Try the Mortgage for 10,000 gold. Until you repay 11,000 in town, an Auditor hunts you every 80 turns. The Second Moon doubles your bolts and frost, and enemy ranged hits too. The Egg needs ten fresh descents. The Boots retrace one step per floor without undoing loot or combat. The Stomach absorbs spare gear up to four points per attribute. Always remove your third ring before removing the Ring of More Rings.

## Cathedral of Excess

Seek a strange side chamber on every first floor and on some deeper descents. The casino, skeletal parliament, old chapel, ferry and moth city each offer a one-time decision through **Field actions**. Inhabited, unexplored rooms change as time passes. Explore or clear a room to keep the changes from spreading there.

**Field actions → Apotheosis** tracks the seals, relics, talents, artifacts and oaths behind your transformation. Look for a halo at 25 and wing ornaments at 50. **Settings → Reflections & dense particles** controls the extra rendering pass. Slow frames automatically lower resolution and disable the pass. Motion effects control critical lunges, rotating seals and particles.

## Gods & Other Parasites

Open **Field actions → Choose a patron**. Swearing is optional and lasts for this run. Each commandment has a seeded deadline in dungeon turns. Keep two to cast your patron’s miracle. Five answered commands make you a saint. Twelve make you a demigod. The Golden Maw wants gold, Saint Crumb feeds rats, the Eye collects discoveries, the Accountant sets kill quotas, the Mother watches your entrances and exits, and the Intern assigns paperwork in triplicate. Renouncing a god grants gold and protection, followed by permanent exile and a pursuit every 60 turns.

## A World Without You

Visit an inn or open **Quests → Read the Herald** in town. The paper records events from play. Vote once per town, buy a home, harvest your garden or hire one of five companions. Companions act every three turns. Their shield prevents attrition and the inn can revive them. A missing official returns after you search two different dungeon chambers.

Finishing an expedition writes a short local history. Future heroes can inherit memorials, a cottage and news. A retired veteran offers lenses. A killer can return as a named rival with a bounty. Search beside a wandering ghost to put it to rest. Existing save slots keep their own adventures.

## Apotheosis

From a street or the town guide, open **Overworld → Explore in 3D**. The illustrated atlas still offers fast travel. Move with the arrows, WASD or the directional pad. Press Space or tap the highlighted action at a landmark. Gold roads lead to towns. The next frontier opens after you bring home the local relic. From Briarwick, walk north twice and east once to find Moss Abbey. Each region has a separate wilderness vault. The lift remembers wounded enemies and spent treasure there, independently of your regular dungeon.

Look for striped caravans, red bandit tents and blue ponds. Caravans change sides of the road every 90 dungeon turns. Fish once every 90 dungeon turns per pond. Two cuts of meat or moonfish make a ration and raise ward to at least six. The illustrated bestiary records kills and which monsters supply meat. Wilderness steps change the time of day without spending food.

Retire as usual after the fifth relic, or choose **Walk the inverted roads**. Every mirrored town is a gate to a mortal god. Watch the marked tiles and read the warning in Field actions. If you swore an oath before entering the first mirror, your own patron holds the fifth gate. Clear all five, then visit **Town guide → Retire your hero** for three choices.

- **Ascension** lets future heroes worship you under the covenant of Doors.
- **Dominion** installs you as the dungeon lord guarding the last mirror.
- **Liberation** deposes the dungeon lord and makes future roadside rescues free.

A completed wilderness vault unlocks the Ferryman when the expedition ends. Choosing a mirror ending unlocks the Seraph. Unlocks and legacies belong to this browser.

For a daily expedition, tap **Random** above the hero creator and choose the UTC date. You can also enter a 32-bit seed. **Quest journal → Copy challenge link** shares the seed, or copies its number in the offline edition. Opening the link preselects the seed for a new hero. No saved character or inventory is shared. Seeded challenges start without inherited events and record a local score without altering family history or unlocking classes.

## Source

- [Regional seals](src/regions.js), [guardians](src/guardians.js), [town stories](src/stories.js), [workshop](src/workshop.js) and [weather](src/weather.js)
- [Campaign](src/campaign.js), [regions and relics](src/roads.js), [town interfaces](src/town.js), [street navigation](src/village.js), [3D streets](src/streets.js) and [overworld art](src/landscape.js)
- [Game rules and progression](src/game.js), [survival and discoveries](src/survival.js) and [floor generation](src/generate.js)
- [Item catalog](src/catalog.js), [projectiles](src/projectiles.js), [bestiary](src/bestiary.js) and [the return journey](src/expedition.js)
- [World geometry and materials](src/dungeon.js)
- [Renderer](src/view.js), [camera and movement](src/camera.js), [hero models](src/hero.js), [architectural details](src/ornaments.js) and [combat effects](src/sorcery.js)
- [Classes, appearance and save slots](src/saves.js)
- [Equipment rules and talents](src/equipment.js), [inventory](src/inventory.js) and [item sprites](src/item-art.js)
- [Procedural art](src/art.js), [room textures](src/rooms.js) and [original asset prompts](ART.md)
- [Interface](src/main.js), [map](src/map.js) and [audio](src/audio.js)
- [Simulation tests](test/game.test.js), [campaign runs](scripts/simulate.mjs) and [balance report](scripts/balance.mjs)

The fonts are Jacquard 12, Pixelify Sans and VT323 under the SIL Open Font License. The font licenses are in [assets/fonts](assets/fonts/). Three.js is MIT licensed. The build includes its license.
