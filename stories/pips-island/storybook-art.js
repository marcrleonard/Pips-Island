// Atlas rectangles are raster pixels. Placement offsets and sizes are world units.
const storyAtlases = {};
const storyTerrain = {};
let storyTerrainScene;
let STORY_PAINTED = false;   // set while baking a sprite that used painted art, so it is not re-graded

function loadStoryAtlases(){
  for (const [group, asset] of Object.entries(STORY_ART.atlases)) {
    const image = storyAtlases[group] = new Image();
    image.onload = () => {
      poseCache.clear();
      spriteCache.clear();
      if (typeof S !== 'undefined' && S) renderQuests();
    };
    image.src = asset.src;
  }
}

const artReady = name => { const s = STORY_ART.sprites[name], im = s && storyAtlases[s.atlas]; return !!(im?.complete && im.naturalWidth); };
function paintStorySprite(name, x, y, face = 1, scale = 1, angle = 0){
  const sprite = STORY_ART.sprites[name];
  const image = storyAtlases[sprite.atlas];
  if (!image?.complete || !image.naturalWidth) return false;
  const [dx,dy,w,h] = sprite.draw;
  STORY_PAINTED = true;
  ctx.save();
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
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

// A painted sprite with a one-time colour filter (e.g. Day 2's plain, unpainted boat from the painted sailboat).
const storyVariants = {};
function paintStoryVariant(name, variant, filter, x, y, face = 1, scale = 1){
  const sprite = STORY_ART.sprites[name], image = storyAtlases[sprite?.atlas];
  if (!image?.complete || !image.naturalWidth) return false;
  const key = name + ':' + variant;
  let c = storyVariants[key];
  if (!c) { const [sx,sy,sw,sh] = sprite.rect; c = document.createElement('canvas'); c.width = sw; c.height = sh;
    const x2 = c.getContext('2d'); x2.filter = filter; x2.drawImage(image, sx,sy,sw,sh, 0,0,sw,sh); storyVariants[key] = c; }
  const [dx,dy,w,h] = sprite.draw;
  STORY_PAINTED = true;
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.translate(x,y); ctx.scale(face*scale, scale); ctx.drawImage(c, dx,dy,w,h); ctx.restore();
  return true;
}

// A painted sprite run once through a canvas process (cached), then drawn like paintStorySprite.
function paintStoryProcessed(name, variant, process, x, y, face = 1, scale = 1){
  const sprite = STORY_ART.sprites[name], image = storyAtlases[sprite?.atlas];
  if (!image?.complete || !image.naturalWidth) return false;
  const key = name + ':' + variant;
  let c = storyVariants[key];
  if (!c) { const [sx,sy,sw,sh] = sprite.rect; c = document.createElement('canvas'); c.width = sw; c.height = sh;
    c.getContext('2d').drawImage(image, sx,sy,sw,sh, 0,0,sw,sh); process(c); storyVariants[key] = c; }
  const [dx,dy,w,h] = sprite.draw;
  STORY_PAINTED = true;
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.translate(x,y); ctx.scale(face*scale, scale); ctx.drawImage(c, dx,dy,w,h); ctx.restore();
  return true;
}
// For a prop sitting on its own little patch of turf: trim the pale cut-out rim (shrink the outline a few px),
// soften what's left, and fade the bottom of the patch so it melts into the ground painting.
function softenBase(c){
  const w = c.width, h = c.height, x = c.getContext('2d');
  const orig = document.createElement('canvas'); orig.width = w; orig.height = h; orig.getContext('2d').drawImage(c, 0, 0);
  const r = Math.max(2, Math.round(w / 160));
  x.globalCompositeOperation = 'destination-in';             // erosion: keep only pixels whose neighbours are all solid
  for (const [ox,oy] of [[r,0],[-r,0],[0,r],[0,-r],[r,r],[-r,-r],[r,-r],[-r,r]]) x.drawImage(orig, ox, oy);
  const soft = document.createElement('canvas'); soft.width = w; soft.height = h;
  const sx = soft.getContext('2d'); sx.filter = `blur(${r}px)`; sx.drawImage(c, 0, 0); sx.filter = 'none';
  x.globalCompositeOperation = 'copy'; x.drawImage(soft, 0, 0);                         // soft-edged alpha
  x.globalCompositeOperation = 'source-in'; x.drawImage(orig, 0, 0);                    // original colours inside it
  x.globalCompositeOperation = 'destination-out';            // fade the bottom of the turf into the ground
  const g = x.createLinearGradient(0, h*0.72, 0, h); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(0,0,0,1)');
  x.fillStyle = g; x.fillRect(0, h*0.72, w, h*0.28);
  x.globalCompositeOperation = 'source-over';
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

// ---------- Soft painted clouds and mist ----------
// A handful of cumulus puffs baked once (soft-edged, lit warm on top, cool and shadowed underneath, blurred a
// little so they read as vapour), then stamped at any size. Used for the North Path cloud bank, the Highlands'
// sea of clouds and its low mist. Baking keeps the per-frame cost to plain image stamps.
const CLOUD_PUFFS = [];
function cloudPuff(i){
  i = ((i % 4) + 4) % 4;
  if (CLOUD_PUFFS[i]) return CLOUD_PUFFS[i];
  // drawn inside a wide margin so the soft blur never reaches the canvas edge (that would leave a hard cut)
  const W0 = 640, H0 = 320, OX = 64, OY = 40, R = rng(900 + i*31);
  const a = document.createElement('canvas'); a.width = W0; a.height = H0; const x = a.getContext('2d');
  x.translate(OX, OY);
  const blobs = [];
  for (let k = 0; k < 16; k++) { const u = R(); blobs.push([90 + u*332, 150 - Math.sin(u*Math.PI)*(40 + R()*44) + R()*16, 30 + Math.sin(u*Math.PI)*42 + R()*16]); }
  blobs.push([256, 160, 104]); blobs.push([156, 172, 62]); blobs.push([358, 170, 66]);
  for (const [bx,by,r] of blobs) {                      // each lobe is soft-edged, so the heap has no outline
    const g = x.createRadialGradient(bx, by, r*0.35, bx, by, r); g.addColorStop(0,'rgba(252,252,248,1)'); g.addColorStop(1,'rgba(252,252,248,0)');
    x.fillStyle = g; x.beginPath(); x.arc(bx, by, r, 0, Math.PI*2); x.fill(); }
  x.setTransform(1,0,0,1,0,0);
  x.globalCompositeOperation = 'source-atop';           // warm sunlit tops, cool shaded bellies
  const sh = x.createLinearGradient(0, OY+40, 0, OY+230); sh.addColorStop(0,'rgba(255,244,214,.5)'); sh.addColorStop(0.5,'rgba(255,255,255,0)'); sh.addColorStop(1,'rgba(150,170,186,.5)');
  x.fillStyle = sh; x.fillRect(0, 0, W0, H0);
  const b = document.createElement('canvas'); b.width = W0; b.height = H0; const y = b.getContext('2d');
  y.filter = 'blur(8px)'; y.drawImage(a, 0, 0); y.filter = 'none';
  return CLOUD_PUFFS[i] = b;
}
// draw a puff centred at (x,y), w world units wide
function drawCloud(i, x, y, w, alpha = 1, flip = 1){
  const name = 'mist-puff-' + (1 + ((i % 4) + 4) % 4);
  if (artReady(name)) {   // the painted puff, scaled to w and centred on (x,y)
    const [dx,dy,dw,dh] = STORY_ART.sprites[name].draw, k = w / dw;
    ctx.save(); ctx.globalAlpha *= alpha; paintStorySprite(name, x - (dx + dw/2)*k*flip, y - (dy + dh/2)*k, flip, k); ctx.restore();
    return;
  }
  const im = cloudPuff(i), W1 = w * 1.25, h = W1 * 0.5;   // the image includes a soft margin around the heap
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.scale(flip, 1); ctx.drawImage(im, -W1/2, -h*0.6, W1, h); ctx.restore();
}
