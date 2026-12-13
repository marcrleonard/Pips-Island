// Atlas rectangles are raster pixels. Placement offsets and sizes are world units.
const storyAtlases = {};
const storyTerrain = {};
let storyTerrainScene;
let STORY_PAINTED = false;
function artReady(name){
  return !!loadStoryAtlas(STORY_ART.sprites[name].atlas).bmp;
}
// Art is decoded once, off the main thread, into a bitmap that stays decoded. Drawing a plain <img> lets the browser
// throw its pixels away and decode them again mid-frame, which is a visible hitch on slower tablets.
// The fetch runs in a worker too: the offline builds embed art as data: URLs, which the page would otherwise unpack
// on the main thread (a third of a second for a big painting on a tablet).
const artWorker = (() => {
  try {
    const code = 'onmessage = async e => { const { id, src } = e.data; try { const bmp = await createImageBitmap(await (await fetch(src)).blob()); postMessage({ id, bmp }, [bmp]); } catch (err) { postMessage({ id }); } };';
    const worker = new Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
    const waiting = new Map();
    let next = 0, broken = false;
    worker.onmessage = e => { const w = waiting.get(e.data.id); waiting.delete(e.data.id); e.data.bmp ? w.resolve(e.data.bmp) : w.reject(); };
    worker.onerror = () => { broken = true; waiting.forEach(w => w.reject()); waiting.clear(); };
    return src => broken ? Promise.reject() : new Promise((resolve, reject) => {
      const id = next++; waiting.set(id, { resolve, reject });
      worker.postMessage({ id, src: new URL(src, location.href).href });
    });
  } catch (e) { return null; }
})();
function decodeOnPage(src){
  return fetch(src).then(r => r.blob()).then(b => createImageBitmap(b))
    .catch(() => { const img = new Image(); img.src = src; return img.decode().then(() => img); });
}
function residentImage(src, ready){
  const art = { bmp: null };
  art.ready = (artWorker ? artWorker(src).catch(() => decodeOnPage(src)) : decodeOnPage(src))
    .then(bmp => { art.bmp = bmp; ready?.(bmp); return bmp; });
  return art;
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
    ...groups.map(group => loadStoryAtlas(group).ready),
    ...terrainForScene(scene).map(name => loadStoryGround(name).ready),
    loadSceneDialogue(scene),
  ];
  const load = { scene, done: 0, total: requests.length };
  for (const request of requests) request.catch(console.warn).finally(() => load.done++);
  return load;
}

function loadStoryAtlas(group){
  if (storyAtlases[group]) return storyAtlases[group];
  return storyAtlases[group] = residentImage(STORY_ART.atlases[group].src, image => {
    loadPictures(group, image);
    poseCache.clear();
    spriteCache.clear();
    clearGround();
  });
}

function paintStorySprite(name, x, y, face = 1, scale = 1, angle = 0){
  const sprite = STORY_ART.sprites[name];
  const image = loadStoryAtlas(sprite.atlas).bmp;
  if (!image) return false;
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
  const layer = storyTerrain[name] = { can: null, k: asset.scale, edge: asset.edge };
  layer.ready = residentImage(asset.src, bmp => {
    if (storyTerrain[name] !== layer) return bmp.close?.();   // the scene was left before it finished
    layer.can = bmp; delete GROUND[name];
  }).ready;
  layer.ready.catch(() => { layer.failed = true; });
  return layer;
}

// The original painter covers missing terrain, with the same geometry and layer order.
function drawStoryGround(name, w, h, paint, options){
  if (storyTerrainScene !== S.scene) {
    const keep = new Set([...terrainForScene(S.scene), ...(S.trans ? terrainForScene(S.trans.to) : [])]);
    for (const id in storyTerrain) if (!keep.has(id)) { storyTerrain[id].can?.close?.(); delete storyTerrain[id]; }
    clearGround();
    storyTerrainScene = S.scene;
  }
  const layer = loadStoryGround(name);
  if (layer.can) blitGround(layer,w,h);
  else if (layer.failed) blitGround(bakedGround(name,w,h,paint,options),w,h);
  // still loading (the loading card is up): a plain fill rather than baking the old painter's ground for a moment
  else if (layer.edge) { ctx.fillStyle = layer.edge; ctx.fillRect(0,0,w,h); }
}
// Cover something baked into a terrain painting (an old rock or patch) with a soft-edged copy of clean ground
// taken from nearby in the same painting. src/dst are world-space centres; w,h the patch size in world units.
const groundPatches = {};
function patchGround(name, sx, sy, w, h, dsts){
  const T = storyTerrain[name]; if (!T?.can) return;
  const key = [name,sx,sy,w,h].join(':');
  let c = groundPatches[key];
  if (!c) { const k = T.k, pw = Math.round(w*k), ph = Math.round(h*k); c = document.createElement('canvas'); c.width = pw; c.height = ph; const x = c.getContext('2d');
    x.drawImage(T.can, (sx-w/2)*k, (sy-h/2)*k, pw, ph, 0, 0, pw, ph);
    x.globalCompositeOperation = 'destination-in'; x.translate(pw/2, ph/2); x.scale(1, ph/pw);
    const g = x.createRadialGradient(0,0,pw*0.2,0,0,pw/2); g.addColorStop(0,'rgba(0,0,0,1)'); g.addColorStop(1,'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(-pw/2,-pw/2,pw,pw); groundPatches[key] = c; }
  for (const [dx,dy] of dsts) ctx.drawImage(c, dx-w/2, dy-h/2, w, h);
}
