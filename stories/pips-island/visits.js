// Places off the main routes. Door coordinates are walkable approach
// points, separate from the painted entrance and from the return position.
const wideHall=sc=>sc==='echo' || sc==='treehouse' || sc==='workshop';
const atShore=sc=>sc==='strand' || sc==='lagoon';
const mailbox={x:1100,y:766};
const visits = {
  echo:{from:'highland',x:1178,y:1204,width:111,height:170,label:'Echo Falls'},
  strand:{from:'cove',x:867,y:505,width:79,height:132,label:'Shellstrand'},
  lagoon:{from:'strand',x:1330,y:285,width:108,height:160,label:'Turtle Lagoon'},
  workshop:{from:'cave',x:781,y:844,height:119,width:48,label:'Digby’s workshop'},
  treehouse:{from:'island',x:1128,y:901,height:130,width:70,label:'Bramble’s post office'},
  home:{from:'island',...pipDoor,height:122,width:68,label:'Pip’s house'},
  garden:{from:'home',x:506,y:213,height:181,label:'Willow Garden'},
  nursery:{from:'isle',x:1180,y:462,height:110,label:'Nana Puff’s house'},
  // Reached by the keeper's boat (lighthouse.js), not a door, so its door point sits off the map.
  moonwake:{from:'isle',x:-999,y:-999,height:0,label:'Moonwake Cove'},
  lighthouse:{from:'isle',x:1600,y:637,height:178,label:'The lighthouse'},
  meadow:{from:'highland',x:500,y:372,height:100,label:'Starbell Hollow'},   // on the grass west of the trail, off the path
  hollow:{from:'meadow',x:1155,y:118,height:90,label:'Blossom Lookout'},
};
const nests = [[109,276],[227,235],[388,248],[492,319]];
// Starbell Hollow's gate is a Day 4 teaser (Willow points it out) and opens on Day 5.
const hollowOpen = () => S.day>4;
const smallScene = sc => inMill(sc) || sc==='kitchen' || (!atShore(sc) && sc!=='meadow' && sc!=='moonwake' && !!visits[sc]);
function sceneWalkable(sc){
  if (joinedLand(sc)) return sc==='downs'?landWalk:(x,y)=>landWalk(x+islandOrigin,y);
  if (isWest(sc)) return (x,y)=>westWalk(sc,x,y);
  if (atShore(sc)) return sc==='strand'?strandWalk:lagoonWalk;
  if (sc==='moonwake') return moonWalkable;
  if (sc==='meadow') return meadowWalkable;
  if (visits[sc]) return (x,y)=>visitWalkable(sc,x,y);
  return {kitchen:kitchenWalkable,cave:caveWalkable,cove:coveWalkable,isle:isleWalkable,
    highland:highlandWalkable,deep:deepWalkable}[sc] || walkable;
}
function visitWalkable(sc,x,y){
  if (wideHall(sc)){
    if (x<26 || x>754 || y>345) return false;
    const oak=sc==='treehouse', pier=Math.abs(Math.abs(x-390)-127);
    if (sc==='workshop' && d2(x,y,475,178)<34) return false;
    if (pier<30 && y<(oak?206:181)) return false;
    if (y>(oak?305:285) && Math.abs(x-390)>(oak?49:42) && Math.abs(x-390)<110) return false;
    return y>=(oak ? (x<278?198:x>498?187:171) : (x>505?178:158));
  }
  if (x<40 || x>560 || y>405) return false;
  if (sc==='home') return y>=201 && (x>212 || y>=222) && (y<366 || Math.abs(x-300)<92);
  if (sc==='garden') return y>=143 && (y<346 || Math.abs(x-300)<98) &&
    beds.every(([bx,by])=>Math.abs(x-bx)>36 || Math.abs(y-by)>15);
  if (sc==='hollow') return y>=170+Math.max(0,Math.abs(x-300)-105)*.38 &&
    (y<348 || Math.abs(x-300)<190-(y-348)*1.7);
  if (sc==='lighthouse') return y>=202+Math.max(0,Math.abs(x-300)-110)*.25 &&
    (y<366 || Math.abs(x-300)<70);
  return y>=202 && (x>80 && x<520 || y>230) &&
    nests.every(([nx,ny])=>d2(x,y,nx,ny)>19);
}
// Aim at the painted object, then walk to the existing crossing. A deliberate
// tap can take Pip straight back even while the arrival guard is still set.
function trailGoal(x,y){
  const hit=(p,w,top,bottom)=>Math.abs(x-p.x)<w && y>p.y-top && y<p.y+bottom;
  const cross=(p,key)=>{ S[key]=true; return [p.x,p.y]; };
  if (S.scene==='cave'){
    if (hit(shaft,40,20,100)) return cross(shaft,'shaftArmed');
    if (digStage()===2 && hit(CAVE_LADDER2,43,99,23)) return cross(CAVE_LADDER2,'ladder2Armed');
  }
  if (S.scene==='cove'){
    if (hit(COVE_LADDER,43,103,24)) return cross(COVE_LADDER,'coveLadderArmed');
    if (S.day>=5 && hit(DIVE_SPOT,86,90,50)) return cross(DIVE_SPOT,'diveArmed');
  }
  if (S.scene==='deep' && hit(SURFACE,86,110,52)) return cross(SURFACE,'surfaceArmed');
  if (S.scene==='cove' || S.scene==='isle'){
    const stop=S.scene==='cove'?BOAT_COVE:BOAT_ISLE;
    if (S.day>=3 && S.boat && S.boatAt===S.scene &&
        Math.abs(x-stop.bx)<87 && y>stop.by-139 && y<stop.by+32){
      if (S.quests.sail.state==='new'){
        const captain=S.npcs.find(n=>n.id==='puffin' && n.scene===S.scene);
        if (captain){ captain.near=false; captain.tapped=true; }
        return PUFF_SPOT[S.scene];
      }
      return cross(stop,'boatArmed');
    }
    if (S.scene==='isle'){
      if (S.home.beacon?.boat && hit(KEEPER_BOAT,46,78,20)) return cross(KEEPER_BOARD,'moonArmed');
      const eel=S.eels.find(e=>!e.caught && hit(e,40,52,24));
      if (eel) return [eel.x,eel.y];
    }
  }
  if (S.scene==='highland'){
    if (hit(HILL_EXIT,90,45,150)) return cross(HILL_EXIT,'hExitArmed');
    const lamp=S.hLanterns.find(l=>!l.lit && hit(l,45,70,12));
    if (lamp) return [lamp.x,lamp.y];
  }
  if (S.scene==='island' && S.day>=4 && hit(NORTH_PATH,60,240,20))
    return cross(NORTH_PATH,'northArmed');
}
function visitGoal(x,y){
  if(S.scene==='island' && !passOpen() && rockWall(x,y)){
    S.byRockfall=false;
    return [PASS_STOP.x,PASS_STOP.y];
  }
  if (joinedLand(S.scene)){
    const gx=x+landOffset(S.scene);
    if (gx<islandOrigin){
      const [a,b]=westGoal(gx,y,'downs');
      return [a-landOffset(S.scene),b];
    }
    if (S.scene==='downs'){
      for (const door of [visits.home,visits.treehouse]){
        if(Math.abs(gx-islandOrigin-door.x)<door.width && y>door.y-door.height && y<door.y+16)
          return [islandOrigin+door.x,door.y];
      }
      return [x,y];
    }
  }
  const trail=trailGoal(x,y);
  if (trail) return trail;
  if(S.day===6){const goal=westGoal(x,y);if(goal) return goal;}
  if (S.scene==='deep' && S.home.echo?.song && d2(x,y,calfAt.x,calfAt.y)<112){
    S.calfNear=false;
    return [calfAt.x-112,calfAt.y+40];
  }
  if (atShore(S.scene)) return shoreGoal(x,y);
  if (wideHall(S.scene)){
    if (Math.abs(x-390)<72 && y>=Math.min(305,cam.y+cam.vh-18)) return [390,337];
    if (S.scene==='echo'){
      S.echoTarget=null;
      if (y<201){
        S.echoTarget=x<261?0:x<518?1:2;
        return [echoPools[S.echoTarget],194];
      }
      return [x,y];
    }
    if (S.scene==='workshop') return workshopGoal(x,y);
    if (repliesReady() && x>520 && y<220){ S.atShelf=false; return [640,207]; }
    if (x<258 && y<228){ S.atDesk=false; return [155,223]; }
    if (postOfficeOpen() && Math.abs(x-390)<75 && y<182){ S.atWindow=false; return [390,180]; }
    return [x,y];
  }
  if (S.scene==='moonwake') return moonGoal(x,y);
  if (S.scene==='lighthouse') return towerGoal(x,y);
  if (S.scene==='island'){
    // The painted burrow opening sits above their walkable thresholds.
    if (Math.abs(x-burrow.x)<65 && y>burrow.y-39 && y<burrow.y+58){
      S.doorArmed=true;
      return [burrow.x,burrow.y+64];
    }
  }
  for (const door of Object.values(visits)){
    // The owl's tap target is at the trunk, just right of the ladder's feet.
    if (door===visits.treehouse && x>door.x+34 && y>door.y-47) continue;
    if (door===visits.meadow && !hollowOpen()) continue;
    if (S.scene===door.from && Math.abs(x-door.x)<(door.width||48) && y>=door.y-door.height && y<door.y+16)
      return [door.x,door.y];
  }
  if (!visits[S.scene]) return [x,y];
  if (S.scene==='nursery' && S.quests.eels.state==='done'){
    S.bathTarget=nests.findIndex(([nx,ny])=>Math.abs(x-nx)<37 && y>ny-64 && y<ny+23);
    if (S.bathTarget>=0){
      const [nx,ny]=nests[S.bathTarget];
      return [nx,ny+32];
    }
  }
  if (S.scene==='meadow' && Math.abs(x-meadowGate.x)<64 && y>meadowGate.y-102)
    return [meadowGate.x,meadowGate.y-16];
  if (S.scene!=='meadow' && y>=377 && Math.abs(x-300)<77) return [300,400];
  if (S.scene==='home' || S.scene==='garden') return homeGoal(x,y);
  if (S.scene==='hollow'){
    S.replayBells=S.visit.bells.length===3 && Math.abs(x-405)<57 && y<166;
    if (S.replayBells) return [405,211];
  }
  const spots = S.scene==='nursery' ? nests : S.scene==='meadow' ? bells : [];
  for (const [px,py] of spots) if (Math.abs(px-x)<35 && y>py-80 && y<py+16){
    if (S.scene==='nursery') S.byBreakfast=false;
    if (S.scene==='meadow') S.nearBell=-1;
    return [px,py+30];
  }
  return [x,y];
}
function checkVisitDoor(){
  if(S.picnic?.bedtime && !S.trans && !S.dialog && S.scene==='island' &&
      d2(S.player.x,S.player.y,pipDoor.x,pipDoor.y)<25) return goTo('home');
  if (S.dialog || S.trans || eveningLocked() || S.show) return;
  const P=S.player;
  if (S.scene==='island'){
    if (!passOpen()){
      const close=P.x<rockfallEdge(P.y)+57 && P.y>ROCKWALL_TOP && P.y<ROCKWALL_BOTTOM;
      if (!close) S.byRockfall=false;
      if (close && !S.byRockfall && (!P.goal || (P.goal.x<=PASS_STOP.x+8 && P.goal.y>ROCKWALL_TOP && P.goal.y<ROCKWALL_BOTTOM))){
        S.byRockfall=true;
        return S.day>=6 ? clearingInvite() : speak('pip.west.blocked');
      }
    }
  }
  for (const [id,d] of Object.entries(visits)){
    if ((wideHall(id) || atShore(id) || id==='home') && P.goal && d2(P.goal.x,P.goal.y,d.x,d.y)>28) continue;
    if (id==='meadow' && !hollowOpen()){
      const near=S.scene==='highland' && d2(P.x,P.y,d.x,d.y)<40;
      if (near && !S.gateNear) { S.gateNear=true; speak('pip.highland.gate.shut'); return; }
      if (!near) S.gateNear=false;
      continue;
    }
    if (S.scene===d.from && d2(P.x,P.y,d.x,d.y)<25) return goTo(id);
  }
}
function enterVisit(T){
  const d=visits[T.from]?.from===T.to ? visits[T.from] : null;
  if (T.from==='moonwake'){ Object.assign(S.player,{x:1664,y:KEEPER_BOARD.y,face:-1}); S.moonArmed=false; }
  else if (d) Object.assign(S.player,{x:d.x,y:d.y+71});
  else if (T.to==='strand') Object.assign(S.player,{x:231,y:282});
  else if (T.to==='lagoon') Object.assign(S.player,{x:768,y:849});
  else if (T.to==='moonwake') Object.assign(S.player,{x:668,y:730});
  else if (T.to==='meadow') Object.assign(S.player,{x:meadowGate.x,y:meadowGate.y-129});
  else if (wideHall(T.to)){
    // Keep the first activity in view on 4:3 tablets without losing the exit.
    const shift=Math.max(0,Math.min(48,(600-362*innerWidth/innerHeight)*.4));
    Object.assign(S.player,{x:390-shift,y:246});
  }
  else Object.assign(S.player,{x:300,y:T.to==='home' || T.to==='garden' || T.to==='lighthouse' ? 284 : 333});
  S.atWindow=S.atDesk=S.atShelf=false;
  S.echoTarget=null; S.echoNear=null; S.digTarget=null; S.atBench=false; S.atRocks=false;
  S.bathTarget=-1; S.byBreakfast=false; S.homeNear=null; S.keepsake=-1; S.bloom=null; S.nearBell=-1;
  if (T.to==='nursery' || T.from==='nursery'){
    const n=S.npcs.find(n=>n.id==='nana');
    Object.assign(n,{scene:T.to,near:!!d,tapped:false},d ? {x:1068,y:498} : {x:180,y:329});
  }
  S.towerTarget=null; S.towerNear=null; S.bathNear=-1; S.replayBells=false; S.nearPool=-1; S.byMoonArch=false;
  S.lastMeal=null;
  renderQuests();
}
function inviteBreakfast(first=[]){
  const outside=S.scene==='isle';
  offer([...first,'nana.offer'],outside?'Go inside':'Feed them',()=>{
    const e=S.quests.eels;
    e.state='active'; e.breakfast=true;
    if (outside){ e.invitedIn=true; goTo('nursery'); }
    else speak('nana.nests');
  });
}
function visitWelcome(){
  if (S.scene==='echo' && !S.home.echo){
    echoBook();return speak('pip.highland.echo.intro');
  }
  if (atShore(S.scene)) return shoreWelcome();
  if (S.scene==='workshop' && !S.home.dig){
    S.home.dig={display:[],held:null};
    return inviteDig();
  }
  if (S.scene==='treehouse'){
    if (!postOfficeOpen()) return speak('owl.post.dream');
    if (!S.home.post?.[S.day]) return speak('owl.post.hello');
  }
  if (S.scene==='home' || S.scene==='garden') return homeWelcome();
  const e=S.quests.eels;
  if (S.scene==='nursery' && e.state==='done' && !S.home.bathInvite) return inviteBath();
  if (S.scene==='nursery' && S.day===3 && e.state!=='done'){
    // Carry the fishing conversation through the door. Tapping Nana
    // still gives a reminder, even when we skip an automatic greeting.
    if (e.have<4){
      if (e.state==='new') talk(S.npcs.find(n=>n.id==='nana'));
      return;
    }
    if (e.invitedIn){ e.invitedIn=false; return speak('nana.nests'); }
    if (e.breakfast || e.served.length) return;
    return inviteBreakfast(['nana.thanks']);
  }
  if (S.scene==='meadow') S.home.hollowSeen=true;
  if (S.scene==='meadow' && !S.visit.entered){
    S.visit.entered=true;
    speak('pip.highland.meadow');
  }
  if (S.scene==='hollow'){
    if (S.visit.bells.length===3){
      playLookoutChorus();
    } else speak('pip.highland.lookout');
  }
  if (S.scene==='lighthouse' || S.scene==='moonwake') towerWelcome();
}
function playLookoutChorus(){
  S.replayBells=false;
  chime([...S.visit.bells.map(i=>bellNotes[i]),1047],.34);
  speak('pip.highland.chorus');
}
function updateVisit(){
  if (S.dialog || S.trans || pendingDialogue===S) return;
  if (atShore(S.scene)) return updateShore();
  if (S.scene==='meadow') return updateMeadow();
  const P=S.player, v=S.visit, e=S.quests.eels;
  if (wideHall(S.scene) && d2(P.x,P.y,390,337)<22) return goTo(visits[S.scene].from);
  if (S.scene==='hollow' && S.replayBells && d2(P.x,P.y,405,211)<27) return playLookoutChorus();
  if (S.scene==='echo') return updateEcho();
  if (S.scene==='workshop') return updateWorkshop();
  if (S.scene!=='moonwake' && d2(P.x,P.y,300,403)<29) return goTo(visits[S.scene].from);
  if (S.scene==='home' || S.scene==='garden') return updateHome();
  if (S.scene==='treehouse'){
    const windowSeat=d2(P.x,P.y,390,180)<21;
    if (windowSeat && !S.atWindow && postOfficeOpen()) speak('owl.post.view.'+S.day);
    S.atWindow=windowSeat;
    const near=d2(P.x,P.y,155,223)<30;
    if (near && !S.atDesk) openPost(true);
    S.atDesk=near;
    const shelf=d2(P.x,P.y,640,207)<32;
    if (shelf && !S.atShelf && repliesReady()) openPost(false,true);
    S.atShelf=shelf;
    return;
  }
  const near=([x,y])=>d2(P.x,P.y,x,y)<45;
  if (S.scene==='lighthouse') return updateTower();
  if (S.scene==='moonwake') return updateMoonwake();
  if (S.scene==='nursery' && e.state==='done'){
    if (S.bathTarget>=0 && near(nests[S.bathTarget])) startNearbyBath();
    else if (S.bathTarget<0 && !S.dialog && !S.trans && !recipe.open){
      // Walking up to a nest also starts bath time, once per visit to that nest.
      const i=nests.findIndex(p=>d2(p[0],p[1],P.x,P.y)<40);
      if (i<0){ if (!nests.some(p=>d2(p[0],p[1],P.x,P.y)<75)) S.bathNear=-1; }
      else if (S.bathNear!==i){ S.bathNear=i; startNearbyBath(); }
    }
  } else if (S.scene==='nursery' && S.day===3 && e.have===4 && e.state!=='done'){
    const i=nests.findIndex((p,i)=>near(p) && !e.served.includes(i));
    if (i<0){ S.byBreakfast=false; return; }
    if (!e.breakfast && !e.served.length){
      if (!S.byBreakfast){ S.byBreakfast=true; inviteBreakfast(); }
      return;
    }
    e.served.push(i);
    S.lastMeal={i,t:S.t,x:P.x,y:P.y-22};
    chime([660,784+i*95],.1);
    if (e.served.length===4){
      const tell=goTell('nana');
      e.state='done'; S.fed=true;
      inviteBath(['nana.after',tell]);
    }
    renderQuests();
  }
}
function drawGardenGate(x=visits.meadow.x,y=visits.meadow.y){
  cached('garden-gate',x,y,[-67,-110,67,10],()=>{
    ell(x,y-36,30,32,'#483029');
    paintStorySprite('garden-gate',x,y);
  },{shadow:48,h:66});
}
function drawVisit(t){
  if (atShore(S.scene)) return drawShore(t);
  if (S.scene==='meadow') return drawMeadow(t);
  if (S.scene==='moonwake') return drawMoonwake(t);
  const v=S.visit, e=S.quests.eels;
  ctx.fillStyle='#382419'; ctx.fillRect(cam.x,cam.y,cam.vw,cam.vh);
  const bright=S.scene==='lighthouse' && beacon().lit && !(t-S.lightAt<.67) && storyTerrain['beacon-lit']?.can;
  drawStoryGround(bright?'beacon-lit':S.scene,...sceneDims(S.scene),()=>{ctx.fillStyle='#ce9756';ctx.fillRect(0,0,600,450);});
  const ents=[{y:S.player.y,f:()=>{
    if(S.sleeping!=null && t-S.sleeping>=.48){
      groundContact(125,148,43,7,.42);
      paintStorySprite('pip-asleep',125,150);
    } else if(S.climbing!=null)drawBedHop();
    else drawPipStyled(t);
  }}];
  if (S.scene==='home' || S.scene==='garden') drawHome(t,ents);
  else if (S.scene==='treehouse'){
    roomCharacter('bramble',165,173,1,1.55);
    if (postOfficeOpen()){
      if(waitingLetter()) sparkle(104,114,t);
      if (repliesReady()) sparkle(643,138,t+1);
      sparkle(395,99,t+2);
    }
  }
  else if (S.scene==='echo') drawEcho(t);
  else if (S.scene==='workshop'){
    drawWorkshop(t);
    ents.push({y:178,f:()=>roomCharacter('digby',475,178,-1,1.14)});
    const held=S.home.dig?.held;
    if (held && !recipe.open) ents.push({y:S.player.y+1,f:()=>{
      const x=S.player.x+11*S.player.face,y=S.player.y-14;
      if (finds[held.i].pieces && held.turns.some(Boolean)) brokenShell(x,y,24,held.turns);
      else paintStorySprite(finds[held.i].art,x,y,1,.44);
    }});
  }
  else if (S.scene==='nursery'){
    const n=S.npcs.find(n=>n.id==='nana');
    ents.push({y:n.y,f:()=>roomCharacter('nana-puff',n.x,n.y,S.player.x<n.x?-1:1,1.32)});
    nests.forEach(([x,y],i)=>ents.push({y,f:()=>{
      const age=S.lastMeal?.i===i?t-S.lastMeal.t:Infinity;
      const full=e.state==='done'||e.served.includes(i);
      const asleep=e.state==='done' && S.home.pufflings?.[i]?.stage==='asleep';
      const pose=asleep?'asleep':full && age>.32?'happy':'hungry';
      const bob=pose==='hungry'?Math.sin(t*3+i)*1.5:0;
      roomCharacter('chick-'+pose,x,y,i<2?1:-1);
      if (asleep) paintStorySprite(puffToys[i],x+18,y-7,1,.63);
      else if (e.state==='done') sparkle(x+17,y-45,t+i);
      if (!full && e.have===4) sparkle(x+18,y-49+bob,t+i);
    }}));
  } else if (S.scene==='hollow'){
    if (v.bells.length===3) sparkle(405,85,t);
  } else drawBeacon(t);
  ents.sort((a,b)=>a.y-b.y).forEach(e=>e.f());
  if (S.scene==='nursery' && S.lastMeal){
    const m=S.lastMeal, u=(t-m.t)/.36;
    if (u<1){
      const [x,y]=nests[m.i];
      drawEelBody(m.x+(x-m.x)*u,m.y+(y-34-m.y)*u-Math.sin(u*Math.PI)*23,u*.5,.85);
    }
  }
  drawPops(); drawTargetRing();
}
