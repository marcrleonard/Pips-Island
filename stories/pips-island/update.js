// Per-frame game logic.
// ---------- Update ----------
function update(dt){
  S.t += dt;
  for (const timer of S.timers) {
    if (timer.at > S.t) continue;
    S.timers.delete(timer);
    timer.run();
  }
  if (S.climbing!=null || reader.open || library.open || recipe.open) return;
  const P = S.player;
  const scriptedEnding=S.ending && !S.picnic?.bedtime;
  let vx = 0, vy = 0;
  if (!S.dialog && !S.finished && !S.trans && !S.show && S.boatIn==null) {
    const kx = (keys['arrowright']||keys['d']?1:0) - (keys['arrowleft']||keys['a']?1:0);
    const ky = (keys['arrowdown']||keys['s']?1:0) - (keys['arrowup']||keys['w']?1:0);
    if ((kx||ky) && !scriptedEnding) { const l=Math.hypot(kx,ky); vx=kx/l; vy=ky/l; clearGoal(); }
    else if (P.target) {
      const dx=P.target.x-P.x, dy=P.target.y-P.y, l=Math.hypot(dx,dy);
      if (l < 6) { if (P.path && P.path.length) { P.target = P.path.shift(); const d2x=P.target.x-P.x, d2y=P.target.y-P.y, l2=Math.hypot(d2x,d2y)||1; vx=d2x/l2; vy=d2y/l2; } else clearGoal(); }
      else { vx=dx/l; vy=dy/l; }
    }
  }
  P.swim = isSwimming(P.x, P.y);
  if(P.swim) P.wetIn=S.scene;
  else if(P.wetIn && swimDepth(P.x,P.y)<.03){
    if(P.wetIn===S.scene){
      P.shake=S.t;
      if(soundMix && soundChoices.nature)footfall(actx.currentTime,2200,.38,.12);
    }
    P.wetIn=null;
  }
  const speed = scriptedEnding ? 110 : P.swim ? 120 : 190;
  P.moving = !!(vx||vy);
  if (P.moving) {
    const canWalk = sceneWalkable(S.scene);
    // Keep collision checks at walking intervals even during a Shift sprint.
    const steps = keys.shift && !scriptedEnding ? 5 : 1;
    let moved = false;
    for (let i=0; i<steps; i++) {
      let step = speed*dt;
      if (P.target && steps>1) {
        const dx=P.target.x-P.x, dy=P.target.y-P.y, distance=Math.hypot(dx,dy);
        if (distance<6) break;
        vx=dx/distance; vy=dy/distance;
        step=Math.min(step,distance);
      }
      const nx=P.x+vx*step, ny=P.y+vy*step;
      let advanced = false;
      if (canWalk(nx,ny)) { P.x=nx; P.y=ny; advanced = true; }
      else {
        // steer around: try slightly turned directions, then the two axis slides
        const a0 = Math.atan2(vy,vx);
        for (const da of [0.5,-0.5,1.0,-1.0,1.4,-1.4]) {
          const tx2 = P.x+Math.cos(a0+da)*step, ty2 = P.y+Math.sin(a0+da)*step;
          if (canWalk(tx2,ty2)) { P.x=tx2; P.y=ty2; advanced = true; break; }
        }
        if (!advanced && vx && canWalk(nx,P.y)) { P.x=nx; advanced = true; }
        else if (!advanced && vy && canWalk(P.x,ny)) { P.y=ny; advanced = true; }
      }
      if (!advanced) break;
      moved = true;
    }
    if (!moved && P.goal) { if (!P.repathed) { const g = P.goal; setGoal(g.x, g.y); P.repathed = true; } else clearGoal(); }
    if (Math.abs(vx) > 0.15) P.face = vx>0?1:-1;
    P.moving = moved;
    if (moved) P.walk += dt*12;
    const last = S.trail[S.trail.length-1];
    if (!last || d2(last.x,last.y,P.x,P.y) > 3) { S.trail.push({x:P.x,y:P.y,f:P.face}); if (S.trail.length>220) S.trail.shift(); }
  }

  if (joinedLand(S.scene)) followWestTrail();
  if (!S.dialog && !S.ending && !S.trans && !S.show) {
    for (const n of S.npcs) {
      if (n.scene !== S.scene) continue;
      // talkAt: talk from a fixed spot (Mama Duck in the pond is reached from its bank)
      const at = n.talkAt || { x: n.x, y: n.y + (n.perch?78:0), r: 78 };
      // Bramble can hear Pip anywhere between the roots and the tip of
      // his branch. Keep the approach on the left clear for the steps.
      let d = d2(P.x,P.y,at.x,at.y) - (at.r - 78);
      if (n.perch){
        const u=Math.max(0,Math.min(1,(P.x-at.x)/(n.x-at.x)));
        d=Math.min(d,d2(P.x,P.y,at.x+u*(n.x-at.x),at.y-62*u)-10);
        if(P.x<visits.treehouse.x+28 && !n.tapped) d=Math.max(d,79);
      }
      // Nana walks through the door with Pip. Only a change in the catch
      // calls for another automatic reminder. An explicit tap always works.
      const repeat=n.id==='nana' && S.day===3 && !mailFor('nana') &&
        (S.quests.eels.state==='done' || S.quests.eels.breakfast || S.quests.eels.lastCatch===S.quests.eels.have);
      const ladder=visits.treehouse;
      if (n.id==='owl' && P.goal && d2(P.goal.x,P.goal.y,ladder.x,ladder.y)<25) continue;
      const passing=(inMill(S.scene) && n.id==='wool') || S.day===6 && !westMarker(n) && !mailFor(n.id) && !['wool','gannet','pony','hog'].includes(n.id);
      const auto = n.tapped || (!passing && !repeat && !smallScene(S.scene) && !(n.id==='mouse' && S.quests.song.state==='active'));
      if (d < 78 && !n.near && auto) { n.near = true; n.tapped = false; talk(n); if (pendingDialogue === S) return; break; }
      if (d > 120) n.near = false;
    }
  }

  // Day 2: Mama Duck paddles a slow loop inside the pond and the ducklings follow in a line behind her.
  if (S.day>=2 && S.scene==='island') { const m = S.npcs.find(n => n.id==='duck'); if (m && !S.ending) Object.assign(m, pondLoop(S.t*0.3)); }
  // ducklings
  let followIdx = 0;
  for (const dk of S.ducklings) {
    if (S.scene==='island' && dk.state==='hidden' && d2(P.x,P.y,dk.x,dk.y) < 62 && !S.dialog) {
      dk.state='follow'; chime([784,988,1175],0.09); pop(dk.x, dk.y-40, 'Peep peep!'); renderQuests();
      earlyFind('duck','duck','pip.early.duck');
      const n = S.ducklings.filter(d=>d.state==='follow').length;
      if (n===3) gameDelay(() => !S.dialog && speak('pip.ducks.all'), 700);
    }
    if (dk.state==='follow') {
      followIdx++;
      const k = S.trail.length - 1 - followIdx*13;
      const tp = S.trail[Math.max(0,k)] || P;
      dk.x += (tp.x - dk.x)*Math.min(1,dt*8); dk.y += (tp.y + 6 - dk.y)*Math.min(1,dt*8);
      dk.face = tp.f || P.face;
    }
    if (dk.state==='swim' && S.day>=2) {
      const i = S.ducklings.indexOf(dk), at = pondLoop(S.t*0.3 - 0.5 - i*0.38);
      dk.x = at.x; dk.y = at.y + 4 + Math.sin(S.t*2 + i)*1.5; dk.face = at.face;
    } else if (dk.state==='swim') { dk.a += dt*0.6; const r = 55 + (S.ducklings.indexOf(dk))*14; dk.x = pond.x + Math.cos(dk.a)*r; dk.y = pond.y + Math.sin(dk.a)*r*0.55; dk.face = -Math.sin(dk.a) > 0 ? 1 : -1; }
    if (dk.state==='picnic') { dk.x += (dk.goal[0]-dk.x)*dt*0.9; dk.y += (dk.goal[1]-dk.y)*dt*0.9; }
  }

  if (S.scene==='island') { findFallenStar(); updateForaging(); }
  // berries
  for (const b of S.bushes) {
    if (S.scene==='island' && b.berry && S.quests.berry.state!=='done' && S.quests.berry.have < 5 && d2(P.x,P.y,b.x,b.y) < 62) {
      b.berry=false; S.quests.berry.have++; chime([880,1175],0.08); pop(b.x, b.y-46, `${S.quests.berry.have} blueberr${S.quests.berry.have===1?'y':'ies'}`); renderQuests();
      earlyFind('berry','hog','pip.early.berry');
      if (S.quests.berry.have===5 && S.quests.berry.state!=='new') gameDelay(() => !S.dialog && speak('pip.berries.all'), 600);
    }
  }
  // shell
  const sh = S.shell;
  if (S.scene==='island' && !sh.taken && d2(P.x,P.y,sh.x,sh.y) < 55) {
    sh.taken = true; S.quests.shell.have = true; S.hinted.add('crab'); chime([988,1319,1568],0.1); pop(sh.x, sh.y-40, 'A shiny shell!'); renderQuests();
    gameDelay(() => !S.dialog && speak('pip.shell.found'), 600);
  }

  if (S.scene==='island' || S.scene==='cave' || S.scene==='cove' || S.scene==='isle' || S.scene==='highland') checkVisitDoor();
  if (S.day===6 && S.scene==='meadow') updateWest(dt);
  if (isWest(S.scene)) updateWest(dt);
  else if (visits[S.scene]) updateVisit(); else if (S.scene==='kitchen') updateKitchen(); else if (S.scene==='cave') updateCave(dt); else if (S.scene==='cove') { updateCove(dt); updateCoveDive(); } else if (S.scene==='isle') updateIsle(dt); else if (S.scene==='highland') updateHighland(dt); else if (S.scene==='deep') updateDeep(dt); else { updateDoor(); updateNorthPath(); updateCottageDoor(); }
  updateTrans(dt);

  // ending walk
  if (S.ending) {
    S.ending = Math.min(1, S.ending + dt/6);
    for (const n of S.npcs) if (n.route) stepNpc(n, dt, 120);
  }

  // footprints on sand
  if (S.scene==='island' && P.moving && P.y>408 && (headland(P.x,P.y) ? P.y>westShore(P.x)-26 : onSand(P.x,P.y))) {
    const lp = S.lastPrint;
    if (!lp || d2(lp.x,lp.y,P.x,P.y) > 18) {
      const side = (S.prints.length % 2) ? 1 : -1;
      const ang = Math.atan2(vy, vx);
      S.prints.push({ x: P.x + Math.cos(ang+Math.PI/2)*5*side, y: P.y + Math.sin(ang+Math.PI/2)*5*side, a: ang, t: 0 });
      S.lastPrint = { x:P.x, y:P.y };
      if (S.prints.length > 90) S.prints.shift();
    }
  }
  S.prints.forEach(p => p.t += dt);
  S.prints = S.prints.filter(p => p.t < 9);
  for (const g of S.gulls) { g.x += g.v*dt; g.p += dt; if (g.x > W+200) { g.x = -200; g.y = 200 + Math.random()*1400; } }

  for (const b of S.butterflies) { b.p += dt; b.x += Math.cos(b.p*0.4)*26*dt; b.y += Math.sin(b.p*0.53)*20*dt; }
  S.pops = S.pops.filter(p => (p.t += dt) < 1.8);

  const joined=joinedLand(S.scene);
  const [SW, SH] = joined?[islandOrigin+W,H]:sceneDims(S.scene);
  const left=joined?-landOffset(S.scene):0;
  const showing = !!S.show && S.show.t < 5.0;
  const fitZ = Math.min(innerWidth/(CW*0.95), (innerHeight-90)/(CH*0.95));
  // the climb is framed tighter so there's less in the frame and it feels like a path, not a map
  const sceneZoom = S.scene==='highland' ? 1.2 : 1;
  const room=smallScene(S.scene);
  const landscape=isWest(S.scene) || atShore(S.scene) || S.scene==='moonwake' || S.scene==='island' || S.scene==='highland' || S.scene==='meadow';
  const zoom=showing ? Math.min(cam.baseZ,fitZ) : cam.baseZ;
  // Keep the western camera framing independent of painting resolution.
  const westWeight=joined?Math.max(0,Math.min(1,(islandOrigin+330-(P.x-left))/920)):0;
  const base=joined ? zoom+(Math.min(zoom,1)-zoom)*westWeight : isWest(S.scene) && !room ? Math.min(zoom,1) : zoom*sceneZoom;
  // Fit the painted canvas even on wide tablets. Rooms follow Pip vertically.
  const zT=cam.zT=S.picnic && !S.picnic.bedtime ? Math.min(innerWidth/415,innerHeight/395,2.7) : S.scene==='bluff' ? Math.max(innerWidth/SW,innerHeight/SH) : wideHall(S.scene) ? Math.max(innerWidth/600,innerHeight/SH) : room || landscape ? Math.max(room?0:base,innerWidth/SW,innerHeight/SH) : base;
  if (cam.snap || Math.abs(cam.z-zT)<.001) cam.z=zT;
  else cam.z+=(zT-cam.z)*Math.min(1,dt*2.4);
  cam.vw=innerWidth/cam.z; cam.vh=innerHeight/cam.z;
  const topPad = S.dialog ? 70 : Math.min(innerHeight*0.32, 240);   // lean past the top edge so the HUD and map never hide the top of a scene
  const botPad = S.dialog ? dlg.offsetHeight + 28 : 0;
  const freeH = Math.max(120, innerHeight - topPad - botPad);
  const screenY = S.dialog ? topPad + freeH*0.62 : innerHeight*0.55;
  let tx = Math.max(left, Math.min(left+SW - cam.vw, P.x - cam.vw/2));
  const topLimit = landscape ? 0 : -topPad/cam.z;
  let ty = Math.max(topLimit, Math.min(SH - cam.vh + botPad/cam.z, P.y - screenY/cam.z));
  if (cam.vw > SW) tx = (SW-cam.vw)/2;
  // the whole scene fits on screen vertically (tall phones): slide between "top edge below the HUD" and "bottom edge
  // at the screen's bottom", following Pip, instead of centring (which put the top of the cave under the map)
  if (cam.vh > SH && !S.dialog) { const a = -topPad/cam.z, b = SH - cam.vh; ty = Math.max(Math.min(a,b), Math.min(Math.max(a,b), P.y - screenY/cam.z)); }
  if (S.scene==='bluff' && !S.dialog){
    // Keep the sunset above the picnic. Pan down to reveal the trail home.
    ty=Math.max(0,Math.min(SH-cam.vh,P.y+96-cam.vh));
  }
  if (room){
    const bottom=Math.max(0,SH-cam.vh);
    // The choice row can cover a character near the mat. Let just the area
    // behind the card extend below the painting while the conversation lasts.
    if (S.dialog){
      const friend=S.npcs.find(n=>n.scene===S.scene && n.id===S.dialog.lines[S.dialog.i].speaker);
      const feet=Math.max(P.y+6,friend?.y||0);
      ty=Math.max(0,Math.min(bottom,ty),feet-(innerHeight-botPad)/cam.z);
      if (friend && Math.abs(P.x-friend.x)+100<cam.vw) tx=(P.x+friend.x-cam.vw)/2;
    }
    // Start high enough to see the windows. Reveal the exit as Pip approaches it.
    else if (inMill(S.scene)) ty=Math.min(bottom,Math.max(0,P.y+52-cam.vh));
    else if (wideHall(S.scene)){
      ty=Math.min(bottom,Math.max(0,P.y+45-cam.vh,bottom*(P.y-212)/73));
    }
    else if (S.scene==='home' || S.scene==='garden' || S.scene==='lighthouse'){
      // Frame the shelf and shed on entry, then follow Pip down to the mat.
      ty=Math.max(0,Math.min(bottom,Math.max(P.y+48-cam.vh,bottom*(P.y-284)/95)));
    }
    else ty=bottom*Math.max(0,Math.min(1,(P.y-260)/123));
  }
  if (joined && !S.dialog){
    // The southern path in the Downs still leads offscreen to Sunset Bluff.
    const edge=1024+(H-1024)*Math.max(0,Math.min(1,(P.x-left-1160)/810));
    ty=Math.min(ty,Math.max(0,edge-cam.vh));
  }
  if (showing) { tx = CW/2 - cam.vw/2; ty = CH/2 + 30 - cam.vh/2; }
  if(S.picnic && !S.picnic.bedtime){
    tx=supperX-15-cam.vw/2;
    ty=supperY-cam.vh*.48+(S.dialog?Math.min(87,botPad/(2*cam.z)):0);
    if(S.picnic.look){tx=seaView[0]-cam.vw/2;ty=seaView[1]-cam.vh/2;}
    updateSupper();
  }
  if (cam.snap) { cam.x = tx; cam.y = ty; cam.snap = false; }
  else { const k = Math.min(1, dt*(S.picnic?.drift?2.2:7)); cam.x += (tx-cam.x)*k; cam.y += (ty-cam.y)*k; }
  if (room || landscape){
    cam.x=Math.max(left,Math.min(left+SW-cam.vw,cam.x));
    cam.y=Math.max(0,Math.min(SH-cam.vh+(room?botPad/cam.z:0),cam.y));
  }
}

