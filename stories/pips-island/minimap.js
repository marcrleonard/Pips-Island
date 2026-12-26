// Island minimap.
// ---------- Minimap ----------
const mapEl = document.getElementById('map'), mctx = mapEl.getContext('2d');
const toggleMap = e => { e?.stopPropagation(); mapEl.classList.toggle('big'); mapEl.setAttribute('aria-label', mapEl.classList.contains('big') ? 'Island map, tap to make smaller' : 'Island map, tap to make bigger'); };
mapEl.addEventListener('pointerdown', toggleMap);
mapEl.addEventListener('keydown', e => { if (e.key==='Enter'||e.key===' ') { e.preventDefault(); toggleMap(e); } });
const NPC_DOT = { owl:'#a58467', duck:'#fffdf6', hog:'#8f6b50', crab:'#e07355' };
function drawMap(t){
  mapEl.hidden = !!S.picnic || inMill(S.scene) || wideHall(S.scene) || S.scene==='home' || S.scene==='garden' || S.scene==='lighthouse';
  const w = mapEl.clientWidth, h = mapEl.clientHeight; if (!w) return;
  if (mapEl.width !== Math.round(w*DPR)) { mapEl.width = Math.round(w*DPR); mapEl.height = Math.round(h*DPR); }
  if ((smallScene(S.scene) || S.scene==='meadow') && !storyTerrain[S.scene]?.can) return;
  if (paintedMap(t, w, h)) return;
  if (S.scene==='cave') return drawCaveMap(t, w);
  if (S.scene==='cove') return drawCoveMap(t, w);
  if (S.scene==='isle') return drawIsleMap(t, w);
  if (S.scene==='highland') return drawHighlandMap(t, w);
  if (S.scene==='deep') return drawDeepMap(t, w);
  const k = w / W;
  mctx.setTransform(DPR*k,0,0,DPR*k,0,0);
  mctx.fillStyle = C.sea; mctx.fillRect(0,0,W,H);
  const c = (x,y,r,f) => { mctx.beginPath(); mctx.arc(x,y,r,0,Math.PI*2); mctx.fillStyle=f; mctx.fill(); };
  const poly = (pts, f) => { mctx.beginPath(); pts.forEach(([x,y],i) => i ? mctx.lineTo(x,y) : mctx.moveTo(x,y)); mctx.closePath(); mctx.fillStyle = f; mctx.fill(); };
  poly(offsetPoly(ISLAND, 46), C.sand); poly(ISLAND, C.grass);
  if (S.day>=4){
    const x=NORTH_PATH.x;
    poly([[x-150,0],[x+150,0],[x+240,200],[x-240,200]],C.grass);
    mctx.fillStyle='#e3d3a6'; mctx.fillRect(x-16,0,32,330);
  }
  mctx.beginPath(); mctx.ellipse(pond.x,pond.y,pond.r,pond.r*0.6,0,0,Math.PI*2); mctx.fillStyle=C.pond; mctx.fill();
  mctx.strokeStyle='#e3d3a6'; mctx.lineWidth=34; mctx.lineCap='round';
  for (const [a,cc,b] of PATHS){ mctx.beginPath(); mctx.moveTo(a[0],a[1]); mctx.quadraticCurveTo(cc[0],cc[1],b[0],b[1]); mctx.stroke(); }
  trees.forEach(tr => c(tr.x, tr.y-30, 34, tr.kind==='birch' ? '#a7c96f' : '#7aa75c'));
  c(bigTree.x, bigTree.y-90, 110, '#5f9150');
  c(house.x, house.y-30, 50, '#9a7556');
  // friends
  const u = 1/k, R = (w > 200 ? 5.5 : 4.5)*u;
  c(burrow.x, burrow.y, 60, '#8fbf68'); c(burrow.x, burrow.y+40, 26, '#3a2a22');
  S.npcs.forEach(n => {
    if (n.scene!=='island') return;
    const ny = n.id==='owl' ? bigTree.y-60 : n.y;
    const m = npcMarker(n);
    if (m) { mctx.lineWidth = 2*u; mctx.strokeStyle = m==='ready' ? '#6f9e55' : '#e0904a'; mctx.beginPath(); mctx.arc(n.x, ny, R+(2.5+Math.sin(t*4)*0.8)*u, 0, Math.PI*2); mctx.stroke(); }
    c(n.x, ny, R, NPC_DOT[n.id]);
    mctx.lineWidth = 1.2*u; mctx.strokeStyle = C.ink; mctx.beginPath(); mctx.arc(n.x, ny, R, 0, Math.PI*2); mctx.stroke();
  });
  S.ducklings.forEach(d => { if (d.state!=='hidden') c(d.x, d.y, R*0.55, '#f6d55c'); });
  // camera view and Pip
  mctx.lineWidth = 1.5*u; mctx.strokeStyle = 'rgba(255,250,240,.9)';
  mctx.strokeRect(cam.x, cam.y, Math.min(cam.vw,W), Math.min(cam.vh,H));
  const P = S.player;
  c(P.x, P.y, R*1.6 + Math.sin(t*5)*u, 'rgba(244,184,90,.5)');
  c(P.x, P.y, R*1.05, '#f4b85a');
  mctx.lineWidth = 1.2*u; mctx.strokeStyle = C.ink; mctx.beginPath(); mctx.arc(P.x, P.y, R*1.05, 0, Math.PI*2); mctx.stroke();
}


// The map as a little picture of the painted ground: the scene's own terrain painting, shrunk, with friends as
// dots (ringed when they have something to say), the view frame and Pip. Wide scenes show whole; tall ones (the
// Highlands climb) show a window of the same shape that follows Pip up and down.
const MAP_DOT = { owl:'#a58467', duck:'#fffdf6', hog:'#8f6b50', crab:'#e07355', mole:'#6b5e58', mouse:'#c9a27a', seal:'#b8c2c6',
  puffin:'#2e3138', nana:'#8a6fb0', pebble:'#2e3138', willow:'#b58a5a', juniper:'#cb9f67', pine:'#cf6b40', lark:'#b79a6e', marina:'#7f9a5a' };
// The terrain shrunk to map size once, so each frame copies a small image instead of scaling the whole painting.
let mapGroundCache = null;
function mapGround(layers, SW, SH, k){
  const c = mapGroundCache;
  if (c && c.k === k && c.layers.length === layers.length && c.layers.every((L, i) => L === layers[i].can)) return c.can;
  const can = c?.can || document.createElement('canvas');
  can.width = Math.ceil(SW*k); can.height = Math.ceil(SH*k);
  const x = can.getContext('2d'); x.imageSmoothingQuality = 'high';
  if (joinedLand(S.scene)){
    x.scale(k,k);
    const {island,downs}=storyTerrain;
    if (island?.can) x.drawImage(island.can,islandOrigin,0,W,H);
    for (const id of trailEnds.island){
      const L=storyTerrain[id];
      if (!L?.can) continue;
      const [a,b,w,h]=L.bounds || [0,0,W,W*L.can.height/L.can.width];
      x.drawImage(L.can,islandOrigin+a,b,w,h);
    }
    paintHeadland(x);
    if (downs?.can) x.drawImage(downs.can,0,0,1536,1024);
  } else for (const L of layers){
    if (L.bounds){ x.drawImage(L.can,...L.bounds.map(n=>n*k));continue; }
    const height=L.k ? can.height : can.width*L.can.height/L.can.width;
    x.drawImage(L.can,0,L.south?can.height-height:0,can.width,height);
  }
  mapGroundCache = { can, k, layers: layers.map(L => L.can) };
  return can;
}
function paintedMap(t, w, h){
  const layers = terrainForScene(S.scene).map(name => storyTerrain[name]).filter(L => L?.can);
  if (!layers.length) return false;
  const joined=joinedLand(S.scene), offset=joined?landOffset(S.scene):0;
  const [SW, SH] = joined?[W+islandOrigin,H]:sceneDims(S.scene), aspect = w / h;
  let vx = 0, vy = 0, vw = SW, vh = SH;
  if (SW / SH > aspect) { vh = SH; vw = SH * aspect; vx = Math.max(0, Math.min(SW - vw, S.player.x+offset - vw/2)); }
  else { vw = SW; vh = SW / aspect; vy = Math.max(0, Math.min(SH - vh, S.player.y - vh/2)); }
  const k = w / vw, u = 1/k, R = (w > 200 ? 5.5 : 4.5)*u;
  mctx.setTransform(DPR*k,0,0,DPR*k,-vx*DPR*k,-vy*DPR*k);
  mctx.drawImage(mapGround(layers, SW, SH, DPR*k), 0, 0, SW, SH);
  if(joined) mctx.translate(islandOrigin,0);
  if (joined || S.scene==='island'){
    const bank=northBank();
    if (bank) mctx.drawImage(bank,0,0);
    if (S.day<6 && storyAtlases['island-props']?.bmp){
      const rock=STORY_ART.sprites['mossy-rock'];
      mctx.drawImage(storyAtlases[rock.atlas].bmp,...rock.rect,76,625,100,65);
    }
  }
  const c = (x,y,r,f) => { mctx.beginPath(); mctx.arc(x,y,r,0,Math.PI*2); mctx.fillStyle=f; mctx.fill(); };
  if (joined || S.scene==='island'){
    const x=pipDoor.x,y=pipDoor.y;
    mctx.fillStyle='#247975'; mctx.fillRect(x-4*u,y-4*u,8*u,7*u);
    mctx.fillStyle='#ffdf83'; mctx.beginPath(); mctx.moveTo(x-6*u,y-3*u);
    mctx.lineTo(x,y-9*u); mctx.lineTo(x+6*u,y-3*u); mctx.fill();
  }
  if (S.scene==='highland') c(visits.echo.x,visits.echo.y,4*u,'#89ece3');
  if (S.scene==='deep' && S.home.echo?.song) c(calfAt.x,calfAt.y,4*u,'#83dafa');
  if (joined) mctx.translate(-islandOrigin,0);
  if (S.day===6) for (const [x,y] of westDoors[joined?'downs':S.scene]||[]) c(x,y,4*u,'#ffe59c');
  if (S.scene==='isle'){
    mctx.fillStyle='#8a6a4d'; mctx.fillRect(KEEPER_DOCK.x-58,KEEPER_DOCK.y-24,116,48);
    if (S.home.beacon?.boat) c(KEEPER_BOAT.x,KEEPER_BOAT.y,4*u,'#ffe79e');
  }
  if (S.scene==='cove') c(visits.strand.x,visits.strand.y,4*u,'#ffe79e');
  if (atShore(S.scene)){
    if (S.scene==='strand'){
      c(172,181,5*u,'#ffe79e');c(1330,216,5*u,'#8cdfcb');
    } else {
      c(768,973,5*u,'#ffe79e');
      reefs.forEach(([x,y],i)=>c(x,y,4*u,S.home.turtles?.free.includes(i)?'#a4ff96':'#fff2b3'));
    }
  } else if (visits[S.scene]){
    if (S.scene==='moonwake'){
      c(665,851,4*u,'#ffe79e');
      moonPools.forEach(([x,y],i)=>c(x,y,3*u,beacon().heard.includes(i)?'#ffce6f':'#7ae4ee'));
    } else if (S.scene==='meadow'){
      for (const p of [meadowGate,visits.hollow]) c(p.x,p.y,4*u,'#a0dc94');
    } else c(300,403,4*u,'#a0dc94');
    if (S.scene==='nursery' && S.quests.eels.have===4 && !S.fed)
      nests.forEach(([x,y],i)=>{if(!S.quests.eels.served.includes(i)) c(x,y,3*u,'#ffefaa');});
    if (S.scene==='meadow') bells.forEach(([x,y],i)=>c(x,y,3*u,S.visit.bells.includes(i)?'#ffdf79':'#8896ed'));
  }
  if (S.scene==='cave') c(visits.workshop.x,visits.workshop.y,4*u,'#ffc367');
  if ((joined || S.scene==='island') && waitingLetter() && mapEl.classList.contains('big')) c(mailbox.x+(joined?islandOrigin:0),mailbox.y,3.5*u,'#bd4933');
  if (S.scene==='kitchen') {
    for (const p of kitchenTargets()) c(p.x,p.y,4*u,'#ffefaa');
    c(kitchenExit.x,kitchenExit.y,4*u,'#a0dc94');
  }
  for (const n of S.npcs) {
    if (joined ? !joinedLand(n.scene) : n.scene!==S.scene) continue;
    if(joined) mctx.translate(landOffset(n.scene),0);
    const ny = n.id==='owl' ? n.y - 60 : n.y, mk = npcMarker(n);
    if (mk) { mctx.lineWidth = 2*u; mctx.strokeStyle = mk==='ready' ? '#6f8a43' : '#c9772e'; mctx.beginPath(); mctx.arc(n.x, ny, R+(2.5+Math.sin(t*4)*0.8)*u, 0, Math.PI*2); mctx.stroke(); }
    c(n.x, ny, R, MAP_DOT[n.id] || '#f7ecd3');
    mctx.lineWidth = 1.2*u; mctx.strokeStyle = '#4a3a28'; mctx.beginPath(); mctx.arc(n.x, ny, R, 0, Math.PI*2); mctx.stroke();
    if(joined) mctx.translate(-landOffset(n.scene),0);
  }
  if(joined) mctx.translate(offset,0);
  mctx.lineWidth = 1.5*u; mctx.strokeStyle = 'rgba(255,250,240,.9)';
  mctx.strokeRect(cam.x, cam.y, Math.min(cam.vw,SW), Math.min(cam.vh,SH));
  const P = S.player;
  c(P.x, P.y, R*1.6 + Math.sin(t*5)*u, 'rgba(233,169,75,.5)');
  c(P.x, P.y, R*1.05, '#e9a94b');
  mctx.lineWidth = 1.2*u; mctx.strokeStyle = '#4a3a28'; mctx.beginPath(); mctx.arc(P.x, P.y, R*1.05, 0, Math.PI*2); mctx.stroke();
  return true;
}
