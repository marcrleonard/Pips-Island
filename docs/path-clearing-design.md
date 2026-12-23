# Clearing the path: a game where the friends work together

Status: **built** (`stories/pips-island/clearing.js`), as the first required mission of Day 6 (option A). Fern and Bramble are not in the first version; the six helpers are the ones painted in `pass-helpers`. Marc's idea, from playtest feedback: a team game where the player
orchestrates the animals, each doing the work they are best at, to clear the rockfall in the western pass.
The pass is now walled by a big heap of rocks on Days 1 to 5 (about 120 rocks, `addRockfall` in `west.js`).

## When it happens

| Option | Why | Why not |
| --- | --- | --- |
| **A. First mission of Day 6 (recommended)** | The west is the Day 6 place, so this is the gate to the day. Everyone is on the island, and the pile is right there. Day 5 can end with a distant rumble as a teaser. | It is the *first* mission of the day, not the last. |
| B. Last mission of Day 5 | Matches "last mission of the day". Day 6 then opens because Pip earned it. | Day 5 ends underwater, far from the rocks. Marina's ending is already a strong close. |
| C. Last mission of Day 1 | The whole island cast is together at the picnic. | The rocks have no story reason yet, and it crowds an already full day. |

Whichever is chosen it is **required** (the pass opens only when it is done), with no fail state and no timer.

## How it plays

The camera pulls back to the rock heap. A row of friend portraits sits along the bottom. Bramble reads the
directions out loud first (one voiced line), and every button is a simple word.

1. Tap a **friend**, then tap a **rock**. The friend walks over and does their job.
2. Every rock shows a small picture of what it needs. Tapping the wrong friend is never a loss: they say a short
   kind line ("That one is too heavy for me, try Hazel!") and the right friend glows.
3. Some rocks need two steps in order, which is where the teamwork comes from (loosen, then roll, then sweep).
4. When the last rock is gone, everyone cheers and the trail is open.

| Friend | Job | The rock needs |
| --- | --- | --- |
| Digby the mole | Tunnels under and loosens | "Stuck deep" (dirt around it) |
| Hazel the hedgehog | Curls up and rolls it away | "Round and loose" (after Digby) |
| Grandpa Crab | Chips big ones into small ones | "Cracked" |
| Mama Duck's ducklings | Carry the small pebbles away | "Small pebbles" |
| Fern the mouse | Squeaks a rhythm so everyone pushes together | "Heavy" (needs two friends) |
| Captain Puff or Bramble | Fly up and point at the rocks that are loose | A rock that is "hidden" until spotted |
| Pearl the seal | Nudges rocks into the sea | "Next to the shore" |

About 6 rock groups of 2 to 3 steps each is plenty (5 to 7 minutes for a 7-year-old).

## Build notes

- New file `stories/pips-island/clearing.js`, same style as `recipe.js` mini-games (canvas overlay plus `recipeButton`).
- State: `S.home.clearing = {done:[group ids]}` so it survives a reload. Add it to `save.js`.
- After it is done, `S.day<6` rock checks (`rockWall`, `addRockfall`, `pip.west.blocked`) should use a
  `S.home.pathClear || S.day>=6` flag instead of the day alone.
- New voiced lines (script.json): intro, one praise line per friend, one kind-correction per friend, the cheer.
- Art needs: see `docs/image-todo.md`, "Clearing the path". The game works with the existing friend sprites first.
