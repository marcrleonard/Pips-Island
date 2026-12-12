# Storybook runtime art

These WebP files are the game-sized exports from the Pip’s Island storybook art pack. The standalone build embeds them in the playable HTML. Hosted builds load terrain and atlases as scenes need them. The full-resolution illustrations and individual transparent files are in the original pack.

The manifest maps each sprite to an atlas rectangle in source pixels and a draw rectangle in world units relative to its existing gameplay anchor. For example, Pip’s standing pose is about 55 × 67 world units including transparent padding. The camera converts world units to the same CSS pixel sizes as the rest of the game, while device pixel ratio controls canvas sharpness.

Terrain exports use 1.5 pixels per world unit. The opaque ground paintings follow the engine’s coastline, paths, pond, cave corridors, gorge, and seabed. The Island plate includes North Path’s worn trail and rocky banks. The mist gate and sign still render independently.

The cave stages share the same painted chambers and change around Digby’s northeast tunnel as the dig progresses. Cove and Puffin Isle keep separate back and top layers for tide, surf, and shallows. Their painted docks and rock shelf are part of the aligned terrain. The engine still supplies traversal, object placement, quest state, and live effects. The loose shelf and dock art and Pip’s basket pose are available in the atlases for future staging.

For future ground sprites, use transparent source cutouts and inspect their edges over the in-game ground before packing. Bramble’s tree uses a mossy root bed painted into the Island terrain and a soft shadow drawn in the ground pass.

Round 3 adds painted construction and tunnel props, four cloud puffs, a horizontally seamless mist strip, a High Path gate, and four 96 × 96 item icons. The plain boat shares the painted sailboat’s draw rectangle and pivot. The new ladder anchors sit at their feet. The gate is a placement asset for the existing trailhead, and the icons are separate from their matching gameplay sprites. The Highlands stream occupies the established channel, including its original bridge and pathfinding geometry.

The sunlit main island uses a 3840 × 2880 WebP (1.6 pixels per world unit) compiled from nine overlapping paintings. The renderer samples the joined image at camera coordinates. The oak uses its own transparent atlas. The meadow flowers are part of the terrain. The owl now perches to the right of the trunk and uses a separate conversation point.

Run `python3 tools/offline.py` from the project root to build dist/Pips-Island-Sunlit.html with the voice recordings embedded. The standard build keeps its external recordings. Use `--hosted` to emit separate scene assets for a web server.
