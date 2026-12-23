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
  island: ['postprops','star-items','pip-cottage','island-props', 'island-friends', 'island-extras', 'detail-props', 'sun-oak','oak-steps'],
  workshop: ['island-friends','fossils','pass-effects','pip-hold'],
  cave: ['mine-inset','fossils','island-friends', 'quest-items', 'cave-deep-extras', 'round3-props', 'regional-props', 'detail-props'],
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
  island: ['island-north','island-west','shore-inset'],
  highland: ['highland-north','highland-south']
};
// North Path uses only the visible centre of the former full-width strip.
// Its crop in the 1447 × 320 layout is x=340..964. Keep the mask in world space.
const northStripBounds=[340*W/1447,0,624*W/1447,320*W/1447];
function trailStrip(bmp, south, name){
  const c=document.createElement('canvas');
  c.width=bmp.width; c.height=bmp.height;
  const g=c.getContext('2d');
  g.save();
  if (name==='island-west'){
    // Feather only the three internal seams. The grass reaches the west edge.
    g.drawImage(bmp,0,0);
    g.globalCompositeOperation='destination-in';
    for (const horizontal of [true,false]){
      const fade=g.createLinearGradient(0,0,horizontal?c.width:0,horizontal?0:c.height);
      if (!horizontal){ fade.addColorStop(0,'transparent'); fade.addColorStop(.14,'black'); }
      fade.addColorStop(horizontal ? .74 : .86,'black');fade.addColorStop(1,'transparent');
      g.fillStyle=fade;g.fillRect(0,0,c.width,c.height);
    }
    g.restore();bmp.close?.();return c;
  }
  if (south) { g.translate(0,c.height); g.scale(1,-1); }
  // Keep the detailed central trail as far toward the edge as possible.
  for (let i=0; i<c.width; i++){
    const x=name==='island-north'?northStripBounds[0]+i*northStripBounds[2]/c.width:i*W/c.width;
    const d=Math.min(1,Math.abs(x/W-.5)*2.4);
    const end=c.height*(name==='highland-north' ? 1-.35*d*d : .56+.44*d*d);
    // Preserve the original shore outside the pass.
    if (name==='island-north') g.globalAlpha=Math.max(0,Math.min(1,(510-Math.abs(x-NORTH_PATH.x))/200));
    const fade=g.createLinearGradient(0,end-c.height*.20,0,end);
    fade.addColorStop(0,'black'); fade.addColorStop(1,'transparent');
    g.fillStyle=fade; g.fillRect(i,0,1,c.height);
  }
  g.restore(); g.globalCompositeOperation='source-in'; g.drawImage(bmp,0,0);
  bmp.close?.();
  return c;
}
// Back to front. The original Downs covers the top left of this mosaic.
const headlandTiles=['west-inlet','west-cliffs','west-bend','west-fields'];
function paintHeadland(g,view){
  for (const id of headlandTiles){
    const tile=storyTerrain[id];
    if (!tile?.can) continue;
    const [x,y,w,h]=tile.bounds;
    if (view && (view.x>=x+w || view.x+view.vw<=x || view.y>=y+h || view.y+view.vh<=y)) continue;
    g.drawImage(tile.can,x,y,w,h);
  }
}
function terrainForScene(scene){
  if (joinedLand(scene)) return ['island',...trailEnds.island,...headlandTiles,'downs'];
  if (scene==='lighthouse') return ['lighthouse','beacon-lit'];
  if (trailEnds[scene]) return [scene,...trailEnds[scene]];
  if (scene === 'cave') return [caveGround()];
  if (scene === 'cove' || scene === 'isle') return [scene + '-back', scene + '-top'];
  return [scene];
}

function prepareScene(scene){
  const requested=scene;
  const groups = joinedLand(scene) ? [...sceneAtlases.island,'westprops'] : [...sceneAtlases[scene]];
  if (joinedLand(scene)) scene='island';
  if (smallScene(scene)) groups.push('room-pip');
  if (['home','treehouse','workshop','nursery','kitchen'].includes(scene)) groups.push('room-friends');
  if (scene==='nursery' || inMill(scene)) groups.push('room-nests');
  if (scene==='island' && S.day===1) groups.push('kitchen-props','quest-items');
  if ((scene==='island'||scene==='cove') && S.day>=2) groups.push('mole-cart');
  if (scene==='garden') groups.push('westprops');
  if (S.day===6 && scene==='meadow') groups.push('west-pass');
  if (scene !== 'deep') groups.push('pip-poses','pip-motion','pip-extras');
  if (scene === 'island') {
    groups.push('round3-mist',passOpen()?'pass-cleared':'pass-rocks');
    if (S.day>=2) groups.push('baking','garden-props','leaves');
    if (S.day >= 3) groups.push('travel-friends');
  }
  if (scene === 'cove' && S.day >= 3) groups.push('travel-friends');
  const requests = [
    ...groups.map(group => loadStoryAtlas(group).ready),
    ...terrainForScene(scene).map(name => loadStoryGround(name).ready),
    loadSceneDialogue(isWest(scene)?'island':atShore(scene)?'cove':scene==='moonwake' ? 'isle' : scene==='kitchen' || scene==='garden' ? 'island' : scene==='hollow' ? 'highland' : visits[scene]?.from || scene),
  ];
  const load = { scene:requested, done: 0, total: requests.length };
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

const pipEyes={
  'pip-idle-pose':[[113.3,38.6,8,7.4,-.25],[137.4,23.1,3.1,5.1,-.51]],
  'close-pip-idle-pose':[[114.1,39.6,8.1,7.6,-.25],[139,25,3.35,5.3,-.51]]
};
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
  if (pipEyes[name] && (S.t+1.1)%4.35<.14){
    // Keep the exact idle painting and registration. Sample the fur above each
    // eye from this same atlas, in coordinates of the 175 × 214 outdoor pose.
    const [sx,sy,sw,sh]=sprite.rect;
    ctx.translate(dx,dy);
    ctx.scale(w/175,h/214);
    for(const [ex,ey,rx,ry,angle] of pipEyes[name]){
      ctx.save();
      ctx.translate(ex,ey);ctx.rotate(angle);
      ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,Math.PI*2);ctx.clip();
      ctx.drawImage(image,sx+(ex-rx-17)*sw/175,sy+(ey-ry-6)*sh/214,
        2*rx*sw/175,2*ry*sh/214,-rx,-ry,2*rx,2*ry);
      ctx.strokeStyle='#542916';ctx.lineWidth=1.45;ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(-rx*.84,0);ctx.quadraticCurveTo(0,ry*.66,rx*.84,0);ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();
  return true;
}

// Stamp directly from the painting onto the room canvas. A cached outdoor
// pose would have been rasterized at a lower density before the camera zoom.
function nativeDensity(sprite){
  return Math.min(sprite.rect[2]/sprite.draw[2],sprite.rect[3]/sprite.draw[3]);
}
const pipDensity = Math.min(...['idle-pose','walk-a','walk-b','talking'].map(
  pose=>nativeDensity(STORY_ART.sprites['close-pip-'+pose])));

// Contact points [x, y, half-width] measured from the soles. The far
// foot sits slightly higher in the painting than the near one.
const roomFeet={
  'pip-idle-pose':[[-5,0,8],[9,-1.5,8]],
  'pip-talking':[[-5,0,8],[9,-1.5,8]],
  'pip-walk-a':[[-9,0,8]], 'pip-walk-b':[[-9,0,8]],
  'nana-puff':[[0,0,5],[6,-2,5]],
  bramble:[[0,0,6],[7,-2,5]],
  digby:[[-4,0,7],[10,-3,7]],
  'west-wool':[[-20,-1,6],[-10,-3,5],[3,0,7],[10,-2,5]],
};
function roomCharacter(name,x,y,face=1,size=1,lift=0){
  const close='close-'+name, hd=STORY_ART.sprites[close];
  const key=hd && loadStoryAtlas(hd.atlas).bmp ? close : name;
  const sprite=STORY_ART.sprites[key], pip=name.startsWith('pip-');
  // The new motion frames are already painted at room resolution.
  const limit=pip ? Math.min(pipDensity,nativeDensity(sprite)) : nativeDensity(sprite);
  const k=Math.min(size,limit/(cam.z*DPR));
  const perch=name==='bramble', nest=name.startsWith('chick-');
  const rx=sprite.draw[2]*(nest ? .44 : .34);
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(face*k,k);
  if (!perch){
    ctx.save();
    ctx.rotate(face*.19);
    groundContact(face*rx*.38,-1,rx*1.45,rx*.32,.29);
    ctx.restore();
  }
  const feet=roomFeet[name] || (pip && !name.startsWith('pip-stride') ? roomFeet['pip-idle-pose'] : null);
  if (feet){
    for (const [dx,dy,r] of feet) groundContact(dx,dy-.7,r,1.9,.68-lift*.014);
  } else groundContact(0,-1,rx,3,.6);
  ctx.restore();
  paintStorySprite(key,x,y-lift-(sprite.draw[1]+sprite.draw[3])*k,face,k);
  return k;
}

// Sunset Bluff still uses the original one-pixel panorama. One bounded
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
// Bake overlap masks at the paintings' native resolution. Gradient stops
// are in world coordinates, so both the camera and the map use the same seams.
function featherLand(bmp,name,bounds){
  const c=document.createElement('canvas');
  c.width=bmp.width; c.height=bmp.height;
  const g=c.getContext('2d');
  g.drawImage(bmp,0,0); bmp.close?.();
  const [left,top,w,h]=bounds||[0,0,...sceneDims(name)];
  g.save();
  g.scale(c.width/w,c.height/h);
  g.translate(-left,-top);
  g.globalCompositeOperation='destination-in';
  function fade(x,y,u,v){
    const grad=g.createLinearGradient(x,y,u,v);
    grad.addColorStop(0,'black');grad.addColorStop(1,'transparent');
    g.fillStyle=grad;g.fillRect(left,top,w,h);
  }
  if (name==='downs'){
    fade(0,939,0,1024);
    fade(1485,0,1536,0);
    // The old eastern path turns south below the cottage.
    // Ease the corner around the garden wall in both directions.
    const corner=g.createLinearGradient(1130,0,1315,0);
    corner.addColorStop(0,'transparent');corner.addColorStop(1,'black');
    g.globalCompositeOperation='destination-out';
    g.fillStyle=corner;
    // Draw whole pixel rows even when the painting scale is fractional.
    const k=c.height/h, end=Math.round(690*k);
    g.scale(1,1/k);
    for (let row=Math.ceil(611*k);row<end;row++){
      g.globalAlpha=(row/k-611)/79;
      g.fillRect(1130,row,w-1130,1);
    }
    g.globalAlpha=1;
    g.fillRect(1130,end,w-1130,c.height-end);
  } else if (name==='west-fields'){
    fade(1120,0,1220,0);
    fade(0,938,0,900);
  } else if (name==='west-cliffs'){
    // Follow the last outcrop into the sea. A broad straight fade here
    // would let the island water show through the face of the cliff.
    const coast=[[970,2050,110],[1050,2050,110],[1060,2080,75],
      [1118,2125,30],[1124,2125,16],[1130,2132,16],[1141,2131,16],
      [1146,2147,10],[1178,2158,2],[1191,2114,12],[1200,2098,16],
      [1212,2060,40],[1280,2040,105],[1800,2040,105]];
    g.setTransform(1,0,0,1,0,0);
    g.globalCompositeOperation='destination-out';
    let i=1;
    for (let row=0;row<c.height;row++){
      const y=top+row*h/c.height;
      while(y>coast[i][0])i++;
      const [ay,ax,aw]=coast[i-1],[by,bx,bw]=coast[i], t=(y-ay)/(by-ay);
      const end=(ax+(bx-ax)*t-left)*c.width/w;
      const grad=g.createLinearGradient(end-(aw+(bw-aw)*t)*c.width/w,0,end,0);
      grad.addColorStop(0,'transparent');grad.addColorStop(1,'black');
      g.fillStyle=grad;g.fillRect(0,row,c.width,1);
    }
  } else {
    fade(islandOrigin,0,2112,0);
    if (name==='west-bend'){
      fade(0,455,0,395);
      fade(0,1010,0,1080);
    }
  }
  g.restore();
  return c;
}
function loadStoryGround(name){
  if (storyTerrain[name]) return storyTerrain[name];
  const asset = STORY_ART.terrain[name];
  const layer = storyTerrain[name] = { can: null, k: asset.scale, edge: asset.edge };
  layer.ready = residentImage(asset.src, bmp => {
    if (storyTerrain[name] !== layer) return bmp.close?.();   // the scene was left before it finished
    if (name==='shore-inset'){
      // Local beach repair, already feathered around the water and grass.
      layer.bounds=[130/1.6,850+96/1.6,615/1.6,590/1.6];
      layer.can=bmp;
    } else if (asset.bounds || name==='downs'){
      layer.bounds=asset.bounds;
      layer.can=featherLand(bmp,name,asset.bounds);
    }
    else if (asset.scale) layer.can=name==='bluff' ? westTerrain(bmp) : bmp;
    else {
      if (name==='island-north') layer.bounds=northStripBounds;
      if (name==='island-west') layer.bounds=[0,300,720,860];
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
  const region=joinedLand(S.scene)?'mainland':S.scene;
  if (storyTerrainScene !== region) {
    const keep = new Set([...terrainForScene(S.scene), ...(S.trans ? terrainForScene(S.trans.to) : [])]);
    for (const id in storyTerrain) if (!keep.has(id)) { storyTerrain[id].can?.close?.(); delete storyTerrain[id]; }
    clearGround();
    storyTerrainScene = region;
  }
  const layer = loadStoryGround(name);
  if (layer.can) {
    blitGround(layer,w,h);
    // Continue the floor into the narrow margins beside a tall dialogue card.
    const extra=cam.y+cam.vh-h;
    if (extra>0 && S.dialog && smallScene(S.scene)){
      ctx.save();
      ctx.translate(0,2*h);
      ctx.scale(1,-1);
      const depth=Math.min(extra,h);
      ctx.drawImage(layer.can,0,(h-depth)*layer.k,w*layer.k,depth*layer.k,0,h-depth,w,depth);
      ctx.restore();
    }
    for (const id of trailEnds[name] || []){
      const strip=loadStoryGround(id);
      if (!strip.can) continue;
      if (strip.bounds){
        const [x,y,sw,sh]=strip.bounds;
        if (cam.x<x+sw && cam.x+cam.vw>x && cam.y<y+sh && cam.y+cam.vh>y)
          ctx.drawImage(strip.can,x,y,sw,sh);
        continue;
      }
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
