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

### Survival sprites

The Gilt Jackal, Glass Adder, Rust Maw and Ash Seer use original mirrored pixel masks and custom palettes in [denizens.js](src/denizens.js). The food, colored scrolls and sealed coffers extend the original pixel patterns in [item-art.js](src/item-art.js). Vials use the existing ether pattern with new palettes. The inventory and WebGL scene draw from the same patterns. These additions require no external art or licenses.

### Bestiary and field items

The twenty additional creature portraits use original code-drawn silhouettes, pixel details and individual palettes in [creatures.js](src/creatures.js). Each 48 × 48 texture also illustrates the bestiary. The quiver extends [item-art.js](src/item-art.js) with an original 16 × 16 pattern. Wands, sealed rings and dropped equipment reuse the game's own inventory patterns. The magnifier is an inline SVG path in [main.js](src/main.js).

### The Five Roads

[Landscape](src/landscape.js) draws the overworld, five skylines and fifteen resident portraits with original pixel shapes and palettes. [Streets](src/streets.js) builds the towns from original 3D geometry, including timber houses, market stalls, lanterns, gates, regional landmarks and villagers. The gates, windows, relics and quest objects reuse the game's own seal, stained glass, amulet and book designs. All of this art is generated locally.
