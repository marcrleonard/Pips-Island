// Pip's house. The shelf follows the story, while the garden survives mornings.
const beds=[[155,251],[302,197],[444,267]];
const flowersAtHome=['sunflower','hollyhock','bluebells'];
const shelfX=[231,264,297,330,363,396,429];
function treasures(){
  const q=S.quests, h=S.home;
  return [S.day>1 || q.glow.have>=4, S.day>2 || q.pools?.seen===4,
    S.day>3 || !!S.fed, h.beds.every(n=>n===2), h.pearl || q.pearls?.have===3, ['found','planted','grown'].includes(h.star),
    h.dig?.display.length===3];
}
function gardenStep(){
  const h=S.home;
  return !h.seeds?'shed':h.beds.includes(0)?'plant':!h.water?'spring':h.beds.includes(1)?'water':'grown';
}
function homeHud(){
  if (S.scene==='home'){
    const count=treasures().filter(Boolean).length;
    return [['shell','Keepsakes',count+'/'+shelfX.length,count===shelfX.length?'done':'active']];
  }
  const h=S.home;
  if (h.wild && h.wild!=='grown'){
    const hint={seed:'Plant wildflowers',planted:'Visit the spring',wet:'Water wildflowers'};
    return [['seeds',hint[h.wild],'','active']];
  }
  if (h.star==='found' || h.star==='planted'){
    const hint=h.star==='found'?'Plant the star':h.starWater || h.water?'Water the star':'Visit the spring';
    return [['seeds',hint,'','active']];
  }
  const step=gardenStep(), label={shed:'Find the seed shed',plant:'Plant seeds',spring:'Fill the can at the spring',water:'Water the sprouts',grown:'Willow Garden'};
  const count=S.home.beds.filter(n=>n===(step==='plant'?1:2)).length;
  return [['seeds',label[step],step==='plant'||step==='water'?count+'/3':'',step==='grown'?'done':'active']];
}
function drawPipHouse(t){
  const {x,y}=pipDoor;
  const box=[-66,-110,88,20];
  faded(x,y-22,box,()=>cached('pip-cottage',x,y-22,box,()=>{
    seatInGrass(x+10,y-20,54,22,()=>paintStorySprite('pip-cottage',x,y-22));
  },{shadow:51,h:94}));
  if (S.picnic?.bedtime || !S.home.visited || (S.day>=4 && !S.home.repaired)) sparkle(x,y-56,t);
}
function homeWelcome(){
  const h=S.home;
  if (S.scene==='garden'){
    if (!h.entered) { h.entered=true; speak('pip.garden.shed'); }
    return;
  }
  h.visited=true;
  if(S.picnic?.bedtime){
    h.welcome=true;
    saveNow();
    // Day 1 is the night the glowcap first lights the shelf; later evenings remember that day's adventure.
    return speak(S.day>1 ? 'pip.home.night.d'+S.day : 'pip.home.night');
  }
  if (S.day>=4 && !h.repaired){
    h.welcome=true;
    S.surprise=true;
    // Bramble tells Pip to go and look; the friends wait by the new steps and let Pip find them.
    chime([392,523,659,784,1047],.15);
    speak('pip.home.garden',()=>{ h.repaired=true; S.surprise=false; });
  } else if (!h.welcome){
    h.welcome=true;
    speak('pip.home.welcome');
  }
}
// Keepsakes only speak when chosen: a tap on the shelf itself, or Enter/Space beside it.
// Walking past, or tapping the wall and floor around it, stays quiet.
const nearestKeepsake=x=>shelfX.reduce((best,sx,i)=>Math.abs(x-sx)<Math.abs(x-shelfX[best])?i:best,0);
function pickKeepsake(){
  const {x,y}=S.player, i=nearestKeepsake(x);
  if (d2(x,y,shelfX[i],218)>=30) return false;
  clearGoal();
  S.keepsake=i;
  return true;
}
function homeGoal(x,y){
  // Finding a new path to the same keepsake doesn't cancel the choice.
  if (S.keepsake>=0 && x===shelfX[S.keepsake] && y===218) return [x,y];
  S.keepsake=-1;
  // A tap at the foot of the screen can reach the stairs on wide phones.
  if (Math.abs(x-300)<57 && y>=Math.max(300,cam.y+cam.vh-24)) return [300,400];
  if (S.scene==='home'){
    if (x<210 && y<224){ S.homeNear=null; S.bedCool=false; return [116,236]; }
    if (x>=215 && x<446 && y>98 && y<156){
      S.homeNear=null; S.keepsake=nearestKeepsake(x);
      return [shelfX[S.keepsake],218];
    }
  } else {
    if (S.home.wild && Math.abs(x-224)<36 && y>245 && y<354) return [224,341];
    if (S.home.star && S.home.star!=='orchard' && Math.abs(x-starBed.x)<40 && y>starBed.y-95 && y<starBed.y+20){
      S.homeNear=null; return [starBed.x,starBed.y+32];
    }
    if (x>438 && y<159){ S.homeNear=null; return [508,158]; }
    if (x<141 && y<174) return [99,164];
    for (const [bx,by] of beds) if (Math.abs(x-bx)<50 && y>by-72 && y<by+24) return [bx,by+38];
  }
  return [x,y];
}
function updateHome(){
  const h=S.home, p=S.player, near=(x,y,r=27)=>d2(p.x,p.y,x,y)<r;
  const inside=S.scene==='home';
  let spot=null;
  // After a story Pip stands beside the bed. Walking back into it shouldn't ask again until he has stepped away or tapped it.
  if (S.bedCool && d2(p.x,p.y,116,236)>80) S.bedCool=false;
  if (inside){
    if (near(506,213)) spot='steps';
    else if (near(116,236)) spot=S.bedCool?null:'bed';
    else if (S.keepsake>=0 && near(shelfX[S.keepsake],218,22)) spot=S.keepsake;
  } else {
    if (h.wild && near(224,341)) spot='wild';
    else if (h.star && h.star!=='orchard' && near(starBed.x,starBed.y+32)) spot='star';
    else if (near(508,158)) spot='shed';
    else if (near(99,164)) spot='spring';
    else spot=beds.findIndex(([x,y])=>near(x,y+38,31));
  }
  if (spot===null || spot===-1){ S.homeNear=null; return; }
  // Don't stop at other beds or keepsakes while walking to a chosen one.
  if (S.homeNear===spot || (p.target && p.goal && !near(p.goal.x,p.goal.y,12))) return;
  S.homeNear=spot;
  if (inside){
    S.keepsake=-1;
    if (spot==='steps') return S.day>=4 && h.repaired ? goTo('garden') : speak('pip.home.steps');
    if (spot==='bed'){
      if(S.picnic?.bedtime)return openLibrary();
      return offer('pip.book.choose','Pick a book',openLibrary);
    }
    if (spot===1 && h.beacon?.whales){
      whaleCall();return speak('pip.home.whales');
    }
    if (spot===1 && treasures()[1] && !h.shellSong){
      h.shellSong=true;distantSong();
      gameDelay(()=>{if(S.scene==='home'&&!S.trans&&!S.dialog)speak('pip.picnic.shell');},2060);
      return;
    }
    if (spot===2 && sleepCount()===4){
      chime(puffSong,.29);
      return speak('pip.home.lullaby');
    }
    if (spot===5 && treasures()[5]) return speak(h.star==='grown'?'pip.book.bloom':S.day<4?'pip.book.keep':'pip.book.plant');
    return speak('pip.home.'+(treasures()[spot]?spot:'empty'));
  }
  if (spot==='wild' || (spot==='spring' && h.wild==='planted')) return tendWest(spot);
  if (spot==='star') return tendStar();
  if (spot==='spring' && h.star==='planted' && !h.water && !h.starWater){
    // A drink for the star doesn't skip planting the three ordinary beds.
    h.starWater=true; renderQuests(); chime([523,784],.12);
    return speak('pip.book.drink');
  }
  const step=gardenStep();
  if (step==='grown'){
    if (typeof spot==='number') chime([[523,659,784][spot]],.24);
    return;
  }
  if (spot===step){
    if (step==='shed') return offer('pip.garden.offer','Plant seeds',()=>{
      h.seeds=true; chime([523,784],.12); renderQuests(); speak('pip.garden.plant');
    });
    h.water=true;
    chime([523,784],.12);
  } else if (typeof spot==='number' &&
      ((step==='plant' && !h.beds[spot]) || (step==='water' && h.beds[spot]===1))){
    h.beds[spot]++;
    S.bloom={i:spot,t:S.t};
    chime([523+spot*65,784+spot*98],.14);
  } else return speak('pip.garden.'+step);
  renderQuests();
  const next=gardenStep();
  if (next!==step) speak('pip.garden.'+next);
}
function drawHome(t,ents){
  const h=S.home;
  if (S.scene==='home'){
    if (S.day<4 || (!h.repaired && !S.surprise)) paintStorySprite('stairs',1072*600/1448,280*600/1448);
    else sparkle(505,109,t);
    if (S.surprise){
      roomCharacter('hazel',401,247);
      roomCharacter('digby',455,236,-1);
    }
    if(S.sleeping==null){
      paintStorySprite('star-book',119,135);
      sparkle(127,114,t);
    }
    const items=['glowcap','spiral-shell','toy-boat','hollyhock','loose-pearl','star-seed','ammonite'];
    treasures().forEach((owned,i)=>{
      if (!owned) return;
      const x=shelfX[i];
      if (i===5){
        paintStorySprite(h.star==='grown'?'star-flower':'star-seed',x,h.star==='grown'?139:124,1,h.star==='grown'?.42:.74);
        sparkle(x+9,108,t);
        return;
      }
      if (i===3){
        paintStorySprite('sunflower',x-7,140,1,.40);
        paintStorySprite('bluebells',x+6,140,1,.39);
      }
      // the toy boat's picture is centred, so lift it to sit on the shelf like the rest
      paintStorySprite(items[i],x,i===2?129:139,1,[.86,.95,.95,.35,1.48,.74,.49][i]);
      sparkle(x+12,116,t+i);
    });
    // The whale badge from Moonwake hangs on the wall above the shell, so the shell never covers it.
    if (treasures()[1] && h.beacon?.whales) paintStorySprite('brass-whale',shelfX[1]+2,93,1,.8);
    return;
  }
  const step=gardenStep();
  drawStarBed(t,ents);
  if (h.wild) drawWestBed(t,ents);
  if (h.star==='planted' && !h.starWater && !h.water) sparkle(82,107,t);
  if (step==='shed') sparkle(528,94,t);
  const pouring=S.bloom && t-S.bloom.t<=.54;
  if (!h.water || (step==='grown' && !pouring)) paintStorySprite('water-can',83,143);
  if (step==='spring') sparkle(82,107,t);
  for (const [i,[x,y]] of beds.entries()){
    paintStorySprite('seed-bed',x,y);
    const n=h.beds[i];
    if (n) ents.push({y,f:()=>{
      const u=S.bloom?.i===i?Math.min(1,(t-S.bloom.t)/.54):1;
      const kind=n===1?'sprout':flowersAtHome[i];
      paintStorySprite(kind,x,y,1,.25+.75*Math.sin(u*Math.PI/2));
    }});
    if ((step==='plant' && !n) || (step==='water' && n===1)) sparkle(x-15,y-32,t+i);
  }
  // The can stays in Pip's paws and just tips while he pours.
  if (step==='water' || pouring) ents.push({y:S.player.y+1,f:()=>paintStorySprite('water-can',S.player.x+14*S.player.face,S.player.y-4,-S.player.face,.52,pouring?.5*S.player.face:0)});
}
