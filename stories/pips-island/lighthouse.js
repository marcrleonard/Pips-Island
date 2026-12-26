// The keeper's log and the voyages it unlocks persist across mornings.
function beacon(){
  return S.home.beacon??={dials:[2,3,0],heard:[],bearing:990};
}
const towerSpots={scope:[78,241],lamp:[300,218],log:[467,233]};
const emblems=['moon','wave','shell','star','anchor'];
const keeperCode=[0,1,4];
let towerPanel, scopeDrag;
function towerHud(){
  const b=beacon();
  if (S.scene==='moonwake') return [['song',b.whales?'Whale song':b.heard.length===3?'Moon arch':'Singing pools',b.whales?'✓':b.heard.length+'/3',b.whales?'done':'active']];
  return [['trail',b.lit?'Beacon':b.read?'Light the beacon':'Keeper’s book',b.lit?'✓':'?',b.lit?'done':'active'],
    ['sail',b.found?'Moonwake Cove':'Telescope',b.found?'✓':'?',b.found?'done':'active']];
}
function towerWelcome(){
  const b=beacon();
  if (S.scene==='moonwake'){
    if (!b.landed){b.landed=true;speak('pip.beacon.land');}
  } else if (!b.intro){ b.intro=true;speak('pip.beacon.intro'); }
}
function towerGoal(x,y){
  S.towerTarget=null;
  if (y>365 && Math.abs(x-300)<79) return [300,400];
  if (y<204){
    S.towerTarget=x<180?'scope':x>380?'log':'lamp';
    return towerSpots[S.towerTarget];
  }
  return [x,y];
}
function updateTower(){
  let name=S.towerTarget;
  if (!name && !S.dialog && !S.trans && !recipe.open){
    // Walking up to the telescope, lamp or book works too, once per approach.
    const near=Object.keys(towerSpots).find(k=>d2(S.player.x,S.player.y,...towerSpots[k])<30);
    if (!near){
      if (!Object.values(towerSpots).some(p=>d2(S.player.x,S.player.y,...p)<70)) S.towerNear=null;
      return;
    }
    if (S.towerNear===near) return;
    S.towerNear=near; name=near;
  } else if (name) S.towerNear=name;
  if (!name || d2(S.player.x,S.player.y,...towerSpots[name])>30) return;
  S.towerTarget=null;
  if (name==='lamp' && beacon().lit) return speak('pip.beacon.lit');
  const b=beacon();
  if (!b.read && !b.lit) return offer('pip.beacon.offer','Read the book',()=>openTower('log'));
  if (name==='scope' && b.lit && !b.found && !b.searching)
    return offer('pip.beacon.search','Look for it',()=>{b.searching=true;openTower(name);});
  openTower(name);
}
function drawBeacon(t){
  const b=beacon();
  if (b.lit && t-S.lightAt<.67 && storyTerrain['beacon-lit']?.can){
    ctx.save();
    ctx.globalAlpha=Math.min(1,(t-S.lightAt)*1.5);
    blitGround(storyTerrain['beacon-lit'],600,450);
    ctx.restore();
  }
  sparkle(468,108,t);
  if (!b.lit) sparkle(300,103,t+.4);
  sparkle(69,113,t+.9);
}
function openTower(which){
  clearGoal(); dragging=false;
  for (const k in keys) keys[k]=false;
  if (which==='log') showLog();
  if (which==='lamp') showDials();
  if (which==='scope') showScope();
  if (which==='whales') showWhales();
  recipe.showModal();
}
function towerHint(){
  if (towerPanel==='lamp') return showLog();
  if (towerPanel==='scope' && beacon().lit){
    beacon().bearing=Math.min(1710,beacon().bearing+320);paintHorizon();
  }
  playConversationVoice('pip.beacon.'+towerPanel);
}
function brass(k,x,y,w){food('brass-'+k,x,y,w);}
function logText(text,x,y,size=26){
  bench.font='bold '+size+'px Georgia, serif';bench.fillStyle='#58301b';
  bench.textAlign='center';bench.textBaseline='middle';bench.fillText(text,x,y);
}
function showLog(){
  towerPanel='log';
  const b=beacon(); b.read=true;
  stationBackground('beacon-ledger');
  recipeLabel('The keeper’s log','');
  logText('The beacon',211,116,30);
  logText('Turn the dials',211,168,21);
  keeperCode.forEach((v,i)=>brass(emblems[v],126+i*85,233,83));
  logText('Moon · Wave · Anchor',211,309,20);
  logText('Moonwake Cove',508,116,27);
  const sea=storyAtlases['beacon-horizon'].bmp;
  bench.save(); bench.beginPath();bench.ellipse(508,219,113,73,0,0,Math.PI*2);bench.clip();
  bench.drawImage(sea,1374,146,636,411,395,146,226,146);bench.restore();
  logText('Look beyond',508,323,21);
  logText('the twin peaks.',508,349,21);
  const action=b.lit?'scope':'lamp';
  brass(action==='lamp'?'sun':'moon',359,399,80);
  recipeButton(359,399,98,98,action==='lamp'?'Open the brass dials':'Look through the telescope',()=>{
    if(action==='lamp')showDials();else showScope();
  });
  renderQuests();saveNow();playConversationVoice('pip.beacon.log');
}
function showDials(){
  towerPanel='lamp';
  const b=beacon();
  recipeLabel('Turn the brass dials','');
  if (!b.read) playConversationVoice('pip.beacon.lamp');
  else playConversationVoice('pip.beacon.turn');
  paintDials();
}
function paintDials(){
  const b=beacon();
  stationBackground('beacon-gears');
  brass('book',360,355,81);
  recipeButton(360,354,109,96,'Check the keeper’s book',()=>showLog());
  for (let i=0;i<3;i++){
    const x=162+i*198, key=emblems[b.dials[i]];
    // The little light only answers after a try, like a real lock.
    const lamp=b.tried?.[i];
    disc(x,140,13,'#261c12');disc(x,140,9,lamp===true?'#ffe68c':lamp===false?'#5a2a1a':'#94512e');
    brass(key,x,239,171);
    recipeButton(x,237,173,168,'Turn dial '+(i+1)+', '+key,()=>{
      b.dials[i]=(b.dials[i]+1)%emblems.length;
      if (b.tried) b.tried[i]=null;
      chime([294+55*b.dials[i]],.08);paintDials();saveNow();
    });
  }
  // The lever: nothing happens until Pip pulls it.
  disc(600,400,46,'#5a3016');disc(600,400,41,'#bc8033');disc(600,400,35,'#ffe5a3');
  logText('Try it',600,401,22);
  recipeButton(600,400,100,100,'Try it',tryDials);
}
function tryDials(){
  const b=beacon();
  b.tried=b.dials.map((v,i)=>v===keeperCode[i]);
  if (b.tried.every(Boolean)){
    if(!b.read) return showLog();
    b.tried=null;b.lit=true;S.lightAt=S.t;leaveRecipe();renderQuests();
    chime([330,494,659,988],.17);speak('pip.beacon.lit');
    return;
  }
  chime([262,220],.12);paintDials();saveNow();
  playConversationVoice('pip.beacon.wrong');
}
// A sliding optical field over a single panorama. Drag or step by arrow.
// Capture on the panel so a swipe never becomes an accidental sighting.
function showScope(){
  towerPanel='scope'; scopeDrag=null;
  stationBackground('beacon-gears');
  const b=beacon();
  const glass=recipeButton(360,235,417,417,'Inspect this view',inspectHorizon);
  glass.onpointerdown=e=>{
    glass.setPointerCapture(e.pointerId);
    const start=e.clientX, bearing=b.bearing, scale=1050/station.clientWidth;
    scopeDrag=false;
    glass.onpointermove=move=>{
      if (!move.buttons) return;
      if (Math.abs(move.clientX-start)>5) scopeDrag=true;
      b.bearing=Math.max(312,Math.min(1710,bearing+(start-move.clientX)*scale));
      paintHorizon();
    };
  };
  glass.onpointerup=()=>{glass.onpointermove=null;saveNow();};
  for (const dir of [-1,1]){
    recipeButton(360+dir*284,235,121,155,dir<0?'Look left':'Look right',()=>{
      b.bearing=Math.min(1710,Math.max(312,b.bearing+dir*234));
      chime([294],.055);paintHorizon();saveNow();
    });
  }
  recipeButton(78,394,99,106,'Read the chart',()=>showLog());
  paintHorizon();
  playConversationVoice('pip.beacon.'+(b.boat?'dock':b.found?'found':b.lit?'scope':'dark'));
}
function paintHorizon(){
  const b=beacon(), sea=storyAtlases['beacon-horizon'].bmp;
  bench.drawImage(storyAtlases['beacon-gears'].bmp,0,0,720,480);
  disc(360,240,228,'#351e14');disc(360,240,223,'#eab359');disc(360,240,217,'#633916');
  disc(360,240,212,'#091922');
  bench.save();bench.beginPath();bench.arc(360,240,202,0,Math.PI*2);bench.clip();
  bench.drawImage(sea,b.bearing-309,44,618,618,158,38,404,404);
  if (!b.lit){bench.fillStyle='rgba(7,16,48,.78)';bench.fillRect(150,30,420,420);}
  const rim=bench.createRadialGradient(360,240,134,360,240,204);
  rim.addColorStop(0,'rgba(4,12,25,0)');rim.addColorStop(1,'rgba(4,12,25,.72)');
  bench.fillStyle=rim;bench.fillRect(150,30,420,420);
  bench.strokeStyle='#ffefc0aa';bench.lineWidth=1.5;
  bench.beginPath();bench.arc(360,240,48,0,Math.PI*2);bench.stroke();
  for(let i=0;i<4;i++){
    bench.translate(360,240);bench.rotate(Math.PI/2);bench.translate(-360,-240);
    bench.fillStyle='#ffefc0cc';bench.fillRect(359,165,2,40);
  }
  bench.restore();
  for (const dir of [-1,1]){
    const x=360+dir*284;
    disc(x,235,45,'#bc8033');disc(x,235,40,'#ffe5a3');logText(dir<0?'‹':'›',x,228,76);
  }
  brass('book',78,394,83);
  station.querySelector('[data-out]')?.remove();
  if (b.found){
    brass('boat',642,394,97);
    recipeButton(642,394,108,111,'Go outside',()=>{leaveRecipe();goTo('isle');}).dataset.out='yes';
  }
  recipeLabel(b.found?'Go outside':b.lit?'Find the moon arch':'The beacon is dark','');
}
function inspectHorizon(e){
  if (scopeDrag && e.detail){scopeDrag=false;return;}
  const b=beacon();
  if (!b.lit) return playConversationVoice('pip.beacon.dark');
  const x=b.bearing+(e.detail?(e.clientX-station.getBoundingClientRect().left)/station.clientWidth-.5:0)*1101;
  if (x<650){
    whaleCall();recipeLabel('A whale’s tail!','');playConversationVoice('pip.beacon.tail');
  } else if (x<1440 || b.bearing<1440){
    recipeLabel('Twin Peaks','');playConversationVoice('pip.beacon.peaks');
  } else {
    b.found=true;chime([392,494,587,784],.14);
    paintHorizon();renderQuests();saveNow();playConversationVoice('pip.beacon.'+(b.boat?'dock':'found'));
  }
}

// ---------- The keeper's boat ----------
// Finding the moon arch doesn't sail anywhere by itself. Back outside, the relit beam guides an empty
// little boat in to the dock below the lighthouse. From then on it's tied up there, separate from Captain Puff's.
const BOAT_IN = 5.5;     // seconds to drift in
function updateKeeperBoat(){
  const b=S.home.beacon, p=S.player;
  if (!b?.found || S.dialog || S.trans || S.ending || pendingDialogue===S) return;
  if (b.landed) b.boat=true;      // saves from when the telescope sailed straight there
  if (!b.boat){
    if (S.boatIn!=null){
      p.face=1;
      if (S.t-S.boatIn<BOAT_IN) return;
      S.boatIn=null; b.boat=true; S.moonArmed=true;
      chime([392,494,587,784],.16); renderQuests(); saveNow();
      return speak('pip.beacon.boat');
    }
    // Wait until the dock is in view, in case a save reopens across the isle.
    if (d2(p.x,p.y,KEEPER_DOCK.x,KEEPER_DOCK.y)<170)
      speak('pip.beacon.glimpse',()=>{ clearGoal(); S.boatIn=S.t; chime([784,659,587],.3); });
    return;
  }
  const d=d2(p.x,p.y,KEEPER_BOARD.x,KEEPER_BOARD.y);
  if (d>70) S.moonArmed=true;
  if (S.moonArmed && d<24) moonTrip('moonwake');
}
function keeperBoatAt(t){
  const {x,y}=KEEPER_BOAT;
  if (S.home.beacon?.boat) return {x,y,left:0};
  if (S.boatIn==null) return null;
  const left=(1-Math.min(1,(t-S.boatIn)/BOAT_IN))**2;      // slows down as it reaches the dock
  return {x:x+150*left,y:y+130*left,left};
}
function drawKeeperBoat({x,y,left},t){
  const bob=Math.sin(t*1.5)*2.3;
  ctx.save();
  ctx.lineCap='round'; ctx.lineWidth=2;
  ctx.strokeStyle='rgba(255,255,255,.5)';
  ctx.beginPath(); ctx.ellipse(x,y+6,43,8,0,0,Math.PI*2); ctx.stroke();
  if (left>.01){
    ctx.globalAlpha=Math.min(1,left*4);
    for (const n of [1,2,3]){
      ctx.beginPath(); ctx.moveTo(x+28+n*13,y+1+n*7); ctx.lineTo(x+12+n*13,y+12+n*8); ctx.stroke();
    }
  }
  ctx.restore();
  paintStorySprite('plain-boat',x,y+bob,-1);
  if (!S.home.beacon.landed && S.home.beacon.boat && !S.dialog) sparkle(x,y-34,t);
}
function moonTrip(to){
  goTo(to);
  S.trans.half=1.15;
  S.trans.label=to==='moonwake'?'Sailing to Moonwake Cove…':'Back to Puffin Isle…';
}
const moonPools=[[260,486],[770,642],[1173,394]];
const moonVoices=[392,523,659];
const moonBeach=smoothPts([[114,459],[268,350],[329,245],[559,286],[761,246],[1030,291],[1239,205],
  [1363,297],[1281,532],[1300,712],[1073,839],[888,829],[721,795],[523,848],[228,801],[95,666]]);
function moonWalkable(x,y){
  if (x>632 && x<696 && y>733 && y<968) return true;
  return inPoly(moonBeach,x,y) && moonPools.every(([px,py])=>((x-px)/102)**2+((y-py)/56)**2>1);
}
function moonGoal(x,y){
  if (x>553 && x<907 && y>799) return [664,892];
  if (x>579 && x<989 && y<267){ S.byMoonArch=false; return [780,303]; }
  for (const [px,py] of moonPools){
    if (Math.abs(x-px)<115 && Math.abs(y-py)<85) return [px,py+80];
  }
  return [x,y];
}
function updateMoonwake(){
  const p=S.player, b=beacon();
  if (p.y>851) return moonTrip('isle');
  const i=moonPools.findIndex(([x,y])=>d2(x,y,p.x,p.y)<133);
  if (i>=0 && i!==S.nearPool){
    chime([moonVoices[i],moonVoices[i]*1.5],.23);
    if (!b.heard.includes(i)){
      b.heard.push(i);renderQuests();
      if (b.heard.length===3) speak('pip.beacon.arch');
    }
  }
  S.nearPool=i;
  const byArch=d2(p.x,p.y,780,303)<75;
  if (byArch && !S.byMoonArch){
    if (b.heard.length===3){
      b.whales=true;renderQuests();saveNow();openTower('whales');
    } else speak('pip.beacon.listen');
  }
  S.byMoonArch=byArch;
}
function drawMoonwake(t){
  drawStoryGround('moonwake',1448,1086,()=>{});
  const b=beacon();
  moonPools.forEach(([x,y],i)=>{
    const heard=b.heard.includes(i);
    if (!onScreen(x,y,[-145,-90,145,95])) return;
    ctx.save();
    for(let j=0;j<3;j++){
      const u=(t*.39+i*.31+j/3)%1;
      ctx.globalAlpha=(1-u)*.8;ctx.lineWidth=2.2;
      ctx.strokeStyle=heard?'#fff0a4':'#afffff';
      ctx.beginPath();ctx.ellipse(x,y,14+u*103,8+u*50,0,0,Math.PI*2);ctx.stroke();
    }
    ctx.restore();
    if (heard) paintStorySprite('brass-'+emblems[keeperCode[i]],x,y-12,1,1.43);
    else sparkle(x,y-12,t+i);
  });
  // Cold sparks rise from the breaking waves, even before the pools sing.
  if (cam.y<295){
    for(let i=0;i<22;i++){
      const phase=(i*.618+t*.23)%1;
      const x=486+(i*107)%503+Math.sin(i+t)*7;
      const y=242+Math.sin(i*7)*20-phase*44;
      circ(x,y,1.4+Math.sin(i*11)*.8,'rgba(179,255,255,'+Math.sin(phase*Math.PI)*.87+')');
    }
    if (b.heard.length===3) sparkle(785,105,t);
  }
  sparkle(664,861,t);
  drawPipStyled(t); drawPops();drawTargetRing();
}
function whaleCall(){
  try {
    const audio=ac(), now=audio.currentTime;
    for(const [start,base] of [[0,164],[1.13,294]]){
      const osc=audio.createOscillator(), gain=audio.createGain(), at=now+start;
      osc.type='sine';osc.frequency.setValueAtTime(base,at);
      osc.frequency.exponentialRampToValueAtTime(base*1.56,at+.54);
      osc.frequency.exponentialRampToValueAtTime(base*.85,at+1.66);
      gain.gain.setValueAtTime(.0001,at);
      gain.gain.exponentialRampToValueAtTime(.15,at+.23);
      gain.gain.exponentialRampToValueAtTime(.0001,at+1.78);
      osc.connect(gain).connect(audio.destination);osc.start(at);osc.stop(at+1.8);
    }
  } catch(e){}
}
function showWhales(){
  towerPanel='whales';
  stationBackground('beacon-whales');
  recipeLabel('Two voices in the moonlight','');
  brass('whale',652,409,101);
  recipeButton(652,409,118,118,'Hear the whales',whaleCall);
  whaleCall();
}
