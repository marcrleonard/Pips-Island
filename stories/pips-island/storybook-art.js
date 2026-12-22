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
  downs:['westprops','postprops'], vale:['westprops','millkit'], gannet:['westprops','fossils'],
  bluff:['westprops','island-friends','echo-art'], mill:['westprops','millkit'], loft:['millkit'],
  home: ['beacon-brass','bedtime','star-pages','star-items','stairs','quest-items','visits','detail-props','garden-props','island-friends'],
  garden: ['star-items','garden-props'],
  nursery: ['puff-hunt','puff-tub','puff-nest','puff-tucked','puff-bath-items','travel-friends','coast-extras','quest-items','visits'],
  lighthouse: ['beacon-ledger','beacon-gears','beacon-brass','beacon-horizon'],
  moonwake: ['beacon-brass','beacon-whales'],
  meadow: ['visits','meadow-props'],
  hollow: [],
  kitchen: ['island-friends','kitchen-props','baking','bowl','pantry','filling'],
  treehouse: ['westprops','postprops','postdesk','island-friends','travel-friends','quest-items'],
  island: ['postprops','star-items','pip-cottage','island-props', 'island-friends', 'island-extras', 'detail-props', 'sun-oak'],
  workshop: ['island-friends','fossils'],
  cave: ['fossils','island-friends', 'quest-items', 'cave-deep-extras', 'round3-props', 'regional-props', 'detail-props'],
  strand: ['shorecritters','quest-items'],
  lagoon: ['shorecritters','quest-items'],
  cove: ['shorecritters','island-friends', 'quest-items', 'coast-extras', 'round3-props', 'regional-props'],
  isle: ['island-props', 'quest-items', 'travel-friends', 'coast-extras', 'regional-props'],
  echo: ['echo-art','echo-board'],
  highland: ['echo-art','visits','island-props', 'quest-items', 'travel-friends', 'highland-extras', 'regional-props', 'detail-props', 'round3-mist', 'round3-mist-band'],
  deep: ['echo-art','shorecritters','quest-items', 'travel-friends', 'swim-friends', 'cave-deep-extras', 'regional-props', 'detail-props'],
};
const sceneLabels = {
  downs:'Heather Downs',gannet:'Gannet Point',vale:'Hidden Valley',bluff:'Sunset Bluff',mill:'The Old Windmill',loft:'The gear loft',
  ...Object.fromEntries(Object.entries(visits).map(([id,d])=>[id,d.label])),
  kitchen: 'Hazel’s kitchen',
  island: 'Pip’s Island', cave: 'Digby’s burrow', cove: 'Seagrass Cove',
  isle: 'Puffin Isle', highland: 'Cloudtop Highlands', deep: 'The Deep',
};
const caveGround = () => ['cave', 'cave-digging', 'cave-open'][digStage()];
// Only the trail ends extend beyond the original paintings. Feather each
// strip once on decode, then share it between the camera and the little map.
const trailEnds = {
  island: ['island-north'],
  highland: ['highland-north','highland-south'],
  meadow: ['meadow-south']
};
function trailStrip(bmp, south, name){
  const c=document.createElement('canvas');
  c.width=bmp.width; c.height=bmp.height;
  const g=c.getContext('2d');
  g.save();
  if (south) { g.translate(0,c.height); g.scale(1,-1); }
  // Keep the detailed central trail as far toward the edge as possible.
  for (let i=0; i<c.width; i++){
    const d=Math.min(1,Math.abs(i/c.width-.5)*2.4);
    const end=c.height*(name==='highland-north' ? 1-.35*d*d : .56+.44*d*d);
    // Preserve the original shore outside the pass.
    if (name==='island-north') g.globalAlpha=Math.max(0,Math.min(1,(510-Math.abs(i*W/c.width-NORTH_PATH.x))/200));
    const fade=g.createLinearGradient(0,end-c.height*.20,0,end);
    fade.addColorStop(0,'black'); fade.addColorStop(1,'transparent');
    g.fillStyle=fade; g.fillRect(i,0,1,c.height);
  }
  g.restore(); g.globalCompositeOperation='source-in'; g.drawImage(bmp,0,0);
  bmp.close?.();
  return c;
}
function terrainForScene(scene){
  if (scene==='lighthouse') return ['lighthouse','beacon-lit'];
  if (trailEnds[scene]) return [scene,...trailEnds[scene]];
  if (scene === 'cave') return [caveGround()];
  if (scene === 'cove' || scene === 'isle') return [scene + '-back', scene + '-top'];
  return [scene];
}

function prepareScene(scene){
  const groups = [...sceneAtlases[scene]];
  if (scene==='island' && S.day===1) groups.push('kitchen-props','quest-items');
  if ((scene==='island'||scene==='cove') && S.day>=2) groups.push('mole-cart');
  if (scene==='garden') groups.push('westprops');
  if (S.day===6 && ['island','meadow','downs'].includes(scene)) groups.push('west-pass');
  if (scene !== 'deep') groups.push('pip-poses', 'pip-extras');
  if (scene === 'island') {
    groups.push('round3-mist');
    if (S.day>=2) groups.push('baking','garden-props','leaves');
    if (S.day >= 3) groups.push('travel-friends');
  }
  if (scene === 'cove' && S.day >= 3) groups.push('travel-friends');
  const requests = [
    ...groups.map(group => loadStoryAtlas(group).ready),
    ...terrainForScene(scene).map(name => loadStoryGround(name).ready),
    loadSceneDialogue(isWest(scene)?'island':atShore(scene)?'cove':scene==='moonwake' ? 'isle' : scene==='kitchen' || scene==='garden' ? 'island' : scene==='hollow' ? 'highland' : visits[scene]?.from || scene),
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

// Recover fine brush edges before the tablet enlarges a panorama. One bounded
// luminance pass at decode time, with the same correction in each color channel.
function westTerrain(bmp){
  const {width:w,height:h}=bmp;
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const g=c.getContext('2d');
  g.drawImage(bmp,0,0);
  const pixels=g.getImageData(0,0,w,h), data=pixels.data;
  const light=new Uint8Array(w*h);
  for(let i=0,j=0;i<light.length;i++,j+=4)light[i]=(data[j]+2*data[j+1]+data[j+2])>>2;
  for(let y=1;y<h-1;y++)for(let x=1,i=y*w+1;x<w-1;x++,i++){
    const edge=light[i]-(light[i-w]+light[i+w]+light[i-1]+light[i+1])*.25;
    const delta=Math.max(-10,Math.min(10,edge*.48)),j=i*4;
    data[j]+=delta;data[j+1]+=delta;data[j+2]+=delta;
  }
  g.putImageData(pixels,0,0);bmp.close?.();
  return c;
}
function loadStoryGround(name){
  if (storyTerrain[name]) return storyTerrain[name];
  const asset = STORY_ART.terrain[name];
  const layer = storyTerrain[name] = { can: null, k: asset.scale, edge: asset.edge };
  layer.ready = residentImage(asset.src, bmp => {
    if (storyTerrain[name] !== layer) return bmp.close?.();   // the scene was left before it finished
    if (asset.scale) layer.can=isWest(name) && !inMill(name) ? westTerrain(bmp) : bmp;
    else {
      layer.south=name.endsWith('-south');
      layer.can=trailStrip(bmp,layer.south,name);
    }
    delete GROUND[name];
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
  if (layer.can) {
    blitGround(layer,w,h);
    for (const id of trailEnds[name] || []){
      const strip=loadStoryGround(id);
      if (!strip.can) continue;
      const height=w*strip.can.height/strip.can.width, y=strip.south?h-height:0;
      if (cam.y<height+y && cam.y+cam.vh>y) ctx.drawImage(strip.can,0,y,w,height);
    }
  }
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
