# Main island art checks

Use Hazel’s cottage as the daylight reference for buildings and Digby’s entrance as the reference for grass and moss meeting the ground. Keep the island paintings at their existing resolution for small adjustments.

## When to scroll and when to change maps

Keep scrolling while Pip can see his next steps. A hill, a bend, a bridge or a new job can all stay in the same view. Use overlapping art tiles if the walk outgrows one painting. A tile boundary alone is no reason to stop walking.

Change maps where the next view is naturally hidden or the way Pip moves changes. On the north route the mist marks the climb. Keep the switchbacks, bridge and crown together so Pip can see what he climbed. The waterfall hides Echo Falls. At the summit the flowering arch frames the way into Starbell Hollow.

For two outdoor maps on the same island, follow the North Path example. Carry grass and the trail right off the edge on both sides. Keep the slope, walking direction, path width and colours close. Leave the coastline beside the trail. A freestanding gate on a beach reads as a portal.

![The west trail running off the edge above Hazel’s cottage](screenshots/west-trail.jpg)

![Continuous Day 6 view across the inlet and the mill road](screenshots/heather-crossing.jpg)

Heather Downs and the main island scroll together on Day 6. Four overlapping headland tiles join two detailed landscapes. Keep at least one source pixel per world unit on both axes. Aim for 1.35 or higher on walking paths at normal desktop zoom. Check the loaded assets against their world bounds in the art manifest. These ratios refer to world units, so high-DPI devices may still upscale the paintings.

| Tile | Source pixels | World size | Pixels per unit |
| --- | ---: | ---: | ---: |
| Inlet | 1825 × 862 | 1060 × 500 | 1.72 |
| Trail bend | 1472 × 1069 | 1060 × 770 | 1.39 |
| Sea cliffs | 1418 × 1109 | 1060 × 830 | 1.34 |
| Wheat fields | 1472 × 1068 | 1240 × 900 | 1.19 |

Check the overlapping grass below the cottage and the last outcrop against the island water at gameplay zoom. The masks in `featherLand` follow those features. Keep the same camera, active walk, minimap and audio fade across the bend. Test a single tap across the join in each direction and reload a save halfway along the trail.

### Starbell Hollow and the mountain approaches

![The spring and path in Starbell Hollow](screenshots/starbell-spring.jpg)

The 2400 × 1800 meadow uses a 3840 × 2880 painting. Its nine pieces were aligned to the original 1448 × 1086 layout, with 80 layout pixels of horizontal overlap and 60 of vertical overlap. The southern trail is part of that mosaic. Adding the former low-resolution overlay back would soften the entrance. Keep the spring, bells, exits and trees in their original layout coordinates.

Each Highland approach combines three overlapping paintings into one WebP before shipping. The 2760 × 1002 northern strip and 2760 × 710 southern strip span 1700 world units, enough for the 1.62× desktop camera. The original mountain between them stays in place. Check both ends with the mist lifted.

The island’s North Path uses a single 1656 × 849 detail painting. It covers only the visible middle of the old strip, from x=340 to 964 of the original 1447 × 320 layout. Keep its bounds and feathering in world coordinates so the path lines up with the sign, walking gap and minimap. Leave the neighbouring beaches alone.

### Check a crossing in the game

1. On the first morning, walk up to the obstacle. Check that the destination is suggested and the reason to wait is clear.
2. On the first open day, tap the far end of the painted trail and walk back from the other side. Pip should arrive on the continuation of that path with room to turn around.
3. Compare the playable ground, minimap and view on a wide and a tablet-sized screen. Check for old beach edges or scraps of water across the path. Check nearby pickups after a shoreline moves.
4. For every sparkle, tap the star and the object from a distance and up close. Aim the walk at the usable spot even when the star is above it. Hide the star while the action is unavailable or finished. A repeating star should repeat its action.

## Pip’s cottage

The current version keeps the teal door, brass star, single window and low turf roof. The short stone path leads into the southwest orchard. Keep this version at its current brightness. Pip’s plaster and chimney are a little lighter, but the contrast and size are close to Hazel’s.

| Exterior | Mean brightness | Contrast (standard deviation) | Dark tenth | Light tenth | Drawn width × height |
| --- | ---: | ---: | ---: | ---: | ---: |
| Hazel | 140.0 | 40.5 | 87.6 | 197.5 | 123 × 108 |
| Pip | 145.4 | 39.8 | 94.5 | 202.3 | 126 × 106 |

Pip averages 5.4 points brighter on a 0–255 scale. The contrast differs by only 0.7 points. The darker doorway and small warm window should still read clearly against the plaster. Avoid a global contrast filter or a new painting to correct this small difference.

## Repeating the comparison

1. Use the sprite rectangles for `hazel-cottage` and `pip-cottage` in [the art manifest](../stories/pips-island/art/manifest.json). Resolve the atlas filenames there.
2. For pixels with alpha at least 230 out of 255, calculate encoded sRGB luma as `0.2126 R + 0.7152 G + 0.0722 B`. Report the mean, population standard deviation, and 10th and 90th percentiles. This compares the painted surfaces without terrain, shadows, sparkle or HUD.
3. Compare both in the running game at the same zoom, with Pip clear of the buildings so neither fades. Check the roof edge, scale, shadows at the steps, and how bright the windows feel against the neighbouring grass. These measurements describe the current art, not a rigid target.

## Interaction cues

- The red mailbox sits on the left branch. Its flag rises when a letter is waiting at Bramble’s desk and lowers when the desk has no new mail. Keep the box, flag, branch steps and oak fading together. Only the desk offers letters. Keep the outdoor box free of sparkles and interaction triggers. Pip can talk to Bramble from the roots to the right branch without interrupting a climb up the steps.
- The west trail above Hazel’s is visible from Day 1. Fallen stones block the trail until Day 6. Walk west into Heather Downs and east to return. The small inlet north of the path is scenery. Seagrass Cove is reached through Digby’s tunnel.
- Use the painted mist at the northern trailhead. Avoid overlapping circles for moving cloud shadows or chimney smoke.
