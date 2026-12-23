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
