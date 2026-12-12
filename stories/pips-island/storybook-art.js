// Atlas rectangles are raster pixels. Placement offsets and sizes are world units.
const storyAtlases = {};
const storyTerrain = {};
let storyTerrainScene;
let STORY_PAINTED = false;
function artReady(name){
  const image = loadStoryAtlas(STORY_ART.sprites[name].atlas);
  return image.complete && image.naturalWidth > 0;
}
const sceneAtlases = {
  island: ['island-props', 'island-friends', 'island-extras', 'detail-props', 'sun-oak'],
  cave: ['island-friends', 'quest-items', 'cave-deep-extras', 'round3-props', 'regional-props', 'detail-props'],
  cove: ['island-friends', 'quest-items', 'coast-extras', 'round3-props', 'regional-props'],
  isle: ['island-props', 'quest-items', 'travel-friends', 'coast-extras', 'regional-props'],
  highland: ['island-props', 'quest-items', 'travel-friends', 'highland-extras', 'regional-props', 'detail-props', 'round3-mist', 'round3-mist-band'],
  deep: ['quest-items', 'travel-friends', 'swim-friends', 'cave-deep-extras', 'regional-props', 'detail-props'],
};
const sceneLabels = {
  island: 'Pip’s Island', cave: 'Digby’s burrow', cove: 'Seagrass Cove',
  isle: 'Puffin Isle', highland: 'Cloudtop Highlands', deep: 'The Deep',
};
const caveGround = () => ['cave', 'cave-digging', 'cave-open'][digStage()];
function terrainForScene(scene){
  if (scene === 'cave') return [caveGround()];
  if (scene === 'cove' || scene === 'isle') return [scene + '-back', scene + '-top'];
  return [scene];
}

function prepareScene(scene){
  const groups = [...sceneAtlases[scene]];
  if (scene !== 'deep') groups.push('pip-poses', 'pip-extras');
  if (scene === 'island') {
    groups.push(S.day >= 4 ? 'north-link' : 'round3-mist');
    if (S.day >= 3) groups.push('travel-friends');
  }
  if (scene === 'cove' && S.day >= 3) groups.push('travel-friends');
  const requests = [
    ...groups.map(group => loadStoryAtlas(group).decode()),
    ...terrainForScene(scene).map(name => loadStoryGround(name).can.decode()),
    loadSceneDialogue(scene),
  ];
  const load = { scene, done: 0, total: requests.length };
  for (const request of requests) request.catch(console.warn).finally(() => load.done++);
  return load;
}

function loadStoryAtlas(group){
  if (storyAtlases[group]) return storyAtlases[group];
  const image = storyAtlases[group] = new Image();
  image.onload = () => {
    loadPictures(group, image);
    poseCache.clear();
    spriteCache.clear();
    clearGround();
  };
  image.src = STORY_ART.atlases[group].src;
  return image;
}

function paintStorySprite(name, x, y, face = 1, scale = 1, angle = 0){
  const sprite = STORY_ART.sprites[name];
  const image = loadStoryAtlas(sprite.atlas);
  if (!image?.complete || !image.naturalWidth) return false;
  const [dx,dy,w,h] = sprite.draw;
  ctx.save();
  STORY_PAINTED = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(x,y);
  ctx.scale(face*scale,scale);
  if (angle) ctx.rotate(angle);
  ctx.drawImage(image,...sprite.rect,dx,dy,w,h);
  ctx.restore();
  return true;
}

function loadStoryGround(name){
  if (storyTerrain[name]) return storyTerrain[name];
  const asset = STORY_ART.terrain[name];
  const layer = storyTerrain[name] = { can: new Image(), k: asset.scale, edge: asset.edge };
  layer.can.onload = () => { delete GROUND[name]; };
  layer.can.src = asset.src;
  return layer;
}

// The original painter covers missing terrain, with the same geometry and layer order.
function drawStoryGround(name, w, h, paint, options){
  if (storyTerrainScene !== S.scene) {
    const keep = new Set([...terrainForScene(S.scene), ...(S.trans ? terrainForScene(S.trans.to) : [])]);
    for (const id in storyTerrain) if (!keep.has(id)) delete storyTerrain[id];
    clearGround();
    storyTerrainScene = S.scene;
  }
  const layer = loadStoryGround(name);
  if (layer.can.complete && layer.can.naturalWidth) blitGround(layer,w,h);
  else blitGround(bakedGround(name,w,h,paint,options),w,h);
}
// Cover something baked into a terrain painting (an old rock or patch) with a soft-edged copy of clean ground
// taken from nearby in the same painting. src/dst are world-space centres; w,h the patch size in world units.
const groundPatches = {};
function patchGround(name, sx, sy, w, h, dsts){
  const T = storyTerrain[name]; if (!T?.can.complete || !T.can.naturalWidth) return;
  const key = [name,sx,sy,w,h].join(':');
  let c = groundPatches[key];
  if (!c) { const k = T.k, pw = Math.round(w*k), ph = Math.round(h*k); c = document.createElement('canvas'); c.width = pw; c.height = ph; const x = c.getContext('2d');
    x.drawImage(T.can, (sx-w/2)*k, (sy-h/2)*k, pw, ph, 0, 0, pw, ph);
    x.globalCompositeOperation = 'destination-in'; x.translate(pw/2, ph/2); x.scale(1, ph/pw);
    const g = x.createRadialGradient(0,0,pw*0.2,0,0,pw/2); g.addColorStop(0,'rgba(0,0,0,1)'); g.addColorStop(1,'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(-pw/2,-pw/2,pw,pw); groundPatches[key] = c; }
  for (const [dx,dy] of dsts) ctx.drawImage(c, dx-w/2, dy-h/2, w, h);
}
