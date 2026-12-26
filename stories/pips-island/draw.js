// Frame drawing and overlays.
function draw(){
  const t = S.t;
  LOOK = lookFor(S.scene);
  ctx.setTransform(1,0,0,1,0,0);
  ctx.fillStyle = S.scene==='cave' ? '#11202e' : (GROUND_EDGE || C.sea); ctx.fillRect(0,0,cvs.width,cvs.height);
  ctx.setTransform(DPR*cam.z,0,0,DPR*cam.z,-cam.x*DPR*cam.z,-cam.y*DPR*cam.z);
  if (joinedLand(S.scene)) drawMainland(t);
  else if (isWest(S.scene)) drawWest(t); else if (visits[S.scene]) drawVisit(t); else if (S.scene==='kitchen') drawKitchen(t); else if (S.scene==='cave') drawCave(t); else if (S.scene==='cove') drawCove(t); else if (S.scene==='isle') drawIsle(t); else if (S.scene==='highland') drawHighland(t); else if (S.scene==='deep') drawDeep(t); else drawIsland(t);
  drawOverlays(t);
}
function drawIslandTree(tree, index){
  const {x, y, s, kind} = tree, box = treeBox(tree);
  faded(x, y, box, () => cached('tree'+index, x, y, box,
    () => seatInGrass(x,y+3*s,(kind==='birch'?10:16)*s,0,() => drawTree(tree)),
    {shadow:30*s, shy:4, h:(kind==='pine' ? 100 : 110)*s}));
}
// Render both neighbourhoods in the same view. Only the active side draws
// Pip and the target ring, even when a tap sends him across the whole bend.
// Every day ends in the evening. The dusk painting fades in over the day ground.
function drawIslandGround(){
  drawStoryGround('island',W,H,drawGroundStatic);
  if (!S.ending) return;
  const dusk=loadStoryGround('island-dusk');
  if (!dusk.can) return;
  ctx.save();
  ctx.globalAlpha=Math.min(1,S.ending*1.5);
  blitGround(dusk,W,H);
  ctx.restore();
}
function drawMainland(t){
  const offset=landOffset(S.scene), localX=cam.x;
  ctx.save();
  ctx.translate(-offset,0);
  cam.x=localX+offset;
  ctx.save();ctx.translate(islandOrigin,0);cam.x-=islandOrigin;
  drawIslandGround();
  ctx.restore();cam.x+=islandOrigin;
  paintHeadland(ctx,cam);
  if (cam.x<1536 && storyTerrain.downs?.can) blitGround(storyTerrain.downs,1536,1024);
  if (cam.x<1540 || S.scene==='downs') drawWest(t,'downs');
  if (cam.x+cam.vw>islandOrigin || S.scene==='island'){
    ctx.translate(islandOrigin,0);cam.x-=islandOrigin;
    drawIsland(t);
  }
  ctx.restore();cam.x=localX;
}
// The red flag belongs to the oak, not to a separate interaction.
function drawPostFlag(up){
  const {x,y}=mailbox;
  ctx.save();
  ctx.shadowColor='rgba(43,22,8,.72)';ctx.shadowOffsetY=3;ctx.shadowBlur=4;
  paintStorySprite('oak-box',x,y);
  ctx.translate(x-12,y-15);
  if(!up)ctx.rotate(-Math.PI/2);
  ctx.fillStyle='#945325';ctx.fillRect(-2,-39,4,40);
  ctx.shadowColor='transparent';
  ctx.fillStyle='#f7c564';ctx.fillRect(-1,-39,1.5,40);
  const red=ctx.createLinearGradient(-22,-38,-2,-26);
  red.addColorStop(0,'#ab2316');red.addColorStop(.55,'#ff6041');red.addColorStop(1,'#bb2419');
  ctx.fillStyle=red;
  ctx.beginPath();ctx.moveTo(-1,-39);ctx.lineTo(-23,-39);ctx.lineTo(-18,-32);ctx.lineTo(-23,-25);ctx.lineTo(-1,-25);ctx.fill();
  circ(0,0,3,'#edab48');
  ctx.restore();
}
function drawIsland(t){
  if (!joinedLand(S.scene)) drawIslandGround();
  cached('cottage-path',house.x,house.y,[-52,-10,182,94],()=>{ doorTrack(house.x-15,house.y,165,70,-23,21); cottageStones(); });
  cached('home-path',pipDoor.x,pipDoor.y,[-35,-38,137,70],()=>{
    doorTrack(pipDoor.x,pipDoor.y-22,110,63,-11,17);
    cottageStones({x:pipDoor.x+13,y:pipDoor.y-23});
  });
  cached('burrow-path',burrow.x,burrow.y,[-50,28,50,122],()=>doorTrack(burrow.x,burrow.y+43,-18,52,3,22));
  drawBigTreeShadow();
  drawOrchardLight(t);
  if (S.picnic && !S.picnic.later)supperGround();
  if (S.day >= 2) drawPicnic(t);
  drawGroundLive(t);

  // tall grass where ducklings hide (the plain tufts are part of the ground image)
  const tuftSpots = S.ducklings.filter(d=>d.state==='hidden').map(d=>({x:d.x,y:d.y,duck:true}));

  if (S.home.star==='orchard') drawFallenStar(t);
  // y-sorted entities
  const ents = [];
  if(S.day===6 && !passOpen()) addClearingRocks(ents);
  else if(!passOpen()) addRockfall(ents);
  else paintStorySprite('pass-trail',148,667,1,1,.39);
  ents.push({y:pipDoor.y-22, f:()=>drawPipHouse(t)});
  trees.forEach((tree, i) => {
    const paint = () => drawIslandTree(tree, i);
    if (tree.y<northLimit(tree.x)) paint();
    else ents.push({y:tree.y, f:paint});
  });
  rocks.forEach((r,i) => {
    const paint=()=>cached('rock'+i,r.x,r.y,[-r.s-2,-r.s*1.1,r.s+2,r.s*0.45+2],()=>drawRock(r),{shadow:r.s,h:r.s*0.8});
    if (r.y<northLimit(r.x)) paint();
    else ents.push({y:r.y,f:paint});
  });
  if (cam.y<540){
    const bank=northBank();
    if (bank) ctx.drawImage(bank,0,0);
  }
  if (bakingOutside()) drawForaging(t,ents);
  S.bushes.forEach((b,i) => {
    if (bakingOutside() && S.baking.stage==='berries' && b.x===berryPatch.x && b.y===berryPatch.y) return;
    ents.push({y:b.y, f:() => cached('bush'+i+b.berry, b.x, b.y, [-34,-50,34,6], () => drawBush(b,0), {shadow:28, h:40})});
  });
  tuftSpots.forEach(s => ents.push({y:s.y, f:() => styled(s.x, s.y, [-40,-50,40,4], () => {
    const wig = (t + s.x*0.01) % 3 < 0.7 ? 1 : 0.15;
    drawTuft(s.x,s.y,t,wig);
    if (wig===1) circ(s.x+4, s.y-36 - Math.sin(t*14)*2, 5, '#f6d55c');
  }, {shadow:20, h:30, key:'tuft:'+s.x, fps:12})}));
  const {y}=visits.treehouse;
  const oakBox=[-190,-270,190,54];
  ents.push({y,f:()=>faded(bigTree.x,y,oakBox,()=>{
    cached(S.ending?'bigtree':'oak-post',bigTree.x,bigTree.y,oakBox,()=>{
      drawBigTree(0);
      if(S.ending)return;
      // Branch treads follow the root up to the hollow and fade with the bark.
      ctx.save();
      ctx.shadowColor='rgba(43,22,8,.78)';ctx.shadowBlur=3;
      ctx.shadowOffsetX=2;ctx.shadowOffsetY=4;
      const steps=[[-46,23,.04],[-35,7,-.08],[-31,-10,.09],[-20,-26,-.06],[-17,-42,.08],[-7,-57,-.04]];
      steps.forEach(([dx,dy,a],i)=>paintStorySprite('steps-frame'+i,bigTree.x+dx,bigTree.y+dy,1,1-i*.035,a));
      ctx.restore();
    });
    if(!S.ending){
      const up=!!waitingLetter();
      cached('oak-mailbox-'+up,mailbox.x,mailbox.y,[-60,-70,26,16],()=>{
        drawPostFlag(up);
      });
    }
  })});
  ents.push({y:house.y, f:() => { cached('house'+S.quests.berry.state, house.x, house.y, [-75,-114,74,20], () => seatInGrass(house.x,house.y+4,54,20,()=>drawHouse(0)), {shadow:50, shy:1, h:94}); }});
  ents.push({y:burrow.y+50, f:() => { cached('mound'+(storyAtlases['detail-props']?.bmp?'p':''), burrow.x, burrow.y, [-94,-60,94,65], () => seatInGrass(burrow.x,burrow.y+46,73,24,()=>drawMound(0)), {shadow:80, shy:40, h:60}); drawMoundFx(t); }});
  if (!S.ending) drawNest();
  if (!S.shell.taken) ents.push({y:S.shell.y, f:() => styled(S.shell.x, S.shell.y, [-16,-40,34,6], () => drawShell(S.shell,t), {shadow:12, h:10, key:'shell', fps:8})});
  S.ducklings.forEach(d => {
    if (d.state==='follow' || d.state==='picnic') ents.push({y:d.y, f:() => drawDucklingStyled(d,t)});
  });
  S.npcs.forEach(n => {
    if (n.scene!=='island') return;
    if (n.id==='owl') { if (!S.ending) ents.push({y:visits.treehouse.y+1, f:() => drawNpcStyled(n,t)}); return; }
    if (n.id==='duck' && S.day>=2 && !S.ending) return;
    if (['willow','juniper','pine','lark'].includes(n.id)) return ents.push({y:n.y, f:() => drawHNpc(n,t)});
    ents.push({y:n.y, f:() => drawNpcStyled(n,t,false)});
  });
  if(S.scene==='island'){
    if (clearingOpen) {
      // Walk to the verge for a clear view without changing the saved position.
      const u=clearEase(clearView.t/.7);
      const p={...S.player,x:S.player.x+(293-S.player.x)*u,y:S.player.y+(692-S.player.y)*u,
        moving:u<1,walk:clearView.t*12,face:u<1 && S.player.x<293?1:-1};
      ents.push({y:p.y,f:()=>{shadow(p.x,p.y+4,16,56);drawOtter(p,t);}});
    } else ents.push({y:S.player.y, f:() => drawPipStyled(t)});
  }
  if (S.day >= 4) ents.push({y:NORTH_PATH.y+NP_SIGN.dy, f:drawNorthSign});
  // swimming ducklings sit on pond, draw before entities sorted (pond is ground)
  S.ducklings.forEach(d => { if (d.state==='swim') styled(d.x, d.y, [-26,-24,26,8], () => drawSwimDuck(d.x,d.y,d.face||1,t, S.day>=2 ? 1.35 : 1), {key:'swim:'+S.ducklings.indexOf(d), fps:12}); });
  if (S.day>=2 && !S.ending) { const m = S.npcs.find(n => n.id==='duck'); styled(m.x, m.y, [-36,-40,36,10], () => drawMamaSwim(m, t), {key:'mamaswim', fps:12}); }
  ents.sort((a,b) => a.y-b.y).forEach(e => e.f());
  if (S.day < 4) {
    // Low wisps cross Pip at the trailhead while the heavier bank stays behind him.
    drawNorthClouds(t, NORTH_WISPS);
    drawNorthSign();
  }
  if (S.picnic && !S.picnic.later){
    drawNpcStyled(S.npcs.find(n=>n.id==='owl'),t);
    supperDetails(t);
  }else if (S.ending) drawNpcStyled({id:'owl', x:bigTree.x+70, y:bigTree.y+150}, t);

  if (S.day>=2 && S.baking.stage!=='done') sparkle(house.x-16,house.y-18,t);
  // markers
  drawMarkers(t,'island');

  // butterflies
  for (const b of S.butterflies) {
    const fl = Math.abs(Math.sin(b.p*12));
    ctx.save(); ctx.translate(b.x,b.y); ctx.rotate(Math.sin(b.p)*0.45); ctx.scale(0.34+fl*0.66,1);
    const painted = paintStorySprite('butterfly',0,0);
    ctx.restore();
    if (painted) continue;
    ctx.fillStyle = b.c;
    ell(b.x-4*fl, b.y, 5*fl+1, 4, b.c); ell(b.x+4*fl, b.y, 5*fl+1, 4, b.c);
  }
  for (const g of S.gulls) drawGull(g,t);
  if (S.scene==='island'){ if (S.picnic?.bedtime) sparkle(pipDoor.x,pipDoor.y-70,S.t); drawPops(); drawTargetRing(); }
}
function drawPops(){
  ctx.font = '800 20px Grandstander, system-ui, sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
  for (const p of S.pops) { if (p.scene !== S.scene) continue;
    const a = Math.min(1, 2 - p.t*1.1); ctx.globalAlpha = Math.max(0,a);
    const yy = p.y - p.t*30;
    ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.strokeStyle = '#f7ecd3'; ctx.strokeText(p.text, p.x, yy);
    ctx.fillStyle = '#4a3a28'; ctx.fillText(p.text, p.x, yy);
  }
  ctx.globalAlpha = 1;
}
function drawTargetRing(){
  if (S.player.goal && (!S.ending || S.picnic?.bedtime)) { const T=S.player.goal; ctx.strokeStyle='rgba(255,250,240,.8)'; ctx.lineWidth=3; ctx.beginPath(); ctx.ellipse(T.x,T.y,12,6,0,0,Math.PI*2); ctx.stroke(); }
}
const MARK_Y = { wool:71,gannet:71,pony:94, owl:55, duck:48, hog:52, crab:52, mole:62, mouse:56, seal:50, puffin:70, nana:72, pebble:44, willow:118, juniper:66, pine:62, lark:42, marina:54 };
function drawMarkers(t,scene=S.scene){
  S.npcs.forEach(n => { if (n.scene!==scene) return; if (!S.ending && mailFor(n.id)){
    paintStorySprite('letter',n.x,n.y-MARK_Y[n.id]+Math.sin(t*3)*3); return;
  }
  const k = npcMarker(n); if (k) marker(n.x, n.y - MARK_Y[n.id], t, k); });
}
// The soft storybook vignette, painted once per screen size at quarter resolution (it is only a smooth gradient).
let vignetteCache = null;
function vignette(){
  const w = innerWidth, h = innerHeight;
  if (vignetteCache?.w === w && vignetteCache.h === h) return vignetteCache.can;
  const can = document.createElement('canvas'); can.width = Math.ceil(w/4); can.height = Math.ceil(h/4);
  const x = can.getContext('2d'); x.scale(can.width/w, can.height/h);
  const vg = x.createRadialGradient(w/2,h/2,Math.min(w,h)*0.45,w/2,h/2,Math.max(w,h)*0.75);
  vg.addColorStop(0,'rgba(52,67,58,0)'); vg.addColorStop(1,'rgba(52,67,58,.14)');
  x.fillStyle = vg; x.fillRect(0,0,w,h);
  vignetteCache = { w, h, can };
  return can;
}
function drawOverlays(t){
  // soft storybook vignette
  ctx.setTransform(DPR,0,0,DPR,0,0);
  ctx.drawImage(vignette(), 0, 0, innerWidth, innerHeight);
  drawMap(t);
  drawTideGauge(t);
  if (S.trans) {
    const T = S.trans, half = T.half || 0.4, a = Math.max(0, Math.min(1, Math.min(T.t, 2*half - T.t)/0.4));
    ctx.fillStyle = `rgba(20,16,24,${a})`; ctx.fillRect(0,0,innerWidth,innerHeight);
    if (T.label && a > 0.5) {
      // a little boat bobbing across the dark while Captain Puff sails
      ctx.globalAlpha = (a-0.5)*2; ctx.save();
      const bx = innerWidth/2 - 120 + Math.min(1, T.t/(2*half))*240, by = innerHeight/2 - 20;
      if(T.cart){
        ctx.strokeStyle='#af8464';ctx.lineWidth=4;ctx.beginPath();
        ctx.moveTo(innerWidth/2-168,by);ctx.lineTo(innerWidth/2+168,by);ctx.stroke();
        paintStorySprite('pip-idle-pose',bx,by-31);
        paintStorySprite('mole-cart',bx,by+Math.sin(S.t*32));
        ctx.restore();
      }else{
      drawBoatAt(bx, by, S.t, 0.8); ctx.restore();
      ctx.strokeStyle = 'rgba(140,200,212,.8)'; ctx.lineWidth = 3; ctx.beginPath();
      for (let x = innerWidth/2 - 160; x <= innerWidth/2 + 160; x += 8) ctx.lineTo(x, by + 12 + Math.sin(x*0.08 + S.t*3)*3); ctx.stroke();
      }
      ctx.font = '800 24px Grandstander, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fffaf0'; ctx.fillText(T.label, innerWidth/2, by + 64);
      ctx.globalAlpha = 1;
    }
  }

  // sunset wash + fireflies for ending
  if (S.ending && S.scene!=='home') {
    const e = S.ending;
    const g = ctx.createLinearGradient(0,0,0,innerHeight);
    const wash=S.scene==='island'?.4:1;
    g.addColorStop(0, `rgba(244,150,110,${0.35*e*wash})`); g.addColorStop(1, `rgba(120,90,160,${0.3*e*wash})`);
    ctx.fillStyle = g; ctx.fillRect(0,0,innerWidth,innerHeight);
    // Stable world cells keep each light in its patch of grass as the
    // camera crosses the island. Cull cells beyond the viewport.
    const cell=100;
    for(let col=Math.floor(cam.x/cell)-1;col<=Math.ceil((cam.x+cam.vw)/cell);col++){
      for(let row=Math.floor(cam.y/cell)-1;row<=Math.ceil((cam.y+cam.vh)/cell);row++){
        const i=col*137+row*89;
        const x=(col+.5)*cell+Math.sin(i)*31+Math.sin(t*.5+i)*15;
        const y=(row+.5)*cell+Math.cos(i*3)*32+Math.cos(t*.4+i*2)*12;
        if(S.picnic && d2(x,y,supperX,supperY)>305 && d2(x,y,pipDoor.x,pipDoor.y)>230)continue;
        ctx.fillStyle = `rgba(255,236,150,${e*(0.4+0.6*Math.abs(Math.sin(t*2+i)))})`;
        ctx.beginPath(); ctx.arc((x-cam.x)*cam.z,(y-cam.y)*cam.z,2.5,0,Math.PI*2); ctx.fill();
      }
    }
  }
  if(S.picnic?.bedtime && S.scene==='home'){
    ctx.fillStyle='rgba(45,29,83,.19)';
    ctx.fillRect(0,0,innerWidth,innerHeight);
  }
  if(S.sleeping!=null){
    ctx.fillStyle='rgba(26,21,49,'+Math.min(.92,Math.max(0,S.t-S.sleeping-1.15))+')';
    ctx.fillRect(0,0,innerWidth,innerHeight);
  }
}
