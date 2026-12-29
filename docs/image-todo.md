# Image todo (for the image agent)

Items that need painted art. Each is playable today with a placeholder, so nothing here blocks the game.
Style: the soft storybook look in `docs/island-art.md` and `docs/interior-art.md`. No outlines.

## Bedtime books (Pip's house)

Four new books were added next to "One Little Star". Today their pictures are plain generated skies
(`paintPlaceholderPage` in `stories/pips-island/bedtime.js`). Each needs one cover and five page paintings,
square, 616 × 616, laid out in an atlas like `star-pages` (two columns, 627 px pitch, 6 px margin).
One line per page, the text is in `script.json` under `pip.book.<id>`.

| Book | id | Cover | Pages (one picture per line) |
| --- | --- | --- | --- |
| The Sleepy Moon | `moon` | A tired round moon yawning over a hill | 1 Moon in a big sky. 2 A soft cloud as a pillow. 3 Wind humming, music notes in the air. 4 Moon with one eye closed. 5 Moon asleep, stars around it |
| Little Crab's Shell | `crab` | A small crab in a shell far too big | 1 Crab in a huge shell. 2 Rolling and tipping on the sand. 3 Crab a little bigger under the moon. 4 Shell fits perfectly in the morning. 5 Crab tucked into the shell at night |
| The Brave Little Boat | `boat` | A small boat on a calm sea | 1 Boat looking at the horizon. 2 Waves and wind, splashes. 3 A lighthouse winking. 4 Harbour lights ahead. 5 Boat rocking at the dock at night |
| Poppy Puffin's Big Jump | `puffin` | A young puffin at a cliff edge | 1 Poppy on the cliff top. 2 Her tummy flipping (curly lines). 3 Wings open, whispering. 4 Flying over a sparkling sea. 5 Poppy asleep in her burrow |

Hook-up once painted: add the atlases to `art/manifest.json`, then replace the placeholder branch in
`showBookPage` (`bedtime.js`) with an atlas draw like the star book. Also wanted: a small painted
cover for each book on the "Pick a book" shelf (`#library`, 3:4, today a coloured gradient).

## Clearing the path (see `docs/path-clearing-design.md`)

- The rockfall pile on the island's west side now has about 120 rocks (the `mossy-rock` sprite, scaled and
  flipped). Wanted: 3 to 4 more rock sprites (big flat slab, tall boulder, small pebbles, a mossy one) so
  the heap stops looking repeated.
- A "cleared" pass look: the same spot with a few leftover pebbles and a worn trail.
- Work-poses for the clearing game: Digby tunnelling under a rock, Grandpa Crab chipping with his claws,
  Hazel rolling a rock, Pearl nudging a rock with her nose, Mama Duck's ducklings carrying pebbles,
  Captain Puff flying over to scout.
- Dust puffs and a small "rock wobbles" strip (3 frames).

## Fixes from the Day 3 playtest (Dec 2026)

Everything below is playable today with a stand-in. Do them in this order, one file at a time. Keep each
painting's size, layout and walkable areas identical to the current file, because the game's collision
shapes are traced from the existing paintings.

1. **Lighthouse interior, daylight, beacon unlit** (`lighthouse-terrain`, 600 × 450 scene). Same layout:
   telescope left, brass lamp centre, keeper's book right. The current painting reads as night while the
   isle outside is bright. Sun through the window, the lamp cold and dark.
2. **Puffin Isle sea** (`isle-back-terrain`). Repaint in the cove's bright turquoise, with the pale shallow
   ring around the island. The game currently washes the old grey-green painting with an overlay
   (`drawIsleWater` in `isle.js`). Once this is painted, remove that function.
3. **Shellstrand arch pool** (`strand`). Give the Turtle Lagoon arch pool a clear water edge where the sand
   ends. The walkable edge is now `strandSand` in `shore.js`, so keep the shoreline close to it.
4. **Bath scene** (`puff-tub`, 3 : 2). Optional: two more frames of the puffling with different wing and
   head positions, and one muddy version with mud patches on the feathers. The scrub game
   (`drawBathFrame` in `pufflings.js`) currently sways one still painting and draws the mud on top.
5. **Evening island** (island terrain). A dusk grade for the picnic and bedtime. Every day now ends with
   a walk home through the evening, Days 2 to 6.

## Moonwake Cove and the lighthouse set (Dec 2026 playtest)

Marc: it is confusing that the lighthouse is dark, then Pip sails to Moonwake Cove and it is still daytime on
Puffin Isle in between. Moonwake also looks "crazy", not chill and painterly. Every painting in the beacon
set is a neon night scene, while the isle around it is bright day. Fix: repaint the whole set in the same
warm golden-hour daylight as the rest of the game. "Dark" then means the lamp is unlit, not night.
Keep every size, layout and walkable area the same as the current file (the collision shapes are traced
from them). Soft and painterly like the island: muted colours, no glowing trails, no neon cyan or violet,
no glitter.

The problem is the painting style, not only the colours: match the island's soft 2.5D storybook look
(see `docs/island-art.md`), as if the same artist painted it.

- [x] **Lighthouse interior, lamp unlit** (`beacon-dusk.webp`, 2400 × 1800): the same as item 1 of the
   Day 3 list above. Sunlight through the windows, a blue daytime sea, the brass lamp cold.
- [x] **Lighthouse interior, lamp lit** (`beacon-lit.webp`, 2400 × 1800): the same room by day with the lamp
   glowing warm. It fades in when Pip lights the beacon.
- [x] **Moonwake Cove beach** (`beacon-moonshore.webp`, 2400 × 1800): the same layout (stone arch at the back,
   three shell-ringed pools, the jetty and the little boat at the bottom). Late-afternoon sun, pale
   golden sand, calm blue-green water, a pale daytime moon low in the arch so the name still fits. Pools
   clear and soft, not glowing. Leave out the glitter trails across the sand.
- [x] **Telescope view** (`beacon-horizon.webp`, same size): the sea at golden hour, the two rocks and the
   arch, whales far off, a pale moon in the arch.
- [x] **Whale panel** (`beacon-whales.webp`, same size): the mother and calf whale in calm sunlit water by
   the arch. Gentle, not glowing.

- [x] Delivered all five daytime WebPs at their original dimensions. Both lamp states share one four-view room mosaic. The beach uses four views too. Foam, shell spacing and distant clouds vary slightly. The whale tail is smaller within the same telescope target. Check the three pools and boat in play.

## High Pass ground (Dec 2026 playtest)

Marc: the High Pass background looks fuzzy next to the rocks, pines and friends drawn on top of it.
`highland-terrain.webp` is 2550 × 3900 for a 1700 × 2600 scene (1.5 px per unit), and it was clearly
enlarged from a smaller painting, so it has no fine texture.

Repaint it as a **mosaic** (see "Resolution and mosaics" in `docs/interior-art.md`): plan the whole
climb once, paint overlapping views from bottom to top (sea of clouds and pine switchbacks, the gorge,
the grassy crown), and join them along natural edges like ridges and the gorge rims. Target 3400 × 5200
(2 px per unit), delivered as one WebP. The game can split it into tiles if phones need the memory.
Keep the layout exactly the same as the current painting: the trail, the gorge and its rims, the
waterfall and stream, the nooks and the crown. The walking areas are traced from it. Then match the
palette back to the current painting, and update `scale` for `highland` in `art/manifest.json`. Check the
two edge strips (`highland-north`, `highland-south`) still join it cleanly.

- [x] Delivered 3400 × 5200 at scale 2. Twelve overlapping views add grass, stone and trail detail over the original contours. Compared both feathered edge strips against the new terrain. Fine tufts and petals differ. The full decoded ground needs about 67 MiB.

## High Pass props (Dec 2026 playtest)

Both sit on the High Pass ground, so paint them together with the ground mosaic above and match its
light, palette and texture. Keep the transparent background, and keep each sprite's footprint
(the `draw` box in `art/manifest.json`) so walking and tap areas still fit.

- [x] **Echo Falls** (`echo-falls` in the `echo-art` atlas, drawn 208 × 152 at 1202, 1186): Marc says it
   looks pasted on top of the ground. Repaint it in the soft storybook style: a small waterfall
   spilling over mossy rocks into a pool, with the cave opening behind the water. Feather the base
   into the grass and stream so it sits in the ground instead of on it.
- [x] **Starbell Hollow gate** (`garden-gate` in the `visits` atlas, drawn 124 × 106): Marc says the old
   shut gate looks bad. Repaint it as a small, old wooden garden gate in a mossy arch with flowers.
   It needs two states: shut tight (Day 4) and open (once the hollow opens). It now stands on the
   grass west of the trail at 500, 372, so it no longer needs a path leading to it.

- [x] The High Pass terrain and north strip now have a recessed mossy bank and worn stone threshold underneath the arch. The gorge and stream banks continue into Echo Falls. Both atlas rectangles and draw boxes are unchanged. The open gate remains in `visits`. The matching shut gate has its own `garden-gate-closed.webp` and manifest entry to preserve atlas size.
- [ ] Code follow-up needed in `storybook-art.js` and `drawGardenGate` to load the closed atlas on the High Pass, select it until `hollowOpen()`, and key the cache by state. Keep the return gate open.

## Evening versions of the outdoor places (Dec 2026 playtest)

The walk home at the end of each day is now free: Pip can wander back up the High Pass, into the cove,
the deep or the Downs before bed. Only the island has an evening painting (`island-terrain-dusk`), so
the other places stay in daylight while the island glows at dusk. Paint an evening version of each
outdoor ground, the same size and layout as the day one, with the same golden-dusk light as
`island-terrain-dusk`: the High Pass (`highland-terrain`, together with its new mosaic), Seagrass Cove
(`cove-back` and `cove-top`), Puffin Isle (`isle-back` and `isle-top`), the Deep (`deep-terrain`) and
Heather Downs. Hook-up: fade them in over the day ground the way `drawIslandGround` does with the island.

- [x] Delivered 19 evening terrain layers, each with a `-dusk` manifest key. These cover the two High Pass approaches and climb, the Hollow, both layers each of Seagrass Cove and Puffin Isle, the Deep, Heather Downs with four crossing tiles, Gannet and the vale, and the island’s north, west and shore inserts. Sunset Bluff already has sunset light. All use the daytime geometry. The two shore overlays and inset retain identical alpha masks.
- [ ] Code follow-up for evening travel. In `loadStoryGround`, use the day key for placement, feathering and south-strip detection. Fade the matching layers together, including `paintHeadland`, and dim the foreground props with them. Load only the current scene’s layers to limit memory.

## Starbell Hollow (Dec 2026 playtest)

Marc: Starbell Hollow doesn't fit with the rest of the island. It looks like it's floating in the sky, and
something about the art is off. What's wrong with `meadow-terrain.webp` (3840 × 2880, a mosaic of the
original 1448 × 1086 layout):

- **It floats.** A flat lawn with a cliff rim, cut out against blue sky and clouds. A "hollow" should feel
  tucked away: a sheltered dip in the hills, closed in on every side.
- **It reads as a diagram, not a place.** Straight overhead, with neat symmetrical loops of path meeting in
  the middle. The island is seen from a gentle angle with paths that wander.
- **The grass is a different material.** Streaky, very saturated yellow-green brush strokes, unlike the
  island's soft, even grass.
- **The props don't match it.** The cherry trees, birches, bush, rocks and log (`meadow-props`) are
  painted crisply in the island's style, so they sit on top of the ground like stickers.

Repaint: a small, secret valley just over the crown of the High Pass, at golden hour. Grassy slopes, old
pines and mossy rocks rise all around the edge, where the sky is now. Blossoms here and there. The pond
sits in a soft hollow. The paths are worn trails that wander between the bells and the pond. Paint it
from the same gentle angle and in the same grass and light as the island and the High Pass, so walking
through the gate feels like walking into a corner of the same hillside.

Keep the layout so the game still fits: the walkable outline (`meadowEdge` in `meadow.js`) becomes the
foot of the surrounding slopes. The pond stays in the same place and shape (`meadowPool`). The three bell
spots (`bells`) and the gate at the bottom (`meadowGate`, where Pip comes in from the High Pass) stay
where they are. Leave open grass where the props stand (`plantMeadow` lists them), because they are
drawn on top. Same size, 3840 × 2880.

- [x] Delivered a 3840 × 2880 nine-view valley mosaic. The sky is now a grassy bank. Worn trail edges, plant groupings and individual pond reeds vary. The return arch has a recessed earth bank and stone threshold aligned with the gate at (1138, 1612). No collision data changed.
