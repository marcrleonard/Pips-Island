// Atlas rectangles are raster pixels. Placement offsets and sizes are world units.
const storyAtlases = {};
const storyTerrain = {};
let storyTerrainScene;

function loadStoryAtlases(){
  for (const [group, asset] of Object.entries(STORY_ART.atlases)) {
    const image = storyAtlases[group] = new Image();
    image.onload = () => {
      loadPictures(group,image);
      poseCache.clear();
      spriteCache.clear();
    };
    image.src = asset.src;
  }
}

function paintStorySprite(name, x, y, face = 1, scale = 1, angle = 0){
  const sprite = STORY_ART.sprites[name];
  const image = storyAtlases[sprite.atlas];
  if (!image?.complete || !image.naturalWidth) return false;
  const [dx,dy,w,h] = sprite.draw;
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(face*scale,scale);
  if (angle) ctx.rotate(angle);
  ctx.drawImage(image,...sprite.rect,dx,dy,w,h);
  ctx.restore();
  return true;
}

// Bring in only the current area's full-size terrain. The original painter is also
// the loading fallback, with the same geometry and layer order.
function drawStoryGround(name, w, h, paint, options){
  if (storyTerrainScene !== S.scene) {
    for (const id in storyTerrain) delete storyTerrain[id];
    clearGround();
    storyTerrainScene = S.scene;
  }
  const asset = STORY_ART.terrain[name];
  const layer = storyTerrain[name] || (storyTerrain[name] = { can: new Image(), k: asset.scale, edge: asset.edge });
  if (!layer.can.src) {
    layer.can.onload = () => { delete GROUND[name]; };
    layer.can.src = asset.src;
  }
  if (layer.can.complete && layer.can.naturalWidth) blitGround(layer,w,h);
  else blitGround(bakedGround(name,w,h,paint,options),w,h);
}
