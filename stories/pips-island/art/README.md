# Storybook runtime art

These WebP files are the game-sized exports from the Pip’s Island storybook art pack. The build embeds them in the playable HTML. The full-resolution illustrations and individual transparent files are in the original pack.

The manifest maps each sprite to an atlas rectangle in source pixels and a draw rectangle in world units relative to its existing gameplay anchor. For example, Pip’s standing pose is about 55 × 67 world units including transparent padding. The camera converts world units to the same CSS pixel sizes as the rest of the game, while device pixel ratio controls canvas sharpness.

Terrain exports use 1.5 pixels per world unit. The Island plate is an opaque storybook repaint registered to the engine’s coastline, paths, and pond. Characters and large props are drawn separately. The other areas still use the original terrain geometry with a pigment texture pass. Cave maps include all three dig stages. Cove and Puffin Isle keep separate back and top layers for water animation. The game still supplies traversal, object placement, quest state, and live effects. The separate storybook concept paintings can be used for illustration because their landmarks differ from the game’s fixed geometry.
