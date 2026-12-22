# Painting interiors for Pip’s Island

Every interior should feel like part of the same hand-painted island. Match the outdoor light, soft shadows, natural materials, brush texture and scale of the characters. Keep the colors lively and grounded.

## Let the place tell you who lives here

Design a distinct silhouette, floor plan, window view, light source and set of belongings for each resident or purpose. A child should be able to guess where Pip is before anyone speaks.

- Hazel’s kitchen sits low under roots. Look for a floury table, berry baskets and a warm oven.
- The pufflings sleep in sheltered nests lined with grass and down, close to the sea.
- The lighthouse wraps around a brass lens. The horizon and salt-streaked glass should be visible between the window bars.
- Bramble’s post office rests on living branches. Light filters through leaves, and the paths look tiny far below the sorting desk.

## Give Pip room to explore

Build a walkable place with a little distance between discoveries. Give Pip an entrance, a clear way back, and at least two interesting spots to walk to, such as a workbench and a window nook. Let the camera reveal a corner, a loft, or a second room. Keep the space intimate. An empty stretch of floor adds little. A close-up puzzle can open at a station, but a single static panel cannot replace the room.

Check paths, collision, tap targets and character layering in the running game. Check a wide 16∶9 screen and a 4∶3 tablet. Make sure the HUD leaves the important clues visible and the camera can reach the exit.

## Resolution and mosaics

For a 600 × 450 world-unit room, **target 2400 × 1800 native painted pixels** (4 pixels per world unit). For a 1920 × 1080 canvas the minimum to avoid magnification is 1920 × 1440. A 2048 × 1536 tablet needs 2048 × 1536. A 1448 × 1086 painting gives only 2.41 pixels per unit and can look soft on larger displays.

Calculate the exact requirement from the largest camera zoom used in play. Multiply the room’s world width and height by that zoom and by the game’s device pixel ratio (capped at 2), then round up. For a room fitted to the screen, the required pixels per unit are the larger of canvas width divided by room width and canvas height divided by room height. Use the actual canvas backing dimensions, which already include the pixel ratio.

If a single generation cannot supply enough detail, **paint a mosaic**. For example, four 1448 × 1086 views with 256 pixels of horizontal overlap and 192 of vertical overlap cover 2640 × 1980. Plan one composition first. Extend neighboring views using the shared strip for reference. Keep perspective, plank spacing, shadows and lighting consistent. Join along beams or other natural edges. Inspect seams at gameplay zoom, then downsample once to the target. Enlarging a small painting or repeatedly regenerating the complete scene loses detail.

Bramble’s treehouse and Digby’s workshop use three 1086 × 1448 portraits each. The joined paintings are 3120 × 1448 for 780 × 362 rooms. The floor overlaps feather together and timber posts hide wall joins. The camera follows Pip horizontally.

Export high-quality WebP, record the actual pixels per unit in the terrain manifest, and keep moving characters and interactive props separate. A 2400 × 1800 painting takes about 17 MB decoded. Load only the needed scene and tile large spaces if tablet memory requires it.

## Preserving an existing room

Keep the approved painting as the reference for placement, light, color and brushwork. This is especially important in Hazel’s kitchen. The oven, curtain checks, jars, pantry, rug and sun patches should stay exactly where they are. Leave the camera and all interactive props in world coordinates.

Hazel’s kitchen, Nana Puff’s nursery, Pip’s home, Willow Garden, Blossom Lookout and both lighthouse lighting states now use 2400 × 1800 backgrounds. For each original 1448 × 1086 painting, four 800 × 600 crops overlapped by 152 pixels horizontally and 114 vertically. The higher-resolution tiles supplied fine texture. They were aligned and feathered, then matched back to the original painting at its original size to preserve the layout and palette.

Inspect the center seams at full resolution and compare a reduced copy side by side with the approved art. Check the lighthouse both before and after lighting the lamp, especially the window bars, brass lens and compass rose. Ship one stitched WebP for each state and keep the terrain scale at 4.
