# Art notes

The original sprite sheets and stone textures were generated with the built-in ImageGen tool. The transparent sheets were split into individual sprites, then scaled for the game. The scene uses Three.js geometry, GLSL, and procedural artwork for the architecture, lighting, magic portal, banners, runes, sparks and fire.

## Equipment

The [inventory icons](src/item-art.js) are original 16-pixel patterns drawn in code and rendered as SVG. Each set shares a palette with its wearable [3D hero parts](src/hero.js). The inventory portrait uses the same model and WebGL renderer as third-person play.

## Generation prompts

### Arms

[orb.png](assets/orb.png) · [blade.png](assets/blade.png)

```text
Create a production-ready transparent PNG sprite sheet of TWO isolated separated, exquisitely hand-pixelled first-person weapon overlays for an original ornate dark fantasy action dungeon crawler. Landscape 1536x1024. No background, no ground or scenery, no UI. Stylized 1990s 16-bit Japanese arcade pixel art with black contour silhouettes, dramatic vivid rim light and excellent detail, like very carefully crafted high-end gothic pixel illustration. Visible chunky pixels and ramps. EXACT layout: two separate subjects in two equal halves with a large transparent gap down the middle. Each is a partial first-person POV arm coming up into view FROM THE BOTTOM EDGE.
LEFT HALF ONLY: looking down at the back of my armored LEFT hand, extending diagonally from the bottom-left corner toward the middle, turning palm upward, articulated armored fingers outstretched curling up cradling a floating brilliant magical purple and magenta swirling energy orb. Clear black separation between the claw-like fingers. A small blazing white center, concentric violet crescents and tiny stray lavender lightning sparks around it. Beautiful dark blue-black plate gauntlet, purple highlights, antique gold piping, amethyst gem. Top of orb at one third down.
RIGHT HALF ONLY: first person view of my matching armored RIGHT gauntleted fist rising from bottom-right corner GRIPPING the leather hilt of a long absolutely magnificent enormous knight's broadsword, unsheathed, pointing steeply UP and leaning diagonally LEFT towards the top center of its own half. Sword tip near top left of RIGHT HALF. Wide sharp silver steel diamond blade flashing cold pale cyan with white glints, dark blue steel fuller engraved with a line of bright luminous cyan angular runic glyphs along center of blade; dramatic swept winglike golden quillons with a bright faceted violet jewel in middle above hand. Both forearms MUST be cropped at bottom edge. Blade tip fully visible. No other body or people, no writing, no frame, no cast shadow. Transparent everywhere else.
```

### Monsters

[slime.png](assets/slime.png) · [skeleton.png](assets/skeleton.png) · [bat.png](assets/bat.png) · [eye.png](assets/eye.png)

```text
Transparent square PNG sprite atlas, four spectacular original dark fantasy dungeon monster enemy battle sprites in a perfectly aligned TWO BY TWO grid. Each centered in its own equal square quadrant, lots of transparent margins, completely separate, no overlap. Each a full-body standalone sprite facing directly TOWARD viewer at eye level, like a first person dungeon crawler. Premium intricate hand drawn 16-bit Japanese arcade pixel art with visible crisp chunky pixel clusters, inky black outlines, brilliant luminous rim lights, strong highlights and saturated colors. Expressive fun but sinister, incredibly appealing iconic silhouettes. Clean transparency. NO ground, NO plinths, NO cast shadow or auras, no items outside character, NO scenery, no UI, no text.
TOP LEFT quadrant: single big juicy translucent glowing apple-green slime blob monster, like a squat squishy gumdrop, a bouncy asymmetric scalloped jelly body with little round globules and bubbles, two very large slanted angry cute black eyes with tiny bright white eye glints, tiny fanged mouth, chartreuse highlights, rich turquoise jade base. Delicious shiny glossy wet slime.
TOP RIGHT: single fierce ivory skeleton swordsman in battered dark indigo plate armor, grinning skull with furious glowing red eye sockets, flowing red ragged scarf, iron short sword raised and little round wooden buckler shield, biped battle pose. Entire figure head to feet visible.
BOTTOM LEFT: a single airborne imp bat monster with broad outstretched dark purple bat wings, fuchsia inner membranes, sinister cute compact round black violet furry body, tiny feet and ears, glaring luminous orange eyes, ivory fangs.
BOTTOM RIGHT: a single intimidating floating beholder monster, huge spherical demonic red-magenta eyeball with brilliant amber blazing center and slit pupil, multiple curling violet tentacles, spiky ivory horns, drips of blood red. Each of 4 full figures isolated in their own region.
```

### Icons

[knight.png](assets/knight.png) · [sword.png](assets/sword.png) · [bolt.png](assets/bolt.png) · [potion.png](assets/potion.png) · [frost.png](assets/frost.png) · [bag.png](assets/bag.png) · [coin.png](assets/coin.png) · [key.png](assets/key.png) · [scroll.png](assets/scroll.png)

```text
Production pixel art atlas of 9 gorgeous and detailed high contrast fantasy RPG item icons isolated on true TRANSPARENT background, SQUARE image, EXACT evenly spaced 3 by 3 grid of nine separate icons. Each centered in own cell, same scale, occupies 75% of its cell and wide transparent gutters between. 16 bit gothic arcade pixel art, chunky visible square pixel clusters, deep nearly black keyline, extremely readable bold silhouette, dramatic highlights. No surrounding glow, no frame, no borders, no text, no shadows or floor.
ROW 1 left: a shoulder-up head portrait of a mysterious dark steel armored knight in a medieval greathelm, in three-quarter view facing right, glowing cyan visor slit, gold trim, flowing purple plume on helmet. ROW 1 center: a diagonal shining silver and cyan rune sword, golden winged crossguard with purple gem, blade pointing to upper right. ROW 1 right: a swirling purple and pink magic fireball comet with a bright white core and purple flames trailing to the upper right.
ROW 2 left: a round glass vial of bright cherry-red health potion with cork and gold collar. ROW 2 center: a single luminous cyan ice crystal cluster surrounded by icy fragments like frost spell. ROW 2 right: a thick brown leather adventurer's backpack with warm brassy gold buckles and pockets.
ROW 3 left: a shimmering round embossed yellow gold coin angled in perspective. ROW 3 center: a single ornate large gold skeleton key angled diagonally. ROW 3 right: an open antique rolled parchment scroll with a red seal. Every icon entirely visible, facing the viewer. Transparent outside silhouettes. Nine standalone icons.
```

### Stone

[stone.png](assets/stone.png)

```text
Square SEAMLESS TILEABLE texture for the albedo of a dark castle wall in a retro 3D pixel-art dungeon crawler. Flat unlit straight-on orthographic texture ONLY extending past every edge, no borders. A repeating pattern of six staggered horizontal courses of heavy rectangular ashlar masonry blocks, roughly three to four blocks wide per course. Broad old weathered uneven chiseled stone blocks with very subtly chipped corners. Exquisite hand-pixelled gothic dungeon texture like an old 16 bit RPG, coarsely pixelated chunky individual pixel clusters of shade, cracks, small pits, lighter narrow beveled upper edges and dark lower edges, distinct dark almost black joints. Limited palette of medieval bluish lavender GRAYS, medium gray value overall. Strong graphic shape design. No lighting gradient, no scenery, no objects, no grass, no plants, no symbols or letters. Entire image must repeat seamlessly on all sides.
```

### Floor

[floor.png](assets/floor.png)

```text
A seamless repeating tileable square albedo texture for a video game: a dungeon flagstone floor viewed directly from overhead. An evenly-spaced grid of exactly 4 columns by 4 rows of large, SQUARE medieval flagstones. Nearly black grout separating stones. Fine chipped cracks and shattered corners, uneven dark bevels and erosion at edges, pitted surface with a few flecks on it, smooth central planes with painterly pixel-art shading. 16-bit arcade hand-pixelled dark fantasy adventure game asset. Limited color palette of dark and medium cool gray and desaturated slate gray. Highly readable, distinctive square shapes with subtle variation between stones. No dirt paths, no moss, no plants, no objects, no runes, no borders. No gradient or lighting across image. NO PERSPECTIVE. Completely fill the image, edges must repeat.
```

### Props

[chest.png](assets/chest.png) · [bones.png](assets/bones.png) · [crystal.png](assets/crystal.png) · [candles.png](assets/candles.png)

```text
Transparent square PNG sprite sheet for a retro first person fantasy RPG, EXACT 2x2 grid, four individual gorgeous handmade 16-bit PIXEL ART sprites each fully visible in the center of its own quadrant, wide transparent gap between, vibrant ramped colors, chunky pixel clusters, high contrast crisp dark outlines. Viewed horizontally straight on, very slightly from above. Each asset entirely separate, at 80% size of its quadrant. Medieval gothic beautifully detailed premium pixel art.
TOP LEFT: closed wooden treasure chest, warm brown wood, studded gleaming thick gold bands and gold lock, tiny amber light leaking from crack, in three quarter view.
TOP RIGHT: small close pile of ivory medieval human skulls at different angles with a few large femur bones scattered laying around on the ground.
BOTTOM LEFT: a jagged cluster of many sharp magical violet quartz crystals growing out of a few small dark rocks, intense purple and white faceted glowing, fuchsia rim light, brightest at base.
BOTTOM RIGHT: a grouped cluster of ivory candles of varying heights burning with small orange flames on top, dripping melted wax, gothic.
No background, no people, no cast shadows, no UI or borders, no text, no tiles or floor. True transparent around each sprite.
```

### The Undercrypt title screen

[Title illustration](assets/title.png) · Original pixel-art panorama generated for the game with ImageGen. The crest, typography, menu and drifting cinders are separate live elements. The animated 3D heroes in the character creator and dungeon use procedural geometry.

```text
Create original full-bleed title-screen background artwork only for an extravagant gothic dark fantasy arcade dungeon RPG. WIDESCREEN 16:9 landscape. No lettering, no text, no UI, no black bars, no border. Exquisitely made true 16-bit pixel art, like a spectacular Japanese 1990s pixel art game title illustration with visible deliberate chunky square pixel clusters, master-level shading, layered silhouetted atmospheric perspective, inky outlines and limited vivid saturated palette. Dramatic cinematic atmosphere and powerful readable graphic shapes.
Strict asymmetrical composition: all the main subjects are in the RIGHT half, centered at x=71 percent. In the near foreground at x=71%, from y=48% to y=79%, one striking broad-shouldered lone knight seen from BEHIND, wearing ornately trimmed indigo-black plate armor with beautiful lilac highlights and gold edging, closed hornless greathelm with a flowing violet plume and a long rich blood-crimson torn cape billowing to the left. Holding a large glowing ice-cyan runic silver sword pointing diagonally down to right in right hand. Silhouetted on a stone ledge overlooking a yawning chasm. Ahead of him, RIGHT half, impossibly tall magical gothic cathedral citadel with spiky needle towers, brilliant warm orange pinpoints of torchlit windows and a glowing magenta doorway approached by a treacherous winding stone bridge emerging from the swirling purple depths. Behind the tallest spires a HUGE round luminous peach-rose full moon with a corona of bright pink vapor, at x=72%, y=31%, on a dark ultramarine and hot violet night sky ripped with vivid lavender lightning. A scattering of tiny black flying bats crosses the moon. Frame extreme edges with crumbling ruined stone arch, chains and dark rocks, burning cinders and hot orange torches, a few skulls and vivid violet crystals in foreground.
The entire LEFT 43 percent should be deeply shadowed midnight indigo, cool and quiet and low-contrast with silhouettes of ruins, thin dangling chains, dim violet drifting mist and sparse sparks, a little torch fire at the very bottom left. This gives negative space for menu text I will add later. Keep bright moon, knight, castle concentrated on RIGHT side so they can fit within the same narrow portrait crop. No type, no logo, no icons, no assembled game menu. Pixel clusters everywhere, crisp color steps, rich dark blues, radiant oranges, amethyst, scarlet and electric cyan highlights.
```

### Survival and field items

The food, colored scrolls, sealed coffers and quiver extend the original pixel patterns in [item-art.js](src/item-art.js). Vials use the ether pattern with new palettes. Wands, sealed rings and dropped equipment reuse the game's inventory patterns. The magnifier is an inline SVG path in [main.js](src/main.js).

### The Five Roads

[Landscape](src/landscape.js) draws the overworld and five skylines. [Streets](src/streets.js) builds the towns from original 3D geometry, including timber houses, market stalls, lanterns, gates and regional landmarks. The gates, windows, relics and quest objects reuse the game's own seal, stained glass, amulet and book designs.

## Character artwork

The built-in ImageGen tool generated five original transparent sheets for this pass. Each cell was split out as an individual PNG and scaled down, preserving transparency. The first four sheets share the opening paragraph below. Append the text in the corresponding section to get the full prompt. The town sheet uses a separate prompt.

The four original monsters above set the style. The other 24 species share their new artwork between battle and the bestiary. The five guardians have unique artwork in battle and retain the abilities of their base species. [Creatures](src/creatures.js) sets height, lift and hit colors for each sprite.

The three class portraits show the default designs. Dye choices, found equipment and class-specific embroidery appear on the [jointed hero models](src/hero.js). The [resident models](src/residents.js) pair each town portrait with a street costume and hand prop. Each model uses separate instanced batches for the head and body.

### Shared direction for sheets 1–4

```text
Production sprite atlas for Rogueslop, an original gothic dungeon crawler. A wide 2:1 landscape transparent PNG. EXACTLY EIGHT separate pixel-art enemy sprites arranged in two aligned rows of FOUR, equal square cells, centers at 12.5%, 37.5%, 62.5%, 87.5% width, 25% and 75% height. Each is one fully visible figure, whole body from head to toes, including tips, wings, weapons and tail. Fit each within the central 83% of its square with ample invisible padding between figures and along outer edges. Absolutely NO background, floor, cast shadow, fog, floating particles, tiles, boxes, borders, words, dividers, swatches or labels. True alpha transparency. Every sprite isolated, no contact or cropping.
Style target: exquisite hand-pixelled 16-bit gothic arcade bestiary. Distinct, dynamic attack-ready silhouettes facing the viewer or turned slightly three-quarter toward viewer. Fierce expressive eyes, crisp dark plum-black contour, intricate little clusters of stepped highlights and reflected colored light on armor, fur, scales, cloth and bone, bright saturated jewel tones, hot gold key light from upper left, violet rim light, deep inky shadows, punchy contrast. Visible chunky square pixels, spectacular polished pixel illustration, no blurry gradients, vector shapes, flat icons, 3D models or overly cute chibi. Match detail and craft equally across all eight, no repeated bases. Each sprite must still read at 90 pixels tall.
```

### 1. Early encounters

[thief](assets/thief.png) · [adder](assets/adder.png) · [beetle](assets/beetle.png) · [seer](assets/seer.png) · [ant](assets/ant.png) · [emu](assets/emu.png) · [kestrel](assets/kestrel.png) · [hobgoblin](assets/hobgoblin.png)

```text
TOP ROW left to right:
1. Gilt Jackal, a wiry anthropomorphic jackal thief with tall black ears, tawny muzzle, gleaming turquoise eyes, purple hood and ragged mantle, sneaking with a bulging clutched gold coin pouch and short curved dagger.
2. Glass Adder, a jade and turquoise translucent viper poised in elegant S-shaped coils, faceted glass scales, coral eyes, delicate forked red tongue, ivory fangs. No hood or rattle.
3. Rust Maw, a huge front-facing armored rhinoceros beetle with six segmented legs, a great ore-crushing forked horn, cyan pinpoint eyes, chipped red-orange iron shell with bronze rivets.
4. Ash Seer, sinister floating sorcerer masked by a black hollow cowl, one blazing orange eye, ceremonial gold antlered tiara, torn wine and violet robes disintegrating into wispy ends, hands raised holding ember magic.
BOTTOM ROW left to right:
1. Giant Ant looming toward the viewer, deep red lacquered chitin, amber striped raised abdomen, elbowed antennae, six pointed legs, oversized open sickle mandibles.
2. Battle Emu, a shaggy charcoal brown flightless emu bird sprinting toward us, long muscular gold legs with three talons, scruffy russet feather coat, intense blue head with narrow black beak, no arms.
3. Kestrel, small fierce diving falcon, symmetrical upraised copper wings with cream speckles, blue slate tips, sharply hooked beak, golden talons lunging toward viewer.
4. Blood-red Hobgoblin warrior with long pointed ears, a tall orange mohawk, blue face paint, battered patchwork iron armor and spiked mace lifted in its right hand.
```

### 2. Denizens of the middle floors

[orc](assets/orc.png) · [zombie](assets/zombie.png) · [snake](assets/snake.png) · [nymph](assets/nymph.png) · [centaur](assets/centaur.png) · [fungus](assets/fungus.png) · [mimic](assets/mimic.png) · [ice](assets/ice.png)

```text
TOP ROW left to right:
1. Orc raider, brawny olive green, big lower ivory tusks, shaved scalp with black topknot, leather harness, dented bronze shoulder plate, gripping a heavy iron cleaver with jagged edge.
2. Zombie grave digger lurching forward with one hand clawing out at us, pale blue-green skin, one luminous lime eye, crooked jaw, soil-stained tattered brown overcoat, broken shackles, no gore.
3. Rattlesnake poised to strike, triangular head, open jaws with long ivory fangs, dry ochre and orange diamondback scale pattern over muscular coils, very visible upturned segmented golden rattle on the side. No cobra hood.
4. Nymph, a beautiful mischievous adult forest thief, graceful pointy ears, wild pink flower hair, fully clothed in layered teal leaf armor with violet cape, one arm clutching a stolen potion bottle with a cork, taking a nimble leaping step.
BOTTOM ROW left to right:
1. Centaur archer, chestnut stallion lower body with four horse legs, muscular human torso in green and gold armored tunic, dark windblown hair, bow drawn with arrow, seen three-quarter to show the equine body and all hooves.
2. Violet fungus, a malevolent giant magenta toadstool with luminous lavender spots, golden glaring eyes beneath the mushroom cap, dense glowing pink gills, ivory trunk with purple root tentacles squirming in all directions.
3. Mimic, a ferocious living treasure chest, brown wood and ornate gold bands, lid gaping upward with rows of vicious ivory fangs, a purple prehensile tongue lolling toward us, crimson eyes, tiny claw feet.
4. Ice Monster, a towering humanoid golem made from jagged translucent blue glaciers, a carved angular face with glowing white eyes inside, massive crystalline fists, sharp frozen pauldrons and shards of ice down its back. Entire figure standing on two heavy ice feet.
```

### 3. Deep dungeon monsters

[troll](assets/troll.png) · [phantom](assets/phantom.png) · [yeti](assets/yeti.png) · [wraith](assets/wraith.png) · [vampire](assets/vampire.png) · [griffin](assets/griffin.png) · [medusa](assets/medusa.png) · [dragon](assets/dragon.png)

```text
Leave generous transparent gutters. These are eight independent subjects. TOP ROW left to right:
1. Regenerating swamp troll. Massive hunchbacked mossy green brute with a very long warty nose, huge expressive pointed ears, uneven teeth, tangled moss and little shelf mushrooms on its back, apelike knuckles scraping the ground. No weapon.
2. Vanishing phantom. An eerie pale white porcelain mask with blank sapphire tears and two long grasping spectral hands, wrapped in elegant flowing icy mint and spectral seafoam veils. Its lower body curls up into a single long ghostly tapered wisp. No armor.
3. Snow yeti. Formidable shaggy snow-white ape with indigo face, visible curling black ram horns, a wide roaring mouth with four tusks, two massive fur-covered arms raised to pound its chest, broad hairy feet.
4. A sinister revenant wraith: floating, tall and slender, an iron black hood and ragged purple velvet robes, green pinprick eyes in a shadow face, bony skeletal hand holding a single crescent-bladed scythe, chains with tiny gold hourglass, shredded purple tendrils instead of feet.
BOTTOM ROW left to right:
1. Aristocratic vampire count, porcelain pale sharp face with pointed ears, swept black hair with white streak, exposed white fangs, crimson eyes, raised claw hand, huge flared red lined black cape with a high collar and a jeweled gold clasp, dark embroidered suit and elegant knee boots.
2. Mighty griffin leaping toward us, amber eyes and hooked golden eagle beak, proud white feathered eagle head, two arched raised feathered gold wings, tawny lion body and curling tufted tail, forelegs with outstretched talons.
3. A gorgon. Powerful adult female archer with a crown of living emerald snakes hissing in different directions around her face, glowing chartreuse eyes, green skin, ornate bronze breastplate covering her torso, holding a bronze bow, a long coiling turquoise-scaled snake tail instead of legs.
4. A ferocious classic crimson fire dragon crouched on four clawed feet, facing the viewer with black swept horns, opened leathery wings tucked high, long heavy coiled red tail, golden belly plates, orange fire glowing INSIDE the snarling jaws.
```

### 4. Road guardians and class portraits

[iris](assets/iris.png) · [kilnking](assets/kilnking.png) · [cantor](assets/cantor.png) · [widow](assets/widow.png) · [wyrm](assets/wyrm.png) · [vanguard](assets/vanguard.png) · [arcanist](assets/arcanist.png) · [reaver](assets/reaver.png)

```text
This sheet contains FIVE full-body unique relic guardians, followed by THREE hero head portrait icons. No clipped tips, no overlap, leave empty gutters between figures.
TOP ROW left to right, four imposing full body bosses:
1. The Last Iris, a gigantic single amber slit-pupil eye in a blooming burgundy and violet iris flower with luminous turquoise petal tips, an ornate golden thorn crown with tall prongs, curling thorny vines dangling below it. No other eyes or body.
2. The Kiln King, a huge muscular charcoal troll blacksmith monarch wearing a great molten gold crown and ancient smoke-black iron plate armor seamed by glowing lava, his chest a roaring iron grate furnace, fiery forked beard, massive forge hammer beside him, heavy iron boots.
3. The Snow Cantor, a tall elegant icy crystalline choir spirit with a spiked silver crown, white faceted singing face and glowing cyan eyes, choir robes of cascading blue ice shards, delicate hands raised to conduct an orchestra, icicle organ pipes fanning behind her.
4. The Mirror Widow, regal gorgon queen in burgundy and rose gold armor, ivory porcelain mask with a crack, glowing magenta eyes, hair made of silver snakes tipped with red jewels, coiled serpent tail of mirrored silver and crimson scales, a halo of six floating crimson mirror shards.
BOTTOM ROW left to right:
1. The Eclipse Wyrm. Full body of a mighty dark purple and black celestial dragon with huge curled horns of gold, four claw feet, raised black wings with violet star-speckled membranes, luminous amethyst maw and eyes and a thin golden solar eclipse ring behind its head. Within its own cell only.
2. Knight class portrait ICON. Head and shoulders bust only, face entirely hidden in a polished medieval indigo steel great helm with elaborate gold trim, vertical visor slits, flowing deep crimson feather plume, glowing narrow aqua eyes and red scarf. Turned slightly to the right.
3. Arcanist class portrait ICON. Head and shoulders bust only, a mysterious mage wearing a large crooked purple wizard hat with bright turquoise diamond stone and gold band, floppy folded tip, high purple collar, no visible features except two glowing cyan eyes inside perfectly dark face shadow. Turned slightly to the right.
4. Reaver class portrait ICON. Head and shoulders bust only, an enigmatic dual-wielding assassin with a crimson cowl, blackened steel cheek plates, gold diamond forehead clasp, dark red scarf masking lower face and fierce ice-blue eyes in dark shadow. Turned slightly to the right. All three icons have fully transparent surroundings and a tapered bottom silhouette. No circle, frame or badge.
```

### 5. Town residents

[pip](assets/pip.png) · [rusk](assets/rusk.png) · [sen](assets/sen.png) · [fenn](assets/fenn.png) · [ashka](assets/ashka.png) · [yara](assets/yara.png) · [calia](assets/calia.png) · [oona](assets/oona.png) · [amara](assets/amara.png) · [toll](assets/toll.png) · [rowan](assets/rowan.png) · [hob](assets/hob.png) · [ivar](assets/ivar.png) · [vesper](assets/vesper.png) · [lyra](assets/lyra.png)

```text
Generate one game-ready transparent PNG sprite atlas for an original fantasy adventure RPG. Wide landscape 5:3 ratio. Exactly 15 distinct meticulously detailed 16-bit pixel-art head-and-shoulders portraits in a rigid grid of FIVE columns and THREE rows. Five faces in each row. Each portrait isolated in its own equal square cell, with generous clear transparent space around each portrait. Centers at 10%,30%,50%,70%,90% of width, at 16.67%,50%,83.33% of height. Use only 80% of the cell for the portrait. Entire headgear and hair visible. Show bust down to shoulders with bottom silhouette tapered, looking slightly to the left or toward us, expressive faces with distinct personalities and facial structures. Hand pixelled gothic fantasy arcade game art with crisp dark inky plum pixel outlines, jewel-toned costumes, bright glints of gold, warm highlights from the top left and cool reflected violet light on shadows. Sophisticated compact pixel clusters and deliberate stepped edges, detailed enough for a character dialogue screen but bold enough to read as small icons. NOT a character lineup. No background, border, medallion, frames, boxes, words, labels, hands, text, glow or divider lines. Real alpha transparency everywhere outside the fifteen portrait silhouettes. No overlap, no cut off hair.
Top row from left, five merchants:
1. Cheerful freckled young adult man with chestnut curls, green cap with long white feather and brass badge, green doublet.
2. Stocky tan older man with thick copper mustache, soot-streaked red hair, brass goggles on the brow, orange leather smith's apron.
3. Dark brown skinned woman with high cheekbones, navy hair, cyan turban with an amber jewel, gold earrings and blue fur-trimmed cloak.
4. Pale slender man with long red hair tied back, burgundy broad brimmed cavalier hat with a red rose on it, neatly trimmed goatee, crimson coat.
5. Brown skinned woman with dark wavy hair, violet hood with gold coins and a crescent clasp over the brow, purple robe.
Middle row from left, five innkeepers:
1. Smiling dark brown skinned woman with black hair in two long braids, white kerchief, a sprig of green leaves and a saffron gold shawl.
2. Stout fair skinned woman with a huge curly ginger bun with red bandana, freckles, rosy cheeks and white blouse under a red bodice.
3. Tan older matron, silver hair in a long single braid, rounded nose, fluffy white fur collar and indigo cloak.
4. Smiling brown skinned woman with voluminous curly dark hair with a pink flower on one side, pearls and fuchsia shawl.
5. Kindly elderly innkeeper man with very pale skin, fluffy silver beard and walrus mustache, short violet nightcap and a royal blue dressing gown.
Bottom row from left, five quest givers:
1. A weathered old tan bell keeper, long silver beard, pointed evergreen hat with a brass bell dangling at the crooked tip, moss robe.
2. Broad dark haired female foundry master, dark brown skin, hair shaved on the sides in a short central crest, brass welding visor pushed up above the forehead, leather and heavy brass armor.
3. Stoic fair lighthouse keeper man, shaggy ginger beard, black eye patch, mustard yellow fisherman's cap, heavy navy coat.
4. A slim young adult androgynous court musician with tawny skin, swept white-blond hair, pink and plum jester cap with bells, white ruffed collar, velvet purple clothing.
5. Mysterious adult female astronomer with long straight white hair, light olive skin, upright crescent gold circlet with central amethyst and high midnight-blue star-patterned collar.
```

### Ranger and Oracle

[The Ranger](assets/ranger.png) and [the Oracle](assets/oracle.png) share a transparent sheet generated with built-in ImageGen. The two square cells were exported at 184 pixels. The quiver, longbow, hood, feather, crescent and robes are original geometry in [hero.js](src/hero.js). The five machines, ground markings and atmospheric particles are rendered in code.

```text
Create a single 2:1 horizontal sprite atlas with two isolated transparent PNG gothic fantasy class portraits in the same high-end 16-bit pixel art style. Two equal square cells side by side, each containing one complete separate centered shoulder-up bust, each with narrow fully transparent margins on all four sides. Left portrait center x 25%, right portrait center x 75%. Leave a clear transparent vertical gap down the middle. Readable at 64 px. Both are faceless heroes in three-quarter view looking to the right, with luminous narrow cyan eyes set in absolute black shadow, and no other facial features. Rich clustered pixels, thin dark plum outlines, precise angular silhouettes, metallic gold and amethyst edge highlights, jeweled reflections, limited color palette, finely shaded. Left cell: a green woodlands Ranger with forest green pointed folded hood, a long golden hawk feather, intricate brass oak-leaf brooch, brown leather cowl, strap and a short quiver of beautifully fletched arrows protruding above the left shoulder. Right cell: a white-and-midnight blue Oracle priest with elegant high white hood and gold filigree collar, a golden crescent-shaped floating crown over the hood, a glowing third eye jewel in brilliant turquoise set in the gold forehead ornament. Entire crescent visible inside the cell. Cropped at the chest with tapered lower silhouettes. No text, frame, border, logo, glow outside the silhouettes, stray pixels or background.
```

### Apotheosis

The wilderness diorama, houses, mirror towers, ponds, mountains, carts and gateways use original instanced Three.js geometry in [atlas3d.js](src/atlas3d.js). The rain, rising waterfalls and lift use procedural geometry and GLSL in [afterworld.js](src/afterworld.js). No additional image files are loaded. The Ferryman and Seraph adapt the Ranger and Oracle portraits above with CSS tints. Their in-game figures add an oar, a brimmed hat and feathered wings in [hero.js](src/hero.js). The bestiary reuses the existing creature art with a CSS parchment treatment.
