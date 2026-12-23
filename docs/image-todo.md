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
