// The western paths form a loop, so the arrival point depends on the way in.
// Each row gives the exit, neighbour, arrival back here and tap area.
const westDoors={
  meadow:[[203,683,'vale',235,772,66,105]],
  downs:[[99,501,'gannet',238,491,96,70],
    [709,58,'vale',706,173,95,80],[690,975,'bluff',678,838,113,85],[967,348,'mill',964,446,108,276]],
  gannet:[[1475,442,'downs',1344,456,94,81]],
  vale:[[688,963,'downs',668,832,100,76],[1312,165,'meadow',1190,232,83,112]],
  bluff:[[735,971,'downs',750,868,146,75]],
  mill:[[256,334,'downs',233,259,72,35],[465,199,'loft',397,244,51,172]],
  loft:[[278,208,'mill',331,260,51,106]]
};
const inMill=sc=>sc==='mill'||sc==='loft';
const isWest=sc=>!!westDoors[sc] && sc!=='island' && sc!=='meadow';
const westEdges={
  downs:[[63,501],[176,72],[650,50],[715,25],[1440,46],[1482,750],[1510,845],[1202,943],[739,939],[705,1008],[636,991],[567,866],[197,855]],
  gannet:[[321,170],[633,90],[1440,87],[1515,464],[1421,888],[659,944],[343,775],[504,658],[330,498],[470,389]],
  vale:[[108,260],[302,185],[786,217],[1100,232],[1326,107],[1360,189],[1205,341],[1120,726],[769,845],[710,1004],[627,976],[539,825],[231,698],[370,474],[104,404]],
  bluff:[[185,673],[360,510],[665,457],[1045,479],[1305,560],[1395,805],[869,887],[793,1016],[655,1013],[627,893],[290,826]]
};
function westWalk(sc,x,y){
  if(inMill(sc)) return x>23 && x<489 && y>=193 && y<=345;
  if(!inPoly(westEdges[sc],x,y)) return false;
  if(sc==='vale' && x<635 && y<465 && orchardWalls.some(w=>inPoly(w,x,y)))return false;
  if(sc==='downs' && ((Math.abs(x-970)<58 && y>202 && y<336) || (x>1280 && y>423 && y<606)))return false;
  return true;
}
// The Downs and the island share one continuous walking grid on Day 6.
// Quest and save coordinates stay local to the two original paintings.
const islandOrigin=1940;
const joinedLand=sc=>S?.day===6 && (sc==='island' || sc==='downs');
const landOffset=sc=>sc==='island'?islandOrigin:0;
const westNeck=[[1380,622],[1515,571],[1550,368],[1650,410],[1805,423],[1900,469],
  [1990,500],[2024,880],[1830,849],[1670,814],[1430,872],[1370,832]];
function landWalk(x,y){
  if (x>=islandOrigin+15) return walkable(x-islandOrigin,y);
  if(!passOpen() && x>=islandOrigin) return false;
  return (x<1536 && westWalk('downs',x,y)) || (x>1370 && inPoly(westNeck,x,y));
}
function followWestTrail(){
  const p=S.player, x=p.x+landOffset(S.scene);
  const next=x<1720?'downs':'island';
  if (next!==S.scene){
    const shift=landOffset(S.scene)-landOffset(next);
    // The goal is also the last waypoint. Shift each object exactly once.
    for (const point of new Set([p,p.target,p.goal,...(p.path||[]),...S.trail]))
      if(point) point.x+=shift;
    cam.x+=shift;
    S.scene=next;
    S.westNear=S.westTarget=null;
    renderQuests();
  }
  // Wait until the windmill is in view before Pip mentions it.
  if (next==='downs' && x<Math.min(1280,950+cam.vw*.4) && !S.quests.flour.visited && !S.dialog && !S.trans)
    westWelcome();
}
const grazingSheep=[[410,677],[492,712],[1212,321]];
const grainSites=[[366,334],[1144,195],[1039,812]];
// Trace both runs of the low stone wall to the edge of the walkable meadow.
// The path between the posts at (382,390) is also the only route for tap-to-walk.
const orchardWalls=[
  [[65,351],[128,392],[211,413],[282,404],[342,375],[355,412],[293,447],[205,461],[125,445],[62,415]],
  [[406,352],[472,305],[550,282],[579,246],[550,168],[603,168],[629,257],[594,304],[504,341],[421,394]]
];
const appleSites=[[233,352],[290,234],[460,283]];
const sorrelBank={x:1104,y:441};
const foalPaths=[
  [[995,474],[806,493],[693,610],[492,634],[338,576]],
  [[1036,364],[942,281],[825,310],[741,266]]
];
const foalHome=[[1032,531],[961,433]];
const familyReady=o=>o.picked.length===3 && o.found.length===2;
function orchardHint(o){
  if(o.picked.length<3)return 'pony.ask';
  if(!o.found.includes(0))return 'pony.flowers';
  return 'pony.rocks';
}
function tendOrchard(o,near,dt){
  for(const foal of S.returningFoals)if(foal.route)stepNpc(foal,dt,166);
  const p=S.player;
  for(const [i,[x,y]] of appleSites.entries()){
    if(o.picked.includes(i)||!near(x,y,33))continue;
    if(p.goal && d2(x,y,p.goal.x,p.goal.y)>40)continue;
    const pick=()=>{
      o.picked.push(i);o.state='active';
      S.appleDrop={x,y,t:S.t};
      chime([659,523,784],.1);renderQuests();
      if(o.picked.length===3)speak(familyReady(o)?'pip.west.family':'pony.return');
    };
    if(o.state!=='new')return pick();
    if(S.westNear==='apple'+i)return;
    S.westNear='apple'+i;
    offer('pip.west.apples','Pick an apple',pick);
    return;
  }
  for(const [i,path] of foalPaths.entries()){
    const [x,y]=path.at(-1);
    if(o.found.includes(i)||!near(x,y,56))continue;
    if(o.picked.length<=o.found.length){
      if(S.westNear!=='foal'+i){S.westNear='foal'+i;speak('pip.west.snack');}
      return;
    }
    o.state='active';o.found.push(i);
    const foal={x,y,scene:'vale',i};
    S.returningFoals.push(foal);
    sendNpc(foal,...foalHome[i]);
    chime([523,659,784],.12);renderQuests();
    speak(familyReady(o)?'pip.west.family':o.picked.length<3?'pip.west.more':orchardHint(o));
    return;
  }
  S.westNear=null;
}
function drawOrchard(o,t,prop){
  for(const [i,[x,y]] of appleSites.entries()){
    if(o.picked.includes(i))continue;
    paintStorySprite('west-apple',x-14,y-54,1,.86);
    sparkle(x-17,y-73,t+i);
  }
  if(S.appleDrop){
    const {x,y,t:start}=S.appleDrop, k=Math.min(1,(t-start)*1.6);
    paintStorySprite('west-apple',x-14+(S.player.x-x+14)*k,y-54+(S.player.y-y+33)*k*k,-1,1.05,k*2);
    if(k===1)S.appleDrop=null;
  }
  for(const [i,path] of foalPaths.entries()){
    if(o.found.includes(i)||o.state==='done'){
      const f=S.returningFoals.find(n=>n.i===i && n.route);
      const [x,y]=foalHome[i];
      if(f)prop('west-pony',f.x,f.y,.62,f.face||1);
      else prop('west-pony',x,y,.62);
      continue;
    }
    const [x,y]=path.at(-1);
    prop('west-pony',x,y,.62,i?-1:1);
    if(!o.picked.length)continue;
    for(let j=1;j<path.length;j++){
      const [ax,ay]=path[j-1],[bx,by]=path[j],len=d2(ax,ay,bx,by);
      for(let d=12;d<len-12;d+=46){
        const px=ax+(bx-ax)*d/len,py=ay+(by-ay)*d/len;
        cached('hoof:'+i+':'+j,px,py,[-14,-14,14,14],()=>{
          ctx.save();ctx.translate(px,py);ctx.rotate(Math.atan2(by-ay,bx-ax));
          ctx.lineWidth=2.4;ctx.lineCap='round';
          for(const s of [-1,1])for(const h of [1,0]){
            ctx.strokeStyle=h?'#ffe3a370':'#603918a6';
            ctx.beginPath();ctx.arc(s*4,s*5+h,3.9,-2.1,2.1);ctx.stroke();
          }
          ctx.restore();
        });
      }
    }
  }
}

const chickSites=[[810,246],[1166,727],[630,786]];
const cliffNests=[[409,192],[428,502],[449,744]];
const millActions={mill:[[99,213,'grind']],loft:[[421,208,'kit'],[95,208,'fit']]};
function startDay6(quiet){
  startDay5(true);
  for (const q of Object.values(S.quests)) q.state='done';
  S.day=6;
  S.pearls.forEach(p=>p.taken=true);S.jellies.forEach(j=>j.caught=true);S.anems.forEach(a=>a.lit=true);
  S.quests.pearls.have=3;S.quests.jellies.have=4;S.quests.anemones.lit=3;
  S.quests.flour={state:'new',picked:[],gears:[],turns:0};
  S.quests.brood={state:'new',home:[]};
  S.quests.orchard={state:'new',picked:[],found:[]};
  S.returningFoals=[];S.appleDrop=null;
  for(const [id,name,scene,x,y] of [['wool','Clover','downs',842,490],['gannet','Gale','gannet',940,462],['pony','Sorrel','vale',sorrelBank.x,sorrelBank.y]])
    S.npcs.push({id,name,scene,x,y,near:false});
  S.westTarget=null;S.westNear=null;S.metOwl=false;renderQuests();
  if(!quiet)gameDelay(()=>speak('pip.day6.start'),400);
}
function westHintId(){
  const {flour:f,brood:b,orchard:o}=S.quests;
  if(f.state!=='done')return !f.ground?(f.picked.length<3?'wool.mill':f.gears.length<3?'wool.up':'wool.pour'):'wool.hazel';
  return b.state!=='done'?'wool.birds':o.state!=='done'?'wool.valley':'wool.bluff';
}
function westHud(){
  if(!S.home.pathClear)return [['dig','Clear the path',clearingDone()+'/'+CLEAR_PILES.length,'active']];
  const {flour:f,brood:b,orchard:o}=S.quests;
  if(allDone())return [['flour','Picnic at Sunset Bluff','','active']];
  const task=f.state==='done'?'Bread':f.ground?'Find Hazel':f.picked.length<3?'Wheat':f.gears.length<3?'Mill gears':'Grind wheat';
  return [['flour',task,f.ground?'✓':(f.picked.length<3?f.picked.length:f.gears.length<3?f.gears.length:f.turns)+'/3',f.state],
    ['brood','Chicks',b.home.length+'/3',b.state],['orchard',o.state==='done'?'Orchard':familyReady(o)?'Find Sorrel':o.picked.length===3?'Foals':'Apples',o.picked.length===3?o.found.length+'/2':o.picked.length+'/3',o.state]];
}
function westMarker(n){
  const {flour:f,orchard:o,brood:b}=S.quests;
  if(n.id==='wool' && inMill(n.scene))return null;
  if(n.id==='hog' && f.ground && f.state!=='done')return 'ready';
  if(n.id==='pony' && familyReady(o) && o.state!=='done')return 'ready';
  if(n.id==='owl' && !f.visited || n.id==='wool' && f.state==='new' || n.id==='gannet' && b.state==='new' || n.id==='pony' && o.state==='new')return 'new';
  return null;
}
function westThanks(id){
  renderQuests();
  speak([id,allDone() && 'wool.bluff']);
}
function talkWest(n){
  const {flour:f,brood:b,orchard:o}=S.quests;
  if(n.id==='hog'){
    if(!f.ground || f.state==='done')return false;
    f.state='done';westThanks('hog.west');return true;
  }
  if(n.id==='nana' && S.scene==='nursery')return false;
  if(n.id==='owl')speak(f.visited?westHintId():'owl.west');
  else if(n.id==='mole' && S.home.spiral)speak('mole.west');
  else if(n.id==='wool'){
    if(f.state==='new')f.state='active';
    speak(westHintId());
  }else if(n.id==='gannet'){
    if(b.state==='new')offer('gannet.offer','Find the chicks',()=>{
      b.state='active';b.listening=true; speak('gannet.ask');
    });
    else speak(b.state==='done'?'gannet.done':'gannet.help');
  }else if(n.id==='pony'){
    if(familyReady(o) && o.state!=='done'){
      o.state='done';S.home.wild??='seed';westThanks('pony.done');
    }else if(o.state==='new'){
      offer('pony.ask','Find the foals',()=>{o.state='active';speak('pony.tracks');});
    }else speak(o.state==='done'?'pony.rest':orchardHint(o));
  }else speak('pip.west.greet');
  renderQuests();return true;
}
function westGoal(x,y,sc=S.scene){
  S.westTarget=null;
  if(sc==='mill' && Math.abs(x-256)<73 && y>=Math.min(300,cam.y+cam.vh-20))return [256,334];
  for(const [a,b,to,,,w,h] of westDoors[sc]||[]){
    if(Math.abs(x-a)<w && y>b-h && y<b+Math.min(h,54))return [a,b];
  }
  if(!isWest(sc))return null;
  if(inMill(sc)){
    for(const [a,b,action] of millActions[sc]){
      if(Math.abs(x-a)<93 && y<226){S.westNear=null;S.westTarget=action;return [a,b];}
    }
  }
  if(sc==='vale'){
    for(const [a,b] of appleSites)if(Math.abs(x-a)<52 && y>b-112 && y<b+19){S.westNear=null;return [a,b];}
    for(const path of foalPaths){const [a,b]=path.at(-1);if(d2(x,y,a,b-20)<41)return [a,b];}
  }
  if(sc==='bluff' && d2(x,y,768,638)<105)return [768,653];
  if(sc==='gannet'){
    for(const [i,[a,b]] of chickSites.entries()) if(d2(x,y,a,b-20)<48){S.westNear=null;return [a,b];}
  }
  if(sc==='downs'){
    for(const [i,[a,b]] of grainSites.entries()){
      if(!S.quests.flour.picked.includes(i) && d2(x,y,a,b-23)<45)return [a,b];
    }
  }
  if(sc==='downs' && x>1280 && x<1540 && y>420 && y<598)return [1344,628];
  return [x,y];
}
function placeClover(scene){
  const n=S.npcs.find(n=>n.id==='wool');
  const [x,y]=scene==='mill'?[187,236]:scene==='loft'?[218,230]:[842,490];
  Object.assign(n,{x,y,scene:inMill(scene)?scene:'downs',near:true,tapped:false});
}
function enterWest(T){
  if(inMill(T.to)||inMill(T.from))placeClover(T.to);
  const [,,,x,y]=westDoors[T.to].find(d=>d[2]===T.from);
  Object.assign(S.player,{x,y});S.westNear=S.westTarget=null;renderQuests();
}
function westWelcome(){
  const f=S.quests.flour;
  if(S.scene==='downs'&&!f.visited){f.visited=true;renderQuests();speak('pip.west.arrive');}
  if(S.scene==='mill'&&!f.mill){f.mill=true;speak('pip.west.mill');}
  if(S.scene==='loft'&&!f.loft){f.loft=true;speak('pip.west.loft');}
  if(S.scene==='bluff'&&S.home.echo?.answered&&!f.whale){f.whale=true;speak('pip.west.whale');}
}
function updateWest(dt){
  if(S.dialog || eveningLocked() || S.trans || S.finished || !westDoors[S.scene] || pendingDialogue===S)return;
  const p=S.player,near=(x,y,r)=>d2(x,y,p.x,p.y)<r;
  for(const [x,y,to] of westDoors[S.scene]){
    if(near(x,y,29) && (!p.goal || d2(x,y,p.goal.x,p.goal.y)<42))return goTo(to);
  }
  if(!isWest(S.scene) || S.ending)return;   // the evening walk uses the doors, not the day's jobs
  const {flour:f,brood:b,orchard:o}=S.quests;
  if(S.scene==='vale')return tendOrchard(o,near,dt);
  if(S.scene==='downs'){
    const i=grainSites.findIndex(([x,y],j)=>!f.picked.includes(j)&&near(x,y,51));
    if(i>=0){
      f.picked.push(i);f.state='active';chime([523,659,784],.09);renderQuests();
      if(f.picked.length===3)speak('pip.west.wheat');
    }
    if(near(1344,628,39)&&!f.cottage){f.cottage=true;speak('pip.west.cottage');}
    return;
  }
  let key=null;
  if(inMill(S.scene)){
    const action=millActions[S.scene].find(([x,y,k])=>near(x,y,29)&&(!p.goal||S.westTarget===k));
    key=action?.[2];
  }else if(S.scene==='gannet'){
    if(!S.home.spiral && near(573,369,58)){
      S.home.spiral=true;return speak(S.home.dig?.display.includes(0)?'pip.west.case':'pip.west.fossil');
    }
    const i=chickSites.findIndex(([x,y],j)=>!b.home.includes(j)&&near(x,y,48));
    if(i>=0)key='bird'+i;
  }else if(S.scene==='bluff' && near(768,653,96))key='picnic';
  if(!key||key===S.westNear){S.westNear=key;return;}
  S.westNear=key;
  if(key==='picnic'){
    if(!allDone())return speak(westHintId());
    return speak('pip.west.feast',()=>{
      S.ending=.001;S.westSunset=S.t;chime([392,494,587,784],.28);
      gameDelay(beginBedtime,8500);
    });
  }
  if(key==='kit'){f.kit=true;return speak(f.gears.length===3?'wool.pour':'pip.west.fit');}
  if(key==='fit'&&(!f.kit||f.gears.length===3))return speak(f.kit?'wool.pour':'pip.west.loft');
  if(key==='grind'&&(f.picked.length<3||f.gears.length<3||f.ground))return speak(westHintId());
  if (key.startsWith('bird') && !b.home.length && !b.listening)
    return offer('gannet.offer','Listen together',()=>{b.state='active';b.listening=true;openWest(key);});
  if (key==='fit' && !f.gears.length && !f.repairing)
    return offer('wool.offer','Fit the wheels',()=>{f.repairing=true;openWest(key);});
  if (key==='grind' && !f.loaded && !f.grinding)
    return offer('wool.grind','Grind wheat',()=>{f.grinding=true;openWest(key);});
  openWest(key);
}
// Only the flower passage in Starbell Hollow has a gate. The island
// and Heather Downs meet along an unbroken trail at their shared edge.
let rockfallBands=null, rockfallProfile=null;
// Cache the outside of the heap once. Include Pip's half-width and the
// projecting stones at the ends, where a rectangular gate missed the beach.
function rockfallEdge(y){
  if(S.day===6){
    let edge=205;
    for(const [x,base] of CLEAR_SPOTS){
      if(y>=base-72 && y<=base+24) edge=Math.max(edge,x+78);
    }
    return edge;
  }
  if(!rockfallProfile){
    rockfallBands??=makeRockfall();
    rockfallProfile=new Uint16Array(H+1);
    for(const band of rockfallBands) for(const [x,base,k,,shape] of band.rocks){
      const [,top,w,h]=STORY_ART.sprites[shape].draw;
      const right=Math.ceil(x+w*k/2+24);
      for(let row=Math.floor(base+top*k)-6;row<=base+(top+h)*k+12;row++)
        rockfallProfile[row]=Math.max(rockfallProfile[row],right);
    }
  }
  return rockfallProfile[Math.round(y)]||0;
}
function makeRockfall(){
  const R=(()=>{let a=7;return()=>(a=(a*16807)%2147483647)/2147483647;})(), rocks=[];
  for(let y=ROCKWALL_TOP-10;y<ROCKWALL_BOTTOM+30;y+=17){
    for(let row=0;row<4;row++){
      const x=92+row*34+R()*26, yy=y+row*6+R()*14, k=.55+R()*1.1+(row===1?.35:0);
      rocks.push([x,yy,k,R()<.5?-1:1]);
    }
  }
  for(let i=0;i<14;i++)rocks.push([70+R()*120,ROCKWALL_TOP+R()*(ROCKWALL_BOTTOM-ROCKWALL_TOP),1.5+R()*.8,R()<.5?-1:1]);
  // Pick after placing the heap to preserve its seeded footprint.
  const shapes=['pass-slab','pass-boulder','pass-moss','mossy-rock'];
  rocks.sort((a,b)=>a[1]-b[1]);
  for(const rock of rocks){
    const [x,y,k]=rock;
    if(k<.78){ rock.push('pass-pebbles'); continue; }
    // Space out the most distinctive silhouettes.
    const choices=shapes.filter((shape,i)=>i>=2 ||
      !rocks.some(r=>r[4]===shape && y-r[1]<90 && Math.abs(x-r[0])<76));
    rock.push(choices[Math.floor(R()*choices.length)]);
  }
  const count=5, from=ROCKWALL_TOP-60, span=(ROCKWALL_BOTTOM+60-from)/count;
  return Array.from({length:count},(_,b)=>{
    const top=from+b*span, bottom=top+span;
    return {top,bottom,span,rocks:rocks.filter(r=>r[1]>=top&&r[1]<bottom)};
  });
}
// Five bands, each sorted by its own depth, so Pip stands in front of the lower rocks and behind the upper ones.
// Day 6 keeps the same heap and passes `keep` (which rocks are still there) plus a tag for the cache key.
function addRockfall(ents,keep,tag='',behind=false){
  rockfallBands??=makeRockfall();
  rockfallBands.forEach(({top,bottom,span,rocks:all},b)=>{
    const rocks=keep?all.filter(keep):all;
    if(!rocks.length)return;
    ents.push({y:behind?top-2000:bottom-20,f:()=>cached('west-rockfall'+b+tag,150,(top+bottom)/2,[-170,-span/2-130,170,span/2+40],()=>{
      for(const [x,y,k,face,shape] of rocks){
        const [,dy,w,h]=STORY_ART.sprites[shape].draw;
        groundContact(x,y+(dy+h-2)*k,.48*w*k,6*k,.62);
        paintStorySprite(shape,x,y,face,k);
      }
    })});
  });
}
// The calf, far out at sea below the sunset: only ever partly above the water. It rises with rings on the
// water, shows its back and spouts, then dives head first so its tail flips up, and swims on unseen.
const BLUFF_SEA=394;   // the waterline where the calf surfaces, in the bluff painting
function drawBluffWhale(t){
  const k=.5, cycle=12, u=(t%cycle)/cycle, L=BLUFF_SEA;
  const x=440+46*Math.sin(t*2*Math.PI/(cycle*2)), face=Math.cos(t*2*Math.PI/(cycle*2))>=0?-1:1;
  let sink=1, tip=0;
  if(u<.16) sink=1-u/.16;
  else if(u<.56) sink=0;
  else if(u<.78){ const d=(u-.56)/.22; sink=d*d; tip=-.6*Math.sin(Math.min(1,d*1.4)*Math.PI/2); }
  const ring=(cx,age)=>{ if(age<0||age>1)return;
    ctx.strokeStyle=`rgba(255,236,210,${.55*(1-age)})`;ctx.lineWidth=1.4;
    ctx.beginPath();ctx.ellipse(cx,L+2,22+age*50,(22+age*50)*.22,0,0,Math.PI*2);ctx.stroke(); };
  ctx.save();
  ring(x,u/.22); ring(x,(u-.6)/.25);
  if(u<.78){
    // only the part above the waterline shows
    ctx.beginPath();ctx.rect(x-140,L-120,280,120+1);ctx.clip();
    paintStorySprite('echo-calf',x,L+13+sink*22,face,k,tip);
    ctx.restore();ctx.save();
    // a soft foam line where the back meets the sea
    if(sink<.9){ ctx.strokeStyle=`rgba(255,244,226,${.7*(1-sink)})`;ctx.lineWidth=2;ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(x-44,L+1);ctx.quadraticCurveTo(x,L+4+Math.sin(t*3),x+44,L+1);ctx.stroke(); }
    // the spout
    const s=(u-.22)/.2;
    if(s>0&&s<1){
      const bx=x-50*k*face, top=L-14-s*48;
      for(let i=0;i<9;i++){
        const a=(i/8-.5)*1.1, r=s*22*(1+(i%3)*.2);
        circ(bx+Math.sin(a)*r, top+Math.abs(Math.sin(a))*r*.6+i%2*4, 2.2+1.4*(1-s), `rgba(255,248,236,${.85*(1-s)})`);
      }
    }
  }
  ctx.restore();
}
function onWestBank(sc,x,y){
  const [gx,gy]=westDoors[sc][0], dx=Math.abs(x-gx);
  return dx>30 && dx<142 && Math.abs(y-gy+14)<34-dx*.13;
}
function addWestGate(ents){
  const [x,y]=westDoors[S.scene][0];
  ents.push({y,f:()=>{
    const p=S.player;
    // Fade only when the bank actually covers Pip, never on the approach path.
    const hidden=p.y<y-8 && p.y>y-116 && Math.abs(p.x-x)<112-(y-p.y)*.54;
    ctx.save();
    if(hidden)ctx.globalAlpha=.46;
    cached('west-pass',x,y,[-161,-156,168,54],()=>{
      for(const side of [-1,1]){
        groundContact(x+84*side,y-7,67,16,.58);
        groundContact(x+74*side+13,y+2,62,11,.33);
      }
      // The trail disappears into the shaded cut through the hill.
      const shade=ctx.createLinearGradient(0,y-85,0,y);
      shade.addColorStop(0,'#322d1c');shade.addColorStop(.46,'#463c22ea');shade.addColorStop(1,'#634c2300');
      ctx.fillStyle=shade;ctx.beginPath();ctx.ellipse(x,y-43,39,47,0,0,Math.PI*2);ctx.fill();
      seatInGrass(x,y,140,30,()=>paintStorySprite('stone-pass',x,y));
      // Feather the low outer stones into the verge, short of the shoreline.
      const edge=ctx.createLinearGradient(x-150,0,x+150,0);
      for(const k of [0,.12,.88,1])edge.addColorStop(k,k===0||k===1?'transparent':'#000');
      ctx.globalCompositeOperation='destination-in';ctx.fillStyle=edge;
      ctx.fillRect(x-166,y-162,341,225);
      ctx.globalCompositeOperation='source-over';
    });
    ctx.restore();
  }});
}
function tendWest(spot){
  const h=S.home;
  if(spot==='spring'){h.wild='wet';speak('pip.west.water');}
  else if(h.wild==='seed'){h.wild='planted';speak('pip.west.plant');}
  else if(h.wild==='wet'){h.wild='grown';chime([659,880,1047],.14);speak('pip.west.bloom');}
  else if(h.wild==='planted')speak('pip.west.plant');
  else chime([784,1047],.18);
  renderQuests();
}
function drawWestBed(t,ents){
  const stage=S.home.wild;
  paintStorySprite('seed-bed',224,310,1,.8);
  if(stage!=='seed')ents.push({y:310,f:()=>paintStorySprite(stage==='grown'?'west-poppies':'sprout',224,310,1,.93)});
  if(stage==='planted')sparkle(85,110,t);
  else if(stage!=='grown')sparkle(224,287,t);
}

// Contact radius, sideways offset, transparent bottom margin and casting height.
const westFeet={
  'west-wool':[23,-5,3,58], 'west-pony':[32,-2,3,73],
  'west-gannet':[15,10,3,51], 'west-chick':[12,3,2,31],
  'west-grain':[16,0,2,39], 'west-nest':[26,0,6,18],
  'west-basket':[60,0,23,39], ammonite:[14,0,2,12]
};
function drawWest(t,sc=S.scene){
  const {flour:f,brood:b,orchard:o}=S.quests;
  if (!joinedLand(sc)) drawStoryGround(sc,...sceneDims(sc),()=>{});
  const ents=sc===S.scene?[{y:S.player.y,f:()=>drawPipStyled(t)}]:[];
  function prop(key,x,y,scale=1,face=1){
    const [,,w,h]=STORY_ART.sprites[key].draw;
    const [rx,offset,lift,height]=westFeet[key]||[w*.33,0,1,h*.84];
    const footX=x+face*offset*scale,footY=y-lift*scale;
    ents.push({y:footY,f:()=>{
      shadow(footX,footY,rx*scale,height*scale);
      groundContact(footX,footY,rx*scale,Math.max(2,rx*.18*scale),.5);
      paintStorySprite(key,x,y,face,scale);
    }});
  }
  for(const n of S.npcs)if(n.scene===sc){
    const face=n.x>S.player.x?-1:1;
    if(inMill(sc) && n.id==='wool') ents.push({y:n.y,f:()=>roomCharacter('west-wool',n.x,n.y,face)});
    else prop('west-'+n.id,n.x,n.y,1,face);
  }
  if(sc==='downs'){
    grainSites.forEach(([x,y],i)=>{
      if(!f.picked.includes(i)){prop('west-grain',x,y,1.2);sparkle(x+7,y-43,t+i);}
    });
    for(const [x,y] of grazingSheep)prop('west-wool',x,y,.69,x===410?1:-1);
    if(!f.ground && (f.gears.length<3 || f.picked.length===3))sparkle(968,307,t);
  }else if(sc==='vale'){
    drawOrchard(o,t,prop);
  }else if(sc==='gannet'){
    cliffNests.forEach(([x,y],i)=>{
      prop('west-nest',x,y,1.4);prop('west-gannet',x-56,y-16,.9);
      if(b.home.includes(i))prop('west-chick',x,y-9,.87);
      else{
        const [a,c]=chickSites[i];
        prop('west-chick',a,c,1.24);sparkle(a+15,c-45,t+i);
      }
    });
    prop('ammonite',573,369,.85);
    if(!S.home.spiral)sparkle(581,348,t);
  }else if(sc==='bluff'){
    if(S.home.echo?.answered)drawBluffWhale(t);
    prop('west-basket',768,695);
    if(allDone()){
      prop('hazel',651,663,1.25);prop('west-wool',690,558);
      prop('west-pony',870,584,.94,-1);prop('west-gannet',887,688,1,-1);
      prop('bramble',755,530,1.18);prop('digby',819,541,1.05,-1);
      for(let i=0;i<3;i++)prop('west-chick',921+i*32,655+19*i,.76,-1);
    }
  }else if(sc==='mill'){
    if(f.gears.length<3)sparkle(454,113,t+.3);
    else if(!f.ground && f.picked.length===3)sparkle(90,133,t);
  }else{
    if(!f.kit)sparkle(426,131,t);
    else if(f.gears.length<3)sparkle(96,97,t);
    f.gears.forEach((size,i)=>{
      const k=[1,.68,1.25][size];
      ctx.save();ctx.translate(42+45*i,85+24*i);
      if(f.gears.length===3)ctx.rotate((i===1?-1:1)*t/k);
      paintStorySprite('west-gear',0,29*k,1,k);
      ctx.restore();
    });
    sparkle(281,178,t+.4);
  }
  ents.sort((a,b)=>a.y-b.y).forEach(e=>e.f());
  drawMarkers(t,sc);
  if (sc===S.scene){drawPops();drawTargetRing();}
}

// A new child can try every call without a penalty. The shapes follow
// the pitch of the three notes, so matching works with the sound off.
const birdTunes=[[0,1,2],[2,0,2],[1,2,0]];
const gearSizes=[100,68,132],gearOrder=[1,2,0];
function openWest(key){
  clearGoal();dragging=false;
  for(const k in keys)keys[k]=false;
  S.westPanel=key;S.heardNest=null;
  paintWestPanel();recipe.showModal();
  playConversationVoice('pip.west.'+(key.startsWith('bird')?'call':key));
}
function westHint(){
  paintWestPanel(true);
  playConversationVoice('pip.west.'+(S.westPanel.startsWith('bird')?'call':S.westPanel));
}
function paintWestPanel(hint=false){
  // Reuse the mill floor as a wooden work surface, and the grass by the nests for calls.
  station.querySelectorAll('button').forEach(el=>el.remove());
  bench.setTransform(1.5,0,0,1.5,0,0);
  const grass=S.scene==='gannet';
  const {can:source,k}=storyTerrain[S.scene];
  if(grass)bench.drawImage(source,516*k,132*k,931*k,621*k,0,0,720,480);
  else bench.drawImage(source,146,760,900,600,0,0,720,480);
  bench.fillStyle=grass?'rgba(29,62,34,.62)':'rgba(67,31,14,.38)';bench.fillRect(0,0,720,480);
  const f=S.quests.flour;
  if(S.westPanel==='fit'){
    recipeLabel('Find a wheel that fits',f.gears.length+'/3');
    const next=gearOrder[f.gears.length];
    for(const [i,size] of gearOrder.entries()){
      const x=217+i*141;
      disc(x,140,gearSizes[size]/2+4,next===size?'#ffce63':'#839480');
      disc(x,140,gearSizes[size]/2,'#203330');
      if(i<f.gears.length)postPicture('west-gear',x,140,gearSizes[size]);
    }
    gearSizes.forEach((size,i)=>{
      if(f.gears.includes(i))return;
      const x=158+202*i;
      if(hint && next===i)disc(x,340,80,'#f5c763');
      postPicture('west-gear',x,340,size);
      recipeButton(x,340,164,164,'Wheel '+(i+1),()=>{
        if(next!==i)return paintWestPanel(true);
        f.gears.push(i);chime([440,659],.1);
        if(f.gears.length<3)return paintWestPanel();
        leaveRecipe();renderQuests();speak('pip.west.turn');
      });
    });
  }else if(S.westPanel==='grind'){
    recipeLabel(f.loaded?'Turn the stone':'Add wheat to the hopper',f.turns+'/3');
    const angle=f.turns*2*Math.PI/3;
    for(let i=f.turns;i<3;i++){
      const a=139+i*216;
      if(!f.loaded || i!==f.turns){
        postPicture('west-grain',a,119,110);
        if(!f.loaded)recipeButton(a,119,142,134,'Add wheat '+i,()=>{
          f.loaded=true;chime([494],.12);paintWestPanel();
        });
      }
    }
    postPicture('west-sack',123,363,74+f.turns*20);
    disc(360,311,116,'#a78c64');disc(360,311,108,'#655946');
    food('west-gear',360,311,171,angle);
    if(f.loaded){
      const x=360+90*Math.cos(angle), y=311+90*Math.sin(angle);
      disc(x,y,32,'#ffd172');disc(x,y,23,'#8d4321');
      recipeButton(360,311,266,230,'Turn stone',()=>{
        f.turns++;f.loaded=false;chime([392,523,659],.12);
        if(f.turns<3)return paintWestPanel();
        f.ground=true;leaveRecipe();renderQuests();speak('pip.west.flour');
      });
    }
  }else{
    const bird=Number(S.westPanel.at(-1)),b=S.quests.brood;
    recipeLabel('Which nest sings back?',b.home.length+'/3');
    const sing=i=>chime(birdTunes[i].map(n=>[392,523,784][n]),.25);
    const notes=(i,x,y)=>birdTunes[i].forEach((n,j)=>{
      disc(x+(j-1)*34,y-n*16,11,['#f8bb4c','#76e3df','#ff9992'][n]);
    });
    postPicture('west-chick',270,109,104);notes(bird,415,132);
    recipeButton(360,107,335,129,'Hear chick',()=>sing(bird));
    for(let j=0;j<3;j++){
      const x=152+208*j,i=[2,0,1][j];
      if(hint && bird===i)disc(x,278,72,'#f7cd68');
      postPicture('west-nest',x,275,136);
      if(b.home.includes(i)){postPicture('west-chick',x,247,63);continue;}
      recipeButton(x,270,176,122,'Hear nest '+(j+1),()=>{
        S.heardNest=i;sing(i);paintWestPanel();
      });
      if(S.heardNest===i){
        notes(i,x,363);
        postButton('This one',x,414,144,()=>{
          if(i!==bird){playConversationVoice('pip.west.retry');return paintWestPanel(true);}
          b.home.push(i);b.state=b.home.length===3?'done':'active';
          leaveRecipe();chime([523,659,880],.15);renderQuests();
          if(b.state==='done')westThanks('gannet.done');
        });
      }
    }
  }
}
